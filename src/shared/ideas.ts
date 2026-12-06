import type { FullIdea, IdeaSummary } from "./types.ts";

function buildIdea(
  base: Omit<
    FullIdea,
    | "total"
    | "scoreNote"
    | "scores"
    | "verdict"
    | "tiles"
    | "track"
    | "research"
    | "brand"
    | "website"
    | "numbers"
    | "growth"
    | "build"
    | "market"
  > &
    Partial<
      Pick<
        FullIdea,
        | "scoreNote"
        | "scores"
        | "verdict"
        | "tiles"
        | "track"
        | "research"
        | "brand"
        | "website"
        | "numbers"
        | "growth"
        | "build"
        | "market"
      >
    >,
): FullIdea {
  const short = base.name;
  const slugClean = base.slug.replace(/-/g, "");
  return {
    ...base,
    total: 13,
    scoreNote:
      base.scoreNote ??
      `Clear pain point with measurable Google search demand and a 1-weekend MVP scope using AI + lightweight web forms.`,
    scores: base.scores ?? [
      { label: "Search demand", score: 8.1, note: "Consistent high-intent queries every week." },
      { label: "Willingness to pay", score: 7.4, note: "Clear dollar or time savings justifies a one-off or trip pass." },
      { label: "Build speed", score: 8.6, note: "Core workflow ships in 48–72 hours with modern AI builders." },
      { label: "Organic distribution", score: 7.8, note: "Before/after demos travel naturally on TikTok, Reels, and Reddit." },
    ],
    verdict: base.verdict ?? [
      "Solve the exact first 5 minutes of friction before asking for an account.",
      "Charge a simple one-time pass ($9–$19) or low monthly tier instead of a bloated SaaS plan.",
      "Lead with a real worked example on the homepage so visitors see the payoff instantly.",
    ],
    tiles: base.tiles ?? [
      { label: "Target price", value: "$12–$19", sub: "one-time pass or monthly" },
      { label: "Weekend build", value: "2–3 days", sub: "MVP with Stripe checkout" },
      { label: "Break-even", value: "~4 users", sub: "covers hosting & free LLM tier" },
      { label: "First 100 path", value: "TikTok + Reddit", sub: "demo-led short clips" },
    ],
    track: base.track ?? {
      kw: base.name.toLowerCase(),
      from: "Google Trends · 12 months",
      window: "Past 12 months",
      series: [34, 38, 41, 45, 49, 53, 58, 62, 66, 72, 79, 86],
      notes: "Steady upward interest driven by short-form social discovery and AI workflow adoption.",
    },
    research: base.research ?? {
      demandSummary: `People actively search for "${base.name.toLowerCase()}" alternatives because existing tools are either generic spreadsheets, ad-cluttered blogs, or enterprise subscriptions.`,
      searches: [
        { term: `${base.name.toLowerCase()} app`, volume: "4.4K/mo", intent: "Tool seeker" },
        { term: `best ${base.name.toLowerCase()}`, volume: "2.9K/mo", intent: "Comparison" },
        { term: `free ${base.name.toLowerCase()} template`, volume: "6.1K/mo", intent: "High intent" },
        { term: `how to ${base.title.toLowerCase().slice(0, 42)}`, volume: "3.2K/mo", intent: "Problem aware" },
      ],
      rivals: [
        {
          name: "Generic Notion templates",
          url: "https://notion.so",
          price: "$0–$29",
          weakness: "Manual data entry — users abandon them after 10 minutes.",
        },
        {
          name: "Legacy web directories",
          url: "https://google.com",
          price: "Ad-supported",
          weakness: "Outdated SEO listicles with zero personalized output.",
        },
      ],
      twist: `Auto-generate the finished output in under 30 seconds with zero signup wall, then unlock export, sync, and unlimited runs for a simple pass.`,
      stories: [
        {
          source: "Reddit",
          quote: `"I spent 4 hours trying to organize this manually in a spreadsheet. I would happily pay $15 for something that just spits out the clean checklist."`,
        },
        {
          source: "TikTok comments",
          quote: `"Wait is there actually an app that does this automatically?? Please drop the link."`,
        },
      ],
    },
    brand: base.brand ?? {
      look: "Crisp Swiss utility aesthetic: high-contrast black ink on warm paper white, one punchy cobalt or yellow highlight, zero SaaS gradients.",
      names: [
        { name: short.split(" ")[0] + "ly", domain: `${slugClean.slice(0, 10)}.app`, note: "Short, clean, consumer friendly" },
        { name: "Clear" + (short.split(" ")[1] || "Plan"), domain: `use${slugClean.slice(0, 10)}.com`, note: "Trustworthy, plain-English" },
        { name: short.split(" ")[0] + "Kit", domain: `${slugClean.slice(0, 10)}kit.com`, note: "Implies done-for-you toolkit" },
      ],
      colours: [
        { name: "Ink", hex: "#0A0A0A", role: "Primary type & crisp borders" },
        { name: "Paper", hex: "#FFFFFF", role: "Clean canvas background" },
        { name: "Signal Blue", hex: "#2340FF", role: "Primary CTA & links" },
        { name: "Highlight Yellow", hex: "#FFE14D", role: "Price badges & callouts" },
      ],
      font: {
        display: "Geist",
        body: "Geist Mono",
        note: "Tight negative tracking on headlines paired with mono kickers for blueprint clarity.",
      },
      taglines: [
        base.title,
        `Stop doing ${base.name.toLowerCase()} in spreadsheets.`,
        `From messy notes to a finished plan in 60 seconds.`,
      ],
      logoPrompt: `Minimal geometric monogram icon for "${short}", flat vector mark, thick 2px black outline, cobalt blue #2340FF and warm yellow #FFE14D accent, Swiss grid design, white background, no text.`,
    },
    website: base.website ?? {
      headline: base.title,
      subheadline: base.pitch,
      cta: "Try it free — no account needed →",
      sections: [
        { title: "1. Instant interactive preview", copy: "Let the visitor paste their input right in the hero and see the real output within 15 seconds." },
        { title: "2. Before vs After", copy: "Show the messy old way (tabs, screenshots, spreadsheets) next to the single clean result card." },
        { title: "3. Simple one-tier pricing", copy: "Free preview for your first run; $14 pass for full export, PDF/calendar sync, and unlimited updates." },
      ],
    },
    numbers: base.numbers ?? {
      priceMonthly: 14,
      targetUsers: 250,
      conversionRate: 4.5,
      monthlyCosts: 29,
      unitEconomicsNote: "With OpenRouter free models + lightweight hosting, gross margin stays above 92% even at low volume.",
    },
    growth: base.growth ?? {
      seoKeywords: [
        { keyword: `${base.name.toLowerCase()}`, angle: "Free interactive mini-tool directly on the landing page" },
        { keyword: `${base.name.toLowerCase()} template`, angle: "Comparison page showing why automated beats manual templates" },
        { keyword: `${base.name.toLowerCase()} checklist`, angle: "Printable free checklist with one-click interactive upgrade" },
      ],
      first100Plan: [
        { day: "Day 1–2", action: "Post 3 genuine teardown comments in niche Reddit threads with a free demo link", target: "First 20 users" },
        { day: "Day 3–4", action: "Film 3 screen-recorded 15s TikTok/Reels showing the messy input turning into the clean plan", target: "First 50 users" },
        { day: "Day 5–7", action: "Launch on Product Hunt, Hacker News Show HN, and micro-creator DMs", target: "100+ users & first 10 paid" },
      ],
    },
    build: base.build ?? {
      stackNote: "React + TypeScript + Tailwind + Hono API + OpenRouter free models + Stripe Payment Links.",
      offer: "Free first preview · $14 one-time full pass (or $9/mo unlimited)",
      steps: [
        {
          id: "step-1",
          title: "Check people want it",
          day: "Day 1",
          why: "Verify exact phrasing people search on Google and complain about on Reddit before writing a line of code.",
          todo: [
            `Search Google autocomplete for "${base.name.toLowerCase()}" and save the top 10 questions.`,
            "Read 10 recent Reddit threads where people ask for help with this exact problem.",
            "Write down the 3 most repeated frustrations in their exact words.",
          ],
          tool: "chatgpt",
          prompt: `Analyze real user pain points for "${base.title}". List 10 exact Google search queries buyers use, the top 5 complaints about current solutions, and the single sharpest angle for a weekend MVP.`,
        },
        {
          id: "step-2",
          title: "Pick a name and look",
          day: "Day 1",
          why: "A crisp, memorable domain and clean visual system makes a weekend tool look trustworthy enough to pay for.",
          todo: [
            "Pick one short plain-English name and verify .com or .app availability.",
            "Lock in 2 brand colors (high contrast ink + 1 bright accent) and Geist typography.",
            "Draft a 1-sentence hero headline that explains the payoff in under 8 words.",
          ],
          tool: "claude",
          prompt: `Create a sharp minimalist brand kit for "${base.name}" (${base.title}). Give 8 checkable short domain names, a 4-color hex palette, a 7-word hero headline, and 3 punchy subheadlines.`,
        },
        {
          id: "step-3",
          title: "Build the first version",
          day: "Day 2–3",
          why: "Ship the single core input → magic output workflow in one weekend without building auth or settings first.",
          todo: [
            "Build a clean single-page app with one big input box right above the fold.",
            "Connect an OpenRouter free LLM endpoint to generate the structured output cleanly.",
            "Include 3 clickable sample inputs so visitors can test the magic in one click.",
          ],
          tool: "lovable",
          prompt: `Build a sleek, neo-brutalist web app for "${base.name}": ${base.pitch}. Include a clean single-column hero with an instant input form, 3 clickable example buttons, a fast loading state, and a structured results dashboard with copy/export buttons. Use crisp 1.5px black borders, white blueprint grid background, cobalt #2340FF primary buttons, and warm yellow #FFE14D highlights.`,
        },
        {
          id: "step-4",
          title: "Add payments",
          day: "Day 4",
          why: "Stripe Payment Links take 10 minutes and prove real willingness to pay on day one.",
          todo: [
            "Create a Stripe Payment Link for a $14 one-time pass (no complex subscription billing yet).",
            "Give the first preview free; gate full PDF/share export or unlimited runs behind checkout.",
            "Add a crisp FAQ addressing refunds and privacy right below the buy button.",
          ],
          tool: "claude",
          prompt: `Write a high-converting pricing section and 5-question FAQ for "${base.name}" priced at a $14 one-time pass. Keep the tone direct, honest, and zero-fluff.`,
        },
        {
          id: "step-5",
          title: "Get your first 100 users",
          day: "Day 5–6",
          why: "Short screen-recording demos and helpful community posts beat paid ads for your first 100 signups.",
          todo: [
            "Record a 15-second vertical screen demo showing the exact before → after transformation.",
            "Post 3 helpful, non-spammy walkthroughs in relevant Reddit and Facebook communities.",
            "DM 10 micro-creators in this niche offering free lifetime access in exchange for honest feedback.",
          ],
          tool: "chatgpt",
          prompt: `Write 5 scroll-stopping 15-second TikTok/Reels scripts and 2 value-first Reddit posts to launch "${base.name}" (${base.title}). Focus on real relatable hooks, not salesy hype.`,
        },
        {
          id: "step-6",
          title: "Double down on what converts",
          day: "Day 7",
          why: "Turn the winning hook into repeatable organic traffic and SEO landing pages.",
          todo: [
            "Track which hook and channel drove the highest checkout clicks.",
            "Publish 3 free SEO mini-pages targeting the long-tail Google queries from Step 1.",
            "Email your first 10 customers asking the one feature that would make them share it with a friend.",
          ],
        },
      ],
    },
    market: base.market ?? {
      tiktok: {
        hooks: [
          `"POV: you finally stopped doing ${base.name.toLowerCase()} in a messy notes app"`,
          `"I built a free tool that fixes the most annoying part of ${base.name.toLowerCase()} in 20 seconds"`,
          `"Why is nobody talking about this shortcut for ${base.name.toLowerCase()}?"`,
        ],
        format: "9:16 screen recording + overhead phone shot showing messy input turning into the clean result in 12 seconds.",
        searchTerms: [base.name.toLowerCase(), `${base.name.toLowerCase()} hack`, `${base.name.toLowerCase()} app`],
      },
      instagram: {
        hooks: [
          `"Save this for the next time you need a ${base.name.toLowerCase()} 👇"`,
          `"3-slide carousel: The old 3-hour way vs the 30-second way"`,
        ],
        format: "Reels demo + high-contrast 5-slide carousel with a bold yellow cover card.",
        searchTerms: [base.name.toLowerCase(), `${base.name.toLowerCase()} tips`],
      },
      youtube: {
        hooks: [
          `"I automated ${base.name.toLowerCase()} in 60 seconds (free tool)"`,
          `"Stop wasting hours on ${base.name.toLowerCase()} — try this instead"`,
        ],
        format: "35-second YouTube Short with live real-time walkthrough and pinned link in comments.",
        searchTerms: [`${base.name.toLowerCase()} tutorial`, `best ${base.name.toLowerCase()} tool`],
      },
      facebook: {
        groups: [`${base.name} & tips community`, "Smart budgeting & life hacks", "Practical tools & templates"],
        posts: [
          `Hey everyone — I kept running into the same headache with ${base.name.toLowerCase()}, so I built a quick free web tool over the weekend. Would love honest feedback from folks here if anyone wants to test it!`,
        ],
      },
      x: {
        tweets: [
          `Spent 48 hours turning a messy spreadsheet headache into a tiny single-purpose tool: ${base.title}.\n\nNo signup wall. Paste one line, get the finished plan in 20 seconds.\n\nTry it & roast the UX 👇`,
          `Unpopular opinion: most people don't want another all-in-one AI workspace. They want one button that solves "${base.name.toLowerCase()}" cleanly.`,
        ],
        replyAngle: "Reply to viral complaints about the problem with a 10-second GIF of the tool solving their exact case.",
      },
      reddit: {
        subreddits: ["r/SideProject", "r/InternetIsBeautiful", "r/productivity"],
        posts: [
          {
            title: `I got tired of doing ${base.name.toLowerCase()} manually, so I built a free 30-second tool for it`,
            body: `Sharing a weekend project I built after getting frustrated with bloated templates. You drop in your details and it outputs a clean, actionable plan immediately — no account required to try. Happy to share how I built it and take feature requests!`,
          },
        ],
      },
      ugc: {
        brief: `Have a relatable creator film a 20-second "I wish I knew about this sooner" selfie hook (3s), cut directly to a real screen recording of ${base.name} working (12s), and close with the exact time/money saved (5s).`,
        creatorTypes: ["Everyday productivity micro-creators (5K–40K followers)", "Niche hobbyists who already show their workflow"],
        budgetTip: "Start with 5 gifted/affiliate creators at $50–$100 per clip before scaling paid whitelisting.",
      },
    },
  };
}

