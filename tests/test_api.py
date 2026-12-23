import json
import os
import tempfile

# Point api_server at a temporary SQLite database before importing app
_TMP_DIR = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(_TMP_DIR.name, 'test_fraud.sqlite')}"

import pytest
from fastapi.testclient import TestClient

from api_server import MODELS_LOADED, SCALERS_LOADED, app
from database import engine

client = TestClient(app)


@pytest.fixture(scope="session", autouse=True)
def _dispose_engine():
    yield
    engine.dispose()


def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "healthy"
    assert "models_loaded" in body
    assert "scaler_loaded" in body
    assert "gemini_enabled" in body
    assert "threshold" in body
    assert "sample_count" in body


def test_metrics_match_file():
    response = client.get("/api/metrics")
    assert response.status_code == 200
    api_data = response.json()
    with open("models/metrics.json", "r", encoding="utf-8") as f:
        disk_data = json.load(f)
    assert api_data == disk_data
    assert "amount_fraud_rates" in api_data["dataset"]
    assert "hourly_volume" in api_data["dataset"]


@pytest.mark.skipif(not MODELS_LOADED or not SCALERS_LOADED, reason="Model/scalers not loaded")
def test_sample_returns_raw_scale():
    response = client.get("/api/sample?type=genuine")
    assert response.status_code == 200
    data = response.json()
    assert data["actual_label"] == "genuine"
    txn = data["transaction"]
    # Raw Time >= 0 and raw Amount >= 0 (unlike z-score scaled values)
    assert txn["Time"] >= 0
    assert txn["Amount"] >= 0


@pytest.mark.skipif(not MODELS_LOADED or not SCALERS_LOADED, reason="Model/scalers not loaded")
def test_predict_feedback_and_history():
    sample_res = client.get("/api/sample?type=genuine")
    assert sample_res.status_code == 200
    txn = sample_res.json()["transaction"]

    predict_res = client.post("/api/predict", json=txn)
    assert predict_res.status_code == 200
    result = predict_res.json()
    txn_id = result["transaction_id"]
    assert isinstance(result["prediction_time_ms"], (int, float))
    assert result["prediction_time_ms"] >= 0
    assert len(result["top_shap_items"]) > 0
    assert "ai_explanation" in result

    # Valid feedback succeeds
    fb_ok = client.post("/api/feedback", json={"transaction_id": txn_id, "feedback": "up"})
    assert fb_ok.status_code == 200
    assert fb_ok.json()["feedback"] == "up"

    # Unknown transaction ID returns 404
    fb_missing = client.post("/api/feedback", json={"transaction_id": "DOESNOTEXIST", "feedback": "up"})
    assert fb_missing.status_code == 404

    # Invalid feedback rating returns 422
    fb_bad = client.post("/api/feedback", json={"transaction_id": txn_id, "feedback": "invalid"})
    assert fb_bad.status_code == 422

    # History returns true DB-wide summary and stored fields
    hist_res = client.get("/api/history?page=1&per_page=10")
    assert hist_res.status_code == 200
    hist = hist_res.json()
    assert hist["total"] >= 1
    assert hist["summary"]["total"] == hist["total"]
    row = next(r for r in hist["data"] if r["id"] == txn_id)
    assert row["amount"] == pytest.approx(txn["Amount"])
    assert row["feedback_rating"] == "up"
    assert "ai_explanation" in row


@pytest.mark.skipif(not MODELS_LOADED or not SCALERS_LOADED, reason="Model/scalers not loaded")
def test_websocket_live_stream():
    with client.websocket_connect("/ws/live") as ws:
        payload = ws.receive_json()
        assert payload["is_live"] is True
        assert payload["amount"] >= 0
        assert "risk_level" in payload
        assert "confidence" in payload
        assert "prediction_time_ms" in payload
