import React, { useEffect, useRef, useState } from "react";
import { Lightbulb, Link2, Maximize2, Search, Globe, Check, Copy, ArrowRight } from "lucide-react";
import type { GeneratedPlan, LocalSavedPlan, PlanTool } from "../../shared/types.ts";
import {
  checkDomainsApi,
  fetchPlanById,
  loadLocalPlans,
  saveLocalPlan,
  streamMakePlan,
  type DomainCheckItem,
} from "../lib/api.ts";
import { BlueprintRuler, DomainAvatar, TelemetryBadge } from "./Primitives.tsx";

const DOMAIN_RE = /^(https?:\/\/)?(www\.)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i;

function looksLikeDomain(s: string): boolean {
  const t = s.trim();
  return Boolean(t && DOMAIN_RE.test(t) && !/\s/.test(t));
}

function cleanDomainInput(s: string): string {
  return s.trim().replace(/^https?:\/\//i, "").replace(/^plotted\.app\//i, "");
}

function extractHost(s: string): string {
  return cleanDomainInput(s).replace(/^www\./i, "").split("/")[0];
}

const EXAMPLE_IDEAS = [
  "A site that plans a kid's party in 5 minutes",
  "An AI that writes my landlord complaint letter",
  "A tool that finds cheaper flights for pets",
];

const EXAMPLE_SITES = [
  { d: "calm.com", t: "Meditation app" },
  { d: "notion.so", t: "Notes & docs" },
  { d: "duolingo.com", t: "Language app" },
];

const IDEA_DELIVERABLES = [
  { t: "Check people want it", d: "Real Google searches for it", day: "DAY 1" },
  { t: "Pick a name and look", d: "Name, logo, colours", day: "DAY 1" },
  { t: "Build the first version", d: "A copy-paste prompt for Lovable", day: "DAY 2–3" },
  { t: "Add payments", d: "Your price, set up with Stripe", day: "DAY 4" },
  { t: "Get your first 100 users", d: "TikTok hooks, Reddit posts", day: "DAY 5–7" },
];

const SITE_DELIVERABLES = [
  { t: "How it makes money", d: "Plans, prices, what's free", day: "BREAKDOWN" },
  { t: "How it advertises", d: "Its live ads, longest running first", day: "BREAKDOWN" },
  { t: "Its UGC and searches", d: "Videos it runs, words people search", day: "BREAKDOWN" },
  { t: "Your own version", d: "Your angle, price and first steps", day: "YOUR PLAN" },
];

const PLOTTING_STAGES = [
  "Reading your idea",
  "Checking real Google searches",
  "Picking a name and look",
  "Writing your build prompt",
  "Pricing it",
  "Planning your first 100 users",
];

const TOOL_LABELS: Record<PlanTool, string> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
  lovable: "Lovable",
};

function toolLaunchHref(tool: PlanTool, prompt: string): string {
  if (tool === "chatgpt") return `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`;
  if (tool === "lovable") return `https://lovable.dev/?autosubmit=true#prompt=${encodeURIComponent(prompt)}`;
  return `https://claude.ai/new?q=${encodeURIComponent(prompt)}`;
}

interface MakeFormProps {
  mode: "idea" | "link";
  setMode: (m: "idea" | "link") => void;
  text: string;
  onType: (val: string) => void;
  onSubmit: (e?: React.FormEvent) => void;
  className?: string;
  shadow?: string;
}

