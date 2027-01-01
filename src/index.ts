#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { formatToolResult, loadConfig, SportEdgeClient } from "./client.js";

export function createServer(client: SportEdgeClient): McpServer {
  const server = new McpServer({
    name: "sportedge-mcp",
    version: "1.1.0",
  });

  const runTool = async (fn: () => Promise<unknown>) => {
    try {
      const data = await fn();
      return { content: [{ type: "text" as const, text: formatToolResult(data) }] };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
    }
  };

  // --- Stats API Tools ---

  server.tool(
    "list_sports",
    "List all 23 sports supported by SportEdge Stats API (football, tennis, basketball, ice-hockey, esports, etc.).",
    {},
    async () => runTool(() => client.request("stats", "/v1/sports")),
  );

  server.tool(
    "get_live_matches",
    "Get currently live matches and scores for a sport (e.g. tennis, football, basketball, ice-hockey, esports).",
    {
      sport: z.string().min(2).max(40).describe("Sport slug, e.g. 'tennis', 'football', 'basketball', 'ice-hockey', 'esports'"),
    },
    async ({ sport }) => runTool(() => client.request("stats", `/v1/${encodeURIComponent(sport)}/live`)),
  );

  server.tool(
    "get_scheduled_matches",
    "Get scheduled matches for a given sport and date (YYYY-MM-DD).",
    {
      sport: z.string().min(2).max(40).describe("Sport slug, e.g. 'tennis', 'football', 'basketball'"),
      day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Date in YYYY-MM-DD format"),
    },
    async ({ sport, day }) =>
      runTool(() => client.request("stats", `/v1/${encodeURIComponent(sport)}/scheduled/${day}`)),
  );

  server.tool(
    "get_match_details",
    "Fetch detailed match data from SportEdge Stats API: full details, statistics, lineups, H2H, incidents, momentum graph, odds, or shotmap.",
    {
      event_id: z.number().int().positive().describe("Match event_id from get_live_matches or get_scheduled_matches"),
      section: z
        .enum(["details", "statistics", "lineups", "h2h", "incidents", "graph", "odds", "shotmap"])
        .default("details")
        .describe("Which data section to retrieve"),
    },
    async ({ event_id, section }) =>
      runTool(() => {
        switch (section) {
          case "details":
            return client.request("stats", `/v1/event/${event_id}`);
          case "statistics":
            return client.request("stats", `/v1/event/${event_id}/statistics`);
          case "odds":
            return client.request("stats", `/v1/event/${event_id}/odds`);
          case "incidents":
            return client.request("stats", `/v1/event/${event_id}/incidents`);
          case "graph":
            return client.request("stats", `/v1/event/${event_id}/graph`);
          case "lineups":
            return client.request("stats", "/v1/events/lineups", { query: { event_id } });
          case "h2h":
            return client.request("stats", "/v1/events/h2h-events", { query: { event_id } });
          case "shotmap":
            return client.request("stats", "/v1/events/shotmap", { query: { event_id } });
        }
      }),
  );

  server.tool(
    "get_tennis_analytics",
    "Deep tennis analytics: point-by-point match history, Tennis Power momentum series, or current ATP/WTA rankings.",
    {
      mode: z.enum(["point_by_point", "tennis_power", "rankings"]).describe("Tennis analytics mode"),
      event_id: z.number().int().positive().optional().describe("Required for point_by_point and tennis_power"),
      ranking_type: z.enum(["atp", "wta"]).default("atp").describe("Ranking tour when mode is 'rankings'"),
    },
    async ({ mode, event_id, ranking_type }) =>
      runTool(() => {
        if (mode === "rankings") {
          return client.request("stats", "/v1/rankings/current", { query: { ranking_type } });
        }
        if (!event_id) {
          throw new Error(`event_id is required when mode is '${mode}'. Get an event_id from get_live_matches(sport='tennis').`);
        }
        const subpath = mode === "point_by_point" ? "point-by-point" : "tennis-power";
        return client.request("stats", `/v1/event/${event_id}/${subpath}`);
      }),
  );

  server.tool(
    "search_sports",
    "Search players, teams, tournaments, and matches across all 23 sports.",
    {
      query: z.string().min(2).max(100).describe("Search term, e.g. 'Sinner', 'Arsenal', 'NBA'"),
    },
    async ({ query }) => runTool(() => client.request("stats", "/v1/search/all", { query: { q: query } })),
  );

  // --- Odds API Tools ---

  server.tool(
    "get_odds_leagues",
    "List leagues with active bookmaker & prediction market odds (Pinnacle, Polymarket, Kalshi, Kambi, Smarkets).",
    {
      sport: z.string().optional().describe("Optional sport filter, e.g. 'football', 'basketball', 'tennis', 'hockey'"),
      bookmaker: z.string().optional().describe("Optional bookmaker filter: 'pinnacle', 'polymarket', 'kalshi', 'kambi', 'smarkets'"),
      is_live: z.boolean().optional().describe("Filter only leagues with currently live matches"),
    },
    async ({ sport, bookmaker, is_live }) =>
      runTool(() => client.request("odds", "/v1/leagues", { query: { sport, bookmaker, is_live } })),
  );

  server.tool(
    "get_bookmaker_odds",
    "Get live and pre-match decimal odds from Pinnacle, Polymarket, Kalshi, Kambi & Smarkets plus no-vig Fair Odds (h2h, totals, spreads).",
    {
      sport: z.string().optional().describe("Sport filter, e.g. 'football', 'basketball', 'tennis', 'hockey'"),
      league: z.string().optional().describe("Optional league name filter"),
      bookmaker: z.string().optional().describe("Optional bookmaker filter: 'pinnacle', 'polymarket', 'kalshi', 'kambi', 'smarkets'"),
      markets: z.string().optional().describe("Comma-separated markets: 'h2h', 'totals', 'spreads'"),
      is_live: z.boolean().optional().describe("Filter live vs pre-match odds"),
      limit: z.number().int().min(1).max(100).default(20).describe("Max matches to return (1-100)"),
    },
    async ({ sport, league, bookmaker, markets, is_live, limit }) =>
      runTool(() =>
        client.request("odds", "/v1/odds", {
          query: { sport, league, bookmaker, markets, is_live, limit },
        }),
      ),
  );

  server.tool(
    "get_match_odds_history",
    "Get historical bookmaker odds snapshots for a specific Odds API match_id (1 request = 1 quota unit, no 10x multiplier).",
    {
      match_id: z.number().int().positive().describe("Odds API match_id from get_bookmaker_odds"),
      bookmaker: z.string().optional().describe("Optional bookmaker filter, e.g. 'pinnacle'"),
      market: z.string().optional().describe("Optional market filter, e.g. 'h2h', 'totals', 'spreads'"),
    },
    async ({ match_id, bookmaker, market }) =>
      runTool(() =>
        client.request("odds", `/v1/matches/${match_id}/odds/history`, {
          query: { bookmaker, market },
        }),
      ),
  );

  server.tool(
    "get_line_movements",
    "Detect sharp bookmaker line movements and steam moves over a recent time window.",
    {
      sport: z.string().optional().describe("Sport filter, e.g. 'soccer', 'basketball', 'tennis', 'hockey'"),
      window_minutes: z.number().int().min(5).max(1440).default(180).describe("Lookback window in minutes"),
      min_prob_shift: z.number().min(0.001).max(0.5).default(0.02).describe("Minimum implied probability shift"),
      limit: z.number().int().min(1).max(100).default(25).describe("Max movements to return"),
    },
    async ({ sport, window_minutes, min_prob_shift, limit }) =>
      runTool(() =>
        client.request("odds", "/v1/movements", {
          query: { sport, window_minutes, min_prob_shift, limit },
        }),
      ),
  );

  server.tool(
    "get_value_bets",
    "Find positive-EV value & arbitrage signals comparing Pinnacle fair probabilities against Polymarket, Kalshi, Kambi & Smarkets.",
    {
      sport: z.string().optional().describe("Optional sport filter"),
      soft: z.string().optional().describe("Target bookmaker/market, e.g. 'polymarket', 'kalshi', 'kambi', 'smarkets'"),
      min_edge: z.number().min(0).max(0.5).optional().describe("Minimum edge threshold, e.g. 0.02 for 2%"),
      include_live: z.boolean().optional().describe("Include in-play live value signals"),
      limit: z.number().int().min(1).max(100).default(25).describe("Max value bets to return"),
    },
    async ({ sport, soft, min_edge, include_live, limit }) =>
      runTool(() =>
        client.request("odds", "/v1/value", { query: { sport, soft, min_edge, include_live, limit } }),
      ),
  );

  server.tool(
    "evaluate_clv",
    "Evaluate Closing Line Value (CLV) and expected ROI for one or more bets against closing fair odds.",
    {
      bets: z
        .array(
          z.object({
            match_id: z.number().int().positive(),
            market: z.string(),
            selection: z.string(),
            taken_odds: z.number().positive(),
            line: z.number().optional(),
            bookmaker: z.string().optional(),
          }),
        )
        .min(1)
        .max(100)
        .describe("List of bets to evaluate against closing lines"),
    },
    async ({ bets }) =>
      runTool(() => client.request("odds", "/v1/clv/evaluate", { method: "POST", body: { bets } })),
  );

  // --- Esports API Tools (CS2, Dota 2, LoL + Pinnacle/Kambi Odds) ---

  server.tool(
    "get_esports_matches",
    "Get live, upcoming, or finished CS2, Dota 2 & League of Legends matches with optional Pinnacle/Kambi sharp odds & value edges.",
    {
      game: z.string().optional().describe("Game filter: 'cs2', 'dota2', 'lol', or comma-separated"),
      status: z.enum(["all", "live", "upcoming", "finished"]).default("all").describe("Match status filter"),
      include_odds: z.boolean().default(true).describe("Include Pinnacle & Kambi odds and value_edges"),
      limit: z.number().int().min(1).max(100).default(20).describe("Max matches to return"),
    },
    async ({ game, status, include_odds, limit }) =>
      runTool(() =>
        client.request("stats", "/v1/esports/matches", {
          query: { game, status, include: include_odds ? "odds" : undefined, limit },
        }),
      ),
  );

  server.tool(
    "get_esports_odds",
    "Get paired Pinnacle & Kambi esports odds (CS2, Dota 2, LoL, Valorant) with devigged Fair Odds and value_edges.",
    {
      game: z.string().optional().describe("Game filter: 'cs2', 'dota2', 'lol', 'valorant'"),
      is_live: z.boolean().optional().describe("Filter live vs pre-match"),
      limit: z.number().int().min(1).max(100).default(20).describe("Max events to return"),
    },
    async ({ game, is_live, limit }) =>
      runTool(() => client.request("stats", "/v1/esports/odds", { query: { game, is_live, limit } })),
  );

  // --- Tennis Analytics API Tools (Surface Elo, CSI, Markov Simulator) ---

  server.tool(
    "get_tennis_elo_rankings",
    "Get calibrated ATP & WTA Surface Elo rankings (overall, hard, clay, grass, indoor_hard) from 47,000+ tennis matches.",
    {
      surface: z.enum(["overall", "hard", "clay", "grass", "indoor_hard"]).default("hard").describe("Surface track"),
      tour: z.enum(["ATP", "WTA"]).optional().describe("Optional tour filter"),
      limit: z.number().int().min(1).max(100).default(20).describe("Number of players to return"),
    },
    async ({ surface, tour, limit }) =>
      runTool(() => client.request("tennis", "/v1/rankings/elo", { query: { surface, tour, limit } })),
  );

  server.tool(
    "predict_tennis_match",
    "Run SportEdge's calibrated Markov tennis match simulator (Surface Elo, Fatigue, Court Speed Index) for win probabilities, exact set scores, game totals & spreads.",
    {
      player1_id: z.number().int().positive().describe("First player ID (from get_tennis_elo_rankings)"),
      player2_id: z.number().int().positive().describe("Second player ID (from get_tennis_elo_rankings)"),
      surface: z.enum(["HARD", "CLAY", "GRASS", "INDOOR_HARD"]).default("HARD").describe("Court surface"),
      best_of: z.number().int().min(3).max(5).default(3).describe("Match format: 3 or 5 sets"),
    },
    async ({ player1_id, player2_id, surface, best_of }) =>
      runTool(() =>
        client.request("tennis", "/v1/h2h/predict", {
          query: { player1_id, player2_id, surface, best_of },
        }),
      ),
  );

  return server;
}

async function main() {
  const client = new SportEdgeClient(loadConfig());
  const server = createServer(client);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

// Only start stdio transport when invoked directly as CLI
const isDirectRun =
  process.argv[1] &&
  (process.argv[1].endsWith("index.js") || process.argv[1].endsWith("index.ts"));

if (isDirectRun) {
  main().catch((err) => {
    console.error("sportedge-mcp fatal error:", err);
    process.exit(1);
  });
}
