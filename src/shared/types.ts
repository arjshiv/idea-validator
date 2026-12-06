export type PlanTool = "lovable" | "claude" | "chatgpt";

export interface PlanSearchGroup {
  seed: string;
  list: string[];
}

export interface PlanStep {
  title: string;
  why: string;
  day: string;
  todo: string[];
  prompt?: string;
  tool?: PlanTool;
}

export interface PlanBrandPreview {
  colours: Array<{ name: string; hex: string }>;
  domains: string[];
  tagline: string;
}

export interface TelemetryMeta {
  model: string;
  provider: "openrouter" | "fallback";
  tregCalls: Array<{
    tool: string;
    servedBy: string;
    costUsd: number;
    cached?: boolean;
  }>;
  totalTregCostUsd: number;
  elapsedMs: number;
}

export interface GeneratedPlan {
  id: string;
  text: string;
  name: string;
  pitch: string;
  who: string;
  price: string;
  searches: PlanSearchGroup[];
  steps: PlanStep[];
  brand?: PlanBrandPreview;
  rivals?: Array<{ name: string; gap: string; url?: string }>;
  createdAt: number;
  meta?: TelemetryMeta;
}

export interface LocalSavedPlan {
  id: string;
  kind: "idea" | "link";
  title: string;
  text: string;
  at: number;
}

// ─── Beat-a-site (/api/plot) exact Plotted breakdown schema ─────────────────

export interface PlotFactItem {
  title: string;
  detail: string;
  src?: string;
}

export interface PlotMoveItem {
  title: string;
  detail: string;
}

export interface PlotMoneySection {
  summary: string;
  split?: {
    revenue: number;
    profit: number;
    src?: string;
  };
  prices: Array<{ label: string; price: string }>;
  streams: PlotFactItem[];
  trick?: PlotFactItem;
  better?: {
    headline: string;
    compare?: {
      title: string;
      them: number;
      themText: string;
      you: number;
      youText: string;
      note?: string;
    };
    moves: PlotMoveItem[];
  };
}

export interface PlotAdsSection {
  summary: string;
  share?: {
    pct: number;
    label: string;
    src?: string;
  };
  channels: Array<{ name: string; on: "yes" | "some" | "no"; note: string }>;
  signals: string[];
  items: PlotFactItem[];
  better?: {
    headline: string;
    budget?: Array<{ label: string; usd: number }>;
    moves: PlotMoveItem[];
  };
}

export interface PlotUgcSection {
  summary: string;
  wins: Array<{ label: string; n: number; text: string; src?: string }>;
  formats: Array<{ name: string; stat?: string; detail: string }>;
  better?: {
    headline: string;
    budget?: Array<{ label: string; usd: number }>;
    moves: PlotMoveItem[];
  };
}

export interface PlotSearchSection {
  summary: string;
  queries: Array<{ term: string; intent: string; angle: string }>;
  better?: {
    headline: string;
    moves: PlotMoveItem[];
  };
}

export interface PlotCopyAngle {
  name: string;
  pitch: string;
  crowd: string;
  type: string;
  price: string;
  whyItWins: string;
}

export interface SiteBreakdown {
  id: string;
  domain: string;
  brand: string;
  tagline: string;
  category: string;
  money: PlotMoneySection;
  ads: PlotAdsSection;
  ugc: PlotUgcSection;
  search: PlotSearchSection;
  angles: PlotCopyAngle[];
  createdAt: number;
  meta?: TelemetryMeta;
}

// ─── Full Idea Workspace Schema ──────────────────────────────────────────────

export interface IdeaSummary {
  slug: string;
  issue: number;
  total: number;
  date: string;
  country: string;
  cur: string;
  name: string;
  title: string;
  pitch: string;
  score: number;
  chips: string[];
  accent: string;
  icon: string;
}

export interface FullIdea extends IdeaSummary {
  scoreNote: string;
  scores: Array<{ label: string; score: number; note: string }>;
  verdict: string[];
  tiles: Array<{ label: string; value: string; sub: string }>;
  track: {
    kw: string;
    from: string;
    window: string;
    series: number[];
    notes: string;
  };
  research: {
    demandSummary: string;
    searches: Array<{ term: string; volume: string; intent: string }>;
    rivals: Array<{
      name: string;
      url: string;
      price: string;
      weakness: string;
    }>;
    twist: string;
    stories: Array<{ source: string; quote: string }>;
  };
  brand: {
    look: string;
    names: Array<{ name: string; domain: string; note: string }>;
    colours: Array<{ name: string; hex: string; role: string }>;
    font: { display: string; body: string; note: string };
    taglines: string[];
    logoPrompt: string;
  };
  website: {
    headline: string;
    subheadline: string;
    cta: string;
    sections: Array<{ title: string; copy: string }>;
  };
  numbers: {
    priceMonthly: number;
    targetUsers: number;
    conversionRate: number;
    monthlyCosts: number;
    unitEconomicsNote: string;
  };
  growth: {
    seoKeywords: Array<{ keyword: string; angle: string }>;
    first100Plan: Array<{ day: string; action: string; target: string }>;
  };
  build: {
    stackNote: string;
    offer: string;
    steps: Array<{
      id: string;
      title: string;
      day: string;
      why: string;
      todo: string[];
      prompt?: string;
      tool?: PlanTool;
    }>;
  };
  market: {
    tiktok: { hooks: string[]; format: string; searchTerms: string[] };
    instagram: { hooks: string[]; format: string; searchTerms: string[] };
    youtube: { hooks: string[]; format: string; searchTerms: string[] };
    facebook: { groups: string[]; posts: string[] };
    x: { tweets: string[]; replyAngle: string };
    reddit: { subreddits: string[]; posts: Array<{ title: string; body: string }> };
    ugc: { brief: string; creatorTypes: string[]; budgetTip: string };
  };
}

export interface HealthStatus {
  ok: boolean;
  openrouter: {
    configured: boolean;
    model: string;
    freeFallbacks: string[];
  };
  treg: {
    mode: "http" | "cli" | "fallback";
    configured: boolean;
    account?: string;
    maxCostPerCall: number;
  };
}
