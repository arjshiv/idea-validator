import React, { useState } from "react";
import { Check, Copy, ExternalLink, Globe, Search, Sparkles } from "lucide-react";
import type { FullIdea, IdeaSummary, LocalSavedPlan, PlanTool } from "../../shared/types.ts";
import { checkDomainsApi, type DomainCheckItem } from "../lib/api.ts";

const TOOL_LABELS: Record<PlanTool, string> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
  lovable: "Lovable",
};

function toolHref(tool: PlanTool, prompt: string): string {
  if (tool === "chatgpt") return `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`;
  if (tool === "lovable") return `https://lovable.dev/?autosubmit=true#prompt=${encodeURIComponent(prompt)}`;
  return `https://claude.ai/new?q=${encodeURIComponent(prompt)}`;
}

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setOk(true);
          setTimeout(() => setOk(false), 1500);
        });
      }}
      className="inline-flex items-center gap-1.5 h-8 px-3 border border-zinc-950 bg-white text-[12.5px] font-medium hover:bg-[#FFE14D]"
    >
      {ok ? <Check className="size-3.5 text-[#00B862]" /> : <Copy className="size-3.5" />}
      {ok ? "Copied" : "Copy"}
    </button>
  );
}

// ─── 1. Read the idea ────────────────────────────────────────────────────────

