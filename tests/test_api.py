import pytest
from fastapi.testclient import TestClient
from api_server import app, MODELS_LOADED

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert "status" in response.json()
    assert response.json()["status"] == "healthy"

def test_metrics():
    response = client.get("/api/metrics")
    assert response.status_code == 200
    data = response.json()
    assert "xgboost" in data
    assert "random_forest" in data

@pytest.mark.skipif(not MODELS_LOADED, reason="Models not loaded")
def test_sample_genuine():
    response = client.get("/api/sample?type=genuine")
    assert response.status_code == 200
    data = response.json()
    assert data["actual_label"] == "genuine"
    assert "transaction" in data
    assert "Amount" in data["transaction"]

@pytest.mark.skipif(not MODELS_LOADED, reason="Models not loaded")
def test_predict():
    sample_res = client.get("/api/sample?type=genuine")
    transaction = sample_res.json()["transaction"]
    
    predict_res = client.post("/api/predict", json=transaction)
    assert predict_res.status_code == 200
    result = predict_res.json()
    assert "is_fraud" in result
    assert "risk_level" in result
    assert "top_shap_features" in result

def test_history():
    response = client.get("/api/history")
    assert response.status_code == 200
    data = response.json()
    assert "data" in data
    assert "total" in data
