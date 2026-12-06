import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface TregCallRecord {
  tool: string;
  servedBy: string;
  costUsd: number;
  cached?: boolean;
}

export interface TregRuntimeOptions {
  tokenOverride?: string;
  orgOverride?: string;
  maxCostPerCall?: number;
  records: TregCallRecord[];
}

export interface TregStatus {
  mode: "http" | "cli" | "fallback";
  configured: boolean;
  account?: string;
  maxCostPerCall: number;
}

let cachedCliStatus: { checkedAt: number; available: boolean; account?: string } | null = null;

export async function detectTregStatus(tokenOverride?: string): Promise<TregStatus> {
  const maxCostPerCall = Number(process.env.TREG_MAX_COST_PER_CALL || "0.02");
  const token = tokenOverride?.trim() || process.env.TREG_TOKEN?.trim();
  if (token) {
    return { mode: "http", configured: true, maxCostPerCall };
  }

  // Check if local `treg` CLI is installed and authenticated (cached 60s)
  if (cachedCliStatus && Date.now() - cachedCliStatus.checkedAt < 60_000) {
    return cachedCliStatus.available
      ? { mode: "cli", configured: true, account: cachedCliStatus.account, maxCostPerCall }
      : { mode: "fallback", configured: false, maxCostPerCall };
  }

  try {
    const { stdout } = await execFileAsync("treg", [], { timeout: 3500 });
    const accountMatch = stdout.match(/^account:\s*(.+)$/m);
    const account = accountMatch?.[1]?.trim();
    const signedIn = Boolean(account && !account.toLowerCase().includes("not signed in"));
    cachedCliStatus = { checkedAt: Date.now(), available: signedIn, account: signedIn ? account : undefined };
    if (signedIn) {
      return { mode: "cli", configured: true, account, maxCostPerCall };
    }
  } catch {
    cachedCliStatus = { checkedAt: Date.now(), available: false };
  }

  return { mode: "fallback", configured: false, maxCostPerCall };
}

interface RawTregResult {
  ok: boolean;
  data: unknown;
  servedBy: string;
  costUsd: number;
  cached?: boolean;
}

export async function callTregTool(
  toolId: string,
  payload: Record<string, unknown>,
  opts: TregRuntimeOptions,
  extraHeaders: Record<string, string> = {},
): Promise<RawTregResult> {
  const maxCost = String(opts.maxCostPerCall ?? Number(process.env.TREG_MAX_COST_PER_CALL || "0.02"));
  const token = opts.tokenOverride?.trim() || process.env.TREG_TOKEN?.trim();
  const org = opts.orgOverride?.trim() || process.env.TREG_ORG?.trim();

  // 1. Direct HTTP API when TREG_TOKEN is provided
  if (token) {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "X-Treg-Token": token,
        "X-Treg-Route-Max-Cost": maxCost,
        ...extraHeaders,
      };
      if (org) headers["X-Treg-Org"] = org;

      const res = await fetch(`https://treg.to/call/${toolId}`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(18_000),
      });

      const costMicro = Number(res.headers.get("x-treg-cost-micro") || "0");
      const servedBy = res.headers.get("x-treg-served-by") || toolId;
      const cached = res.headers.get("x-treg-cache") === "hit";
      const costUsd = Number.isFinite(costMicro) ? costMicro / 1_000_000 : 0;

      if (!res.ok) {
        return { ok: false, data: null, servedBy, costUsd: 0 };
      }

      const data = await res.json().catch(() => null);
      opts.records.push({ tool: toolId, servedBy, costUsd, cached });
      return { ok: true, data, servedBy, costUsd, cached };
    } catch {
      return { ok: false, data: null, servedBy: "error", costUsd: 0 };
    }
  }

  // 2. Local authenticated `treg` CLI fallback
  const status = await detectTregStatus();
  if (status.mode === "cli") {
    try {
      const args = ["--json", "call", toolId, "--method", "POST", "--header", `X-Treg-Route-Max-Cost: ${maxCost}`];
      for (const [k, v] of Object.entries(extraHeaders)) {
        args.push("--header", `${k}: ${v}`);
      }
      args.push("--data", JSON.stringify(payload));

      const { stdout } = await execFileAsync("treg", args, {
        timeout: 20_000,
        maxBuffer: 4 * 1024 * 1024,
      });

      const parsed = JSON.parse(stdout.trim()) as {
        result?: { output?: unknown; raw?: unknown; _treg?: { served_by?: string; charged_micro?: number } };
        _treg?: { http_status?: number; charged_micro?: number };
      };
      const httpStatus = parsed._treg?.http_status ?? 200;
      const chargedMicro = parsed._treg?.charged_micro ?? parsed.result?._treg?.charged_micro ?? 0;
      const costUsd = chargedMicro / 1_000_000;
      const servedBy = parsed.result?._treg?.served_by || toolId;

      if (httpStatus >= 200 && httpStatus < 300) {
        opts.records.push({ tool: toolId, servedBy, costUsd });
        return { ok: true, data: parsed.result, servedBy, costUsd };
      }
      return { ok: false, data: null, servedBy, costUsd: 0 };
    } catch {
      return { ok: false, data: null, servedBy: "cli-error", costUsd: 0 };
    }
  }

  return { ok: false, data: null, servedBy: "unconfigured", costUsd: 0 };
}