function MakeForm({
  mode,
  setMode,
  text,
  onType,
  onSubmit,
  className = "",
  shadow = "shadow-[6px_6px_0_0_#0A0A0A]",
}: MakeFormProps) {
  const isLink = mode === "link";
  const hasText = text.trim().length > 0;

  return (
    <form onSubmit={onSubmit} className={className}>
      <div className="inline-flex border-[1.5px] border-zinc-950" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={!isLink}
          onClick={() => setMode("idea")}
          className={`inline-flex items-center justify-center gap-2 px-5 h-12 text-[16px] font-semibold transition-colors ${
            !isLink ? "bg-zinc-950 text-white" : "bg-white text-zinc-600 hover:bg-zinc-50"
          }`}
        >
          <Lightbulb className="size-4" />
          My idea
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isLink}
          onClick={() => setMode("link")}
          className={`inline-flex items-center justify-center gap-2 px-5 h-12 text-[16px] font-semibold border-l-[1.5px] border-zinc-950 transition-colors ${
            isLink ? "bg-zinc-950 text-white" : "bg-white text-zinc-600 hover:bg-zinc-50"
          }`}
        >
          <Link2 className="size-4" />
          Beat a site
        </button>
      </div>

      <div className={`mt-3 border-[1.5px] border-zinc-950 bg-white ${shadow}`}>
        {isLink ? (
          <div className="flex items-center px-4 py-4">
            <span className="font-mono text-[15px] text-zinc-400 select-none mr-1">https://</span>
            <input
              type="text"
              value={text}
              onChange={(e) => onType(e.target.value)}
              placeholder="calm.com"
              className="w-full text-[20px] font-medium text-zinc-950 placeholder:text-zinc-400 focus:outline-none bg-transparent"
            />
          </div>
        ) : (
          <textarea
            rows={3}
            value={text}
            onChange={(e) => onType(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                onSubmit();
              }
            }}
            placeholder="Describe it in one line..."
            className="w-full resize-none px-4 pt-4 pb-2 text-[22px] leading-snug text-zinc-950 placeholder:text-zinc-400 focus:outline-none bg-transparent"
          />
        )}

        <div className="flex items-center justify-between border-t border-zinc-200 pl-4">
          <span className="text-[14px] text-zinc-500">
            {isLink ? "Scrapes live site + ads via treg" : "Takes about 30 seconds"}
          </span>
          <button
            type="submit"
            className={`inline-flex items-center gap-2 px-6 h-12 text-[17px] font-semibold transition-colors ${
              hasText
                ? "bg-[#2340FF] text-white hover:bg-[#1933D8]"
                : "bg-[#8BA0FF] text-white hover:bg-[#2340FF]"
            }`}
          >
            {isLink ? "Break it down" : "Plan it"}
            <ArrowRight className="size-4" />
          </button>
        </div>
      </div>
    </form>
  );
}

