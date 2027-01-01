"""Fetch decimal bookmaker odds, no-vig Fair Odds, and sharp line movements using SportEdge Odds API."""

import os
import requests

API_KEY = os.environ["SPORTEDGE_API_KEY"]
BASE_URL = "https://odds.sportedgeapi.com"
HEADERS = {"X-API-Key": API_KEY}


def main() -> None:
    odds = requests.get(
        f"{BASE_URL}/v1/odds",
        headers=HEADERS,
        params={"sport": "football", "markets": "h2h,totals", "limit": 5},
        timeout=15,
    )
    odds.raise_for_status()
    print("Sample odds:", odds.json())

    moves = requests.get(
        f"{BASE_URL}/v1/movements",
        headers=HEADERS,
        params={"sport": "soccer", "window_minutes": 180, "min_prob_shift": 0.02, "limit": 5},
        timeout=15,
    )
    moves.raise_for_status()
    print("Recent sharp movements:", moves.json())


if __name__ == "__main__":
    main()
