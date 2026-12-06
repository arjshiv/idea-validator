import React, { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import type { HealthStatus, IdeaSummary } from "../../shared/types.ts";
import { loadSettings, saveSettings, type ClientSettings } from "../lib/api.ts";

export function CommandPaletteModal({
  open,
  ideas,
  onClose,
  onSelectIdea,
  onGoMake,
}: {
  open: boolean;
  ideas: IdeaSummary[];
  onClose: () => void;
  onSelectIdea: (slug: string) => void;
  onGoMake: () => void;
}) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    setQuery("");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filtered = ideas.filter(
    (i) =>
      !q ||
      i.name.toLowerCase().includes(q) ||
      i.title.toLowerCase().includes(q) ||
      i.chips.some((c) => c.toLowerCase().includes(q)),
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/50 backdrop-blur-[1px] grid place-items-start justify-center pt-16 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[680px] bg-white border-[1.5px] border-zinc-950 shadow-[8px_8px_0_0_#0A0A0A] overflow-hidden pf-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 h-14 border-b-[1.5px] border-zinc-950">
          <Search className="size-4 text-zinc-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search all 13 ideas..."
            className="flex-1 text-[16px] focus:outline-none"
          />
          <button type="button" onClick={onClose} className="p-1 text-zinc-500 hover:text-zinc-950">
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto divide-y divide-zinc-100">
          <button
            type="button"
            onClick={() => {
              onClose();
              onGoMake();
            }}
            className="w-full px-4 py-3 bg-[#FFE14D]/40 hover:bg-[#FFE14D] flex items-center justify-between text-left"
          >
            <div>
              <div className="font-semibold text-[15px]">+ Plot your own idea or beat a site</div>
              <div className="text-[12.5px] text-zinc-600">Powered by free OpenRouter LLMs + treg</div>
            </div>
            <span className="font-mono text-[11px] uppercase px-2 py-0.5 bg-zinc-950 text-white">LIVE</span>
          </button>

          {filtered.map((idea) => (
            <button
              key={idea.slug}
              type="button"
              onClick={() => {
                onClose();
                onSelectIdea(idea.slug);
              }}
              className="w-full px-4 py-3 hover:bg-zinc-50 flex items-center gap-3.5 text-left"
            >
              <span
                className="grid place-items-center size-10 shrink-0 border border-zinc-950 text-[18px]"
                style={{ background: `${idea.accent}20` }}
              >
                {idea.icon}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-[#2340FF] font-semibold">#{idea.issue}</span>
                  <span className="font-semibold text-[15px] truncate">{idea.name}</span>
                </div>
                <div className="text-[13px] text-zinc-500 truncate">{idea.title}</div>
              </div>
              <span className="font-mono text-[12px] font-bold px-2 py-0.5 border border-zinc-950 bg-white">
                {idea.score.toFixed(1)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SettingsModal({
  open,
  health,
  onClose,
  onSaved,
}: {
  open: boolean;
  health: HealthStatus | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<ClientSettings>(() => loadSettings());

  useEffect(() => {
    if (open) setForm(loadSettings());
  }, [open]);

  if (!open) return null;

  const freeModels = health?.openrouter.freeFallbacks || [
    "openrouter/free",
    "google/gemma-4-26b-a4b-it:free",
    "google/gemma-4-31b-it:free",
    "nvidia/nemotron-3.5-lightning:free",
    "nvidia/nemotron-3-ultra-550b-a55b:free",
  ];

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    saveSettings(form);
    onSaved();
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/50 backdrop-blur-[1px] grid place-items-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] bg-white border-[1.5px] border-zinc-950 shadow-[8px_8px_0_0_#0A0A0A] p-6 pf-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="kicker text-[11.5px] font-semibold text-[#2340FF]">Engine configuration</div>
            <h2 className="mt-1 font-semibold text-[24px] tracking-[-0.02em]">OpenRouter (Free) + treg</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-zinc-500 hover:text-zinc-950">
            <X className="size-5" />
          </button>
        </div>

        {/* Live Status pills */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 text-[12.5px] font-mono">
          <div
            className={`p-2.5 border border-zinc-950 ${
              health?.openrouter.configured ? "bg-[#DDF8EA]" : "bg-[#FFE14D]/40"
            }`}
          >
            <div className="font-bold">OpenRouter LLM</div>
            <div className="mt-0.5 text-zinc-700">
              {health?.openrouter.configured ? `✓ Ready (${health.openrouter.model})` : "Set key below or in .env"}
            </div>
          </div>
          <div
            className={`p-2.5 border border-zinc-950 ${
              health?.treg.configured ? "bg-[#DDF8EA]" : "bg-zinc-100"
            }`}
          >
            <div className="font-bold">treg Web Intel</div>
            <div className="mt-0.5 text-zinc-700">
              {health?.treg.mode === "cli"
                ? `✓ Local CLI (${health.treg.account || "signed in"})`
                : health?.treg.mode === "http"
                  ? "✓ HTTP Token active"
                  : "Free public web fallback"}
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <label className="block">
            <span className="block text-[13px] font-semibold">
              OpenRouter API Key{" "}
              <a
                href="https://openrouter.ai/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#2340FF] underline font-normal ml-1"
              >
                Get free key ↗
              </a>
            </span>
            <input
              type="password"
              value={form.openrouterKey}
              onChange={(e) => setForm({ ...form, openrouterKey: e.target.value })}
              placeholder="sk-or-v1-... (optional if set in .env)"
              className="mt-1 w-full px-3 h-10 border-[1.5px] border-zinc-950 font-mono text-[13px] focus:outline-none focus:bg-[#FFE14D]/15"
            />
          </label>

          <label className="block">
            <span className="block text-[13px] font-semibold">Free OpenRouter Model</span>
            <select
              value={form.openrouterModel}
              onChange={(e) => setForm({ ...form, openrouterModel: e.target.value })}
              className="mt-1 w-full px-3 h-10 border-[1.5px] border-zinc-950 font-mono text-[13px] bg-white"
            >
              {freeModels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-[13px] font-semibold">
              treg Token <span className="font-normal text-zinc-500">(optional — auto-detects `treg login`)</span>
            </span>
            <input
              type="password"
              value={form.tregToken}
              onChange={(e) => setForm({ ...form, tregToken: e.target.value })}
              placeholder="treg_... (optional if logged into treg CLI or .env)"
              className="mt-1 w-full px-3 h-10 border-[1.5px] border-zinc-950 font-mono text-[13px] focus:outline-none focus:bg-[#FFE14D]/15"
            />
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 border border-zinc-950 bg-white text-[14px] font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-5 bg-[#2340FF] text-white border-[1.5px] border-zinc-950 shadow-[3px_3px_0_0_#0A0A0A] text-[14px] font-semibold"
            >
              Save settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
