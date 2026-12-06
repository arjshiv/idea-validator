import type {
  GeneratedPlan,
  HealthStatus,
  LocalSavedPlan,
  SiteBreakdown,
} from "../../shared/types.ts";

const SETTINGS_KEY = "plotted-open-settings";
const PLANS_KEY = "plotted-made-plans";
const SAVED_IDEAS_KEY = "plotted-saved-ideas";
const BUILD_STEPS_KEY = "plotted-build-steps";

export interface ClientSettings {
  openrouterKey: string;
  openrouterModel: string;
  tregToken: string;
  tregOrg: string;
}

export function loadSettings(): ClientSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") as Partial<ClientSettings>;
    return {
      openrouterKey: raw.openrouterKey || "",
      openrouterModel: raw.openrouterModel || "openrouter/free",
      tregToken: raw.tregToken || "",
      tregOrg: raw.tregOrg || "",
    };
  } catch {
    return { openrouterKey: "", openrouterModel: "openrouter/free", tregToken: "", tregOrg: "" };
  }
}

export function saveSettings(next: ClientSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function buildAuthHeaders(): Record<string, string> {
  const s = loadSettings();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (s.openrouterKey.trim()) headers["X-OpenRouter-Key"] = s.openrouterKey.trim();
  if (s.openrouterModel.trim()) headers["X-OpenRouter-Model"] = s.openrouterModel.trim();
  if (s.tregToken.trim()) headers["X-Treg-Token"] = s.tregToken.trim();
  if (s.tregOrg.trim()) headers["X-Treg-Org"] = s.tregOrg.trim();
  return headers;
}

export function loadLocalPlans(): LocalSavedPlan[] {
  try {
    return JSON.parse(localStorage.getItem(PLANS_KEY) || "[]") as LocalSavedPlan[];
  } catch {
    return [];
  }
}

export function saveLocalPlan(item: LocalSavedPlan): LocalSavedPlan[] {
  const next = [item, ...loadLocalPlans().filter((p) => p.id !== item.id)].slice(0, 16);
  try {
    localStorage.setItem(PLANS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadSavedIdeaSlugs(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SAVED_IDEAS_KEY) || "[]") as string[];
  } catch {
    return [];
  }
}

export function toggleSavedIdeaSlug(slug: string): string[] {
  const cur = loadSavedIdeaSlugs();
  const next = cur.includes(slug) ? cur.filter((s) => s !== slug) : [slug, ...cur];
  try {
    localStorage.setItem(SAVED_IDEAS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadCompletedSteps(slug: string): string[] {
  try {
    const all = JSON.parse(localStorage.getItem(BUILD_STEPS_KEY) || "{}") as Record<string, string[]>;
    return all[slug] || [];
  } catch {
    return [];
  }
}

export function toggleCompletedStep(slug: string, stepId: string): string[] {
  try {
    const all = JSON.parse(localStorage.getItem(BUILD_STEPS_KEY) || "{}") as Record<string, string[]>;
    const cur = all[slug] || [];
    const next = cur.includes(stepId) ? cur.filter((id) => id !== stepId) : [...cur, stepId];
    all[slug] = next;
    localStorage.setItem(BUILD_STEPS_KEY, JSON.stringify(all));
    return next;
  } catch {
    return [];
  }
}

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await fetch("/api/health", { headers: buildAuthHeaders() });
  return (await res.json()) as HealthStatus;
}

export async function fetchPlanById(id: string): Promise<GeneratedPlan | null> {
  const res = await fetch(`/api/make?id=${encodeURIComponent(id)}`);
  if (!res.ok) return null;
  return (await res.json()) as GeneratedPlan;
}

async function consumeSSE<T>(
  response: Response,
  onStage?: (stage: number, label: string) => void,
): Promise<T> {
  if (!response.body) {
    throw new Error("Streaming not supported by browser");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult: T | null = null;
  let errorMsg: string | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() || "";

    for (const block of blocks) {
      let eventName = "message";
      let dataStr = "";
      for (const line of block.split("\n")) {
        if (line.startsWith("event:")) eventName = line.slice(6).trim();
        else if (line.startsWith("data:")) dataStr += line.slice(5).trim();
      }
      if (!dataStr) continue;
      const parsed = JSON.parse(dataStr);
      if (eventName === "stage") {
        onStage?.(parsed.stage, parsed.label);
      } else if (eventName === "done") {
        finalResult = parsed as T;
      } else if (eventName === "error") {
        errorMsg = parsed.error || "Request failed";
      }
    }
  }

  if (errorMsg) throw new Error(errorMsg);
  if (!finalResult) throw new Error("Stream ended without a result");
  return finalResult;
}

export async function streamMakePlan(
  text: string,
  onStage?: (stage: number, label: string) => void,
): Promise<GeneratedPlan> {
  const res = await fetch("/api/make", {
    method: "POST",
    headers: buildAuthHeaders(),
    body: JSON.stringify({ text, stream: true }),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || "Something went wrong writing your plan.");
  }

  return consumeSSE<GeneratedPlan>(res, onStage);
}

export async function streamPlotSite(
  domain: string,
  opts: { fresh?: boolean; onStage?: (stage: number, label: string) => void } = {},
): Promise<SiteBreakdown> {
  const res = await fetch("/api/plot", {
    method: "POST",
    headers: buildAuthHeaders(),
    body: JSON.stringify({ path: domain, fresh: opts.fresh, stream: true }),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || "Could not break down that site.");
  }

  return consumeSSE<SiteBreakdown>(res, opts.onStage);
}

export interface DomainCheckItem {
  domain: string;
  available: boolean | null;
  status: "available" | "taken" | "unknown";
  buyUrl: string;
}

export async function checkDomainsApi(domains: string[]): Promise<DomainCheckItem[]> {
  const res = await fetch("/api/domains", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ domains }),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { results: DomainCheckItem[] };
  return data.results || [];
}
