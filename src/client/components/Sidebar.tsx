import React from "react";
import { Bookmark, Plus, Settings2 } from "lucide-react";
import type { FullIdea, HealthStatus } from "../../shared/types.ts";
import { PlottedLogo } from "./Primitives.tsx";

const CHANNEL_BUTTONS = [
  { id: "brand", kind: "kit", label: "Brand", glyph: "◆", color: "#2340FF", bg: "#EEF1FF" },
  { id: "website", kind: "kit", label: "Site", glyph: "▭", color: "#2340FF", bg: "#EEF1FF" },
  { id: "numbers", kind: "kit", label: "Numbers", glyph: "#", color: "#009950", bg: "#E6FAF0" },
  { id: "tiktok", kind: "market", label: "TikTok", glyph: "♪", color: "#0A0A0A", bg: "#F4F4F5" },
  { id: "instagram", kind: "market", label: "IG", glyph: "◎", color: "#E1306C", bg: "#FFE8F0" },
  { id: "youtube", kind: "market", label: "YT", glyph: "▶", color: "#FF0000", bg: "#FFEBEB" },
  { id: "facebook", kind: "market", label: "FB", glyph: "f", color: "#1877F2", bg: "#EBF3FF" },
  { id: "x", kind: "market", label: "X", glyph: "𝕏", color: "#0A0A0A", bg: "#F4F4F5" },
  { id: "reddit", kind: "market", label: "Reddit", glyph: "r/", color: "#FF4500", bg: "#FFF0EB" },
  { id: "growth", kind: "kit", label: "Google", glyph: "G", color: "#1A73E8", bg: "#EBF3FF" },
  { id: "ugc", kind: "market", label: "UGC", glyph: "☺", color: "#B45309", bg: "#FEF3C7" },
];

