import fs from "node:fs";
import path from "node:path";
import type { GeneratedPlan, SiteBreakdown } from "../../shared/types.ts";

const DATA_DIR = path.resolve(process.cwd(), ".data");
const PLANS_FILE = path.join(DATA_DIR, "plans.json");
const PLOTS_FILE = path.join(DATA_DIR, "plots.json");

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJson<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
  } catch {
    return fallback;
  }
}

function writeJson(filePath: string, value: unknown) {
  ensureDir();
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2), "utf-8");
}

export function savePlan(plan: GeneratedPlan): void {
  const all = readJson<Record<string, GeneratedPlan>>(PLANS_FILE, {});
  all[plan.id] = plan;
  writeJson(PLANS_FILE, all);
}

export function getPlan(id: string): GeneratedPlan | undefined {
  const all = readJson<Record<string, GeneratedPlan>>(PLANS_FILE, {});
  return all[id];
}

export function listPlans(): GeneratedPlan[] {
  const all = readJson<Record<string, GeneratedPlan>>(PLANS_FILE, {});
  return Object.values(all).sort((a, b) => b.createdAt - a.createdAt);
}

export function savePlot(plot: SiteBreakdown): void {
  const all = readJson<Record<string, SiteBreakdown>>(PLOTS_FILE, {});
  all[plot.domain.toLowerCase()] = plot;
  writeJson(PLOTS_FILE, all);
}

export function getPlot(domain: string): SiteBreakdown | undefined {
  const all = readJson<Record<string, SiteBreakdown>>(PLOTS_FILE, {});
  return all[domain.toLowerCase()];
}

export function listPlots(): SiteBreakdown[] {
  const all = readJson<Record<string, SiteBreakdown>>(PLOTS_FILE, {});
  return Object.values(all).sort((a, b) => b.createdAt - a.createdAt);
}
