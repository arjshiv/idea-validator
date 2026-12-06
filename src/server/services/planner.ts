import crypto from "node:crypto";
import type { GeneratedPlan, PlanStep, SiteBreakdown } from "../../shared/types.ts";
import { callOpenRouterJson } from "./openrouter.ts";
import { savePlan, savePlot } from "./store.ts";
import {
  gatherSearchSuggestions,
  scanSiteSignals,
  tregWebExtract,
  tregWebSearch,
  type TregCallRecord,
  type TregRuntimeOptions,
} from "./treg.ts";

export interface RuntimeCredentials {
  openrouterKey?: string;
  openrouterModel?: string;
  tregToken?: string;
  tregOrg?: string;
}

function makeShortId(): string {
  return crypto.randomBytes(5).toString("hex");
}

function deriveSeedsFromIdea(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, " ")
    .replace(/\b(a|an|the|that|which|for|my|to|in|of|and|with|website|site|app|tool|ai)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const words = cleaned.split(" ").filter((w) => w.length > 2);
  const core = words.slice(0, 4).join(" ") || text.slice(0, 35);
  const shortCore = words.slice(0, 2).join(" ") || core;

  return Array.from(
    new Set([
      core,
      `${shortCore} app`,
      `how to ${core}`,
      `best ${shortCore} tool`,
    ]),
  ).filter((s) => s.trim().length > 2);
}

// ─── Engine A: Make a Plan (/api/make) ───────────────────────────────────────