export function Sidebar({
  idea,
  totalIdeas,
  currentPath,
  completedStepCount,
  savedCount,
  health,
  onNavigate,
  onOpenCommand,
  onOpenSettings,
}: {
  idea: FullIdea;
  totalIdeas: number;
  currentPath: string;
  completedStepCount: number;
  savedCount: number;
  health: HealthStatus | null;
  onNavigate: (path: string) => void;
  onOpenCommand: () => void;
  onOpenSettings: () => void;
}) {
  const base = `/ideas/${idea.slug}`;
  const isMake = currentPath === `${base}/make`;
  const isRead = currentPath === base;
  const isResearch = currentPath === `${base}/research`;
  const isBuild = currentPath === `${base}/build`;
  const isCustomers = currentPath.startsWith(`${base}/kit/`) || currentPath.startsWith(`${base}/market/`);

  return (
    <aside className="w-[248px] shrink-0 border-r border-zinc-200 bg-white flex flex-col h-screen sticky top-0 select-none overflow-y-auto">
      {/* Logo */}
      <div className="h-14 px-4 flex items-center border-b border-zinc-200">
        <PlottedLogo onClick={() => onNavigate(`${base}/make`)} />
      </div>

      <div className="p-2.5 space-y-2.5 flex-1">
        {/* All 13 ideas cobalt card */}
        <div className="bg-blueprint-blue border-[1.5px] border-zinc-950 p-3 text-white">
          <div className="flex items-center justify-between gap-1.5 mb-3 pt-1">
            {[
              { bg: "#F9A8D4", icon: "✨", rot: "-rotate-6" },
              { bg: "#22C55E", icon: "🏷️", rot: "rotate-3" },
              { bg: "#BFDBFE", icon: "🎓", rot: "-rotate-3" },
              { bg: "#FB7185", icon: "🍼", rot: "rotate-6" },
            ].map((tile, i) => (
              <span
                key={i}
                className={`grid place-items-center size-10 border-[1.5px] border-zinc-950 shadow-[2px_2px_0_0_#0A0A0A] rounded-[6px] text-[18px] ${tile.rot}`}
                style={{ background: tile.bg }}
              >
                {tile.icon}
              </span>
            ))}
          </div>
          <div className="font-semibold text-[16px] leading-tight">All {totalIdeas} ideas</div>
          <div className="text-[12px] text-white/80 mt-0.5">A new one every morning, 8am</div>
          <button
            type="button"
            onClick={onOpenCommand}
            className="mt-2.5 w-full h-9 px-3 bg-white text-zinc-950 border border-zinc-950 flex items-center justify-between text-[13px] font-semibold hover:bg-[#FFE14D] transition-colors"
          >
            <span>See all ideas</span>
            <span className="font-mono text-[11px] text-zinc-500">⌘K</span>
          </button>
        </div>

        {/* Yellow Plot Your Own CTA card */}
        <button
          type="button"
          onClick={() => onNavigate(`${base}/make`)}
          className={`w-full text-left bg-[#FFE14D] border-[1.5px] border-zinc-950 p-3 transition-shadow ${
            isMake ? "ring-2 ring-[#2340FF] ring-offset-1" : "hover:shadow-[3px_3px_0_0_#0A0A0A]"
          }`}
        >
          <span className="inline-block bg-zinc-950 text-white font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5">
            NEW
          </span>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <div>
              <div className="font-bold text-[16px] leading-tight text-zinc-950">Plot your own</div>
              <div className="text-[12px] text-zinc-700 leading-snug mt-0.5">
                Your idea, or a business to beat
              </div>
            </div>
            <span className="grid place-items-center size-9 shrink-0 bg-[#2340FF] text-white border border-zinc-950 shadow-[2px_2px_0_0_#0A0A0A]">
              <Plus className="size-4" />
            </span>
          </div>
        </button>

        {/* YOUR PATH */}
        <div className="pt-2 px-1">
          <div className="kicker text-[10.5px] text-zinc-400 font-semibold mb-2.5">YOUR PATH</div>

          <nav className="space-y-1">
            {[
              {
                num: 1,
                title: "Read the idea",
                sub: "What it is, what it makes",
                path: base,
                active: isRead,
              },
              {
                num: 2,
                title: "Check it's real",
                sub: "Searches, rivals, demand",
                path: `${base}/research`,
                active: isResearch,
              },
              {
                num: 3,
                title: "Build it",
                sub: `${completedStepCount} of 6 steps done`,
                path: `${base}/build`,
                active: isBuild,
              },
              {
                num: 4,
                title: "Get customers",
                sub: "Your brand, site and posts",
                path: `${base}/kit/brand`,
                active: isCustomers,
              },
            ].map((item) => (
              <button
                key={item.num}
                type="button"
                onClick={() => onNavigate(item.path)}
                className={`w-full flex items-start gap-2.5 px-2 py-2 rounded text-left transition-colors ${
                  item.active ? "bg-zinc-100" : "hover:bg-zinc-50"
                }`}
              >
                <span
                  className={`grid place-items-center size-6 shrink-0 font-mono text-[12px] border mt-0.5 ${
                    item.active
                      ? "bg-[#2340FF] text-white border-zinc-950 font-bold"
                      : "bg-white text-zinc-600 border-zinc-300"
                  }`}
                >
                  {item.num}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-[13.5px] leading-tight text-zinc-950">
                    {item.title}
                  </span>
                  <span className="block text-[11.5px] text-zinc-500 mt-0.5">{item.sub}</span>
                </span>
              </button>
            ))}
          </nav>

          {/* Mini channel icon grid */}
          <div className="mt-2.5 pl-8 grid grid-cols-5 gap-1.5">
            {CHANNEL_BUTTONS.map((ch) => {
              const target = `${base}/${ch.kind}/${ch.id}`;
              const active = currentPath === target;
              return (
                <button
                  key={ch.id}
                  type="button"
                  title={ch.label}
                  onClick={() => onNavigate(target)}
                  className={`grid place-items-center size-7 text-[12px] font-bold border transition-transform hover:scale-105 ${
                    active ? "border-zinc-950 shadow-[2px_2px_0_0_#0A0A0A]" : "border-zinc-200"
                  }`}
                  style={{ background: ch.bg, color: ch.color }}
                >
                  {ch.glyph}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer: Saved + OpenRouter/treg Config */}
      <div className="border-t border-zinc-200 p-2.5 space-y-2 bg-white">
        <button
          type="button"
          onClick={() => onNavigate(`${base}/saved`)}
          className="w-full flex items-center justify-between px-2 py-1.5 text-[13.5px] text-zinc-700 hover:bg-zinc-50 rounded"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Bookmark className="size-4 text-zinc-500" />
            Saved
          </span>
          <span className="font-mono text-[12px] text-zinc-500">{savedCount}</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full flex items-center justify-between px-2.5 py-2 bg-[#FFE14D] border-[1.5px] border-zinc-950 text-[12px] font-semibold text-zinc-950 hover:shadow-[2px_2px_0_0_#0A0A0A] transition-shadow"
        >
          <span className="inline-flex items-center gap-1.5">
            <Settings2 className="size-3.5" />
            OpenRouter + treg
          </span>
          <span className="font-mono text-[10.5px] uppercase">
            {health?.openrouter.configured ? "LIVE" : "SETUP"}
          </span>
        </button>
      </div>
    </aside>
  );
}
