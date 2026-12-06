# Plotted Open — Idea Validator & Competitor Reverse-Engineer

An open-source, blazing-fast TypeScript clone and reverse-engineering of [`plotted.app`](https://plotted.app/ideas/saved-video-trip-planner/make), powered by **free OpenRouter LLMs** (`openrouter/free` with automatic `:free` model fallbacks) and **[treg](https://treg.to)** for live web search, page extraction, keyword intelligence, and competitor teardowns.

Clone the repo, drop in a free OpenRouter key (plus optional `treg`), and run your own local startup idea validator & business breakdown studio in under 60 seconds.

---

## What It Does

1. **Make a Plan (`/ideas/saved-video-trip-planner/make` · `POST /api/make`)**
   - Type any one-line startup idea and get a complete **7-day build plan** streamed in real time:
     - **Real Google searches** people type right now (via `treg.google.keywords.ideas` + Google Suggest)
     - **Live rivals & market gaps** (via `treg.web.search`)
     - **Brand kit & live domain checker** (free RDAP/DNS lookup via `POST /api/domains`)
     - **Copy-paste & 1-click launch prompts** for **Lovable**, **Claude**, and **ChatGPT**
     - Persistent plan history stored in `localStorage` + `.data/plans.json`
2. **Beat a Site (`/:domain` · `POST /api/plot`)**
   - Paste any business domain (e.g., `calm.com`, `notion.so`, `duolingo.com`) or visit `http://localhost:47321/calm.com` directly.
   - Live-scrapes the site & `/pricing` page via **`treg.web.extract`**, scans live HTML for **ad & analytics tracking pixels** (Meta Pixel, Google Ads/GTM, TikTok Pixel, LinkedIn, Stripe, PostHog, etc.), searches public revenue/ad/complaint intel via **`treg.web.search`**, and synthesizes a 5-tab competitive teardown:
     - **Money**: Revenue vs profit donut chart, pricing bars, revenue trick, and your counter-pricing moves
     - **Ads**: Traffic split, paid channels matrix, detected live pixels, and 1-click Meta/Google/TikTok Ad Library links
     - **Market (UGC)**: Winning 9:14 short-form video formats & creator playbook
     - **Search**: Real Google alternative/pricing queries & SEO wedges
     - **Copy it**: 3 counter-positioning angles that launch straight into **Make a plan**
3. **Full Plotted Idea Workspace**
   - Includes all 13 curated ideas (`⌘K` command palette switcher), `YOUR PATH` 4-step workflow (`1. Read the idea`, `2. Check it's real`, `3. Build it` with persistent 6-step checklist, `4. Get customers` with Brand/Website/Numbers calculator/Growth + TikTok, Instagram, YouTube, Facebook, X, Reddit, UGC playbooks).

---

## Quick Start (60 Seconds)

### 1. Clone & install

```bash
git clone https://github.com/arjshiv/idea-validator.git
cd idea-validator

# Blazing fast with Bun:
bun install

# Or with npm (Node 20+):
npm install
```

### 2. Configure `.env` (optional — you can also enter keys in the UI!)

```bash
cp .env.example .env
```

- **OpenRouter (Free)**: Create a free API key at [openrouter.ai/keys](https://openrouter.ai/keys) and set `OPENROUTER_API_KEY=...` in `.env` (or click **OpenRouter + treg** in the bottom-left sidebar).
  - Defaults to `openrouter/free` with automatic fallback across `google/gemma-4-26b-a4b-it:free`, `google/gemma-4-31b-it:free`, `nvidia/nemotron-3.5-lightning:free`, `nvidia/nemotron-3-ultra-550b-a55b:free`, and `baidu/ernie-5.5-flash-preview:free`.
- **treg (Live Web Search, Scraping & SERP)**:
  - **Option A (Zero-config local CLI)**: Install & sign in once — the server automatically detects your local `treg` CLI session:
    ```bash
    curl -fsSL https://treg.to/install.sh | sh
    treg login
    ```
  - **Option B (Token in `.env`)**: Generate an agent token (`treg org agent-new idea-validator`) and set `TREG_TOKEN=...` in `.env`.
  - **Option C (No treg yet)**: Works out-of-the-box with free public Google Suggest + direct site HTML pixel scanning fallback.

### 3. Run the dev server

```bash
# With Bun:
bun run dev:bun

# Or with Node / npm:
npm run dev
```

Open **[http://localhost:47321](http://localhost:47321)** (or go straight to `http://localhost:47321/calm.com` to tear down a live site!).

### 4. Production build (single-port server)

```bash
bun run build
bun run start:bun
# Serves both API and built UI on http://localhost:47322
```

---

## Stack

- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, Geist + Geist Mono
- **Backend**: Hono, Server-Sent Events (SSE) live stage streaming, Node/Bun compatible
- **AI**: OpenRouter Free Models Router (`openrouter/free`) + multi-model `:free` fallback waterfall
- **Live Data**: [treg](https://treg.to) (`treg.web.search`, `treg.web.extract`, `treg.google.keywords.ideas`) with per-call spend ceilings (`X-Treg-Route-Max-Cost`) and live micro-USD telemetry
