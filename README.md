# SportEdge MCP Server

Official **Model Context Protocol (MCP)** server for **[SportEdge API](https://sportedgeapi.com)** — connect Claude Desktop, Cursor, Windsurf, VS Code, or any MCP-compatible AI agent to live sports data across **23 sports**, deep **point-by-point tennis analytics**, and **bookmaker odds / Fair Odds / CLV**.

- **Free 7-Day API Key (100 req/day per API, no credit card):** https://sportedgeapi.com/free-key
- **Direct Plans & Bundle (Save up to 25%, Crypto Checkout):** https://sportedgeapi.com/#pricing
- **Interactive Swagger Docs:** [Stats API](https://stats.sportedgeapi.com/docs) · [Odds API](https://odds.sportedgeapi.com/docs)
- **Try Free on RapidAPI:** [SportEdge Stats API](https://rapidapi.com/pirozhk/api/sportedge-stats-api) · [SportEdge Odds API](https://rapidapi.com/pirozhk/api/sportedge-odds-api)

---

## Quick Setup (`npx`)

Get your `SPORTEDGE_API_KEY` at **[sportedgeapi.com/free-key](https://sportedgeapi.com/free-key)** (one Bundle key works for both Stats and Odds APIs).

### Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "sportedge": {
      "command": "npx",
      "args": ["-y", "sportedge-mcp"],
      "env": {
        "SPORTEDGE_API_KEY": "sk_live_your_key_here"
      }
    }
  }
}
```

### Cursor / Windsurf / Antigravity (`mcp.json`)

```json
{
  "mcpServers": {
    "sportedge": {
      "command": "npx",
      "args": ["-y", "sportedge-mcp"],
      "env": {
        "SPORTEDGE_API_KEY": "sk_live_your_key_here"
      }
    }
  }
}
```

---

## Available MCP Tools (16)

### Stats & Tennis API (`stats.sportedgeapi.com`)
| Tool | Description |
| :--- | :--- |
| `list_sports` | List all 23 supported sports (`football`, `tennis`, `basketball`, `ice-hockey`, `esports`, etc.) |
| `get_live_matches` | Currently live matches and scores for any sport |
| `get_scheduled_matches` | Daily match schedule (`YYYY-MM-DD`) for any sport |
| `get_match_details` | Full match details, statistics, lineups, H2H, incidents, momentum graph, odds, or xG shotmap |
| `get_tennis_analytics` | Deep tennis **point-by-point** history, **Tennis Power** momentum series, and **ATP/WTA rankings** |
| `search_sports` | Search players, teams, tournaments, and events across all 23 sports |

### Bookmaker Odds & Prediction Markets (`odds.sportedgeapi.com`)
| Tool | Description |
| :--- | :--- |
| `get_odds_leagues` | List active leagues across **Pinnacle**, **Polymarket**, **Kalshi**, **Kambi** & **Smarkets** |
| `get_bookmaker_odds` | Live & pre-match decimal odds (`h2h`, `totals`, `spreads`) + **no-vig Fair Odds** |
| `get_match_odds_history` | Historical odds snapshots (`1 request = 1 quota unit`, no 10x historical multipliers) |
| `get_line_movements` | Sharp bookmaker line movements and steam moves |
| `get_value_bets` | Cross-market `+EV` value signals (**Pinnacle ↔ Polymarket / Kalshi / Kambi / Smarkets**) |
| `evaluate_clv` | Evaluate **Closing Line Value (CLV)** and expected ROI for your bets |

### Esports API (`stats.sportedgeapi.com/v1/esports/*`)
| Tool | Description |
| :--- | :--- |
| `get_esports_matches` | CS2, Dota 2 & League of Legends matches with maps, rounds, drafts & Pinnacle/Kambi odds |
| `get_esports_odds` | Paired Pinnacle & Kambi esports odds (CS2, Dota 2, LoL, Valorant) with Fair Odds & `value_edges` |

### Tennis Analytics API (`tennis.sportedgeapi.com`)
| Tool | Description |
| :--- | :--- |
| `get_tennis_elo_rankings` | Calibrated ATP & WTA **Surface Elo** rankings (Hard, Clay, Grass, Indoor) from 47,000+ matches |
| `predict_tennis_match` | **Markov Match Simulator** (Surface Elo + Fatigue + CSI): win probs, exact set scores, game totals & spreads |

---

## Example Prompts for Your AI Assistant

- *"What ATP/WTA tennis matches are live right now? Pull the point-by-point history for the closest match."*
- *"Show me today's Premier League bookmaker odds and no-vig Fair Odds from Pinnacle."*
- *"Find the sharpest football line movements in the last 3 hours."*
- *"Search for Jannik Sinner and check current ATP rankings."*

---

## Python Quickstart Examples

See [`examples/`](./examples):
- [`examples/polymarket_kalshi_ev.py`](./examples/polymarket_kalshi_ev.py) — Scan cross-market `+EV` signals between **Pinnacle** and **Polymarket / Kalshi**
- [`examples/tennis_live_pbp.py`](./examples/tennis_live_pbp.py) — Fetch live tennis matches and inspect point-by-point data
- [`examples/fair_odds_clv.py`](./examples/fair_odds_clv.py) — Query decimal bookmaker odds, no-vig Fair Odds, and line movements

---

## Local Development

```bash
npm install
npm run build
npm test
```

## Support

- **Email:** `support@sportedgeapi.com`
- **Telegram:** `@SportEdgeApiBot`
- **Website:** https://sportedgeapi.com
