export interface SportEdgeConfig {
  apiKey: string;
  statsBaseUrl: string;
  oddsBaseUrl: string;
  tennisBaseUrl?: string;
  timeoutMs?: number;
}

export class SportEdgeError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "SportEdgeError";
  }
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): SportEdgeConfig {
  return {
    apiKey: (env.SPORTEDGE_API_KEY ?? "").trim(),
    statsBaseUrl: (env.SPORTEDGE_STATS_URL ?? "https://stats.sportedgeapi.com").replace(/\/+$/, ""),
    oddsBaseUrl: (env.SPORTEDGE_ODDS_URL ?? "https://odds.sportedgeapi.com").replace(/\/+$/, ""),
    tennisBaseUrl: (env.SPORTEDGE_TENNIS_URL ?? "https://tennis.sportedgeapi.com").replace(/\/+$/, ""),
    timeoutMs: Number(env.SPORTEDGE_TIMEOUT_MS ?? 20_000),
  };
}

export class SportEdgeClient {
  constructor(
    private readonly config: SportEdgeConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async request(
    api: "stats" | "odds" | "tennis",
    path: string,
    options: {
      method?: "GET" | "POST";
      query?: Record<string, string | number | boolean | undefined>;
      body?: unknown;
    } = {},
  ): Promise<unknown> {
    if (!this.config.apiKey) {
      throw new SportEdgeError(
        "SPORTEDGE_API_KEY is not set. Get a free 7-day API key (no credit card) at https://sportedgeapi.com/free-key",
        401,
      );
    }

    const base =
      api === "stats"
        ? this.config.statsBaseUrl
        : api === "odds"
          ? this.config.oddsBaseUrl
          : (this.config.tennisBaseUrl ?? "https://tennis.sportedgeapi.com");
    const url = new URL(`${base}${path.startsWith("/") ? path : `/${path}`}`);
    if (options.query) {
      for (const [key, value] of Object.entries(options.query)) {
        if (value !== undefined && value !== "") {
          url.searchParams.set(key, String(value));
        }
      }
    }

    const method = options.method ?? "GET";
    const headers: Record<string, string> = {
      "X-API-Key": this.config.apiKey,
      Accept: "application/json",
      "User-Agent": "sportedge-mcp/1.0.0",
    };
    let serializedBody: string | undefined;
    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
      serializedBody = JSON.stringify(options.body);
    }

    const res = await this.fetchImpl(url.toString(), {
      method,
      headers,
      body: serializedBody,
      signal: AbortSignal.timeout(this.config.timeoutMs ?? 20_000),
    });

    const text = await res.text();
    let parsed: unknown = text;
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      // Keep raw text if upstream did not return JSON
    }

    if (!res.ok) {
      if (res.status === 401) {
        throw new SportEdgeError(
          "Invalid or expired SPORTEDGE_API_KEY. Get a free 7-day key at https://sportedgeapi.com/free-key or renew at https://sportedgeapi.com/dashboard",
          401,
        );
      }
      if (res.status === 403) {
        throw new SportEdgeError(
          `Your API key scope does not include the ${api.toUpperCase()} API. Upgrade to the All-in-One Bundle (Save up to 25%) at https://sportedgeapi.com/#pricing`,
          403,
        );
      }
      if (res.status === 429) {
        const retry = res.headers.get("retry-after");
        throw new SportEdgeError(
          `Rate limit or daily quota exceeded${retry ? ` (retry after ${retry}s)` : ""}. Upgrade limits at https://sportedgeapi.com/#pricing`,
          429,
        );
      }
      throw new SportEdgeError(
        `SportEdge ${api} API error (${res.status}): ${typeof parsed === "string" ? parsed : JSON.stringify(parsed)}`,
        res.status,
      );
    }

    return parsed;
  }
}

export function formatToolResult(data: unknown, maxChars = 48_000): string {
  const json = JSON.stringify(data, null, 2);
  if (json.length <= maxChars) return json;
  return `${json.slice(0, maxChars)}\n... [truncated ${json.length - maxChars} chars; pass narrower filters like league, sport, or limit]`;
}
