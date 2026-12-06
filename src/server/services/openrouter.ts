export const DEFAULT_FREE_MODELS = [
  "openrouter/free",
  "google/gemma-4-26b-a4b-it:free",
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "baidu/ernie-5.5-flash-preview:free",
];

export interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface OpenRouterResult<T> {
  data: T;
  model: string;
}

function getCandidateModels(preferred?: string): string[] {
  const envModel = preferred?.trim() || process.env.OPENROUTER_MODEL?.trim();
  const list = envModel ? [envModel, ...DEFAULT_FREE_MODELS] : [...DEFAULT_FREE_MODELS];
  return Array.from(new Set(list));
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  // Strip <think>...</think> reasoning blocks if a reasoning model emitted them
  const withoutThink = trimmed.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

  // Strip fenced ```json ... ``` blocks
  const fenceMatch = withoutThink.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : withoutThink;

  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

function parseJsonLenient<T>(raw: string): T {
  const extracted = extractJsonObject(raw);
  try {
    return JSON.parse(extracted) as T;
  } catch {
    // Try fixing common trailing commas from free LLMs
    const cleaned = extracted.replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(cleaned) as T;
  }
}

export async function callOpenRouterJson<T>(
  messages: OpenRouterMessage[],
  options?: {
    apiKeyOverride?: string;
    modelOverride?: string;
    maxTokens?: number;
    temperature?: number;
  },
): Promise<OpenRouterResult<T>> {
  const apiKey = options?.apiKeyOverride?.trim() || process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY_MISSING");
  }

  const candidates = getCandidateModels(options?.modelOverride);
  let lastError: Error = new Error("All free OpenRouter models failed");

  for (const model of candidates) {
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://github.com/arjshiv/idea-validator",
          "X-Title": "Plotted Open (Idea Validator)",
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: options?.temperature ?? 0.55,
          max_tokens: options?.maxTokens ?? 3200,
          response_format: { type: "json_object" },
        }),
        signal: AbortSignal.timeout(45_000),
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => "");
        // If 400 because response_format isn't supported by a specific free route, retry same model without response_format
        if (response.status === 400 && /response_format|json_object/i.test(errText)) {
          const retry = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
              "HTTP-Referer": "https://github.com/arjshiv/idea-validator",
              "X-Title": "Plotted Open (Idea Validator)",
            },
            body: JSON.stringify({
              model,
              messages,
              temperature: options?.temperature ?? 0.55,
              max_tokens: options?.maxTokens ?? 3200,
            }),
            signal: AbortSignal.timeout(45_000),
          });
          if (retry.ok) {
            const payload = (await retry.json()) as {
              model?: string;
              choices?: Array<{ message?: { content?: string } }>;
            };
            const content = payload.choices?.[0]?.message?.content;
            if (content) {
              return {
                data: parseJsonLenient<T>(content),
                model: payload.model || model,
              };
            }
          }
        }

        if (response.status === 401 || response.status === 403) {
          throw new Error(`OpenRouter auth failed (${response.status}): check OPENROUTER_API_KEY`);
        }

        lastError = new Error(`Model ${model} returned HTTP ${response.status}: ${errText.slice(0, 180)}`);
        continue;
      }

      const payload = (await response.json()) as {
        model?: string;
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = payload.choices?.[0]?.message?.content;
      if (!content) {
        lastError = new Error(`Model ${model} returned empty content`);
        continue;
      }

      const parsed = parseJsonLenient<T>(content);
      return {
        data: parsed,
        model: payload.model || model,
      };
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      if (error.message.includes("OpenRouter auth failed")) {
        throw error;
      }
      lastError = error;
    }
  }

  throw lastError;
}