export async function generateIdeaPlan(
  ideaText: string,
  creds: RuntimeCredentials = {},
  onStage?: (stage: number, label: string) => void,
): Promise<GeneratedPlan> {
  const startedAt = Date.now();
  const records: TregCallRecord[] = [];
  const tregOpts: TregRuntimeOptions = {
    tokenOverride: creds.tregToken,
    orgOverride: creds.tregOrg,
    records,
  };

  onStage?.(0, "Reading your idea");
  const seeds = deriveSeedsFromIdea(ideaText);

  onStage?.(1, "Checking real Google searches");
  const [searches, webHits, redditHits] = await Promise.all([
    gatherSearchSuggestions(seeds, tregOpts),
    tregWebSearch(`${seeds[0]} tool pricing competitors`, tregOpts, 5),
    tregWebSearch(`site:reddit.com ${seeds[0]}`, tregOpts, 4),
  ]);

  onStage?.(2, "Picking a name and look");
  const flatSearches = searches
    .flatMap((g) => g.list)
    .filter(Boolean)
    .slice(0, 14);

  const evidenceBlock = [
    `USER IDEA: "${ideaText}"`,
    flatSearches.length
      ? `REAL GOOGLE SEARCHES:\n${flatSearches.map((s) => `- ${s}`).join("\n")}`
      : `REAL GOOGLE SEARCHES: (none returned, infer realistic buyer search phrases)`,
    webHits.length
      ? `LIVE WEB COMPETITORS / MARKET SIGNALS (via treg):\n${webHits
          .map((h) => `- ${h.title} (${h.url}): ${h.snippet}`)
          .join("\n")}`
      : "",
    redditHits.length
      ? `LIVE REDDIT DEMAND SIGNALS (via treg):\n${redditHits
          .map((h) => `- ${h.title}: ${h.snippet}`)
          .join("\n")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  onStage?.(3, "Writing your build prompt");

  const systemPrompt = `You are Plotted — a sharp, practical, zero-fluff indie business planner.
Given a user's one-line business idea plus real Google search queries and live market signals, output a crisp, concrete 7-day build plan in JSON.
Voice rules:
- Plain English, zero corporate jargon, zero "leverage/synergy/ecosystem".
- Specific real numbers, concrete pricing (e.g. "$14 one-time pass", "$9/mo"), specific subreddits/TikTok hooks.
- Every prompt field must be a rich, copy-paste-ready prompt tailored to THIS exact idea (not generic boilerplate).

Return STRICT JSON matching this exact shape:
{
  "name": "Short punchy 2-4 word product name",
  "pitch": "One clear sentence explaining what it does and why people pay for it.",
  "who": "Specific target customer (3-7 words, e.g. 'Busy parents planning birthdays')",
  "price": "Clear pricing pill (e.g. '$14 one-time pass' or '$9/mo')",
  "brand": {
    "tagline": "Sharp 6-10 word homepage headline",
    "domains": ["example1.app", "example2.com", "example3.co"],
    "colours": [
      { "name": "Ink", "hex": "#0A0A0A" },
      { "name": "Primary", "hex": "#2340FF" },
      { "name": "Accent", "hex": "#FFE14D" },
      { "name": "Canvas", "hex": "#FFFFFF" }
    ]
  },
  "rivals": [
    { "name": "Competitor or current alternative", "gap": "What frustrates users about them", "url": "https://..." }
  ],
  "steps": [
    {
      "title": "Check people want it",
      "why": "One short line explaining why this step matters",
      "day": "Day 1",
      "todo": ["Concrete task 1", "Concrete task 2", "Concrete task 3"],
      "tool": "chatgpt",
      "prompt": "Detailed copy-paste prompt to validate demand and mine objections"
    },
    {
      "title": "Pick a name and look",
      "why": "One short line",
      "day": "Day 1",
      "todo": ["Concrete task 1", "Concrete task 2", "Concrete task 3"],
      "tool": "claude",
      "prompt": "Detailed copy-paste prompt for brand identity, logo brief, and landing page copy"
    },
    {
      "title": "Build the first version",
      "why": "One short line",
      "day": "Day 2–3",
      "todo": ["Concrete task 1", "Concrete task 2", "Concrete task 3"],
      "tool": "lovable",
      "prompt": "Complete, detailed Lovable app specification prompt with screens, user flow, inputs, outputs, and clean UI styling for THIS exact idea"
    },
    {
      "title": "Add payments",
      "why": "One short line",
      "day": "Day 4",
      "todo": ["Concrete task 1", "Concrete task 2", "Concrete task 3"],
      "tool": "claude",
      "prompt": "Detailed prompt to write Stripe Payment Link checkout copy, paywall trigger, and FAQ"
    },
    {
      "title": "Get your first 100 users",
      "why": "One short line",
      "day": "Day 5–7",
      "todo": ["Concrete task 1 (include exact TikTok hook)", "Concrete task 2 (include exact subreddit names)", "Concrete task 3"],
      "tool": "chatgpt",
      "prompt": "Detailed prompt to draft 5 TikTok hooks, 2 Reddit launch posts, and 10 creator outreach DMs"
    }
  ]
}`;

  interface LlmPlanShape {
    name?: string;
    pitch?: string;
    who?: string;
    price?: string;
    brand?: GeneratedPlan["brand"];
    rivals?: GeneratedPlan["rivals"];
    steps?: PlanStep[];
  }

  let llmData: LlmPlanShape | null = null;
  let modelUsed = "deterministic-fallback";
  let provider: "openrouter" | "fallback" = "fallback";

  try {
    const result = await callOpenRouterJson<LlmPlanShape>(
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: evidenceBlock },
      ],
      {
        apiKeyOverride: creds.openrouterKey,
        modelOverride: creds.openrouterModel,
        maxTokens: 3200,
        temperature: 0.55,
      },
    );
    llmData = result.data;
    modelUsed = result.model;
    provider = "openrouter";
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg !== "OPENROUTER_API_KEY_MISSING") {
      console.warn("[openrouter] Falling back after error:", msg);
    }
  }

  onStage?.(4, "Pricing it");
  onStage?.(5, "Planning your first 100 users");

  const fallbackName = ideaText
    .replace(/^(a|an|the)\s+(site|website|app|tool|ai)\s+(that|to|for)\s+/i, "")
    .split(/\s+/)
    .slice(0, 4)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  const cleanSlug = (llmData?.name || fallbackName || "MyIdea")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 12);

  const defaultSteps: PlanStep[] = [
    {
      title: "Check people want it",
      why: "Confirm real buyer language before writing code.",
      day: "Day 1",
      todo: [
        `Search Google for "${flatSearches[0] || seeds[0]}" and note the top 5 results and ads.`,
        "Read 10 recent Reddit threads asking for help with this exact problem.",
        "Collect 5 exact quotes showing frustration with spreadsheets or slow alternatives.",
      ],
      tool: "chatgpt",
      prompt: `Research real buyer demand for: "${ideaText}". List the top 10 Google search phrases with high buying intent, 5 real frustrations with existing tools, and the single sharpest wedge for a weekend MVP.`,
    },
    {
      title: "Pick a name and look",
      why: "A crisp plain-English name and clean blueprint look builds instant trust.",
      day: "Day 1",
      todo: [
        `Check domain availability for ${cleanSlug}.app, use${cleanSlug}.com, and ${cleanSlug}kit.com.`,
        "Lock in a 2-color palette (Ink #0A0A0A + Cobalt #2340FF or Highlight Yellow #FFE14D).",
        "Write one 8-word headline stating the exact result in under 60 seconds.",
      ],
      tool: "claude",
      prompt: `Design a crisp minimalist brand kit for "${ideaText}". Suggest 8 short domain ideas, a 4-color hex palette, a punchy hero headline + subheadline, and a simple geometric SVG logo description.`,
    },
    {
      title: "Build the first version",
      why: "Ship the single input → finished output flow in one weekend.",
      day: "Day 2–3",
      todo: [
        "Put the main input form directly in the hero — zero login required for the first preview.",
        "Wire an OpenRouter free LLM endpoint (openrouter/free) to generate structured output fast.",
        "Add 3 clickable sample inputs so visitors immediately experience the payoff.",
      ],
      tool: "lovable",
      prompt: `Build a fast, crisp web application for: "${ideaText}". Include: 1) A bold headline and single input box right above the fold with 3 clickable example chips. 2) A live progress indicator while generating the structured result. 3) A clean results view with copy-to-clipboard and print/export buttons. Style with crisp 1.5px #0A0A0A borders, white blueprint grid canvas, #2340FF primary action buttons, and #FFE14D price/status highlights.`,
    },
    {
      title: "Add payments",
      why: "Validate willingness to pay on day 4 with a 10-minute Stripe Payment Link.",
      day: "Day 4",
      todo: [
        "Set up a $14 one-time pass on Stripe Payment Links (no subscription friction).",
        "Keep the first preview free; unlock full export, PDF, and unlimited runs after checkout.",
        "Place a 3-bullet guarantee right under the button so buyers feel zero risk.",
      ],
      tool: "claude",
      prompt: `Write a high-converting pricing card ($14 one-time pass) and 5 concise FAQ answers for "${ideaText}". Focus on time saved, privacy, and instant delivery.`,
    },
    {
      title: "Get your first 100 users",
      why: "Demo-led short videos and helpful Reddit answers beat paid ads early on.",
      day: "Day 5–7",
      todo: [
        `Film a 15-second screen demo: "POV: you finally stopped doing ${seeds[0]} manually".`,
        "Share 3 helpful walkthrough comments on Reddit threads where people ask how to solve this.",
        "DM 10 niche micro-creators offering free lifetime access in exchange for an honest demo clip.",
      ],
      tool: "chatgpt",
      prompt: `Write 5 scroll-stopping 15-second TikTok/Reels hooks, 2 genuine non-spammy Reddit launch posts, and a 3-sentence micro-creator DM template for "${ideaText}".`,
    },
  ];

  const normalizedSteps: PlanStep[] =
    Array.isArray(llmData?.steps) && llmData.steps.length >= 3
      ? llmData.steps.slice(0, 6).map((s, idx) => ({
          title: String(s.title || defaultSteps[idx]?.title || `Step ${idx + 1}`),
          why: String(s.why || defaultSteps[idx]?.why || ""),
          day: String(s.day || defaultSteps[idx]?.day || `Day ${idx + 1}`),
          todo:
            Array.isArray(s.todo) && s.todo.length > 0
              ? s.todo.map(String)
              : defaultSteps[idx]?.todo || [],
          prompt: s.prompt ? String(s.prompt) : defaultSteps[idx]?.prompt,
          tool:
            s.tool === "lovable" || s.tool === "claude" || s.tool === "chatgpt"
              ? s.tool
              : defaultSteps[idx]?.tool,
        }))
      : defaultSteps;

  const totalTregCostUsd = records.reduce((sum, r) => sum + r.costUsd, 0);

  const plan: GeneratedPlan = {
    id: makeShortId(),
    text: ideaText,
    name: llmData?.name?.trim() || fallbackName || "Your Next Product",
    pitch:
      llmData?.pitch?.trim() ||
      `A fast, single-purpose web tool for "${ideaText}" — zero signup friction, finished output in 30 seconds.`,
    who: llmData?.who?.trim() || "Everyday people tired of manual workarounds",
    price: llmData?.price?.trim() || "$14 one-time pass",
    searches: searches.filter((g) => g.list.length > 0).length
      ? searches
      : [{ seed: seeds[0], list: seeds }],
    steps: normalizedSteps,
    brand: llmData?.brand ?? {
      tagline: llmData?.pitch?.trim() || ideaText,
      domains: [`${cleanSlug}.app`, `use${cleanSlug}.com`, `${cleanSlug}kit.com`],
      colours: [
        { name: "Ink", hex: "#0A0A0A" },
        { name: "Cobalt", hex: "#2340FF" },
        { name: "Yellow", hex: "#FFE14D" },
        { name: "Canvas", hex: "#FFFFFF" },
      ],
    },
    rivals:
      Array.isArray(llmData?.rivals) && llmData.rivals.length > 0
        ? llmData.rivals.slice(0, 4)
        : webHits.slice(0, 3).map((h) => ({
            name: h.title.split(/[-|–:]/)[0].trim().slice(0, 40) || h.url,
            gap: h.snippet.slice(0, 140) || "Generic solution without focused instant workflow.",
            url: h.url,
          })),
    createdAt: Date.now(),
    meta: {
      model: modelUsed,
      provider,
      tregCalls: records,
      totalTregCostUsd,
      elapsedMs: Date.now() - startedAt,
    },
  };

  savePlan(plan);
  return plan;
}

