r"""End-to-end API smoke test against the FastAPI app (no live server needed).

Run from the backend directory:
    .\.venv\Scripts\python.exe scripts\smoke_test.py

If a trained checkpoint is present, the test also uploads one image from the
held-out dataset split and exercises prediction, Grad-CAM, PDF report, history
detail, and deletion. Without a checkpoint the prediction call is skipped.
"""

from __future__ import annotations

import sys
from pathlib import Path

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from app.config import CHECKPOINT_PATH  # noqa: E402
from app.main import app  # noqa: E402

TEST_IMAGE_DIR = BACKEND_DIR / "data" / "raw" / "sugarcane-leaf" / "test"


def check(label: str, condition: bool, detail: str = "") -> None:
    status = "PASS" if condition else "FAIL"
    print(f"[{status}] {label}{(' — ' + detail) if detail else ''}")
    if not condition:
        raise SystemExit(1)


def main() -> None:
    with TestClient(app, raise_server_exceptions=False) as client:
        response = client.get("/api/health")
        check("health", response.status_code == 200 and response.json().get("status") == "ok", str(response.json()))

        response = client.get("/api/model-info")
        payload = response.json()
        check("model-info", response.status_code == 200, f"classes={payload.get('class_count')}")
        check("model-info metrics present", "metrics" in payload)

        response = client.get("/api/diseases")
        diseases = response.json().get("diseases", [])
        check("diseases", response.status_code == 200 and len(diseases) >= 5, f"{len(diseases)} profiles")

        response = client.get("/api/history")
        check("history", response.status_code == 200 and "items" in response.json())

        response = client.get("/api/analytics")
        check("analytics", response.status_code == 200 and "summary" in response.json())

        response = client.post("/api/chat", json={"message": "How do I treat red rot?"})
        check("chat", response.status_code == 200 and bool(response.json().get("reply")))

        response = client.get("/api/diseases/red-rot")
        check("disease detail", response.status_code == 200)

        response = client.get("/api/diseases/not-a-disease")
        check("disease 404", response.status_code == 404)

        if not CHECKPOINT_PATH.exists():
            print("[SKIP] prediction — no models/caneguard.pt checkpoint yet")
            return

        images = sorted(TEST_IMAGE_DIR.rglob("*.jpg"))
        if not images:
            print("[SKIP] prediction — no held-out images available")
            return

        image_path = images[0]
        with open(image_path, "rb") as handle:
            response = client.post(
                "/api/predict",
                files={"file": (image_path.name, handle.read(), "image/jpeg")},
                data={"state": "Maharashtra", "variety": "Co 86032", "growth_stage": "Grand Growth"},
            )
        check("predict", response.status_code == 200, str(response.json())[:160] if response.status_code != 200 else "")
        result = response.json()
        scan_id = result["scan_id"]
        check("predict has top-3", len(result.get("predictions", [])) == 3)
        check("predict has heatmap", bool(result.get("heatmap_url")))
        check("predict metrics", 0 <= float(result.get("confidence", -1)) <= 100)

        response = client.get(f"/api/report/{scan_id}")
        check("pdf report", response.status_code == 200 and response.headers.get("content-type") == "application/pdf")

        response = client.get(f"/api/history/{scan_id}")
        check("history detail", response.status_code == 200 and response.json().get("scan_id") == scan_id)

        response = client.get("/api/analytics")
        check("analytics after scan", response.status_code == 200 and response.json()["summary"]["total_scans"] >= 1)

        response = client.delete(f"/api/history/{scan_id}")
        check("history delete", response.status_code == 200)


if __name__ == "__main__":
    main()
