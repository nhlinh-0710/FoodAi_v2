"""AT-19. Exercise full Gacha cycles on the release's unmodified seed catalog."""
from pathlib import Path
import os
import json

if not __debug__ or os.environ.get("FOODAI_QA") != "private-v2-test":
    raise SystemExit("Requires a private disposable v2 QA stack.")
from live import call, create

root = Path(__file__).resolve().parents[2]
recipes = json.loads((root / "apps/backend/src/main/resources/data/cook-home-recipes.v1.json").read_text(encoding="utf-8"))["recipes"]
titles = {r["recipeId"]: r["title"] for r in recipes}
assert len(titles) == 30
# Independently identified dishes containing the declared ingredients in the frozen JSON.
cases = {
    "shellfish": ("Giáp xác", {12, 16}),
    "egg": ("Trứng", {15, 30}),
    "soy": ("Đậu nành", {2, 14}),
}

def feed(client):
    data = call(client, "discovery/feed", params={"size": 50})
    assert data["totalElements"] == len(data["items"])
    return data

client = create()
try:
    initial = feed(client)
    assert {r["recipeId"] for r in initial["items"] if r.get("recipeId")} == set(titles)
    print("Unfiltered candidate count", initial["totalElements"])
    for keys in [("shellfish",), ("egg",), ("soy",), tuple(cases)]:
        forbidden = set().union(*(cases[k][1] for k in keys))
        call(client, "me/profile", {"allergyDeclarationStatus": "HAS_ALLERGIES",
             "allergies": [{"key": k, "label": cases[k][0]} for k in keys]}, "PATCH")
        filtered = feed(client)
        assert filtered["allergyContext"]["hasActiveAllergies"]
        assert all(row["ingredientCoverageStatus"] == "COMPLETE" for row in filtered["items"])
        ids = {row["recipeId"] for row in filtered["items"]}
        assert ids == set(titles) - forbidden, (keys, ids & forbidden, set(titles) - forbidden - ids)
        allowed = {row["dishKey"]: row["recipeId"] for row in filtered["items"]}
        assert len(allowed) == len(ids) == filtered["totalElements"]
        seen = []
        for i in range(len(ids)):
            data = call(client, "discovery/gacha", {
                "mode": "ALL", "excludeDishKeys": seen, "preferredTags": ["Tôm", "Trứng", "Đậu phụ"]})
            assert data["allergyContext"]["hasActiveAllergies"]
            assert data["poolSize"] == len(ids)
            assert data["remainingUnseenCount"] == len(ids) - i - 1
            row = data["dish"]
            assert row["ingredientCoverageStatus"] == "COMPLETE"
            assert row["dishKey"] not in seen and allowed[row["dishKey"]] == row["recipeId"]
            seen.append(row["dishKey"])
        assert set(seen) == set(allowed)
        again = call(client, "discovery/gacha", {"mode": "ALL", "excludeDishKeys": seen})
        assert again["dish"]["dishKey"] in allowed and again["dish"]["dishKey"] != seen[-1]
        print("PASS", "+".join(keys), "excluded recipes", sorted(forbidden), "unique picks", len(seen), "cycle reset valid")
finally:
    client.close()
