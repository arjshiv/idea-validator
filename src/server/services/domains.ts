import dns from "node:dns/promises";

export interface DomainCheckResult {
  domain: string;
  available: boolean | null;
  status: "available" | "taken" | "unknown";
  buyUrl: string;
}

async function checkSingleDomain(raw: string): Promise<DomainCheckResult> {
  const domain = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0];

  const buyUrl = `https://www.namecheap.com/domains/registration/results/?domain=${encodeURIComponent(domain)}`;
  if (!domain || !domain.includes(".")) {
    return { domain, available: null, status: "unknown", buyUrl };
  }

  // Try free RDAP lookup first (accurate for .com/.net/.org/.app/.dev/.io/.ai)
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      redirect: "follow",
      signal: AbortSignal.timeout(4500),
    });
    if (res.status === 404) {
      return { domain, available: true, status: "available", buyUrl };
    }
    if (res.ok) {
      return { domain, available: false, status: "taken", buyUrl };
    }
  } catch {
    // Fallback to DNS NS/A lookup
  }

  try {
    await dns.resolve(domain, "NS");
    return { domain, available: false, status: "taken", buyUrl };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "ENOTFOUND" || code === "ENODATA") {
      return { domain, available: true, status: "available", buyUrl };
    }
    return { domain, available: null, status: "unknown", buyUrl };
  }
}

export async function checkDomains(domains: string[]): Promise<DomainCheckResult[]> {
  const unique = Array.from(new Set(domains.map((d) => d.trim().toLowerCase()).filter(Boolean))).slice(0, 12);
  return Promise.all(unique.map(checkSingleDomain));
}