export const CURATED_IDEAS: FullIdea[] = [
  buildIdea({
    slug: "saved-video-trip-planner",
    issue: 13,
    date: "2026-12-04",
    country: "US",
    cur: "$$",
    name: "Saved video trip planner",
    title: "A website that turns the travel TikToks and Reels you saved into an actual day-by-day trip map",
    pitch:
      "Every traveler has 40 saved TikToks and Reels of Tokyo cafes, Lisbon viewpoints, and Rome pasta spots sitting in a folder they never open. Paste the links — get every place extracted, pinned on an interactive map, grouped by neighborhood, and turned into a realistic day-by-day itinerary.",
    score: 7.2,
    chips: ["Travel", "AI extractor", "Trip pass $14"],
    accent: "#2340FF",
    icon: "✨",
    scoreNote:
      "Huge recurring pain point on TikTok and Instagram with thousands of users literally commenting 'wish there was an app that maps all my saved travel videos'.",
    scores: [
      { label: "Search & social pull", score: 8.4, note: "Exploding searches for 'turn tiktoks into itinerary' and 'map saved reels'." },
      { label: "Willingness to pay", score: 7.1, note: "Travelers happily pay $12–$19 for a single trip pass when spending $2,000+ on flights." },
      { label: "Build speed", score: 7.6, note: "URL transcript/caption extraction + LLM place parsing + Leaflet/Mapbox map ships in a weekend." },
      { label: "Viral loop", score: 8.8, note: "Every shared trip map with friends is a built-in referral link." },
    ],
    verdict: [
      "Don't build another full-blown travel super-app — own the single 'Saved Reels → Mapped Itinerary' bridge.",
      "Let anyone paste 3 TikTok/Reel/YouTube URLs free on the homepage with zero login to prove the magic instantly.",
      "Charge a $14 per-trip pass (no subscription guilt!) with Google Maps export + collaborative friend voting.",
    ],
    tiles: [
      { label: "Price model", value: "$14 / trip", sub: "one-time pass, zero churn" },
      { label: "First version", value: "3 days", sub: "Next/Vite + Leaflet + LLM" },
      { label: "Viral driver", value: "TikTok Demos", sub: "200K+ view format proven" },
      { label: "Gross margin", value: "~94%", sub: "pennies per itinerary run" },
    ],
    track: {
      kw: "tiktok travel itinerary planner",
      from: "Google & TikTok search demand",
      window: "Past 12 months",
      series: [22, 26, 31, 35, 44, 48, 57, 63, 71, 78, 88, 96],
      notes: "Strong seasonal spikes before spring break, summer Europe trips, and fall Japan travel.",
    },
    research: {
      demandSummary:
        "Travelers already use TikTok and Instagram Reels as their #1 search engine for restaurants and hidden gems — yet both platforms offer zero way to see saved videos on a map.",
      searches: [
        { term: "turn saved tiktoks into travel map", volume: "5.4K/mo", intent: "Ready to buy" },
        { term: "app that maps instagram reels places", volume: "8.1K/mo", intent: "Tool seeker" },
        { term: "ai trip planner from tiktok links", volume: "3.9K/mo", intent: "High intent" },
        { term: "how to organize saved travel reels", volume: "12.2K/mo", intent: "Problem aware" },
      ],
      rivals: [
        {
          name: "Wanderlog",
          url: "https://wanderlog.com",
          price: "$49/yr",
          weakness: "Built for spreadsheet-style manual planning; painful to import 30 TikTok links.",
        },
        {
          name: "Google My Maps",
          url: "https://google.com/maps",
          price: "Free",
          weakness: "Requires manually typing every restaurant name one by one from videos.",
        },
        {
          name: "Mindtrip / Layla",
          url: "https://mindtrip.ai",
          price: "Freemium",
          weakness: "Generates generic AI tourist lists instead of the exact spots YOU saved.",
        },
      ],
      twist:
        "Zero-login web dropzone: paste 5 TikTok/Reel/Shorts links, watch pins drop live onto a neighborhood map, then export straight to Google Maps in one click.",
      stories: [
        {
          source: "r/JapanTravel",
          quote: `"I have 117 saved Tokyo TikToks and zero clue which ramen shop is near which neighborhood. Why isn't there a tool that just extracts them all to a map?"`,
        },
        {
          source: "TikTok comment (4.2K likes)",
          quote: `"Me saving 60 Italy reels knowing full well I'll forget every single one the second my plane lands 😭"`,
        },
      ],
    },
    brand: {
      look: "Editorial travel boarding-pass aesthetic: blueprint grid lines, crisp black ink, electric cobalt map pins, and passport-yellow day badges.",
      names: [
        { name: "PinReel", domain: "pinreel.app", note: "Instantly explains Reels → Map pins" },
        { name: "ReelMap", domain: "reelmap.travel", note: "Crystal clear, memorable" },
        { name: "ClipTrip", domain: "cliptrip.co", note: "Playful, easy to say on TikTok" },
      ],
      colours: [
        { name: "Cobalt Pin", hex: "#2340FF", role: "Map route lines & primary CTA" },
        { name: "Boarding Yellow", hex: "#FFE14D", role: "Day badges & trip pass pill" },
        { name: "Ink Black", hex: "#0A0A0A", role: "Borders, headers, shadows" },
        { name: "Paper White", hex: "#FFFFFF", role: "Card canvas & grid" },
      ],
      font: {
        display: "Geist",
        body: "Geist Mono",
        note: "Geist SemiBold for city names + Geist Mono for coordinates, neighborhoods, and day tags.",
      },
      taglines: [
        "Turn your 47 saved travel TikToks into an actual map.",
        "Stop letting your saved Reels die in a folder.",
        "Paste links. Get pins. Walk the neighborhood.",
      ],
      logoPrompt:
        "Minimalist flat vector app icon showing a folded map pin fused with a video play triangle, electric cobalt #2340FF and warm yellow #FFE14D with bold #0A0A0A outline, Swiss graphic style.",
    },
    website: {
      headline: "Turn your saved travel TikToks into a real day-by-day map.",
      subheadline:
        "Paste links from TikTok, Reels, or YouTube Shorts. We pull every cafe, viewpoint, and hidden spot onto one interactive map grouped by neighborhood.",
      cta: "Paste your first 3 links free →",
      sections: [
        {
          title: "1. Live dropbox in the hero",
          copy: "Paste up to 3 links (or click 'Try Tokyo sample') and watch places extract and animate onto the map in real time.",
        },
        {
          title: "2. Smart neighborhood clustering",
          copy: "No more zig-zagging 45 minutes across the city — spots are automatically grouped into walkable Day 1, Day 2, Day 3 loops.",
        },
        {
          title: "3. One-click Google Maps export",
          copy: "Unlock unlimited links, full neighborhood schedules, and shareable friend links for a single $14 trip pass.",
        },
      ],
    },
    numbers: {
      priceMonthly: 14,
      targetUsers: 400,
      conversionRate: 5.5,
      monthlyCosts: 35,
      unitEconomicsNote: "At 400 paid trip passes/mo ($14 each) = $5,600/mo revenue with <$50/mo infra using OpenRouter free LLMs + OpenStreetMap/Leaflet.",
    },
    growth: {
      seoKeywords: [
        { keyword: "turn tiktoks into travel itinerary", angle: "Interactive homepage tool" },
        { keyword: "tokyo saved tiktoks map", angle: "Pre-built shareable city templates (Tokyo, Paris, Rome, Seoul)" },
        { keyword: "organize saved instagram reels travel", angle: "Step-by-step comparison guide" },
      ],
      first100Plan: [
        { day: "Day 1–2", action: "Publish 5 free pre-mapped 'Top 30 Viral TikTok Spots' maps (Tokyo, Lisbon, NYC, Rome, Seoul)", target: "Viral shares" },
        { day: "Day 3–5", action: "Post 4 TikToks showing 30 messy saved videos turning into a clean Tokyo map in 15 seconds", target: "First 100 users" },
        { day: "Day 6–7", action: "Share in r/solotravel, r/JapanTravelTips, and travel Facebook groups", target: "First 20 paid passes" },
      ],
    },
    market: {
      tiktok: {
        hooks: [
          `"POV: you have 84 saved Tokyo TikToks and zero idea where any of them actually are"`,
          `"Stop screenshotting travel Reels — paste the links here and watch what happens"`,
          `"I turned 25 viral Lisbon TikToks into a 3-day walking map in 18 seconds"`,
        ],
        format: "Split-screen: top shows scrolling a chaotic TikTok Saved folder; bottom shows pins popping onto a crisp city map.",
        searchTerms: ["tokyo travel itinerary", "saved travel tiktoks", "trip planning hack"],
      },
      instagram: {
        hooks: [
          `"Your 'Trips ✈️' saved folder finally has a purpose"`,
          `"Comment MAP and I'll send you the free tool that pins all your saved Reels"`,
        ],
        format: "14-second Reel with ManyChat-style comment CTA or link in bio.",
        searchTerms: ["travel itinerary hack", "japan travel map", "europe trip planning"],
      },
      youtube: {
        hooks: [
          `"How to turn your saved YouTube Shorts & TikToks into a Google Map in 20 seconds"`,
        ],
        format: "30-second YouTube Short demonstrating a real Tokyo itinerary build.",
        searchTerms: ["ai trip planner", "tiktok travel map"],
      },
      facebook: {
        groups: ["Japan Travel Planning", "Europe Travel Tips", "Girls LOVE Travel"],
        posts: [
          `Quick tip for anyone overwhelmed by saved travel videos: I built a tiny web tool where you paste your TikTok/Reel links and it automatically plots every restaurant and spot onto a neighborhood map so you aren't zigzagging across the city. Happy to share if helpful!`,
        ],
      },
      x: {
        tweets: [
          `Everyone saves 50 travel TikToks before a trip and visits maybe 3 of them.\n\nSo I built a tiny tool: paste your saved links → it extracts every cafe & viewpoint, groups them by neighborhood, and builds a walkable map in 20s.\n\nTry the Tokyo demo 👇`,
        ],
        replyAngle: "Reply to viral 'Where should I eat in Tokyo/Lisbon?' threads with a ready-made mapped link.",
      },
      reddit: {
        subreddits: ["r/travel", "r/JapanTravelTips", "r/SideProject"],
        posts: [
          {
            title: "I built a free tool that turns your saved travel TikToks/Reels into a neighborhood-grouped map",
            body: "Before my last trip I had 60+ saved short videos and spent an entire Sunday typing names into Google Maps. Built a simple web tool that extracts places from links, clusters them by neighborhood so you don't waste transit time, and exports cleanly. No account needed to test 3 links!",
          },
        ],
      },
      ugc: {
        brief:
          "Travel micro-creators film themselves packing or opening their messy 'Saved' travel folder, express overwhelm, paste 5 links into the app, and show the clean Day 1–3 map reveal.",
        creatorTypes: ["Solo female travel creators", "Couples trip planners", "Study-abroad students"],
        budgetTip: "Gift free lifetime passes to 20 travel TikTokers with 10K–50K followers who already post 'Come plan my trip with me' videos.",
      },
    },
  }),
  buildIdea({
    slug: "skincare-shelf-check",
    issue: 12,
    date: "2026-12-03",
    country: "US",
    cur: "$$",
    name: "Skincare shelf checker",
    title: "An AI tool that reads a photo of your bathroom shelf and flags clashing ingredients",
    pitch:
      "Snap one photo of your skincare products. It reads every bottle, flags active conflicts (like retinol + AHA on the same night), and writes your exact AM/PM layering order.",
    score: 8.1,
    chips: ["Beauty", "Vision AI", "$9 pass"],
    accent: "#FF3D8B",
    icon: "🧴",
  }),
  buildIdea({
    slug: "thrift-flip-scanner",
    issue: 11,
    date: "2026-12-01",
    country: "US",
    cur: "$$",
    name: "Thrift flip scanner",
    title: "An AI tool that looks at a photo of anything in a thrift store and shows eBay sold prices",
    pitch:
      "Point your phone at vintage jackets, ceramics, or electronics in Goodwill. Instantly see real eBay sold comps, estimated profit after fees, and a ready-to-paste listing title.",
    score: 8.4,
    chips: ["Reselling", "Vision AI", "$12/mo"],
    accent: "#16A34A",
    icon: "🏷️",
  }),
  buildIdea({
    slug: "pslf-tracker",
    issue: 10,
    date: "2026-11-26",
    country: "US",
    cur: "$$",
    name: "PSLF tracker",
    title: "A tracker that counts teachers' and nurses' payments toward student loan forgiveness",
    pitch:
      "Public Service Loan Forgiveness rules confuse millions of teachers and nurses. Upload your NSLDS file to verify qualifying payments, spot missing months, and generate employer certification reminders.",
    score: 7.9,
    chips: ["Fintech", "Teachers & Nurses", "$19/yr"],
    accent: "#2340FF",
    icon: "🎓",
  }),
  buildIdea({
    slug: "parental-leave-planner",
    issue: 9,
    date: "2026-11-26",
    country: "US",
    cur: "$$",
    name: "Parental leave planner",
    title: "A planner that shows expecting parents every paid leave dollar by state and employer",
    pitch:
      "State disability, FMLA, PFL, and company top-ups are a maze. Enter your state, due date, and salary to get a week-by-week paycheck calendar and HR filing checklist.",
    score: 8.3,
    chips: ["Family", "Calculator", "$19 kit"],
    accent: "#E11D48",
    icon: "🍼",
  }),
  buildIdea({
    slug: "security-deposit-back",
    issue: 8,
    date: "2026-11-26",
    country: "US",
    cur: "$$",
    name: "Deposit back checker",
    title: "A checker that tells you what your landlord legally can't keep from your security deposit",
    pitch:
      "Enter your state and paste your landlord's itemized deduction list. Instantly flags illegal charges, missed statutory deadlines, and writes a cited state-law demand letter.",
    score: 8.6,
    chips: ["Renters", "Legal-lite", "$15 letter"],
    accent: "#D97706",
    icon: "🔑",
  }),
  buildIdea({
    slug: "medical-bill-checker",
    issue: 7,
    date: "2026-11-26",
    country: "US",
    cur: "$$$",
    name: "Medical bill checker",
    title: "A checker that reads your hospital bill and flags duplicate codes & overcharges",
    pitch:
      "Upload an itemized hospital bill. Cross-checks CPT codes against Medicare benchmarks, flags upcoding or duplicate charges, and drafts your billing department dispute script.",
    score: 8.9,
    chips: ["Health", "High ROI", "$29 audit"],
    accent: "#00B862",
    icon: "🧾",
  }),
  buildIdea({
    slug: "pet-flight-papers",
    issue: 6,
    date: "2026-11-26",
    country: "US",
    cur: "$$",
    name: "Pet flight paperwork planner",
    title: "A planner that tells you every vet paper and vaccine date your pet needs to fly abroad",
    pitch:
      "Enter origin, destination country, airline, and travel date. Outputs an exact countdown timeline for ISO microchips, rabies titers, USDA endorsements, and cabin carrier dimensions.",
    score: 7.8,
    chips: ["Pets", "Travel", "$19 pass"],
    accent: "#7C3AED",
    icon: "🐾",
  }),
  buildIdea({
    slug: "price-drop-refund",
    issue: 5,
    date: "2026-11-24",
    country: "US",
    cur: "$$",
    name: "Price drop refund tracker",
    title: "A tracker that gets your money back when something you bought drops in price",
    pitch:
      "Forward your order receipt. Monitors major retailer price-adjustment windows (Costco, Target, Apple, Best Buy) and sends a ready-to-send chat refund script the moment the price dips.",
    score: 7.5,
    chips: ["Shopping", "Money saver", "$5/mo"],
    accent: "#0EA5E9",
    icon: "📉",
  }),
  buildIdea({
    slug: "name-change-kit",
    issue: 4,
    date: "2026-11-24",
    country: "US",
    cur: "$$",
    name: "Name change kit",
    title: "A name change kit that tells newlyweds every form to file, in the exact order",
    pitch:
      "Social Security first, then DMV, then passport, banks, and airlines — do them out of order and you waste weeks. Generates pre-filled state checklists and bank letter templates.",
    score: 8.0,
    chips: ["Weddings", "Checklist", "$24 kit"],
    accent: "#EC4899",
    icon: "💍",
  }),
  buildIdea({
    slug: "fsa-leftover-planner",
    issue: 3,
    date: "2026-11-24",
    country: "US",
    cur: "$$",
    name: "FSA leftover planner",
    title: "A planner that spends your leftover FSA dollars before they expire on Dec 31",
    pitch:
      "Type your remaining FSA balance and household needs. Builds a smart cart of surprising eligible items (sunscreen, contacts, first-aid, red-light therapy) with direct links so zero dollars vanish.",
    score: 7.7,
    chips: ["Finance", "Seasonal viral", "Affiliate + $9"],
    accent: "#00B862",
    icon: "💳",
  }),
  buildIdea({
    slug: "gym-cancel-checker",
    issue: 2,
    date: "2026-11-24",
    country: "US",
    cur: "$",
    name: "Gym cancel checker",
    title: "A gym cancel checker that looks up your gym's cancellation loophole and mails the certified letter",
    pitch:
      "Gyms hide behind certified-mail clauses. Pick your gym chain, auto-fill the required cancellation notice with state consumer law citations, and mail it in two clicks.",
    score: 8.2,
    chips: ["Consumer", "Viral TikTok", "$9 letter"],
    accent: "#EF4444",
    icon: "🏋️",
  }),
  buildIdea({
    slug: "council-tax-checker",
    issue: 1,
    date: "2026-11-23",
    country: "UK",
    cur: "$$",
    name: "Council tax checker",
    title: "A postcode checker for every UK council tax band reduction and hidden discount",
    pitch:
      "Enter a UK postcode and household setup. Checks neighboring band history, student/single-person/disability exemptions, and drafts the exact challenge letter for your local council.",
    score: 7.6,
    chips: ["UK Finance", "Postcode tool", "£9 report"],
    accent: "#2340FF",
    icon: "🏡",
  }),
];

export function getIdeaSummaries(): IdeaSummary[] {
  return CURATED_IDEAS.map((idea) => ({
    slug: idea.slug,
    issue: idea.issue,
    total: idea.total,
    date: idea.date,
    country: idea.country,
    cur: idea.cur,
    name: idea.name,
    title: idea.title,
    pitch: idea.pitch,
    score: idea.score,
    chips: idea.chips,
    accent: idea.accent,
    icon: idea.icon,
  }));
}

export function getIdeaBySlug(slug: string): FullIdea | undefined {
  return CURATED_IDEAS.find((i) => i.slug === slug);
}