// ─── High-level Intelligence Helpers ────────────────────────────────────────

export interface WebSearchHit {
  title: string;
  url: string;
  snippet: string;
}

export async function tregWebSearch(
  query: string,
  opts: TregRuntimeOptions,
  limit = 6,
): Promise<WebSearchHit[]> {
  const res = await callTregTool(
    "treg.web.search",
    { q: query, limit },
    opts,
    { "X-Treg-Route-Prefer": "crawl4ai,tinyfish,parallel" },
  );

  if (!res.ok || !res.data) return [];

  const root = res.data as Record<string, unknown>;
  const output = (root.output ?? root) as Record<string, unknown>;
  const rawResults =
    (output.results as unknown[]) ||
    (output.items as unknown[]) ||
    (output.organic as unknown[]) ||
    (Array.isArray(output) ? output : []);

  if (!Array.isArray(rawResults)) return [];

  return rawResults
    .slice(0, limit)
    .map((item) => {
      const r = (item ?? {}) as Record<string, unknown>;
      return {
        title: String(r.title ?? r.name ?? "").trim(),
        url: String(r.url ?? r.link ?? "").trim(),
        snippet: String(r.snippet ?? r.description ?? r.content ?? r.text ?? "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 340),
      };
    })
    .filter((h) => h.title || h.snippet);
}

export async function tregWebExtract(
  url: string,
  opts: TregRuntimeOptions,
): Promise<{ markdown: string; title?: string }> {
  const res = await callTregTool(
    "treg.web.extract",
    { url },
    opts,
    { "X-Treg-Route-Prefer": "crawl4ai,tinyfish,parallel" },
  );

  if (res.ok && res.data) {
    const root = res.data as Record<string, unknown>;
    const output = (root.output ?? root) as Record<string, unknown>;
    const pages = output.pages as Array<Record<string, unknown>> | undefined;
    const first = pages?.[0] ?? output;
    const text = String(
      first.markdown ?? first.content ?? first.text ?? first.html ?? "",
    ).trim();
    if (text.length > 80) {
      return {
        markdown: text.slice(0, 9000),
        title: first.title ? String(first.title) : undefined,
      };
    }
  }

  // Lightweight direct fetch fallback (zero cost)
  try {
    const resp = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; PlottedOpen/1.0; +https://github.com/arjshiv/idea-validator)",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) return { markdown: "" };
    const html = await resp.text();
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const cleaned = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return {
      markdown: cleaned.slice(0, 7000),
      title: titleMatch?.[1]?.trim(),
    };
  } catch {
    return { markdown: "" };
  }
}

export async function fetchGoogleSuggest(seed: string): Promise<string[]> {
  try {
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&q=${encodeURIComponent(seed)}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as [string, string[]];
    if (Array.isArray(data?.[1])) {
      return data[1].map((s) => String(s).trim()).filter(Boolean).slice(0, 8);
    }
  } catch {
    // ignore
  }
  return [];
}

export async function gatherSearchSuggestions(
  seeds: string[],
  opts: TregRuntimeOptions,
): Promise<Array<{ seed: string; list: string[] }>> {
  // Run free Google Suggest in parallel for every seed AND optionally enrich first seed with treg.google.keywords.ideas
  const suggestPromises = seeds.slice(0, 4).map(async (seed) => {
    const list = await fetchGoogleSuggest(seed);
    return { seed, list };
  });

  const tregKwPromise = seeds[0]
    ? Promise.race([
        callTregTool(
          "treg.google.keywords.ideas",
          { q: seeds[0], keyword: seeds[0], limit: 8 },
          opts,
          { "X-Treg-Route-Waterfall": "0" },
        ).catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
      ])
    : Promise.resolve(null);

  const [suggestResults, tregKw] = await Promise.all([
    Promise.all(suggestPromises),
    tregKwPromise,
  ]);

  // Merge any treg keyword ideas into the first seed group
  if (tregKw?.ok && tregKw.data && suggestResults[0]) {
    const root = tregKw.data as Record<string, unknown>;
    const output = (root.output ?? root) as Record<string, unknown>;
    const rawItems = (output.keywords ?? output.suggestions ?? output.results ?? output.ideas ?? []) as unknown[];
    if (Array.isArray(rawItems)) {
      const extra = rawItems
        .map((it) => {
          if (typeof it === "string") return it;
          const obj = it as Record<string, unknown>;
          return String(obj.keyword ?? obj.term ?? obj.query ?? obj.text ?? "").trim();
        })
        .filter(Boolean);
      const merged = Array.from(new Set([...suggestResults[0].list, ...extra])).slice(0, 10);
      suggestResults[0].list = merged;
    }
  }

  return suggestResults;
}

export interface SiteSignalScan {
  signals: string[];
  title: string;
  description: string;
  pricingHints: string[];
  rawSnippet: string;
}

const PIXEL_SIGNATURES: Array<{ name: string; pattern: RegExp }> = [
  { name: "Meta Pixel (Facebook/IG Ads)", pattern: /fbevents\.js|connect\.facebook\.net|fbq\(/i },
  { name: "Google Ads / Tag Manager", pattern: /googletagmanager\.com|googleadservices\.com|gtag\(['"]config['"],\s*['"]AW-/i },
  { name: "Google Analytics (GA4)", pattern: /gtag\(['"]config['"],\s*['"]G-|google-analytics\.com/i },
  { name: "TikTok Pixel", pattern: /analytics\.tiktok\.com|ttq\.load/i },
  { name: "LinkedIn Insight Tag", pattern: /snap\.licdn\.com|_linkedin_partner_id/i },
  { name: "X / Twitter Ads Pixel", pattern: /static\.ads-twitter\.com|twq\(/i },
  { name: "Pinterest Tag", pattern: /pintrk\(|s\.pinimg\.com\/ct\/core\.js/i },
  { name: "Reddit Pixel", pattern: /rdt\(['"]init|redditstatic\.com\/ads\/pixel/i },
  { name: "Stripe Checkout / Billing", pattern: /js\.stripe\.com|checkout\.stripe\.com/i },
  { name: "Paddle / LemonSqueezy", pattern: /cdn\.paddle\.com|lemonsqueezy\.com/i },
  { name: "PostHog Analytics", pattern: /posthog\.com|app\.posthog/i },
  { name: "Segment CDP", pattern: /cdn\.segment\.com/i },
  { name: "Intercom / Crisp Chat", pattern: /widget\.intercom\.io|client\.crisp\.chat/i },
  { name: "HubSpot Marketing", pattern: /js\.hs-scripts\.com|hubspot\.com/i },
];

export async function scanSiteSignals(domain: string): Promise<SiteSignalScan> {
  const url = `https://${domain}`;
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
    });
    const html = await res.text();
    const signals = PIXEL_SIGNATURES.filter((sig) => sig.pattern.test(html)).map((s) => s.name);

    const title = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() ?? domain;
    const desc =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1]?.trim() ??
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i)?.[1]?.trim() ??
      "";

    const textOnly = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const priceMatches = Array.from(
      new Set(textOnly.match(/\$\d+(?:\.\d{1,2})?(?:\s*\/\s*(?:mo|month|yr|year|week|user|seat))?/gi) ?? []),
    ).slice(0, 12);

    return {
      signals,
      title,
      description: desc,
      pricingHints: priceMatches,
      rawSnippet: textOnly.slice(0, 3500),
    };
  } catch {
    return {
      signals: [],
      title: domain,
      description: "",
      pricingHints: [],
      rawSnippet: "",
    };
  }
}