export function IdeaReadView({
  idea,
  onNavigate,
}: {
  idea: FullIdea;
  onNavigate: (path: string) => void;
}) {
  const maxVal = Math.max(...idea.track.series, 1);

  return (
    <div className="py-4 sm:py-6 pb-16 max-w-[1120px] space-y-6 pf-in">
      <div className="border-[1.5px] border-zinc-950 bg-blueprint shadow-[6px_6px_0_0_#0A0A0A] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="kicker text-[12px] font-semibold px-2.5 py-1 bg-[#2340FF] text-white border border-zinc-950">
              Issue #{idea.issue}
            </span>
            {idea.chips.map((c) => (
              <span key={c} className="font-mono text-[12px] px-2.5 py-1 bg-white border border-zinc-950">
                {c}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2 bg-[#FFE14D] border-[1.5px] border-zinc-950 px-3 py-1 shadow-[3px_3px_0_0_#0A0A0A]">
            <span className="kicker text-[11px]">Plotted score</span>
            <span className="font-bold text-[20px] font-mono">{idea.score.toFixed(1)}/10</span>
          </div>
        </div>

        <h1 className="mt-4 font-semibold tracking-[-0.03em] leading-[1.06] text-[clamp(30px,3vw,48px)]">
          {idea.title}
        </h1>
        <p className="mt-3 text-[18px] text-zinc-700 leading-relaxed max-w-[68ch]">{idea.pitch}</p>

        {/* 4 Key Tiles */}
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {idea.tiles.map((t) => (
            <div key={t.label} className="bg-white border-[1.5px] border-zinc-950 p-4 shadow-[3px_3px_0_0_#0A0A0A]">
              <div className="kicker text-[11px] text-zinc-500">{t.label}</div>
              <div className="mt-1 font-bold text-[24px] tracking-[-0.03em]">{t.value}</div>
              <div className="text-[13px] text-zinc-500 mt-0.5">{t.sub}</div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate(`/ideas/${idea.slug}/research`)}
            className="inline-flex items-center gap-2 h-11 px-5 bg-[#2340FF] text-white font-semibold border-[1.5px] border-zinc-950 shadow-[3px_3px_0_0_#0A0A0A] hover:bg-zinc-950"
          >
            Next: Check it&apos;s real →
          </button>
          <button
            type="button"
            onClick={() => onNavigate(`/ideas/${idea.slug}/make`)}
            className="inline-flex items-center gap-2 h-11 px-5 bg-[#FFE14D] text-zinc-950 font-semibold border-[1.5px] border-zinc-950 shadow-[3px_3px_0_0_#0A0A0A] hover:bg-white"
          >
            <Sparkles className="size-4" /> Customize in Make a plan
          </button>
        </div>
      </div>

      {/* Verdict + Score Breakdown */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
          <div className="kicker text-[12px] font-semibold text-[#2340FF]">The verdict</div>
          <p className="mt-2 text-[15px] text-zinc-600">{idea.scoreNote}</p>
          <ul className="mt-4 space-y-2.5">
            {idea.verdict.map((v) => (
              <li key={v} className="flex gap-3 text-[15.5px] text-zinc-800">
                <span className="mt-[0.55em] size-2 shrink-0 bg-[#2340FF]" />
                <span>{v}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
          <div className="kicker text-[12px] font-semibold text-[#2340FF]">Scorecard</div>
          <div className="mt-3 space-y-3">
            {idea.scores.map((sc) => (
              <div key={sc.label}>
                <div className="flex items-center justify-between text-[14px]">
                  <span className="font-semibold">{sc.label}</span>
                  <span className="font-mono font-bold">{sc.score.toFixed(1)}</span>
                </div>
                <div className="mt-1 h-2.5 bg-zinc-100 border border-zinc-950">
                  <div className="h-full bg-[#2340FF]" style={{ width: `${Math.min(100, sc.score * 10)}%` }} />
                </div>
                <p className="text-[12.5px] text-zinc-500 mt-0.5">{sc.note}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Search Trend Bars */}
      <div className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="kicker text-[12px] font-semibold text-[#2340FF]">{idea.track.from}</div>
            <div className="font-semibold text-[18px] mt-0.5">&ldquo;{idea.track.kw}&rdquo;</div>
          </div>
          <span className="font-mono text-[12px] text-zinc-500">{idea.track.window}</span>
        </div>
        <div className="mt-5 h-32 flex items-end gap-2">
          {idea.track.series.map((v, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
              <div
                className="w-full border border-zinc-950 bg-[#2340FF] hover:bg-[#FFE14D] transition-colors"
                style={{ height: `${Math.max(10, (v / maxVal) * 100)}%` }}
                title={`Month ${i + 1}: ${v}`}
              />
            </div>
          ))}
        </div>
        <p className="mt-3 text-[14px] text-zinc-600">{idea.track.notes}</p>
      </div>
    </div>
  );
}

// ─── 2. Check it's real (Research) ───────────────────────────────────────────

export function IdeaResearchView({
  idea,
  onNavigatePlot,
}: {
  idea: FullIdea;
  onNavigatePlot: (domain: string) => void;
}) {
  return (
    <div className="py-4 sm:py-6 pb-16 max-w-[1120px] space-y-5 pf-in">
      <div className="border-[1.5px] border-zinc-950 bg-blueprint shadow-[5px_5px_0_0_#0A0A0A] p-6">
        <div className="kicker text-[12px] font-semibold text-[#2340FF]">Step 2 · Check it&apos;s real</div>
        <h1 className="mt-1 font-semibold text-[clamp(28px,2.8vw,42px)] tracking-[-0.03em]">
          Searches, rivals & real demand
        </h1>
        <p className="mt-2 text-[17px] text-zinc-700 max-w-[65ch]">{idea.research.demandSummary}</p>
      </div>

      {/* Searches */}
      <div className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
        <div className="kicker text-[12px] font-semibold text-[#2340FF] mb-3">Google searches people type</div>
        <div className="grid md:grid-cols-2 gap-3">
          {idea.research.searches.map((s) => (
            <a
              key={s.term}
              href={`https://www.google.com/search?q=${encodeURIComponent(s.term)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 border-[1.5px] border-zinc-950 p-3.5 hover:bg-[#FFE14D]/30"
            >
              <span className="inline-flex items-center gap-2 font-medium text-[15px]">
                <Search className="size-4 text-[#2340FF] shrink-0" />
                {s.term}
              </span>
              <span className="font-mono text-[12px] px-2 py-0.5 bg-zinc-100 border border-zinc-950 shrink-0">
                {s.volume}
              </span>
            </a>
          ))}
        </div>
      </div>

      {/* Rivals */}
      <div className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
        <div className="kicker text-[12px] font-semibold text-[#2340FF] mb-3">Existing rivals & their weakness</div>
        <div className="grid md:grid-cols-3 gap-3">
          {idea.research.rivals.map((r) => {
            const host = r.url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
            return (
              <div key={r.name} className="border-[1.5px] border-zinc-950 p-4 flex flex-col justify-between bg-zinc-50/60">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[16px]">{r.name}</span>
                    <span className="font-mono text-[12px] px-2 py-0.5 bg-[#FFE14D] border border-zinc-950">
                      {r.price}
                    </span>
                  </div>
                  <p className="mt-2 text-[14px] text-zinc-600">{r.weakness}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigatePlot(host)}
                  className="mt-4 w-full py-2 border border-zinc-950 bg-white text-[13px] font-semibold hover:bg-[#2340FF] hover:text-white transition-colors"
                >
                  Tear down {host} →
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Unfair Twist + User Quotes */}
      <div className="grid md:grid-cols-2 gap-5">
        <div className="border-[1.5px] border-zinc-950 bg-[#FFE14D] shadow-[4px_4px_0_0_#0A0A0A] p-5">
          <div className="kicker text-[12px] font-semibold text-zinc-950">Your winning twist</div>
          <p className="mt-2 text-[17px] font-semibold leading-snug">{idea.research.twist}</p>
        </div>

        <div className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5 space-y-3">
          <div className="kicker text-[12px] font-semibold text-[#2340FF]">People asking for it</div>
          {idea.research.stories.map((st, idx) => (
            <blockquote key={idx} className="border-l-2 border-[#2340FF] pl-3">
              <p className="text-[14.5px] text-zinc-800 italic">{st.quote}</p>
              <footer className="mt-1 font-mono text-[11.5px] text-zinc-500">— {st.source}</footer>
            </blockquote>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── 3. Build it (6-step Interactive Checklist) ──────────────────────────────

export function IdeaBuildView({
  idea,
  completedSteps,
  onToggleStep,
}: {
  idea: FullIdea;
  completedSteps: string[];
  onToggleStep: (stepId: string) => void;
}) {
  const doneCount = completedSteps.length;
  const total = idea.build.steps.length;

  return (
    <div className="py-4 sm:py-6 pb-16 max-w-[1120px] space-y-5 pf-in">
      <div className="border-[1.5px] border-zinc-950 bg-blueprint shadow-[5px_5px_0_0_#0A0A0A] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="kicker text-[12px] font-semibold text-[#2340FF]">Step 3 · Build it</div>
            <h1 className="mt-1 font-semibold text-[clamp(28px,2.8vw,42px)] tracking-[-0.03em]">
              6 steps to launch {idea.name}
            </h1>
          </div>
          <div className="px-4 py-2 bg-[#FFE14D] border-[1.5px] border-zinc-950 font-mono font-bold text-[15px] shadow-[3px_3px_0_0_#0A0A0A]">
            {doneCount} / {total} DONE
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-[14px]">
          <span className="px-3 py-1 bg-white border border-zinc-950">
            <strong>Offer:</strong> {idea.build.offer}
          </span>
          <span className="px-3 py-1 bg-white border border-zinc-950">
            <strong>Stack:</strong> {idea.build.stackNote}
          </span>
        </div>
      </div>

      <ol className="space-y-4">
        {idea.build.steps.map((step, idx) => {
          const checked = completedSteps.includes(step.id);
          return (
            <li
              key={step.id}
              className={`border-[1.5px] border-zinc-950 shadow-[4px_4px_0_0_#0A0A0A] transition-colors ${
                checked ? "bg-[#DDF8EA]/60" : "bg-white"
              }`}
            >
              <div className="flex items-center gap-3.5 px-5 py-4 border-b border-zinc-950/15">
                <button
                  type="button"
                  onClick={() => onToggleStep(step.id)}
                  className={`grid place-items-center size-9 shrink-0 border-[1.5px] border-zinc-950 font-mono text-[15px] font-bold transition-colors ${
                    checked ? "bg-[#00B862] text-white" : "bg-white text-zinc-950 hover:bg-[#FFE14D]"
                  }`}
                  aria-label={`Mark ${step.title} complete`}
                >
                  {checked ? "✓" : idx + 1}
                </button>
                <div className="flex-1 min-w-0">
                  <div className={`font-semibold text-[19px] leading-tight ${checked ? "line-through text-zinc-500" : ""}`}>
                    {step.title}
                  </div>
                  <div className="text-[14px] text-zinc-500 mt-0.5">{step.why}</div>
                </div>
                <span className="kicker text-[12px] font-semibold text-[#2340FF] shrink-0">{step.day}</span>
              </div>

              <div className="px-5 py-4">
                <ul className="space-y-1.5">
                  {step.todo.map((t) => (
                    <li key={t} className="flex gap-3 text-[15.5px] text-zinc-800">
                      <span className="mt-[0.55em] size-2 shrink-0 bg-zinc-950" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>

                {step.prompt && step.tool && (
                  <div className="mt-4 pt-3 border-t border-zinc-200/70">
                    <div className="bg-zinc-50 border border-zinc-200 p-3 font-mono text-[12.5px] text-zinc-700 mb-3">
                      {step.prompt}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={toolHref(step.tool, step.prompt)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center h-9 px-4 bg-zinc-950 text-white font-semibold text-[13.5px] hover:bg-[#2340FF]"
                      >
                        Open in {TOOL_LABELS[step.tool]} →
                      </a>
                      <CopyBtn text={step.prompt} />
                    </div>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ─── 4. Kits (Brand / Website / Numbers / Growth) ───────────────────────────

export function IdeaKitView({ idea, tab }: { idea: FullIdea; tab: string }) {
  const [domainChecks, setDomainChecks] = useState<DomainCheckItem[] | null>(null);
  const [checking, setChecking] = useState(false);

  // Interactive Numbers calculator state
  const [price, setPrice] = useState(idea.numbers.priceMonthly);
  const [users, setUsers] = useState(idea.numbers.targetUsers);
  const mrr = price * users;
  const profit = Math.max(0, mrr - idea.numbers.monthlyCosts);

  async function runDomainCheck() {
    setChecking(true);
    try {
      const res = await checkDomainsApi(idea.brand.names.map((n) => n.domain));
      setDomainChecks(res);
    } finally {
      setChecking(false);
    }
  }

  if (tab === "brand") {
    return (
      <div className="py-4 sm:py-6 pb-16 max-w-[1120px] space-y-5 pf-in">
        <div className="border-[1.5px] border-zinc-950 bg-blueprint shadow-[5px_5px_0_0_#0A0A0A] p-6">
          <div className="kicker text-[12px] font-semibold text-[#2340FF]">Brand kit</div>
          <h1 className="mt-1 font-semibold text-[34px] tracking-[-0.03em]">Name, colours & look</h1>
          <p className="mt-2 text-[16px] text-zinc-700">{idea.brand.look}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          <div className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="kicker text-[12px] font-semibold text-[#2340FF]">Name & domain ideas</div>
              <button
                type="button"
                onClick={runDomainCheck}
                disabled={checking}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-zinc-950 bg-[#FFE14D] font-mono text-[12px] font-semibold"
              >
                <Globe className="size-3.5" />
                {checking ? "Checking RDAP…" : "Live check"}
              </button>
            </div>
            <div className="space-y-3">
              {idea.brand.names.map((n) => {
                const status = domainChecks?.find((d) => d.domain === n.domain);
                return (
                  <div key={n.domain} className="border border-zinc-200 p-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-[16px]">
                        {n.name} <span className="font-mono text-[13px] text-[#2340FF] ml-1">{n.domain}</span>
                      </div>
                      <div className="text-[13px] text-zinc-500">{n.note}</div>
                    </div>
                    <a
                      href={status?.buyUrl || `https://www.namecheap.com/domains/registration/results/?domain=${encodeURIComponent(n.domain)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`font-mono text-[12px] px-2.5 py-1 border border-zinc-950 shrink-0 ${
                        status?.status === "available"
                          ? "bg-[#DDF8EA] text-[#005C30] font-semibold"
                          : status?.status === "taken"
                            ? "bg-zinc-100 text-zinc-500"
                            : "bg-white"
                      }`}
                    >
                      {status?.status === "available" ? "✓ Available" : status?.status === "taken" ? "Taken" : "Check →"}
                    </a>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5 space-y-4">
            <div className="kicker text-[12px] font-semibold text-[#2340FF]">Colour system</div>
            <div className="grid grid-cols-2 gap-3">
              {idea.brand.colours.map((c) => (
                <div key={c.hex} className="border-[1.5px] border-zinc-950 overflow-hidden">
                  <div className="h-14 border-b border-zinc-950" style={{ background: c.hex }} />
                  <div className="p-2.5 bg-white">
                    <div className="font-semibold text-[14px]">{c.name}</div>
                    <div className="font-mono text-[12px] text-zinc-500">{c.hex}</div>
                    <div className="text-[12px] text-zinc-600 mt-0.5">{c.role}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="kicker text-[12px] font-semibold text-[#2340FF]">Logo generation prompt</div>
            <CopyBtn text={idea.brand.logoPrompt} />
          </div>
          <p className="mt-2 font-mono text-[13px] bg-zinc-50 border border-zinc-200 p-3 text-zinc-700">
            {idea.brand.logoPrompt}
          </p>
        </div>
      </div>
    );
  }

  if (tab === "website") {
    return (
      <div className="py-4 sm:py-6 pb-16 max-w-[1120px] space-y-5 pf-in">
        <div className="border-[1.5px] border-zinc-950 bg-blueprint shadow-[5px_5px_0_0_#0A0A0A] p-6">
          <div className="kicker text-[12px] font-semibold text-[#2340FF]">Website kit · Landing page blueprint</div>
          <h1 className="mt-2 font-semibold text-[34px] tracking-[-0.03em] leading-tight">{idea.website.headline}</h1>
          <p className="mt-2 text-[17px] text-zinc-700 max-w-[62ch]">{idea.website.subheadline}</p>
          <div className="mt-4 inline-flex items-center px-5 h-11 bg-[#2340FF] text-white font-semibold border-[1.5px] border-zinc-950 shadow-[3px_3px_0_0_#0A0A0A]">
            {idea.website.cta}
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {idea.website.sections.map((s) => (
            <div key={s.title} className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
              <div className="font-semibold text-[18px]">{s.title}</div>
              <p className="mt-2 text-[15px] text-zinc-600">{s.copy}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === "numbers") {
    return (
      <div className="py-4 sm:py-6 pb-16 max-w-[1120px] space-y-5 pf-in">
        <div className="border-[1.5px] border-zinc-950 bg-[#DDF8EA] shadow-[5px_5px_0_0_#0A0A0A] p-6">
          <div className="kicker text-[12px] font-semibold text-[#007A41]">Interactive revenue calculator</div>
          <h1 className="mt-1 font-semibold text-[34px] tracking-[-0.03em]">What {idea.name} makes</h1>
          <div className="mt-5 grid sm:grid-cols-3 gap-4">
            <div className="bg-white border-[1.5px] border-zinc-950 p-4">
              <div className="kicker text-[11px] text-zinc-500">Monthly revenue</div>
              <div className="mt-1 font-bold text-[34px] font-mono text-[#007A41]">${mrr.toLocaleString()}</div>
            </div>
            <div className="bg-white border-[1.5px] border-zinc-950 p-4">
              <div className="kicker text-[11px] text-zinc-500">Monthly profit</div>
              <div className="mt-1 font-bold text-[34px] font-mono">${profit.toLocaleString()}</div>
            </div>
            <div className="bg-white border-[1.5px] border-zinc-950 p-4">
              <div className="kicker text-[11px] text-zinc-500">Annualized</div>
              <div className="mt-1 font-bold text-[34px] font-mono">${(mrr * 12).toLocaleString()}</div>
            </div>
          </div>

          <div className="mt-6 grid sm:grid-cols-2 gap-6 bg-white border-[1.5px] border-zinc-950 p-5">
            <label className="block">
              <div className="flex justify-between text-[14px] font-semibold">
                <span>Price per customer</span>
                <span className="font-mono text-[#2340FF]">${price}</span>
              </div>
              <input
                type="range"
                min={5}
                max={99}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full mt-2 accent-[#2340FF]"
              />
            </label>
            <label className="block">
              <div className="flex justify-between text-[14px] font-semibold">
                <span>Paid customers / month</span>
                <span className="font-mono text-[#2340FF]">{users}</span>
              </div>
              <input
                type="range"
                min={10}
                max={2000}
                step={10}
                value={users}
                onChange={(e) => setUsers(Number(e.target.value))}
                className="w-full mt-2 accent-[#2340FF]"
              />
            </label>
          </div>
          <p className="mt-4 text-[14.5px] text-zinc-700">{idea.numbers.unitEconomicsNote}</p>
        </div>
      </div>
    );
  }

  // Growth / SEO
  return (
    <div className="py-4 sm:py-6 pb-16 max-w-[1120px] space-y-5 pf-in">
      <div className="border-[1.5px] border-zinc-950 bg-blueprint shadow-[5px_5px_0_0_#0A0A0A] p-6">
        <div className="kicker text-[12px] font-semibold text-[#2340FF]">Growth & Google SEO</div>
        <h1 className="mt-1 font-semibold text-[34px] tracking-[-0.03em]">Your first 100 users</h1>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {idea.growth.first100Plan.map((step) => (
          <div key={step.day} className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
            <div className="kicker text-[12px] font-semibold text-[#2340FF]">{step.day}</div>
            <p className="mt-2 font-medium text-[15.5px]">{step.action}</p>
            <div className="mt-3 inline-block px-2.5 py-0.5 bg-[#FFE14D] border border-zinc-950 font-mono text-[12px] font-semibold">
              {step.target}
            </div>
          </div>
        ))}
      </div>

      <div className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
        <div className="kicker text-[12px] font-semibold text-[#2340FF] mb-3">SEO wedges to rank fast</div>
        <div className="space-y-3">
          {idea.growth.seoKeywords.map((k) => (
            <div key={k.keyword} className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-2.5 last:border-b-0">
              <span className="font-mono font-semibold text-[15px]">{k.keyword}</span>
              <span className="text-[14px] text-zinc-600">{k.angle}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── 5. Marketing Channels ───────────────────────────────────────────────────

export function IdeaMarketView({ idea, channel }: { idea: FullIdea; channel: string }) {
  if (channel === "tiktok" || channel === "instagram" || channel === "youtube") {
    const data = idea.market[channel];
    const searchBase =
      channel === "tiktok"
        ? "https://www.tiktok.com/search?q="
        : channel === "instagram"
          ? "https://www.instagram.com/explore/search/keyword/?q="
          : "https://www.youtube.com/results?search_query=";

    return (
      <div className="py-4 sm:py-6 pb-16 max-w-[1120px] space-y-5 pf-in">
        <div className="border-[1.5px] border-zinc-950 bg-blueprint shadow-[5px_5px_0_0_#0A0A0A] p-6">
          <div className="kicker text-[12px] font-semibold text-[#2340FF]">Get customers · {channel}</div>
          <h1 className="mt-1 font-semibold text-[34px] tracking-[-0.03em] capitalize">{channel} playbook</h1>
          <p className="mt-2 text-[16px] text-zinc-700">{data.format}</p>
        </div>

        <div className="space-y-3">
          {data.hooks.map((hook, idx) => (
            <div key={idx} className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-4 flex items-center justify-between gap-4">
              <div>
                <span className="kicker text-[11px] text-[#2340FF]">Hook #{idx + 1}</span>
                <p className="mt-1 font-semibold text-[17px]">{hook}</p>
              </div>
              <CopyBtn text={hook} />
            </div>
          ))}
        </div>

        <div className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
          <div className="kicker text-[12px] font-semibold text-[#2340FF] mb-3">Research winning clips</div>
          <div className="flex flex-wrap gap-2">
            {data.searchTerms.map((term) => (
              <a
                key={term}
                href={`${searchBase}${encodeURIComponent(term)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-950 bg-zinc-50 hover:bg-[#FFE14D] text-[14px] font-medium"
              >
                {term} <ExternalLink className="size-3.5" />
              </a>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (channel === "reddit") {
    return (
      <div className="py-4 sm:py-6 pb-16 max-w-[1120px] space-y-5 pf-in">
        <div className="border-[1.5px] border-zinc-950 bg-blueprint shadow-[5px_5px_0_0_#0A0A0A] p-6">
          <div className="kicker text-[12px] font-semibold text-[#2340FF]">Get customers · Reddit</div>
          <h1 className="mt-1 font-semibold text-[34px] tracking-[-0.03em]">Subreddits & launch posts</h1>
          <div className="mt-3 flex flex-wrap gap-2">
            {idea.market.reddit.subreddits.map((sub) => (
              <a
                key={sub}
                href={`https://www.reddit.com/${sub}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1 bg-[#FFE14D] border border-zinc-950 font-mono text-[13px] font-semibold"
              >
                {sub} ↗
              </a>
            ))}
          </div>
        </div>

        {idea.market.reddit.posts.map((p, idx) => (
          <div key={idx} className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="font-semibold text-[18px]">{p.title}</div>
              <CopyBtn text={`${p.title}\n\n${p.body}`} />
            </div>
            <p className="text-[15px] text-zinc-700 leading-relaxed">{p.body}</p>
          </div>
        ))}
      </div>
    );
  }

  if (channel === "x") {
    return (
      <div className="py-4 sm:py-6 pb-16 max-w-[1120px] space-y-5 pf-in">
        <div className="border-[1.5px] border-zinc-950 bg-blueprint shadow-[5px_5px_0_0_#0A0A0A] p-6">
          <div className="kicker text-[12px] font-semibold text-[#2340FF]">Get customers · X / Twitter</div>
          <h1 className="mt-1 font-semibold text-[34px] tracking-[-0.03em]">Launch posts & reply strategy</h1>
          <p className="mt-2 text-[15.5px] text-zinc-700">{idea.market.x.replyAngle}</p>
        </div>

        {idea.market.x.tweets.map((t, idx) => (
          <div key={idx} className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5">
            <div className="flex justify-between items-start gap-4">
              <p className="whitespace-pre-line text-[16px] text-zinc-800">{t}</p>
              <CopyBtn text={t} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (channel === "facebook") {
    return (
      <div className="py-4 sm:py-6 pb-16 max-w-[1120px] space-y-5 pf-in">
        <div className="border-[1.5px] border-zinc-950 bg-blueprint shadow-[5px_5px_0_0_#0A0A0A] p-6">
          <div className="kicker text-[12px] font-semibold text-[#2340FF]">Get customers · Facebook Groups</div>
          <h1 className="mt-1 font-semibold text-[34px] tracking-[-0.03em]">Target groups & post templates</h1>
          <div className="mt-3 flex flex-wrap gap-2">
            {idea.market.facebook.groups.map((g) => (
              <span key={g} className="px-3 py-1 bg-white border border-zinc-950 text-[13.5px] font-medium">
                {g}
              </span>
            ))}
          </div>
        </div>
        {idea.market.facebook.posts.map((p, i) => (
          <div key={i} className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-5 flex justify-between gap-4">
            <p className="text-[15.5px] text-zinc-800">{p}</p>
            <CopyBtn text={p} />
          </div>
        ))}
      </div>
    );
  }

  // UGC creators
  return (
    <div className="py-4 sm:py-6 pb-16 max-w-[1120px] space-y-5 pf-in">
      <div className="border-[1.5px] border-zinc-950 bg-[#FFE1EE] shadow-[5px_5px_0_0_#0A0A0A] p-6">
        <div className="kicker text-[12px] font-semibold text-[#C21762]">Get customers · UGC Creators</div>
        <h1 className="mt-1 font-semibold text-[34px] tracking-[-0.03em]">Creator brief & budget</h1>
        <p className="mt-3 text-[16px] text-zinc-800">{idea.market.ugc.brief}</p>
        <div className="mt-4 p-3 bg-white border border-zinc-950 text-[14px]">
          <strong>Budget tip:</strong> {idea.market.ugc.budgetTip}
        </div>
      </div>
    </div>
  );
}

// ─── 6. Saved Items View ─────────────────────────────────────────────────────

export function SavedItemsView({
  ideas,
  savedSlugs,
  localPlans,
  onNavigate,
  onNavigatePlot,
}: {
  ideas: IdeaSummary[];
  savedSlugs: string[];
  localPlans: LocalSavedPlan[];
  onNavigate: (path: string) => void;
  onNavigatePlot: (domain: string) => void;
}) {
  const savedIdeas = ideas.filter((i) => savedSlugs.includes(i.slug));

  return (
    <div className="py-4 sm:py-6 pb-16 max-w-[1120px] space-y-6 pf-in">
      <div className="border-[1.5px] border-zinc-950 bg-blueprint shadow-[5px_5px_0_0_#0A0A0A] p-6">
        <div className="kicker text-[12px] font-semibold text-[#2340FF]">Your vault</div>
        <h1 className="mt-1 font-semibold text-[34px] tracking-[-0.03em]">Saved ideas & plans</h1>
      </div>

      <div>
        <div className="kicker text-[12px] text-zinc-500 mb-3">Bookmarked ideas ({savedIdeas.length})</div>
        {savedIdeas.length === 0 ? (
          <div className="border-[1.5px] border-zinc-950 bg-white p-5 text-zinc-500">
            Click &ldquo;Save&rdquo; in the top right of any idea to bookmark it here.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedIdeas.map((idea) => (
              <button
                key={idea.slug}
                type="button"
                onClick={() => onNavigate(`/ideas/${idea.slug}`)}
                className="text-left border-[1.5px] border-zinc-950 bg-white shadow-[3px_3px_0_0_#0A0A0A] p-4 hover:bg-[#FFE14D]/25"
              >
                <div className="font-mono text-[11px] text-[#2340FF]">#{idea.issue}</div>
                <div className="font-semibold text-[16px] mt-1">{idea.name}</div>
                <p className="text-[13.5px] text-zinc-600 line-clamp-2 mt-1">{idea.title}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="kicker text-[12px] text-zinc-500 mb-3">Your generated plans & teardowns ({localPlans.length})</div>
        {localPlans.length === 0 ? (
          <div className="border-[1.5px] border-zinc-950 bg-white p-5 text-zinc-500">
            No custom plans yet. Head to &ldquo;Plot your own&rdquo; to generate one!
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {localPlans.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  p.kind === "link"
                    ? onNavigatePlot(p.text)
                    : onNavigate(`/ideas/saved-video-trip-planner/make`)
                }
                className="text-left border-[1.5px] border-zinc-950 bg-white shadow-[3px_3px_0_0_#0A0A0A] p-4 hover:bg-[#FFE14D]/25"
              >
                <div className="font-mono text-[11px] uppercase text-[#2340FF]">
                  {p.kind === "link" ? "Site breakdown" : "Custom plan"}
                </div>
                <div className="font-semibold text-[16px] mt-1 truncate">{p.title}</div>
                <div className="text-[13px] text-zinc-500 truncate mt-0.5">{p.text}</div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
