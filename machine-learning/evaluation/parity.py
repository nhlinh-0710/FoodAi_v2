"""Run from apps/ai-service using python - < ../../machine-learning/evaluation/parity.py.
Exercise the actual model, not a test double. Compare detections, not a ground truth score.
"""
import json
import os
from pathlib import Path
import secrets
from fastapi.testclient import TestClient
from app.main import app

root = Path.cwd().parents[1]
fixtures = root / "tests/fixtures"
baseline = [json.loads(line) for line in (root / "docs/evidence/ai.jsonl").read_text().splitlines()]
expected = {row["file"]: row["instances"] for row in baseline if "file" in row}
if not expected or set(expected) != {file.name for file in fixtures.glob("*.png")}:
    raise RuntimeError("Fixture set differs from R2")
os.environ["FOODAI_AI_API_KEY"] = secrets.token_hex(32)
failures = []
with TestClient(app) as api:
    health = api.get("/health").json()
    if not health["model_loaded"] or health["model_task"] != "segment" or health["class_count"] != 20:
        raise RuntimeError("Model failed startup checks")
    for name, reference in sorted(expected.items()):
        response = api.post("/api/v1/recognize", files={"file": (name, (fixtures / name).read_bytes(), "image/png")},
                            headers={"X-API-Key": os.environ["FOODAI_AI_API_KEY"]})
        response.raise_for_status()
        actual = [[p["food_name"], p["confidence"], p["has_mask"]] for p in response.json()["predictions"]]
        match = (len(actual) == len(reference)
                 and all(label == old_label and mask == old_mask and abs(score - old_score) <= 0.001
                         for (label, score, mask), (old_label, old_score, old_mask) in zip(actual, reference)))
        print(json.dumps({"file": name, "instances": actual, "matches_r2": match}), flush=True)
        if not match:
            failures.append(name)
if failures:
    raise RuntimeError("Review model output differences for " + ", ".join(failures))
