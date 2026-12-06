import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Bookmark, Check, Menu, Share2, Sparkles, X } from "lucide-react";
import { CURATED_IDEAS, getIdeaBySlug, getIdeaSummaries } from "../shared/ideas.ts";
import type { HealthStatus } from "../shared/types.ts";
import {
  IdeaBuildView,
  IdeaKitView,
  IdeaMarketView,
  IdeaReadView,
  IdeaResearchView,
  SavedItemsView,
} from "./components/IdeaViews.tsx";
import { MakeView } from "./components/MakeView.tsx";
import { CommandPaletteModal, SettingsModal } from "./components/Modals.tsx";
import { PlotView } from "./components/PlotView.tsx";
import { Sidebar } from "./components/Sidebar.tsx";
import {
  fetchHealth,
  loadCompletedSteps,
  loadLocalPlans,
  loadSavedIdeaSlugs,
  toggleCompletedStep,
  toggleSavedIdeaSlug,
} from "./lib/api.ts";

const DEFAULT_PATH = "/ideas/saved-video-trip-planner/make";

type ParsedRoute =
  | { kind: "make"; slug: string }
  | { kind: "idea"; slug: string }
  | { kind: "research"; slug: string }
  | { kind: "build"; slug: string }
  | { kind: "kit"; slug: string; tab: string }
  | { kind: "market"; slug: string; channel: string }
  | { kind: "saved"; slug: string }
  | { kind: "plot"; domain: string };

function parseRoute(pathname: string): ParsedRoute {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/") {
    return { kind: "make", slug: "saved-video-trip-planner" };
  }

  const parts = clean.slice(1).split("/");
  if (parts[0] === "ideas" && parts[1]) {
    const slug = parts[1];
    const sub = parts[2];
    if (!sub) return { kind: "idea", slug };
    if (sub === "make") return { kind: "make", slug };
    if (sub === "research") return { kind: "research", slug };
    if (sub === "build") return { kind: "build", slug };
    if (sub === "saved") return { kind: "saved", slug };
    if (sub === "kit") return { kind: "kit", slug, tab: parts[3] || "brand" };
    if (sub === "market") return { kind: "market", slug, channel: parts[3] || "tiktok" };
    return { kind: "idea", slug };
  }

  // Domain shorthand like /calm.com or /notion.so
  const candidate = parts[0];
  if (candidate && candidate.includes(".")) {
    return { kind: "plot", domain: candidate.toLowerCase() };
  }

  return { kind: "make", slug: "saved-video-trip-planner" };
}

function getSectionLabel(route: ParsedRoute): string {
  switch (route.kind) {
    case "make":
      return "MAKE A PLAN";
    case "idea":
      return "READ THE IDEA";
    case "research":
      return "CHECK IT'S REAL";
    case "build":
      return "BUILD IT";
    case "kit":
      return route.tab.toUpperCase();
    case "market":
      return route.channel.toUpperCase();
    case "saved":
      return "SAVED";
    case "plot":
      return `BEAT ${route.domain.toUpperCase()}`;
  }
}

