"""Scan cross-market +EV value signals between Pinnacle fair odds and Polymarket / Kalshi."""

import os
import requests

API_KEY = os.environ["SPORTEDGE_API_KEY"]
BASE_URL = "https://odds.sportedgeapi.com"
HEADERS = {"X-API-Key": API_KEY}


def scan_market(soft: str, min_edge: float = 0.02, limit: int = 10) -> None:
    resp = requests.get(
        f"{BASE_URL}/v1/value",
        headers=HEADERS,
        params={"soft": soft, "min_edge": min_edge, "limit": limit},
        timeout=15,
    )
    resp.raise_for_status()
    items = resp.json().get("items", [])
    print(f"\n=== Pinnacle -> {soft.upper()} (+EV >= {min_edge:.0%}, found {len(items)}) ===")
    for item in items[:5]:
        print(
            f"  {item.get('home')} vs {item.get('away')} | "
            f"{item.get('market_type')} {item.get('designation')} | "
            f"odds={item.get('soft_odds')} fair={item.get('fair_odds')} edge={item.get('edge', 0):.2%}"
        )


def main() -> None:
    scan_market("polymarket")
    scan_market("kalshi")


if __name__ == "__main__":
    main()
