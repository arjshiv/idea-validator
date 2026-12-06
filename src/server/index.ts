import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";
import { getIdeaBySlug, getIdeaSummaries } from "../shared/ideas.ts";
import type { HealthStatus } from "../shared/types.ts";
import { checkDomains } from "./services/domains.ts";
import { DEFAULT_FREE_MODELS } from "./services/openrouter.ts";
import { generateIdeaPlan, generateSiteBreakdown, normalizeDomain, type RuntimeCredentials } from "./services/planner.ts";
import { getPlan, getPlot, listPlans, listPlots } from "./services/store.ts";
import { detectTregStatus } from "./services/treg.ts";

const app = new Hono();

app.use("/api/*", cors());

function extractCreds(headers: Headers): RuntimeCredentials {
  return {
    openrouterKey: headers.get("x-openrouter-key") || undefined,
    openrouterModel: headers.get("x-openrouter-model") || undefined,
    tregToken: headers.get("x-treg-token") || undefined,
    tregOrg: headers.get("x-treg-org") || undefined,
  };
}

// ─── Health & Live Config Status ─────────────────────────────────────────────
app.get("/api/health", async (c) => {
  const creds = extractCreds(c.req.raw.headers);
  const tregStatus = await detectTregStatus(creds.tregToken);
  const hasOpenRouter = Boolean(creds.openrouterKey || process.env.OPENROUTER_API_KEY?.trim());
  const status: HealthStatus = {
    ok: true,
    openrouter: {
      configured: hasOpenRouter,
      model: creds.openrouterModel || process.env.OPENROUTER_MODEL || DEFAULT_FREE_MODELS[0],
      freeFallbacks: DEFAULT_FREE_MODELS,
    },
    treg: tregStatus,
  };
  return c.json(status);
});

// ─── Curated Ideas Catalog ───────────────────────────────────────────────────
app.get("/api/ideas", (c) => {
  return c.json({ ideas: getIdeaSummaries() });
});

app.get("/api/ideas/:slug", (c) => {
  const slug = c.req.param("slug");
  const idea = getIdeaBySlug(slug);
  if (!idea) {
    return c.json({ error: "Idea not found" }, 404);
  }
  return c.json({ idea });
});

// ─── Make a Plan (/api/make) ─────────────────────────────────────────────────
app.get("/api/make", (c) => {
  const id = c.req.query("id");
  if (!id) {
    return c.json({ plans: listPlans() });
  }
  const plan = getPlan(id);
  if (!plan) {
    return c.json({ error: "Plan not found" }, 404);
  }
  return c.json(plan);
});

app.post("/api/make", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { text?: string; stream?: boolean };
  const text = (body.text || "").trim();
  if (text.length < 6) {
    return c.json({ error: "Tell us a bit more: who it's for and what it does, in one line." }, 400);
  }

  const creds = extractCreds(c.req.raw.headers);

  if (body.stream) {
    return streamSSE(c, async (stream) => {
      try {
        const plan = await generateIdeaPlan(text, creds, (stage, label) => {
          void stream.writeSSE({
            event: "stage",
            data: JSON.stringify({ stage, label }),
          });
        });
        await stream.writeSSE({
          event: "done",
          data: JSON.stringify(plan),
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to generate plan";
        await stream.writeSSE({
          event: "error",
          data: JSON.stringify({ error: message }),
        });
      }
    });
  }

  try {
    const plan = await generateIdeaPlan(text, creds);
    return c.json(plan);
  } catch (err) {
    const message = err instanceof Error ? err.message : "failed";
    return c.json({ error: message }, 500);
  }
});

// ─── Beat a Site (/api/plot) ─────────────────────────────────────────────────
app.get("/api/plot", (c) => {
  const domain = c.req.query("domain");
  if (!domain) {
    return c.json({ plots: listPlots() });
  }
  const existing = getPlot(normalizeDomain(domain));
  if (!existing) {
    return c.json({ error: "Plot not found" }, 404);
  }
  return c.json(existing);
});

app.post("/api/plot", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    path?: string;
    domain?: string;
    fresh?: boolean;
    stream?: boolean;
  };
  const raw = (body.path || body.domain || "").trim();
  const domain = normalizeDomain(raw);

  if (!domain || !domain.includes(".")) {
    return c.json({ error: "Paste a valid domain, like calm.com or notion.so." }, 400);
  }

  const creds = extractCreds(c.req.raw.headers);

  if (!body.fresh) {
    const cached = getPlot(domain);
    if (cached && Date.now() - cached.createdAt < 1000 * 60 * 60 * 12) {
      if (body.stream) {
        return streamSSE(c, async (stream) => {
          await stream.writeSSE({ event: "stage", data: JSON.stringify({ stage: 2, label: "Loaded cached breakdown" }) });
          await stream.writeSSE({ event: "done", data: JSON.stringify(cached) });
        });
      }
      return c.json(cached);
    }
  }

  if (body.stream) {
    return streamSSE(c, async (stream) => {
      try {
        const breakdown = await generateSiteBreakdown(domain, creds, (stage, label) => {
          void stream.writeSSE({
            event: "stage",
            data: JSON.stringify({ stage, label }),
          });
        });
        await stream.writeSSE({
          event: "done",
          data: JSON.stringify(breakdown),
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to analyze site";
        await stream.writeSSE({
          event: "error",
          data: JSON.stringify({ error: message }),
        });
      }
    });
  }

  try {
    const breakdown = await generateSiteBreakdown(domain, creds);
    return c.json(breakdown);
  } catch (err) {
    const message = err instanceof Error ? err.message : "failed";
    return c.json({ error: message }, 500);
  }
});

// ─── Domain Availability Checker (/api/domains) ──────────────────────────────
app.post("/api/domains", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { domains?: string[] };
  const domains = Array.isArray(body.domains) ? body.domains : [];
  if (domains.length === 0) {
    return c.json({ results: [] });
  }
  const results = await checkDomains(domains);
  return c.json({ results });
});

// ─── Production Static Serving (SPA fallback) ────────────────────────────────
const distClientDir = path.resolve(process.cwd(), "dist/client");
if (fs.existsSync(distClientDir)) {
  app.use("/*", serveStatic({ root: "./dist/client" }));
  app.get("*", (c) => {
    const html = fs.readFileSync(path.join(distClientDir, "index.html"), "utf-8");
    return c.html(html);
  });
}

const port = Number(process.env.PORT || 47322);
console.log(`\n  ⚡ Plotted Open API listening on http://localhost:${port}`);
console.log(`     OpenRouter model: ${process.env.OPENROUTER_MODEL || DEFAULT_FREE_MODELS[0]}`);
console.log(`     OpenRouter key:   ${process.env.OPENROUTER_API_KEY ? "configured" : "not set (use .env or UI settings)"}\n`);

serve({
  fetch: app.fetch,
  port,
});