export function App() {
  const [pathname, setPathname] = useState<string>(() => {
    const p = window.location.pathname;
    if (p === "/" || p === "") {
      window.history.replaceState({}, "", DEFAULT_PATH);
      return DEFAULT_PATH;
    }
    return p;
  });

  const [commandOpen, setCommandOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);
  const [makePrefill, setMakePrefill] = useState<string | undefined>(undefined);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [savedSlugs, setSavedSlugs] = useState<string[]>(() => loadSavedIdeaSlugs());

  const route = useMemo(() => parseRoute(pathname), [pathname]);
  const activeSlug = route.kind === "plot" ? "saved-video-trip-planner" : route.slug;
  const activeIdea = useMemo(
    () => getIdeaBySlug(activeSlug) || CURATED_IDEAS[0],
    [activeSlug],
  );
  const summaries = useMemo(() => getIdeaSummaries(), []);

  const [completedSteps, setCompletedSteps] = useState<string[]>(() =>
    loadCompletedSteps(activeIdea.slug),
  );

  useEffect(() => {
    setCompletedSteps(loadCompletedSteps(activeIdea.slug));
  }, [activeIdea.slug]);

  const refreshHealth = useCallback(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() => null);
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, "", nextPath);
    }
    setPathname(nextPath);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname || DEFAULT_PATH);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Global ⌘K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const isSaved = savedSlugs.includes(activeIdea.slug);

  function handleToggleSave() {
    setSavedSlugs(toggleSavedIdeaSlug(activeIdea.slug));
  }

  function handleShare() {
    navigator.clipboard?.writeText(window.location.href).then(() => {
      setSharedCopied(true);
      setTimeout(() => setSharedCopied(false), 1600);
    });
  }

  function handleBuildAngleFromPlot(prompt: string) {
    setMakePrefill(prompt);
    navigate(`/ideas/${activeIdea.slug}/make`);
  }

  return (
    <div className="min-h-screen flex bg-white text-zinc-950">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <Sidebar
          idea={activeIdea}
          totalIdeas={summaries.length}
          currentPath={pathname}
          completedStepCount={completedSteps.length}
          savedCount={savedSlugs.length}
          health={health}
          onNavigate={navigate}
          onOpenCommand={() => setCommandOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-zinc-950/50 flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="relative bg-white h-full" onClick={(e) => e.stopPropagation()}>
            <Sidebar
              idea={activeIdea}
              totalIdeas={summaries.length}
              currentPath={pathname}
              completedStepCount={completedSteps.length}
              savedCount={savedSlugs.length}
              health={health}
              onNavigate={navigate}
              onOpenCommand={() => {
                setMobileMenuOpen(false);
                setCommandOpen(true);
              }}
              onOpenSettings={() => {
                setMobileMenuOpen(false);
                setSettingsOpen(true);
              }}
            />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3 right-3 p-1.5 border border-zinc-950 bg-white"
              aria-label="Close menu"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Breadcrumb Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur border-b border-zinc-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 border border-zinc-300 rounded hover:border-zinc-950"
              aria-label="Open menu"
            >
              <Menu className="size-4" />
            </button>
            <div className="kicker text-[11.5px] text-zinc-400 truncate flex items-center gap-1.5">
              <span>TODAY</span>
              <span>/</span>
              <button
                type="button"
                onClick={() => navigate(`/ideas/${activeIdea.slug}`)}
                className="hover:text-zinc-950 truncate"
              >
                #{activeIdea.issue} {activeIdea.name.toUpperCase()}
              </button>
              <span>/</span>
              <span className="text-[#2340FF] font-semibold">{getSectionLabel(route)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleSave}
              className={`inline-flex items-center gap-1.5 h-8 px-3 border text-[13px] font-medium transition-colors ${
                isSaved
                  ? "border-zinc-950 bg-[#FFE14D] text-zinc-950"
                  : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-950"
              }`}
            >
              <Bookmark className="size-3.5" fill={isSaved ? "currentColor" : "none"} />
              <span className="hidden sm:inline">{isSaved ? "Saved" : "Save"}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 h-8 px-3 border border-zinc-300 bg-white text-zinc-700 hover:border-zinc-950 text-[13px] font-medium"
            >
              {sharedCopied ? <Check className="size-3.5 text-[#00B862]" /> : <Share2 className="size-3.5" />}
              <span className="hidden sm:inline">{sharedCopied ? "Copied" : "Share"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMakePrefill(activeIdea.title);
                navigate(`/ideas/${activeIdea.slug}/make`);
              }}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 bg-[#2340FF] text-white border border-zinc-950 text-[13px] font-semibold hover:bg-zinc-950 transition-colors"
            >
              <Sparkles className="size-3.5" />
              <span>Make it mine</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 px-4 sm:px-8 lg:px-10 max-w-[1440px] w-full mx-auto">
          {route.kind === "make" && (
            <MakeView
              initialPrompt={makePrefill}
              onNavigatePlot={(domain) => navigate(`/${domain}`)}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {route.kind === "plot" && (
            <PlotView
              domain={route.domain}
              onBack={() => navigate(`/ideas/${activeIdea.slug}/make`)}
              onNavigatePlot={(nextDomain) => navigate(`/${nextDomain}`)}
              onBuildAngle={handleBuildAngleFromPlot}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {route.kind === "idea" && <IdeaReadView idea={activeIdea} onNavigate={navigate} />}

          {route.kind === "research" && (
            <IdeaResearchView
              idea={activeIdea}
              onNavigatePlot={(domain) => navigate(`/${domain}`)}
            />
          )}

          {route.kind === "build" && (
            <IdeaBuildView
              idea={activeIdea}
              completedSteps={completedSteps}
              onToggleStep={(stepId) =>
                setCompletedSteps(toggleCompletedStep(activeIdea.slug, stepId))
              }
            />
          )}

          {route.kind === "kit" && <IdeaKitView idea={activeIdea} tab={route.tab} />}

          {route.kind === "market" && <IdeaMarketView idea={activeIdea} channel={route.channel} />}

          {route.kind === "saved" && (
            <SavedItemsView
              ideas={summaries}
              savedSlugs={savedSlugs}
              localPlans={loadLocalPlans()}
              onNavigate={navigate}
              onNavigatePlot={(domain) => navigate(`/${domain}`)}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <CommandPaletteModal
        open={commandOpen}
        ideas={summaries}
        onClose={() => setCommandOpen(false)}
        onSelectIdea={(slug) => navigate(`/ideas/${slug}`)}
        onGoMake={() => navigate(`/ideas/${activeIdea.slug}/make`)}
      />

      <SettingsModal
        open={settingsOpen}
        health={health}
        onClose={() => setSettingsOpen(false)}
        onSaved={refreshHealth}
      />
    </div>
  );
}