function DeliverablesPanel({ mode, text }: { mode: "idea" | "link"; text: string }) {
  const isLink = mode === "link";
  const items = isLink ? SITE_DELIVERABLES : IDEA_DELIVERABLES;
  const host = isLink && looksLikeDomain(text) ? extractHost(text) : null;

  return (
    <div className="text-white">
      <div className="kicker text-[12px] text-white/75">WHAT YOU&apos;LL GET</div>
      <h2 className="mt-1.5 font-semibold tracking-[-0.03em] leading-[1.08] text-[clamp(24px,2.1vw,34px)]">
        {host ? `Full teardown of ${host}` : isLink ? "How it makes money & how to beat it" : "A step-by-step build plan"}
      </h2>

      <ol className="mt-6 space-y-3">
        {items.map((item, idx) => (
          <li
            key={item.t}
            className="flex items-center gap-3.5 bg-white text-zinc-950 border-[1.5px] border-zinc-950 shadow-[4px_4px_0_0_#0A0A0A] px-3.5 py-3"
          >
            <span className="grid place-items-center size-8 shrink-0 border border-zinc-950 font-mono text-[14px] font-medium">
              {idx + 1}
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-semibold text-[16px] leading-tight">{item.t}</span>
              <span className="block text-[13.5px] text-zinc-500 leading-snug mt-0.5">{item.d}</span>
            </span>
            <span className="hidden sm:inline kicker text-[11.5px] font-semibold text-[#2340FF] shrink-0">
              {item.day}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function PlottingProgress({ text, tick }: { text: string; tick: number }) {
  return (
    <div className="border-[1.5px] border-zinc-950 bg-blueprint-blue shadow-[6px_6px_0_0_#0A0A0A] p-5 sm:p-8 pf-in">
      <div className="flex flex-wrap items-center gap-3.5 bg-white border-[1.5px] border-zinc-950 shadow-[6px_6px_0_0_#0A0A0A] p-4">
        <span className="grid place-items-center size-12 shrink-0 bg-[#FFE14D] border border-zinc-950">
          <Lightbulb className="size-6 text-zinc-950" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="kicker text-[11px] text-zinc-500">Your idea</div>
          <div className="font-semibold text-[20px] leading-tight line-clamp-2">{text || "Opening your plan"}</div>
        </div>
        <span className="kicker text-[12px] text-[#2340FF] flex items-center gap-2 font-semibold">
          <span className="size-2.5 bg-[#2340FF] animate-pulse" />
          Plotting
        </span>
      </div>

      <ol className="mt-6 max-w-[740px] space-y-2.5">
        {PLOTTING_STAGES.map((stage, idx) => {
          const state = idx < tick ? "done" : idx === tick ? "now" : "next";
          return (
            <li
              key={stage}
              className={`flex items-center gap-4 border-[1.5px] px-4 py-3 transition-all ${
                state === "next"
                  ? "border-white/35 text-white/60"
                  : "bg-white border-zinc-950 text-zinc-950"
              } ${state === "now" ? "shadow-[4px_4px_0_0_#FFE14D]" : ""}`}
            >
              <span
                className={`grid place-items-center size-8 shrink-0 font-mono text-[14px] font-semibold ${
                  state === "done"
                    ? "bg-[#2340FF] text-white"
                    : state === "now"
                      ? "bg-[#FFE14D] border-[1.5px] border-zinc-950 text-zinc-950"
                      : "border-[1.5px] border-white/40"
                }`}
              >
                {state === "done" ? "✓" : idx + 1}
              </span>
              <span className="font-semibold text-[16px]">{stage}</span>
              {state === "now" && <span className="ml-auto text-[14px] text-zinc-500">working…</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function PlanResultView({
  plan,
  onNew,
  onOpenSettings,
}: {
  plan: GeneratedPlan;
  onNew: () => void;
  onOpenSettings: () => void;
}) {
  const [copiedIdx, setCopiedIdx] = useState(-1);
  const [domainChecks, setDomainChecks] = useState<DomainCheckItem[] | null>(null);
  const [checkingDomains, setCheckingDomains] = useState(false);

  const realSearches = plan.searches
    .filter((g) => g.list.length > 0)
    .flatMap((g) => g.list.slice(0, 4))
    .slice(0, 12);

  async function handleCheckDomains() {
    if (!plan.brand?.domains?.length) return;
    setCheckingDomains(true);
    try {
      const res = await checkDomainsApi(plan.brand.domains);
      setDomainChecks(res);
    } finally {
      setCheckingDomains(false);
    }
  }

  return (
    <div className="max-w-[1120px] pf-in">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="kicker text-[13px] font-semibold text-[#2340FF]">Your plan</div>
        <button
          type="button"
          onClick={onNew}
          className="inline-flex items-center h-10 px-4 border-[1.5px] border-zinc-950 bg-white text-[14px] font-semibold hover:shadow-[3px_3px_0_0_#0A0A0A] transition-shadow"
        >
          + Make another
        </button>
      </div>

      <h1 className="mt-1 font-semibold tracking-[-0.03em] leading-[1.05] text-[clamp(32px,3.2vw,52px)]">
        {plan.name}
      </h1>
      <p className="mt-2 max-w-[65ch] text-[18px] text-zinc-700 leading-relaxed">{plan.pitch}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="inline-flex items-center px-3 h-9 border-[1.5px] border-zinc-950 bg-white text-[14px]">
          <span className="text-zinc-500 mr-1.5">For</span>
          <span className="font-medium">{plan.who}</span>
        </span>
        <span className="inline-flex items-center px-3 h-9 bg-[#FFE14D] border-[1.5px] border-zinc-950 text-[14px] font-semibold">
          {plan.price}
        </span>
      </div>

      <TelemetryBadge meta={plan.meta} onOpenSettings={onOpenSettings} />

      {/* Real Google Searches */}
      {realSearches.length > 0 && (
        <div className="mt-6 border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
          <div className="kicker text-[12px] font-semibold text-[#2340FF]">
            What people type into Google right now
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {realSearches.map((q) => (
              <a
                key={q}
                href={`https://www.google.com/search?q=${encodeURIComponent(q)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3 h-9 bg-zinc-100 hover:bg-[#FFE14D] border border-zinc-950/20 hover:border-zinc-950 text-[14px] transition-colors"
              >
                <Search className="size-3.5 text-zinc-400" />
                {q}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Brand & Domain Quick Card + Rivals */}
      {(plan.brand || (plan.rivals && plan.rivals.length > 0)) && (
        <div className="mt-5 grid md:grid-cols-2 gap-4">
          {plan.brand && (
            <div className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="kicker text-[12px] font-semibold text-[#2340FF]">Name, colours & domains</div>
                <button
                  type="button"
                  onClick={handleCheckDomains}
                  disabled={checkingDomains}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-mono border border-zinc-950 bg-zinc-50 hover:bg-[#FFE14D]"
                >
                  <Globe className="size-3.5" />
                  {checkingDomains ? "Checking…" : "Check availability"}
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {plan.brand.colours.map((c) => (
                  <span
                    key={c.hex + c.name}
                    className="inline-flex items-center gap-2 px-2.5 py-1 border border-zinc-950 text-[13px] font-mono bg-white"
                  >
                    <span className="size-3.5 border border-zinc-950" style={{ background: c.hex }} />
                    {c.name} <span className="text-zinc-500">{c.hex}</span>
                  </span>
                ))}
              </div>
              <div className="mt-3 space-y-1.5">
                {(domainChecks ?? plan.brand.domains.map((d) => ({ domain: d, status: "unknown" as const, buyUrl: `https://www.namecheap.com/domains/registration/results/?domain=${encodeURIComponent(d)}` }))).map(
                  (d) => (
                    <div key={d.domain} className="flex items-center justify-between text-[14px] border-b border-zinc-100 pb-1">
                      <span className="font-mono font-medium">{d.domain}</span>
                      <a
                        href={d.buyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`text-[12px] font-mono px-2 py-0.5 border border-zinc-950 ${
                          d.status === "available"
                            ? "bg-[#DDF8EA] text-[#005C30] font-semibold"
                            : d.status === "taken"
                              ? "bg-zinc-100 text-zinc-500"
                              : "bg-white text-zinc-700 hover:bg-zinc-100"
                        }`}
                      >
                        {d.status === "available" ? "✓ Available" : d.status === "taken" ? "Taken" : "Check →"}
                      </a>
                    </div>
                  ),
                )}
              </div>
            </div>
          )}

          {plan.rivals && plan.rivals.length > 0 && (
            <div className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
              <div className="kicker text-[12px] font-semibold text-[#2340FF]">Live rivals & gaps (via treg)</div>
              <div className="mt-3 space-y-2.5">
                {plan.rivals.map((r, idx) => (
                  <div key={`${r.name}-${idx}`} className="border-b border-zinc-100 last:border-b-0 pb-2 last:pb-0">
                    <div className="font-semibold text-[15px]">
                      {r.url ? (
                        <a href={r.url} target="_blank" rel="noopener noreferrer" className="hover:text-[#2340FF] underline decoration-zinc-300">
                          {r.name}
                        </a>
                      ) : (
                        r.name
                      )}
                    </div>
                    <p className="text-[13.5px] text-zinc-600 mt-0.5">{r.gap}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Step-by-step Build Plan */}
      <ol className="mt-6 space-y-4">
        {plan.steps.map((step, idx) => (
          <li
            key={`${step.title}-${idx}`}
            className="bg-white border-[1.5px] border-zinc-950 shadow-[4px_4px_0_0_#0A0A0A]"
          >
            <div className="flex items-center gap-4 px-5 py-4 border-b border-zinc-950/15">
              <span className="grid place-items-center size-10 shrink-0 bg-[#2340FF] text-white font-mono text-[16px] font-semibold">
                {idx + 1}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold text-[20px] leading-tight">{step.title}</span>
                <span className="block text-[14px] text-zinc-500 mt-0.5">{step.why}</span>
              </span>
              <span className="hidden sm:inline kicker text-[12px] font-semibold text-[#2340FF] shrink-0">
                {step.day}
              </span>
            </div>

            <div className="px-5 py-4">
              <ul className="space-y-2">
                {step.todo.map((todo) => (
                  <li key={todo} className="flex gap-3 text-[16px] leading-snug text-zinc-800">
                    <span className="mt-[0.55em] size-2 shrink-0 bg-zinc-950" />
                    <span>{todo}</span>
                  </li>
                ))}
              </ul>

              {step.prompt && step.tool && (
                <div className="mt-4 pt-3 border-t border-zinc-100">
                  <div className="bg-zinc-50 border border-zinc-200 p-3 font-mono text-[12.5px] text-zinc-700 leading-relaxed mb-3">
                    {step.prompt}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={toolLaunchHref(step.tool, step.prompt)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 h-10 px-4 bg-zinc-950 text-white font-semibold text-[14px] hover:bg-[#2340FF] transition-colors"
                    >
                      Open in {TOOL_LABELS[step.tool]} →
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(step.prompt || "").then(() => {
                          setCopiedIdx(idx);
                          setTimeout(() => setCopiedIdx(-1), 1600);
                        });
                      }}
                      className="inline-flex items-center gap-1.5 h-10 px-4 border-[1.5px] border-zinc-950 bg-white font-medium text-[14px] hover:bg-zinc-50"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check className="size-4 text-[#00B862]" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="size-4" /> Copy prompt
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export interface MakeViewProps {
  initialPrompt?: string;
  onNavigatePlot: (domain: string) => void;
  onOpenSettings: () => void;
}

export function MakeView({ initialPrompt, onNavigatePlot, onOpenSettings }: MakeViewProps) {
  const [mode, setMode] = useState<"idea" | "link">("idea");
  const [text, setText] = useState(initialPrompt || "");
  const [status, setStatus] = useState<"form" | "building" | "done" | "error">("form");
  const [errorMsg, setErrorMsg] = useState("");
  const [plan, setPlan] = useState<GeneratedPlan | null>(null);
  const [stageTick, setStageTick] = useState(0);
  const [fullScreen, setFullScreen] = useState(false);
  const [savedPlans, setSavedPlans] = useState<LocalSavedPlan[]>(() => loadLocalPlans());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialPrompt) {
      setText(initialPrompt);
      setMode("idea");
      setStatus("form");
    }
  }, [initialPrompt]);

  useEffect(() => {
    if (!fullScreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullScreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullScreen]);

  // Smooth stage progression timer alongside live SSE events
  useEffect(() => {
    if (status !== "building") return;
    const timer = setInterval(() => {
      setStageTick((prev) => (prev < PLOTTING_STAGES.length - 1 ? prev + 1 : prev));
    }, 3800);
    return () => clearInterval(timer);
  }, [status]);

  function handleType(val: string) {
    setText(val);
    if (looksLikeDomain(val)) {
      setMode("link");
    }
  }

  async function handleOpenSavedPlan(item: LocalSavedPlan) {
    if (item.kind === "link") {
      onNavigatePlot(extractHost(item.text));
      return;
    }
    setStatus("building");
    setText(item.text);
    setStageTick(2);
    const existing = await fetchPlanById(item.id).catch(() => null);
    if (existing) {
      setPlan(existing);
      setStatus("done");
    } else {
      // Regenerate seamlessly if server .data was cleared
      await runIdeaGeneration(item.text);
    }
  }

  async function runIdeaGeneration(ideaText: string) {
    setStatus("building");
    setPlan(null);
    setStageTick(0);
    setErrorMsg("");
    containerRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });

    try {
      const result = await streamMakePlan(ideaText, (stage) => {
        setStageTick((prev) => Math.max(prev, stage));
      });
      setPlan(result);
      setStatus("done");
      setSavedPlans(
        saveLocalPlan({
          id: result.id,
          kind: "idea",
          title: result.name,
          text: ideaText,
          at: Date.now(),
        }),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong writing your plan. Try again.");
      setStatus("error");
    }
  }

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setFullScreen(false);

    if (mode === "link" || looksLikeDomain(trimmed)) {
      if (!looksLikeDomain(trimmed)) {
        setErrorMsg("That doesn't look like a link. Paste a website, like calm.com.");
        setStatus("error");
        return;
      }
      const host = extractHost(trimmed);
      setSavedPlans(
        saveLocalPlan({
          id: `link:${host}`,
          kind: "link",
          title: `Beat ${host}`,
          text: host,
          at: Date.now(),
        }),
      );
      onNavigatePlot(host);
      return;
    }

    if (trimmed.length < 8) {
      setErrorMsg("Tell us a bit more: who it's for and what it does, in one line.");
      setStatus("error");
      return;
    }

    await runIdeaGeneration(trimmed);
  }

  return (
    <div ref={containerRef} className="py-4 sm:py-6 pb-14">
      {status === "building" ? (
        <PlottingProgress text={text} tick={stageTick} />
      ) : status === "done" && plan ? (
        <PlanResultView
          plan={plan}
          onNew={() => {
            setStatus("form");
            setPlan(null);
            setText("");
          }}
          onOpenSettings={onOpenSettings}
        />
      ) : (
        <div className="border-[1.5px] border-zinc-950 shadow-[6px_6px_0_0_#0A0A0A] grid xl:grid-cols-[1.15fr_1fr]">
          {/* Left White Blueprint Panel */}
          <div className="relative bg-blueprint text-zinc-950">
            <BlueprintRuler cols={4} />
            <div className="relative p-5 sm:p-8 lg:p-10 space-y-8">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h1 className="font-semibold tracking-[-0.03em] leading-[1.02] text-[clamp(34px,3.2vw,52px)]">
                      Make a plan
                    </h1>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFullScreen(true)}
                    className="mt-1 hidden sm:inline-flex shrink-0 whitespace-nowrap items-center gap-2 h-10 px-4 border-[1.5px] border-zinc-950 bg-white text-zinc-950 text-[14px] font-medium shadow-[3px_3px_0_0_#0A0A0A] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0_0_#0A0A0A] transition-[transform,box-shadow]"
                  >
                    <Maximize2 className="size-4" />
                    Full screen
                  </button>
                </div>

                <p className="mt-3 max-w-[54ch] text-[17px] text-zinc-600 leading-relaxed">
                  Type your idea and get a step-by-step plan to build it. Or paste a business you want to beat, and we break down how it makes money first.
                </p>

                <MakeForm
                  mode={mode}
                  setMode={setMode}
                  text={text}
                  onType={handleType}
                  onSubmit={handleSubmit}
                  className="mt-6"
                />

                {status === "error" && (
                  <p className="mt-3 text-[15px] font-medium text-red-600">{errorMsg}</p>
                )}
              </div>

              {/* Try One */}
              <div>
                <div className="kicker text-[12px] text-zinc-500">TRY ONE</div>
                <div className="mt-3 space-y-2.5">
                  {mode === "link"
                    ? EXAMPLE_SITES.map((site) => (
                        <button
                          key={site.d}
                          type="button"
                          onClick={() => setText(site.d)}
                          className="w-full flex items-center gap-3 px-4 py-3 border-[1.5px] border-zinc-950 bg-white shadow-[3px_3px_0_0_#0A0A0A] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0_0_#0A0A0A] transition-[transform,box-shadow] text-left text-[16px]"
                        >
                          <DomainAvatar domain={site.d} className="size-7 text-[13px]" />
                          <span className="font-semibold">{site.d}</span>
                          <span className="text-zinc-500">{site.t}</span>
                        </button>
                      ))
                    : EXAMPLE_IDEAS.map((idea) => (
                        <button
                          key={idea}
                          type="button"
                          onClick={() => setText(idea)}
                          className="w-full flex items-center gap-3 px-4 py-3 border-[1.5px] border-zinc-950 bg-white shadow-[3px_3px_0_0_#0A0A0A] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0_0_#0A0A0A] transition-[transform,box-shadow] text-left text-[16px] font-medium"
                        >
                          <Lightbulb className="size-4 text-[#2340FF] shrink-0" />
                          <span>{idea}</span>
                        </button>
                      ))}
                </div>
              </div>

              {/* Your Plans */}
              {savedPlans.length > 0 && (
                <div>
                  <div className="kicker text-[12px] text-zinc-500">YOUR PLANS</div>
                  <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {savedPlans.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleOpenSavedPlan(item)}
                        className="flex items-center gap-3 bg-white border-[1.5px] border-zinc-950 shadow-[3px_3px_0_0_#0A0A0A] p-3 text-left hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0_0_#0A0A0A] transition-[transform,box-shadow]"
                      >
                        {item.kind === "link" ? (
                          <DomainAvatar domain={extractHost(item.text)} className="size-10 text-[16px]" />
                        ) : (
                          <span className="grid place-items-center size-10 shrink-0 bg-[#FFE14D] border border-zinc-950">
                            <Lightbulb className="size-4 text-zinc-950" />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-[15px]">{item.title}</span>
                          <span className="block truncate text-[13px] text-zinc-500">
                            {item.kind === "link" ? "Breakdown" : item.text}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Cobalt Blue Blueprint Panel */}
          <div className="relative bg-blueprint-blue border-t-[1.5px] xl:border-t-0 xl:border-l-[1.5px] border-zinc-950">
            <BlueprintRuler cols={3} light />
            <div className="relative p-5 sm:p-8 lg:p-10">
              <DeliverablesPanel mode={mode} text={text} />
            </div>
          </div>
        </div>
      )}

      {/* Full Screen Modal */}
      {fullScreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Make a plan"
          className="fixed inset-0 z-50 overflow-y-auto bg-white"
        >
          <div className="min-h-full bg-blueprint text-zinc-950 grid lg:grid-cols-[1.05fr_1fr]">
            <div className="px-6 sm:px-14 pt-20 pb-12">
              <div className="kicker text-[13px] font-semibold text-[#2340FF]">Plot your own</div>
              <h1 className="mt-3 font-semibold tracking-[-0.03em] leading-[1.02] text-[clamp(36px,4.2vw,68px)]">
                Your idea, or a business to beat.
              </h1>
              <MakeForm
                mode={mode}
                setMode={setMode}
                text={text}
                onType={handleType}
                onSubmit={handleSubmit}
                className="mt-8"
                shadow="shadow-[6px_6px_0_0_#2340FF]"
              />
            </div>
            <div className="bg-blueprint-blue px-6 sm:px-14 py-12 lg:pt-24 border-t-[1.5px] lg:border-t-0 lg:border-l-[1.5px] border-zinc-950">
              <DeliverablesPanel mode={mode} text={text} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFullScreen(false)}
            aria-label="Close full screen"
            className="fixed top-5 right-5 z-10 size-12 grid place-items-center bg-white text-[#0A0A0A] border-[1.5px] border-[#0A0A0A] shadow-[4px_4px_0_0_#0A0A0A] text-[22px] leading-none hover:bg-[#FFE14D]"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
