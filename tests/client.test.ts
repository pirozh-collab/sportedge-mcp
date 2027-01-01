import assert from "node:assert/strict";
import test from "node:test";
import { formatToolResult, SportEdgeClient, SportEdgeError } from "../src/client.js";
import { createServer } from "../src/index.js";

test("SportEdgeClient rejects when SPORTEDGE_API_KEY is missing", async () => {
  const client = new SportEdgeClient({
    apiKey: "",
    statsBaseUrl: "https://stats.sportedgeapi.com",
    oddsBaseUrl: "https://odds.sportedgeapi.com",
  });
  await assert.rejects(
    () => client.request("stats", "/v1/sports"),
    (err: unknown) => err instanceof SportEdgeError && err.status === 401 && err.message.includes("free-key"),
  );
});

test("SportEdgeClient sends X-API-Key and query params to Stats and Odds APIs", async () => {
  const calls: Array<{ url: string; headers: Record<string, string>; method?: string }> = [];
  const mockFetch: typeof fetch = async (input, init) => {
    calls.push({
      url: String(input),
      headers: (init?.headers ?? {}) as Record<string, string>,
      method: init?.method,
    });
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  const client = new SportEdgeClient(
    {
      apiKey: "sk_live_test123",
      statsBaseUrl: "https://stats.sportedgeapi.com",
      oddsBaseUrl: "https://odds.sportedgeapi.com",
    },
    mockFetch,
  );

  const res1 = await client.request("stats", "/v1/search/all", { query: { q: "Sinner" } });
  assert.deepEqual(res1, { ok: true });
  assert.equal(calls[0].url, "https://stats.sportedgeapi.com/v1/search/all?q=Sinner");
  assert.equal(calls[0].headers["X-API-Key"], "sk_live_test123");

  const res2 = await client.request("odds", "/v1/odds", { query: { sport: "football", limit: 5 } });
  assert.deepEqual(res2, { ok: true });
  assert.equal(calls[1].url, "https://odds.sportedgeapi.com/v1/odds?sport=football&limit=5");
});

test("SportEdgeClient maps 403 scope error to helpful upgrade message", async () => {
  const mockFetch: typeof fetch = async () => new Response('{"detail":"Scope not allowed"}', { status: 403 });
  const client = new SportEdgeClient(
    {
      apiKey: "sk_live_stats_only",
      statsBaseUrl: "https://stats.sportedgeapi.com",
      oddsBaseUrl: "https://odds.sportedgeapi.com",
    },
    mockFetch,
  );
  await assert.rejects(
    () => client.request("odds", "/v1/odds"),
    (err: unknown) => err instanceof SportEdgeError && err.status === 403 && err.message.includes("Bundle"),
  );
});

test("formatToolResult truncates oversized payloads cleanly", () => {
  const big = { text: "a".repeat(200) };
  const out = formatToolResult(big, 80);
  assert.ok(out.includes("[truncated"));
});

test("createServer instantiates MCP server cleanly", () => {
  const client = new SportEdgeClient({
    apiKey: "sk_live_test",
    statsBaseUrl: "https://stats.sportedgeapi.com",
    oddsBaseUrl: "https://odds.sportedgeapi.com",
  });
  const server = createServer(client);
  assert.ok(server);
});