// ─── Engine B: Beat a Site (/api/plot) ───────────────────────────────────────

export function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//i, "")
    .replace(/^plotted\.app\//i, "")
    .replace(/^www\./i, "")
    .split("/")[0]
    .split("?")[0]
    .split("#")[0];
}

export async function generateSiteBreakdown(
  rawPath: string,
  creds: RuntimeCredentials = {},
  onStage?: (stage: number, label: string) => void,
): Promise<SiteBreakdown> {
  const startedAt = Date.now();
  const domain = normalizeDomain(rawPath);
  const brandGuess = domain.split(".")[0].charAt(0).toUpperCase() + domain.split(".")[0].slice(1);
  const records: TregCallRecord[] = [];
  const tregOpts: TregRuntimeOptions = {
    tokenOverride: creds.tregToken,
    orgOverride: creds.tregOrg,
    records,
  };

  onStage?.(0, `Reading ${domain}`);
  const [siteScan, homeExtract, pricingExtract] = await Promise.all([
    scanSiteSignals(domain),
    tregWebExtract(`https://${domain}`, tregOpts),
    tregWebExtract(`https://${domain}/pricing`, tregOpts),
  ]);

  onStage?.(1, "Searching what's written about it");
  const [moneySearch, adsSearch, complaintsSearch, searchSuggestions] = await Promise.all([
    tregWebSearch(`"${domain}" OR "${brandGuess}" pricing revenue business model ARR`, tregOpts, 5),
    tregWebSearch(`"${brandGuess}" tiktok ugc ads marketing strategy`, tregOpts, 5),
    tregWebSearch(`"${brandGuess}" alternatives complaints reddit pricing`, tregOpts, 5),
    gatherSearchSuggestions([brandGuess, `${brandGuess} alternative`, `${brandGuess} pricing`], tregOpts),
  ]);

  onStage?.(2, "Writing the breakdown");

  const flatQueries = searchSuggestions.flatMap((g) => g.list).slice(0, 12);

  const evidence = [
    `TARGET DOMAIN: ${domain} (Brand guess: ${brandGuess})`,
    `SITE TITLE: ${siteScan.title}`,
    `META DESCRIPTION: ${siteScan.description}`,
    `DETECTED AD & ANALYTICS PIXELS ON LIVE HTML: ${siteScan.signals.length ? siteScan.signals.join(", ") : "None detected in initial SSR HTML"}`,
    `PRICES SPOTTED ON HOMEPAGE: ${siteScan.pricingHints.join(", ") || "None"}`,
    `HOMEPAGE CONTENT EXTRACT:\n${(homeExtract.markdown || siteScan.rawSnippet).slice(0, 2600)}`,
    pricingExtract.markdown ? `PRICING PAGE EXTRACT:\n${pricingExtract.markdown.slice(0, 2200)}` : "",
    moneySearch.length
      ? `WEB INTEL — REVENUE & PRICING:\n${moneySearch.map((h) => `- ${h.title} (${h.url}): ${h.snippet}`).join("\n")}`
      : "",
    adsSearch.length
      ? `WEB INTEL — ADS & UGC:\n${adsSearch.map((h) => `- ${h.title} (${h.url}): ${h.snippet}`).join("\n")}`
      : "",
    complaintsSearch.length
      ? `WEB INTEL — USER COMPLAINTS & ALTERNATIVES:\n${complaintsSearch.map((h) => `- ${h.title} (${h.url}): ${h.snippet}`).join("\n")}`
      : "",
    flatQueries.length ? `REAL GOOGLE SEARCH QUERIES:\n${flatQueries.map((q) => `- ${q}`).join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const systemPrompt = `You are Plotted — a ruthless, plain-English business reverse-engineer.
Given real scraped website content, detected ad pixels, pricing data, and web research about a business (${domain}), produce a complete 5-tab competitive teardown in STRICT JSON so an indie founder can understand how it makes money, how it acquires users, and 3 concrete angles to beat it.

Keep numbers grounded in the evidence (clearly estimating monthly figures when public ARR is cited, e.g. "$100M/yr -> 8333333/mo"). Keep copy punchy, visual, and scannable.

Return STRICT JSON matching this exact schema:
{
  "brand": "Clean brand name (e.g. Calm, Notion, Duolingo)",
  "tagline": "One sharp sentence describing what this business actually sells",
  "category": "Short 2-3 word category (e.g. Meditation app, Notes & docs)",
  "money": {
    "summary": "2-sentence plain-English explanation of how it makes money.",
    "split": { "revenue": 1000000, "profit": 280000, "src": "https://..." },
    "prices": [
      { "label": "Monthly", "price": "$14.99/mo" },
      { "label": "Annual", "price": "$69.99/yr" }
    ],
    "streams": [
      { "title": "Core subscription", "detail": "How the main paywall works", "src": "https://..." },
      { "title": "Secondary stream", "detail": "B2B, lifetime, or add-ons" }
    ],
    "trick": { "title": "Annual default + trial lock-in", "detail": "The psychological pricing mechanism that prints money" },
    "better": {
      "headline": "How a small indie tool beats them on pricing",
      "compare": {
        "title": "What a buyer pays in year 1",
        "them": 70,
        "themText": "$70/yr subscription",
        "you": 19,
        "youText": "$19 one-time pass",
        "note": "People hate adding another $70/yr subscription for one focused feature."
      },
      "moves": [
        { "title": "Move 1 title", "detail": "Specific pricing counter-move" },
        { "title": "Move 2 title", "detail": "Specific paywall counter-move" },
        { "title": "Move 3 title", "detail": "Specific wedge offer" }
      ]
    }
  },
  "ads": {
    "summary": "2-sentence plain-English breakdown of its paid acquisition engine.",
    "share": { "pct": 38, "label": "Paid & social acquisition", "src": "https://..." },
    "channels": [
      { "name": "Meta (FB & IG)", "on": "yes", "note": "Short specific note" },
      { "name": "Google Search", "on": "yes", "note": "Short specific note" },
      { "name": "TikTok Ads", "on": "some", "note": "Short specific note" },
      { "name": "YouTube Pre-roll", "on": "no", "note": "Short specific note" }
    ],
    "items": [
      { "title": "Winning ad angle", "detail": "Specific hook/format they run" },
      { "title": "Landing funnel", "detail": "Quiz funnel, free tool, or app store direct" }
    ],
    "better": {
      "headline": "How you out-maneuver their ad spend with $500",
      "budget": [
        { "label": "UGC hooks", "usd": 300 },
        { "label": "Retargeting", "usd": 150 },
        { "label": "Search", "usd": 50 }
      ],
      "moves": [
        { "title": "Counter-ad move 1", "detail": "Specific tactical angle" },
        { "title": "Counter-ad move 2", "detail": "Specific tactical angle" }
      ]
    }
  },
  "ugc": {
    "summary": "2-sentence breakdown of its organic TikTok/Reels/creator machine.",
    "wins": [
      { "label": "Relatable hook", "n": 85, "text": "High-performing organic format" },
      { "label": "Before / After", "n": 62, "text": "Problem-to-payoff demo" }
    ],
    "formats": [
      { "name": "Format 1 name", "stat": "1.2M views typical", "detail": "How the 15-second video is structured" },
      { "name": "Format 2 name", "stat": "3x CTR vs polished", "detail": "Creator POV angle" },
      { "name": "Format 3 name", "stat": "40% save rate", "detail": "Quick utility checklist format" }
    ],
    "better": {
      "headline": "Your creator playbook to steal attention",
      "budget": [
        { "label": "Micro-creators", "usd": 400 },
        { "label": "Spark boosts", "usd": 200 }
      ],
      "moves": [
        { "title": "UGC move 1", "detail": "Specific angle" },
        { "title": "UGC move 2", "detail": "Specific angle" }
      ]
    }
  },
  "search": {
    "summary": "What buyers actually type into Google when looking for alternatives or hating the price.",
    "queries": [
      { "term": "exact search query 1", "intent": "Alternative seeker", "angle": "Build a free comparison mini-tool" },
      { "term": "exact search query 2", "intent": "Price objection", "angle": "Target 'free' or 'one-time' shoppers" }
    ],
    "better": {
      "headline": "Capture high-intent searchers they ignore",
      "moves": [
        { "title": "SEO move 1", "detail": "Specific programmatic or comparison page idea" },
        { "title": "SEO move 2", "detail": "Free interactive calculator/tool wedge" }
      ]
    }
  },
  "angles": [
    {
      "name": "Sharp niche clone #1 name",
      "pitch": "One punchy sentence describing a narrower, faster, cheaper version.",
      "crowd": "Exact underserved niche (e.g. 'Freelance designers')",
      "type": "One-time tool",
      "price": "$19 once",
      "whyItWins": "Why users switch from the incumbent"
    },
    {
      "name": "Sharp niche clone #2 name",
      "pitch": "Second distinct counter-positioning angle.",
      "crowd": "Specific audience #2",
      "type": "AI micro-SaaS",
      "price": "$9/mo",
      "whyItWins": "Specific unfair wedge"
    },
    {
      "name": "Sharp niche clone #3 name",
      "pitch": "Third distinct counter-positioning angle.",
      "crowd": "Specific audience #3",
      "type": "Free tool + pass",
      "price": "$14 pass",
      "whyItWins": "Specific unfair wedge"
    }
  ]
}`;

  let llm: Partial<SiteBreakdown> | null = null;
  let modelUsed = "deterministic-fallback";
  let provider: "openrouter" | "fallback" = "fallback";

  try {
    const res = await callOpenRouterJson<Partial<SiteBreakdown>>(
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: evidence },
      ],
      {
        apiKeyOverride: creds.openrouterKey,
        modelOverride: creds.openrouterModel,
        maxTokens: 3800,
        temperature: 0.5,
      },
    );
    llm = res.data;
    modelUsed = res.model;
    provider = "openrouter";
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg !== "OPENROUTER_API_KEY_MISSING") {
      console.warn("[openrouter] Plot fallback after error:", msg);
    }
  }

  const totalTregCostUsd = records.reduce((sum, r) => sum + r.costUsd, 0);
  const brand = llm?.brand?.trim() || brandGuess;

  const breakdown: SiteBreakdown = {
    id: makeShortId(),
    domain,
    brand,
    tagline:
      llm?.tagline?.trim() ||
      siteScan.description ||
      `Competitive revenue, ad, UGC, and search teardown of ${domain}.`,
    category: llm?.category?.trim() || "Online product",
    money: {
      summary:
        llm?.money?.summary ||
        `${brand} monetizes primarily through recurring subscriptions and tiered feature gating${siteScan.pricingHints.length ? ` (spotted ${siteScan.pricingHints.slice(0, 3).join(", ")} on site)` : ""}.`,
      split: llm?.money?.split,
      prices:
        llm?.money?.prices?.length
          ? llm.money.prices
          : siteScan.pricingHints.length
            ? siteScan.pricingHints.slice(0, 4).map((p, i) => ({ label: `Tier ${i + 1}`, price: p }))
            : [
                { label: "Free tier", price: "$0" },
                { label: "Pro plan", price: "$15/mo" },
                { label: "Annual", price: "$99/yr" },
              ],
      streams:
        llm?.money?.streams?.length
          ? llm.money.streams
          : [
              {
                title: "Core subscription",
                detail: `Recurring monthly/annual billing seen on ${domain}.`,
                src: `https://${domain}/pricing`,
              },
            ],
      trick: llm?.money?.trick ?? {
        title: "Annual plan anchoring",
        detail: "Highlights a steep monthly price so the annual commitment looks like an instant 40–50% discount.",
      },
      better: llm?.money?.better ?? {
        headline: `Undercut ${brand}'s subscription fatigue with a focused one-time pass`,
        compare: {
          title: "First-year cost to a casual user",
          them: 120,
          themText: "$120/yr subscription",
          you: 19,
          youText: "$19 one-time pass",
          note: "Most users only use 15% of an incumbent's features — charge once for that exact 15%.",
        },
        moves: [
          {
            title: "Kill the login wall",
            detail: "Let visitors try the core outcome on the homepage before asking for an email or credit card.",
          },
          {
            title: "Offer a single one-time pass",
            detail: "Zero subscription guilt converts 2–3x better for occasional-use tools.",
          },
          {
            title: "Target one underserved workflow",
            detail: `Read "${brand} alternative" Reddit threads and solve the #1 missing feature cleanly.`,
          },
        ],
      },
    },
    ads: {
      summary:
        llm?.ads?.summary ||
        `${brand} combines paid social acquisition with high-intent brand and category search capture.`,
      share: llm?.ads?.share,
      channels:
        llm?.ads?.channels?.length
          ? llm.ads.channels
          : [
              {
                name: "Meta (FB & IG)",
                on: siteScan.signals.some((s) => /Meta/i.test(s)) ? "yes" : "some",
                note: "Direct-response video hooks & retargeting.",
              },
              {
                name: "Google Search",
                on: siteScan.signals.some((s) => /Google Ads/i.test(s)) ? "yes" : "some",
                note: "Brand defense & high-intent category keywords.",
              },
              {
                name: "TikTok Ads",
                on: siteScan.signals.some((s) => /TikTok/i.test(s)) ? "yes" : "no",
                note: "Creator-style native vertical demos.",
              },
              {
                name: "LinkedIn / B2B",
                on: siteScan.signals.some((s) => /LinkedIn/i.test(s)) ? "yes" : "no",
                note: "Team/enterprise expansion campaigns.",
              },
            ],
      signals: siteScan.signals,
      items:
        llm?.ads?.items?.length
          ? llm.ads.items
          : adsSearch.slice(0, 3).map((h) => ({
              title: h.title.slice(0, 70),
              detail: h.snippet || h.url,
              src: h.url,
            })),
      better: llm?.ads?.better ?? {
        headline: "Skip expensive brand auctions — win on sharper comparison & demo hooks",
        budget: [
          { label: "Creator hooks", usd: 250 },
          { label: "Exact-match search", usd: 150 },
          { label: "Retargeting", usd: 100 },
        ],
        moves: [
          {
            title: `Bid on "${brand} too expensive" / alternative intent`,
            detail: "Small exact-match search spend captures buyers already holding a credit card.",
          },
          {
            title: "Run 12-second screen demos, not studio ads",
            detail: "Raw product demos outperform polished agency commercials on TikTok & Reels.",
          },
        ],
      },
    },
    ugc: {
      summary:
        llm?.ugc?.summary ||
        `Short-form problem-to-payoff demos and creator tutorials drive low-CAC discovery in ${brand}'s category.`,
      wins:
        llm?.ugc?.wins?.length
          ? llm.ugc.wins
          : [
              { label: "Pain-point POV", n: 88, text: "Relatable 3-second frustration opener" },
              { label: "Speed demo", n: 74, text: "Side-by-side 15-second walkthrough" },
              { label: "Price shock", n: 61, text: "Why pay $100+/yr when this does it free" },
            ],
      formats:
        llm?.ugc?.formats?.length
          ? llm.ugc.formats.slice(0, 3)
          : [
              {
                name: "The 'Stop Paying' Hook",
                stat: "2.4x saves",
                detail: `Compare ${brand}'s annual bill against a streamlined single-purpose workflow.`,
              },
              {
                name: "15s Over-the-Shoulder",
                stat: "High CTR",
                detail: "Phone filming laptop screen showing input → finished result in real time.",
              },
              {
                name: "Comment-Triggered Tool",
                stat: "Viral loop",
                detail: "End with 'Comment LINK and I'll drop the free version I built.'",
              },
            ],
      better: llm?.ugc?.better ?? {
        headline: "Out-ship their brand team with 10 raw founder demos",
        moves: [
          {
            title: "Film the build-in-public contrast",
            detail: "Audiences root for a solo builder challenging a bloated incumbent.",
          },
          {
            title: "Partner with 5 micro-creators on rev-share",
            detail: "Offer 40% affiliate payouts — big incumbents rarely go above 10%.",
          },
        ],
      },
    },
    search: {
      summary:
        llm?.search?.summary ||
        `Real Google searches around ${brand} reveal strong demand for simpler, cheaper, and specialized alternatives.`,
      queries:
        llm?.search?.queries?.length
          ? llm.search.queries
          : (flatQueries.length
              ? flatQueries.slice(0, 8)
              : [`${brand} alternative`, `free ${brand} alternative`, `${brand} pricing`, `is ${brand} worth it`]
            ).map((q) => ({
              term: q,
              intent: /free|cheap|price|cost/i.test(q) ? "Price sensitive" : "Alternative seeker",
              angle: "Ship a dedicated landing page + free interactive preview targeting this exact phrase.",
            })),
      better: llm?.search?.better ?? {
        headline: "Own the 'vs' and free mini-tool search wedge",
        moves: [
          {
            title: `Publish an honest "${brand} vs You" page`,
            detail: "Admit where they win (enterprise/scale) and where you win (speed, price, zero bloat).",
          },
          {
            title: "Ship 3 free no-login calculators",
            detail: "Interactive pages earn backlinks and convert visitors straight into paid passes.",
          },
        ],
      },
    },
    angles:
      llm?.angles?.length
        ? llm.angles.slice(0, 3)
        : [
            {
              name: `${brand} Lite`,
              pitch: `A fast, zero-bloat version of ${brand} that focuses strictly on the #1 daily job without a subscription.`,
              crowd: "Solo users & freelancers",
              type: "One-time pass",
              price: "$19 once",
              whyItWins: "Cuts 80% of unused UI and removes annual subscription lock-in.",
            },
            {
              name: `${brand} for Teams of 1`,
              pitch: `An AI-assisted workflow that automates the most tedious manual setup step inside ${brand}.`,
              crowd: "Busy indie builders",
              type: "Micro-SaaS",
              price: "$9/mo",
              whyItWins: "Saves 2 hours/week right from the first session.",
            },
            {
              name: `Instant ${brand} Starter`,
              pitch: `Paste one line and get a ready-to-use output in 30 seconds — no account, no onboarding maze.`,
              crowd: "First-time buyers",
              type: "Free + Pass",
              price: "$14 pass",
              whyItWins: "Delivers value in 30 seconds instead of a 12-step signup funnel.",
            },
          ],
    createdAt: Date.now(),
    meta: {
      model: modelUsed,
      provider,
      tregCalls: records,
      totalTregCostUsd,
      elapsedMs: Date.now() - startedAt,
    },
  };

  savePlot(breakdown);
  return breakdown;
}
