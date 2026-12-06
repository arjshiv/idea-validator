import React from "react";
import type { TelemetryMeta } from "../../shared/types.ts";

export function PlottedMark({ size = 28 }: { size?: number }) {
  return (
    <span
      className="grid place-items-center bg-[#2340FF] shrink-0"
      style={{ width: size, height: size, borderRadius: size * 0.21 }}
    >
      <svg
        viewBox="0 0 64 64"
        width={size * 0.71}
        height={size * 0.71}
        fill="#fff"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M15 10H36A15 15 0 0 1 36 40H28V54H15ZM35 19A6 6 0 1 0 35.01 19Z"
          transform="translate(4 4)"
          opacity=".45"
        />
        <path
          fillRule="evenodd"
          d="M15 10H36A15 15 0 0 1 36 40H28V54H15ZM35 19A6 6 0 1 0 35.01 19Z"
          transform="translate(-3 -3)"
        />
      </svg>
    </span>
  );
}

export function PlottedLogo({
  onClick,
  className = "text-[18px]",
}: {
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2.5 font-semibold tracking-[-0.03em] text-zinc-950 ${className}`}
    >
      <PlottedMark size={28} />
      <span>
        Plotted<span className="text-[#2340FF]">_</span>
      </span>
    </button>
  );
}

export function BlueprintRuler({ cols = 4, light = false }: { cols?: number; light?: boolean }) {
  const letters = "ABCDEFGH".slice(0, cols).split("");
  return (
    <div
      className={`grid h-6 border-b ${light ? "border-white/25" : "border-zinc-950/20"}`}
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
    >
      {letters.map((letter) => (
        <span
          key={letter}
          className={`grid place-items-center font-mono text-[10.5px] border-r last:border-r-0 ${
            light ? "border-white/25 text-white/60" : "border-zinc-950/20 text-zinc-950/55"
          }`}
        >
          {letter}
        </span>
      ))}
    </div>
  );
}

export function DomainAvatar({ domain, className = "" }: { domain: string; className?: string }) {
  const palette = ["#111827", "#2340FF", "#16A34A", "#E11D48"];
  const bg = palette[domain.length % palette.length];
  return (
    <span
      className={`grid place-items-center shrink-0 font-semibold text-white border border-zinc-950 ${className}`}
      style={{ background: bg }}
    >
      {(domain[0] || "?").toUpperCase()}
    </span>
  );
}

export function DonutChart({
  parts,
  center,
  sub,
  size = 156,
}: {
  parts: Array<{ v: number; c: string }>;
  center: string;
  sub?: string;
  size?: number;
}) {
  const total = parts.reduce((acc, p) => acc + Math.max(0, p.v), 0) || 1;
  let offset = 25;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 42 42" className="w-full h-full" aria-hidden="true">
        <circle cx="21" cy="21" r="15.9155" fill="none" stroke="#0A0A0A" strokeWidth="7.4" />
        {parts.map((part, idx) => {
          const pct = (Math.max(0, part.v) / total) * 100;
          const el = (
            <circle
              key={idx}
              cx="21"
              cy="21"
              r="15.9155"
              fill="none"
              stroke={part.c}
              strokeWidth="6"
              strokeDasharray={`${pct} ${100 - pct}`}
              strokeDashoffset={offset}
            />
          );
          offset -= pct;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center px-3">
        <div>
          <div className="text-[28px] font-bold tracking-[-0.04em] leading-none">{center}</div>
          {sub && (
            <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.06em] opacity-70">
              {sub}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function HorizontalBars({
  rows,
  color,
}: {
  rows: Array<{ label: string; v: number; text: string; c?: string }>;
  color: string;
}) {
  const max = Math.max(...rows.map((r) => r.v), 1);
  return (
    <div className="space-y-2.5">
      {rows.map((row, idx) => (
        <div key={`${row.label}-${idx}`} className="flex items-center gap-3">
          <span className="w-28 sm:w-32 shrink-0 text-[14px] text-zinc-600 leading-tight truncate">
            {row.label}
          </span>
          <span className="flex-1 min-w-0 flex items-center gap-2.5">
            <span
              className="h-8 shrink-0 border-[1.5px] border-zinc-950 transition-all duration-300"
              style={{
                width: `${Math.max(6, (row.v / max) * 62)}%`,
                background: row.c ?? color,
              }}
            />
            <span className="min-w-0 font-semibold text-[15px] leading-tight truncate">
              {row.text}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function TelemetryBadge({ meta, onOpenSettings }: { meta?: TelemetryMeta; onOpenSettings: () => void }) {
  if (!meta) return null;
  const tregCount = meta.tregCalls.length;
  const providers = Array.from(new Set(meta.tregCalls.map((c) => c.servedBy))).slice(0, 3);
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px] font-mono">
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 border border-zinc-950 ${
          meta.provider === "openrouter" ? "bg-[#DDF8EA] text-[#005C30]" : "bg-[#FFE14D] text-zinc-950"
        }`}
      >
        <span className="size-2 bg-current" />
        LLM: {meta.model}
        {meta.provider === "fallback" && " (no key set)"}
      </span>

      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-zinc-950 bg-white text-zinc-700">
        treg: {tregCount > 0 ? `${tregCount} live calls (${providers.join(", ")}) · $${meta.totalTregCostUsd.toFixed(5)}` : "free public web fallback"}
      </span>

      <span className="inline-flex items-center px-2.5 py-1 border border-zinc-950/30 bg-zinc-50 text-zinc-600">
        {(meta.elapsedMs / 1000).toFixed(1)}s
      </span>

      {meta.provider === "fallback" && (
        <button
          type="button"
          onClick={onOpenSettings}
          className="underline text-[#2340FF] font-semibold hover:opacity-80"
        >
          Add free OpenRouter key →
        </button>
      )}
    </div>
  );
}

export function formatShortMoney(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`;
  return `$${Math.round(n)}`;
}
