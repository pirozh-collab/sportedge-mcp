"""Fetch live tennis matches and point-by-point data using SportEdge Stats API."""

import os
import requests

API_KEY = os.environ["SPORTEDGE_API_KEY"]
BASE_URL = "https://stats.sportedgeapi.com"
HEADERS = {"X-API-Key": API_KEY}


def main() -> None:
    live = requests.get(f"{BASE_URL}/v1/tennis/live", headers=HEADERS, timeout=15)
    live.raise_for_status()
    events = live.json().get("events", [])
    print(f"Live tennis matches: {len(events)}")

    if not events:
        return

    match = events[0]
    event_id = match["id"]
    print(f"Inspecting #{event_id}: {match['homeTeam']['name']} vs {match['awayTeam']['name']}")

    pbp = requests.get(f"{BASE_URL}/v1/event/{event_id}/point-by-point", headers=HEADERS, timeout=15)
    pbp.raise_for_status()
    sets = pbp.json().get("pointByPoint", [])
    print(f"Sets with point-by-point data: {len(sets)}")


if __name__ == "__main__":
    main()
