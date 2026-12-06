import React, { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink, RefreshCw, Search, Sparkles } from "lucide-react";
import type { SiteBreakdown } from "../../shared/types.ts";
import { streamPlotSite } from "../lib/api.ts";
import {
  DomainAvatar,
  DonutChart,
  formatShortMoney,
  HorizontalBars,
  TelemetryBadge,
} from "./Primitives.tsx";

type PlotTab = "money" | "ads" | "ugc" | "search" | "copy";

const TABS: Array<{ id: PlotTab; label: string; accent: string }> = [
  { id: "money", label: "Money", accent: "#00B862" },
  { id: "ads", label: "Ads", accent: "#2340FF" },
  { id: "ugc", label: "Market", accent: "#FF3D8B" },
  { id: "search", label: "Search", accent: "#0A0A0A" },
  { id: "copy", label: "Copy it", accent: "#FFE14D" },
];

const STAGES = (domain: string) => [
  `Reading ${domain}`,
  "Searching what's written about it",
  "Writing the breakdown",
];

function parseNumericPrice(priceStr: string): number {
  const m = priceStr.match(/[\d,.]+/);
  if (!m) return 0;
  const n = Number(m[0].replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function Card({
  title,
  raised = false,
  children,
}: {
  title: string;
  raised?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`bg-white border-[1.5px] border-zinc-950 p-5 ${
        raised ? "shadow-[4px_4px_0_0_#0A0A0A]" : ""
      }`}
    >
      <div className="kicker text-[11.5px] font-semibold text-zinc-500 mb-3">{title}</div>
      {children}
    </div>
  );
}

export function PlotView({
  domain,
  onBack,
  onNavigatePlot,
  onBuildAngle,
  onOpenSettings,
}: {
  domain: string;
  onBack: () => void;
  onNavigatePlot: (nextDomain: string) => void;
  onBuildAngle: (prompt: string) => void;
  onOpenSettings: () => void;
}) {
  const [tab, setTab] = useState<PlotTab>("money");
  const [data, setData] = useState<SiteBreakdown | null>(null);
  const [loading, setLoading] = useState(true);
  const [stageIdx, setStageIdx] = useState(0);
  const [error, setError] = useState("");
  const [domainInput, setDomainInput] = useState(domain);

  async function runBreakdown(target: string, fresh = false) {
    setLoading(true);
    setError("");
    setStageIdx(0);
    setData(null);
    try {
      const res = await streamPlotSite(target, {
        fresh,
        onStage: (s) => setStageIdx((prev) => Math.max(prev, s)),
      });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to break down site.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setDomainInput(domain);
    setTab("money");
    void runBreakdown(domain, false);
  }, [domain]);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setStageIdx((p) => (p < 2 ? p + 1 : p)), 3500);
    return () => clearInterval(t);
  }, [loading]);

  const stages = STAGES(domain);

  return (
    <div className="py-4 sm:py-6 pb-16 max-w-[1160px] pf-in">
      {/* Plotted URL bar header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-[14px] font-medium text-zinc-600 hover:text-zinc-950"
        >
          <ArrowLeft className="size-4" />
          Back to Make a plan
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = domainInput.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").split("/")[0];
            if (clean && clean.includes(".")) onNavigatePlot(clean);
          }}
          className="flex items-center border-[1.5px] border-zinc-950 bg-white shadow-[3px_3px_0_0_#0A0A0A]"
        >
          <span className="px-2.5 font-mono text-[13px] text-zinc-400 border-r border-zinc-200 select-none">
            plotted/
          </span>
          <input
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            className="px-2.5 py-1.5 text-[14px] font-mono w-44 sm:w-56 focus:outline-none"
            placeholder="notion.so"
          />
          <button
            type="submit"
            className="px-3 py-1.5 bg-[#2340FF] text-white text-[13px] font-semibold hover:bg-[#1933D8]"
          >
            Go →
          </button>
        </form>
      </div>

      {loading ? (
        <div className="border-[1.5px] border-zinc-950 bg-blueprint-blue shadow-[6px_6px_0_0_#0A0A0A] p-6 sm:p-8">
          <div className="flex items-center gap-4 bg-white border-[1.5px] border-zinc-950 shadow-[5px_5px_0_0_#0A0A0A] p-4">
            <DomainAvatar domain={domain} className="size-12 text-[20px]" />
            <div className="flex-1 min-w-0">
              <div className="kicker text-[11px] text-zinc-500">Business breakdown</div>
              <div className="font-semibold text-[22px] truncate">How {domain} makes money</div>
            </div>
            <span className="kicker text-[12px] text-[#2340FF] font-semibold flex items-center gap-2">
              <span className="size-2.5 bg-[#2340FF] animate-pulse" />
              Analyzing
            </span>
          </div>

          <ol className="mt-6 max-w-[680px] space-y-2.5">
            {stages.map((label, idx) => {
              const state = idx < stageIdx ? "done" : idx === stageIdx ? "now" : "next";
              return (
                <li
                  key={label}
                  className={`flex items-center gap-4 border-[1.5px] px-4 py-3 ${
                    state === "next" ? "border-white/35 text-white/60" : "bg-white border-zinc-950 text-zinc-950"
                  } ${state === "now" ? "shadow-[4px_4px_0_0_#FFE14D]" : ""}`}
                >
                  <span
                    className={`grid place-items-center size-8 font-mono text-[14px] font-semibold ${
                      state === "done"
                        ? "bg-[#2340FF] text-white"
                        : state === "now"
                          ? "bg-[#FFE14D] border-[1.5px] border-zinc-950"
                          : "border-[1.5px] border-white/40"
                    }`}
                  >
                    {state === "done" ? "✓" : idx + 1}
                  </span>
                  <span className="font-semibold text-[16px]">{label}</span>
                  {state === "now" && <span className="ml-auto text-[14px] text-zinc-500">live via treg…</span>}
                </li>
              );
            })}
          </ol>
        </div>
      ) : error || !data ? (
        <div className="border-[1.5px] border-zinc-950 bg-white shadow-[4px_4px_0_0_#0A0A0A] p-6">
          <div className="font-semibold text-[18px] text-red-600">{error || "Could not load breakdown."}</div>
          <button
            type="button"
            onClick={() => runBreakdown(domain, true)}
            className="mt-4 px-4 py-2 border-[1.5px] border-zinc-950 bg-[#FFE14D] font-semibold text-[14px]"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {/* Hero Header */}
          <div className="border-[1.5px] border-zinc-950 bg-blueprint shadow-[5px_5px_0_0_#0A0A0A] p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <DomainAvatar domain={data.domain} className="size-14 text-[24px] shadow-[3px_3px_0_0_#0A0A0A]" />
                <div>
                  <div className="kicker text-[12px] font-semibold text-[#2340FF]">
                    Business breakdown · {data.category}
                  </div>
                  <h1 className="mt-1 font-semibold tracking-[-0.03em] leading-[1.05] text-[clamp(28px,3vw,46px)]">
                    How {data.brand} makes money
                  </h1>
                  <p className="mt-1.5 text-[16px] text-zinc-600 max-w-[60ch]">{data.tagline}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`https://${data.domain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3 border-[1.5px] border-zinc-950 bg-white text-[13px] font-medium hover:bg-zinc-50"
                >
                  {data.domain} <ExternalLink className="size-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => runBreakdown(data.domain, true)}
                  className="inline-flex items-center gap-1.5 h-9 px-3 border-[1.5px] border-zinc-950 bg-white text-[13px] font-medium hover:bg-[#FFE14D]"
                  title="Force fresh live scrape"
                >
                  <RefreshCw className="size-3.5" /> Refresh
                </button>
              </div>
            </div>

            <TelemetryBadge meta={data.meta} onOpenSettings={onOpenSettings} />

            {/* 5-Tab Bar */}
            <div className="mt-6 flex flex-wrap gap-2">
              {TABS.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`px-4 h-10 border-[1.5px] border-zinc-950 font-semibold text-[15px] transition-all ${
                      active
                        ? "shadow-[3px_3px_0_0_#0A0A0A] -translate-y-0.5"
                        : "bg-white text-zinc-700 hover:bg-zinc-50"
                    }`}
                    style={
                      active
                        ? {
                            background: t.accent,
                            color: t.id === "copy" ? "#0A0A0A" : "#FFFFFF",
                          }
                        : undefined
                    }
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Content */}
          <div className="mt-6">
            {tab === "money" && (
              <div className="grid lg:grid-cols-2 gap-5">
                {/* Left: How they do it */}
                <div className="border-[1.5px] border-zinc-950 bg-[#DDF8EA] shadow-[5px_5px_0_0_#0A0A0A] p-5 space-y-4">
                  <div>
                    <div className="kicker text-[12px] font-semibold text-[#007A41]">How {data.brand} makes it</div>
                    <p className="mt-1 text-[17px] text-zinc-800 leading-snug font-medium">{data.money.summary}</p>
                  </div>

                  {data.money.split && data.money.split.revenue > 0 && (
                    <Card title="Estimated revenue vs profit, a month">
                      <div className="flex flex-wrap items-center gap-6">
                        <DonutChart
                          parts={[
                            { v: data.money.split.profit, c: "#00B862" },
                            { v: Math.max(0, data.money.split.revenue - data.money.split.profit), c: "#FFFFFF" },
                          ]}
                          center={`${Math.round((data.money.split.profit / data.money.split.revenue) * 100)}%`}
                          sub="profit"
                        />
                        <div className="space-y-2 text-[16px]">
                          <div className="flex items-center gap-2">
                            <span className="size-3.5 bg-[#00B862] border border-zinc-950" />
                            <span className="font-semibold">{formatShortMoney(data.money.split.profit)} profit</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="size-3.5 bg-white border border-zinc-950" />
                            <span>{formatShortMoney(Math.max(0, data.money.split.revenue - data.money.split.profit))} costs</span>
                          </div>
                        </div>
                      </div>
                    </Card>
                  )}

                  {data.money.prices.length > 0 && (
                    <Card title="What it charges">
                      <HorizontalBars
                        color="#00B862"
                        rows={data.money.prices.slice(0, 5).map((p) => ({
                          label: p.label,
                          v: Math.max(1, parseNumericPrice(p.price)),
                          text: p.price,
                        }))}
                      />
                    </Card>
                  )}

                  <Card title="How it makes money">
                    <div className="space-y-3">
                      {data.money.streams.map((st, idx) => (
                        <div key={idx} className="border-b border-zinc-100 last:border-b-0 pb-2.5 last:pb-0">
                          <div className="font-semibold text-[15px]">{st.title}</div>
                          <p className="text-[14px] text-zinc-600 mt-0.5">{st.detail}</p>
                        </div>
                      ))}
                      {data.money.trick && (
                        <div className="p-3 bg-[#FFE14D]/40 border border-zinc-950">
                          <div className="font-semibold text-[15px]">The trick: {data.money.trick.title}</div>
                          <p className="text-[14px] text-zinc-700 mt-0.5">{data.money.trick.detail}</p>
                        </div>
                      )}
                    </div>
                  </Card>
                </div>

                {/* Right: How you beat it */}
                <div className="border-[1.5px] border-zinc-950 bg-white shadow-[5px_5px_0_0_#0A0A0A] p-5 space-y-4">
                  <div>
                    <div className="kicker text-[12px] font-semibold text-[#007A41]">How you beat it</div>
                    <h2 className="mt-1 font-semibold text-[24px] tracking-[-0.02em] leading-tight">
                      {data.money.better?.headline}
                    </h2>
                  </div>

                  {data.money.better?.compare && (
                    <Card title={data.money.better.compare.title} raised>
                      <HorizontalBars
                        color="#00B862"
                        rows={[
                          {
                            label: data.brand,
                            v: data.money.better.compare.them,
                            text: data.money.better.compare.themText,
                            c: "#0A0A0A",
                          },
                          {
                            label: "You",
                            v: data.money.better.compare.you,
                            text: data.money.better.compare.youText,
                            c: "#00B862",
                          },
                        ]}
                      />
                      {data.money.better.compare.note && (
                        <p className="mt-3 text-[14px] text-zinc-600">{data.money.better.compare.note}</p>
                      )}
                    </Card>
                  )}

                  {data.money.better?.moves && (
                    <Card title={`Your ${data.money.better.moves.length} money moves`} raised>
                      <ol className="space-y-3">
                        {data.money.better.moves.map((m, i) => (
                          <li key={i} className="flex gap-3">
                            <span className="grid place-items-center size-7 shrink-0 bg-[#00B862] text-white font-mono text-[13px] font-bold border border-zinc-950">
                              {i + 1}
                            </span>
                            <div>
                              <div className="font-semibold text-[15px]">{m.title}</div>
                              <p className="text-[14px] text-zinc-600">{m.detail}</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </Card>
                  )}
                </div>
              </div>
            )}

            {tab === "ads" && (
              <div className="grid lg:grid-cols-2 gap-5">
                <div className="border-[1.5px] border-zinc-950 bg-[#E3E8FF] shadow-[5px_5px_0_0_#0A0A0A] p-5 space-y-4">
                  <div>
                    <div className="kicker text-[12px] font-semibold text-[#1427B8]">Paid acquisition</div>
                    <p className="mt-1 text-[17px] text-zinc-800 leading-snug font-medium">{data.ads.summary}</p>
                  </div>

                  {data.ads.share && (
                    <Card title="Where its visits come from">
                      <div className="flex flex-wrap items-center gap-6">
                        <DonutChart
                          parts={[
                            { v: data.ads.share.pct, c: "#2340FF" },
                            { v: Math.max(0, 100 - data.ads.share.pct), c: "#FFFFFF" },
                          ]}
                          center={`~${data.ads.share.pct}%`}
                          sub="of visits"
                        />
                        <div className="space-y-2 text-[15px]">
                          <div className="flex items-center gap-2">
                            <span className="size-3.5 bg-[#2340FF] border border-zinc-950" />
                            <span className="font-semibold">{data.ads.share.label}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="size-3.5 bg-white border border-zinc-950" />
                            <span>Everything else</span>
                          </div>
                        </div>
                      </div>
                    </Card>
                  )}

                  <Card title="Paid ad channels">
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {data.ads.channels.map((ch) => (
                        <div
                          key={ch.name}
                          className={`border-[1.5px] border-zinc-950 p-3 ${
                            ch.on === "yes" ? "bg-[#2340FF] text-white" : "bg-white text-zinc-950"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[15px]">{ch.name}</span>
                            <span
                              className={`grid place-items-center size-6 border border-zinc-950 font-bold text-[13px] ${
                                ch.on === "yes"
                                  ? "bg-white text-zinc-950"
                                  : ch.on === "some"
                                    ? "bg-[#FFE14D] text-zinc-950"
                                    : "bg-zinc-100 text-zinc-400"
                              }`}
                            >
                              {ch.on === "yes" ? "✓" : ch.on === "some" ? "~" : "✕"}
                            </span>
                          </div>
                          <p className={`mt-1 text-[13px] ${ch.on === "yes" ? "text-white/85" : "text-zinc-500"}`}>
                            {ch.note}
                          </p>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card title="Live ad & tracking pixels spotted on HTML">
                    {data.ads.signals.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {data.ads.signals.map((sig) => (
                          <span
                            key={sig}
                            className="border-[1.5px] border-zinc-950 bg-[#E3E8FF] font-semibold px-2.5 py-1 text-[13px]"
                          >
                            ✓ {sig}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[14px] text-zinc-500">
                        No client pixels in raw initial HTML (many modern apps inject them after hydration).
                      </p>
                    )}
                  </Card>

                  <Card title="Inspect their live ads, one click">
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=${encodeURIComponent(data.brand)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 border-[1.5px] border-zinc-950 bg-white font-semibold text-[13.5px] hover:bg-[#FFE14D]"
                      >
                        Meta Ad Library →
                      </a>
                      <a
                        href={`https://adstransparency.google.com/?region=US&domain=${encodeURIComponent(data.domain)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 border-[1.5px] border-zinc-950 bg-white font-semibold text-[13.5px] hover:bg-[#FFE14D]"
                      >
                        Google Ads Transparency →
                      </a>
                      <a
                        href={`https://library.tiktok.com/ads?region=US&adv_name=${encodeURIComponent(data.brand)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 border-[1.5px] border-zinc-950 bg-white font-semibold text-[13.5px] hover:bg-[#FFE14D]"
                      >
                        TikTok Ad Library →
                      </a>
                    </div>
                  </Card>
                </div>

                <div className="border-[1.5px] border-zinc-950 bg-white shadow-[5px_5px_0_0_#0A0A0A] p-5 space-y-4">
                  <div>
                    <div className="kicker text-[12px] font-semibold text-[#2340FF]">Your counter-ad strategy</div>
                    <h2 className="mt-1 font-semibold text-[24px] tracking-[-0.02em] leading-tight">
                      {data.ads.better?.headline}
                    </h2>
                  </div>

                  {data.ads.items.length > 0 && (
                    <Card title="What we found about their ads">
                      <div className="space-y-3">
                        {data.ads.items.map((it, idx) => (
                          <div key={idx} className="border-b border-zinc-100 last:border-b-0 pb-2.5 last:pb-0">
                            <div className="font-semibold text-[15px]">{it.title}</div>
                            <p className="text-[14px] text-zinc-600 mt-0.5">{it.detail}</p>
                          </div>
                        ))}
                      </div>
                    </Card>
                  )}

                  {data.ads.better?.moves && (
                    <Card title="Your winning ad moves" raised>
                      <ol className="space-y-3">
                        {data.ads.better.moves.map((m, i) => (
                          <li key={i} className="flex gap-3">
                            <span className="grid place-items-center size-7 shrink-0 bg-[#2340FF] text-white font-mono text-[13px] font-bold border border-zinc-950">
                              {i + 1}
                            </span>
                            <div>
                              <div className="font-semibold text-[15px]">{m.title}</div>
                              <p className="text-[14px] text-zinc-600">{m.detail}</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </Card>
                  )}
                </div>
              </div>
            )}

            {tab === "ugc" && (
              <div className="grid lg:grid-cols-2 gap-5">
                <div className="border-[1.5px] border-zinc-950 bg-[#FFE1EE] shadow-[5px_5px_0_0_#0A0A0A] p-5 space-y-4">
                  <div>
                    <div className="kicker text-[12px] font-semibold text-[#C21762]">UGC & viral social</div>
                    <p className="mt-1 text-[17px] text-zinc-800 leading-snug font-medium">{data.ugc.summary}</p>
                  </div>

                  {data.ugc.formats.length > 0 && (
                    <Card title="The videos that sell it">
                      <div className="grid grid-cols-3 gap-2.5">
                        {data.ugc.formats.slice(0, 3).map((fmt, idx) => {
                          const bg = ["#FF3D8B", "#0A0A0A", "#2340FF"][idx % 3];
                          return (
                            <div
                              key={fmt.name + idx}
                              className="aspect-[9/14] border-[1.5px] border-zinc-950 p-3 text-white flex flex-col justify-between"
                              style={{ background: bg }}
                            >
                              <span className="font-semibold text-[14px] leading-tight">{fmt.name}</span>
                              <div>
                                {fmt.stat && (
                                  <div className="text-[20px] font-extrabold tracking-[-0.03em] leading-none">
                                    {fmt.stat.split(" ")[0]}
                                  </div>
                                )}
                                <p className="mt-1 text-[12px] text-white/85 leading-snug line-clamp-4">
                                  {fmt.detail}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </Card>
                  )}

                  {data.ugc.wins.length > 0 && (
                    <Card title="What wins organically">
                      <HorizontalBars
                        color="#FF3D8B"
                        rows={data.ugc.wins.map((w) => ({ label: w.label, v: w.n, text: w.text }))}
                      />
                    </Card>
                  )}
                </div>

                <div className="border-[1.5px] border-zinc-950 bg-white shadow-[5px_5px_0_0_#0A0A0A] p-5 space-y-4">
                  <div>
                    <div className="kicker text-[12px] font-semibold text-[#C21762]">Your creator playbook</div>
                    <h2 className="mt-1 font-semibold text-[24px] tracking-[-0.02em] leading-tight">
                      {data.ugc.better?.headline}
                    </h2>
                  </div>

                  {data.ugc.better?.moves && (
                    <Card title="Moves to steal organic attention" raised>
                      <ol className="space-y-3">
                        {data.ugc.better.moves.map((m, i) => (
                          <li key={i} className="flex gap-3">
                            <span className="grid place-items-center size-7 shrink-0 bg-[#FF3D8B] text-white font-mono text-[13px] font-bold border border-zinc-950">
                              {i + 1}
                            </span>
                            <div>
                              <div className="font-semibold text-[15px]">{m.title}</div>
                              <p className="text-[14px] text-zinc-600">{m.detail}</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </Card>
                  )}
                </div>
              </div>
            )}

            {tab === "search" && (
              <div className="border-[1.5px] border-zinc-950 bg-white shadow-[5px_5px_0_0_#0A0A0A] p-6 space-y-5">
                <div>
                  <div className="kicker text-[12px] font-semibold text-[#2340FF]">Live Google demand</div>
                  <p className="mt-1 text-[17px] text-zinc-700">{data.search.summary}</p>
                </div>

                <div className="grid md:grid-cols-2 gap-3">
                  {data.search.queries.map((q, idx) => (
                    <a
                      key={q.term + idx}
                      href={`https://www.google.com/search?q=${encodeURIComponent(q.term)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block border-[1.5px] border-zinc-950 p-4 hover:bg-[#FFE14D]/25 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 font-semibold text-[16px]">
                          <Search className="size-4 text-[#2340FF]" />
                          {q.term}
                        </span>
                        <span className="font-mono text-[11px] uppercase px-2 py-0.5 bg-zinc-100 border border-zinc-950">
                          {q.intent}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[14px] text-zinc-600">{q.angle}</p>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {tab === "copy" && (
              <div className="space-y-4">
                <div className="border-[1.5px] border-zinc-950 bg-[#FFE14D] shadow-[5px_5px_0_0_#0A0A0A] p-5">
                  <div className="kicker text-[12px] font-semibold text-zinc-950">3 ways to beat {data.brand}</div>
                  <h2 className="mt-1 font-semibold text-[26px] tracking-[-0.02em]">
                    Pick an angle and generate your 7-day build plan
                  </h2>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  {data.angles.map((angle, idx) => (
                    <div
                      key={angle.name + idx}
                      className="flex flex-col justify-between border-[1.5px] border-zinc-950 bg-white p-5 shadow-[5px_5px_0_0_#0A0A0A]"
                    >
                      <div>
                        <div className="text-[22px] font-semibold tracking-[-0.03em] leading-tight">
                          {angle.name}
                        </div>
                        <p className="mt-2 text-[15px] text-zinc-700 leading-snug">{angle.pitch}</p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {[angle.crowd, angle.type, angle.price].filter(Boolean).map((chip) => (
                            <span
                              key={chip}
                              className="font-mono uppercase text-[11px] border border-zinc-950 px-2 py-0.5 bg-zinc-50"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                        <p className="mt-3 text-[13.5px] text-zinc-600 border-t border-zinc-100 pt-2.5">
                          <span className="font-semibold text-zinc-950">Why it wins:</span> {angle.whyItWins}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onBuildAngle(`${angle.name}: ${angle.pitch} (for ${angle.crowd}, priced at ${angle.price})`)
                        }
                        className="mt-5 w-full inline-flex items-center justify-center gap-2 h-11 bg-[#2340FF] text-white font-semibold text-[14.5px] border-[1.5px] border-zinc-950 hover:bg-zinc-950 transition-colors"
                      >
                        <Sparkles className="size-4" />
                        Make this plan →
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
