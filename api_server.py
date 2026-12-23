"""
FastAPI Backend for Credit Card Fraud Detection (FraudShield AI).
Serves the trained XGBoost model with train-only StandardScaler preprocessing,
SHAP feature attributions, authoritative metrics from models/metrics.json,
SQLite/Postgres persistence, optional Gemini AI explanations, and WebSocket streaming.
"""

import asyncio
import json
import os
import random
import time
import uuid
from datetime import datetime, timezone
from typing import Literal, Optional

import joblib
import numpy as np
import pandas as pd
import shap
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types
from pydantic import BaseModel
from sqlalchemy import case, func
from sqlalchemy.orm import Session

from database import engine, get_db
from models_db import Base, TransactionRecord

load_dotenv()

# Initialize DB tables
Base.metadata.create_all(bind=engine)

# Optional Gemini client
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
if GEMINI_API_KEY and GEMINI_API_KEY != "your_google_gemini_api_key_here":
    try:
        gemini_client = genai.Client(api_key=GEMINI_API_KEY)
    except Exception as e:
        print(f"Failed to initialize Gemini client: {e}")
        gemini_client = None
else:
    gemini_client = None

app = FastAPI(title="Fraud Detection API", version="2.1.0")

# Explicit CORS origins (never combine "*" with allow_credentials=True)
cors_origins_raw = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
cors_origins = [o.strip() for o in cors_origins_raw.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

FEATURE_NAMES = ["Time"] + [f"V{i}" for i in range(1, 29)] + ["Amount"]

xgb_model = None
scalers = None
metrics_data: Optional[dict] = None
explainer = None
sample_df: Optional[pd.DataFrame] = None
MODEL_THRESHOLD = 0.5
MODELS_LOADED = False
SCALERS_LOADED = False


def load_artifacts() -> None:
    global xgb_model, scalers, metrics_data, explainer, sample_df
    global MODEL_THRESHOLD, MODELS_LOADED, SCALERS_LOADED

    try:
        xgb_model = joblib.load("models/xgboost_model.pkl")
        explainer = shap.TreeExplainer(xgb_model)
        MODELS_LOADED = True
    except Exception as e:
        print(f"Warning: Could not load XGBoost model/SHAP: {e}")
        MODELS_LOADED = False

    try:
        scalers = joblib.load("models/scalers.pkl")
        SCALERS_LOADED = "Time" in scalers and "Amount" in scalers
    except Exception as e:
        print(f"Warning: Could not load scalers: {e}")
        scalers = None
        SCALERS_LOADED = False

    if os.path.exists("models/metrics.json"):
        try:
            with open("models/metrics.json", "r", encoding="utf-8") as f:
                metrics_data = json.load(f)
            MODEL_THRESHOLD = float(metrics_data["xgboost"]["threshold"])
        except Exception as e:
            print(f"Warning: Could not load metrics.json: {e}")
            metrics_data = None
    else:
        metrics_data = None

    # Prefer compact raw-scale sample CSV (included in models/, works without data/)
    if os.path.exists("models/sample_transactions.csv"):
        try:
            sample_df = pd.read_csv("models/sample_transactions.csv")
        except Exception as e:
            print(f"Warning: Could not load sample_transactions.csv: {e}")
            sample_df = None
    elif os.path.exists("data/X_test.csv") and os.path.exists("data/y_test.csv"):
        try:
            x_full = pd.read_csv("data/X_test.csv")
            y_full = pd.read_csv("data/y_test.csv").squeeze()
            fraud_idx = y_full[y_full == 1].index.tolist()[:500]
            genuine_pool = y_full[y_full == 0].index.tolist()
            genuine_idx = random.sample(genuine_pool, min(500, len(genuine_pool)))
            subset = x_full.loc[fraud_idx + genuine_idx].copy()
            if SCALERS_LOADED and scalers is not None:
                subset["Time"] = scalers["Time"].inverse_transform(subset[["Time"]])
                subset["Amount"] = scalers["Amount"].inverse_transform(subset[["Amount"]])
            subset["Class"] = y_full.loc[fraud_idx + genuine_idx].values
            sample_df = subset.reset_index(drop=True)
        except Exception as e:
            print(f"Warning: Could not load fallback data/: {e}")
            sample_df = None


load_artifacts()


def scale_value(col: str, raw_val: float) -> float:
    """Fast O(1) StandardScaler transform without pandas warning overhead."""
    if SCALERS_LOADED and scalers is not None:
        scaler = scalers[col]
        return float((raw_val - scaler.mean_[0]) / scaler.scale_[0])
    return float(raw_val)


def prepare_scaled_array(data: dict) -> np.ndarray:
    """Convert raw transaction dictionary into a scaled (1, 30) numpy array."""
    values = []
    for name in FEATURE_NAMES:
        val = float(data[name])
        if name in ("Time", "Amount"):
            val = scale_value(name, val)
        values.append(val)
    return np.array([values], dtype=np.float64)


def classify_risk(prob: float, threshold: float) -> str:
    if prob >= threshold:
        return "critical"
    if prob >= 0.6:
        return "high"
    if prob >= 0.3:
        return "medium"
    return "low"


def lookup_fraud_stats(amount: float) -> str:
    """Look up real historical fraud rate from dataset_stats / metrics.json."""
    buckets = (metrics_data or {}).get("dataset", {}).get("amount_fraud_rates", [])
    if not buckets:
        return "Historical amount-bucket statistics are unavailable."

    if amount < 10:
        idx = 0
    elif amount < 100:
        idx = 1
    elif amount < 1000:
        idx = 2
    else:
        idx = 3

    if idx < len(buckets):
        b = buckets[idx]
        return (
            f"Historical dataset fraud rate for amounts {b['bucket']} is "
            f"{b['fraud_rate_pct']:.3f}% ({b['fraud_cases']} fraud cases out of "
            f"{b['transactions']:,} transactions)."
        )
    return "Historical amount-bucket statistics are unavailable."


def run_model_inference(data: dict) -> tuple[float, bool, str, float, list[dict], str, float]:
    """Run scaling, XGBoost inference, and optional SHAP attribution with real timing."""
    t0 = time.perf_counter()
    arr = prepare_scaled_array(data)
    xgb_prob = float(xgb_model.predict_proba(arr)[0][1])
    is_fraud = xgb_prob >= MODEL_THRESHOLD
    risk_level = classify_risk(xgb_prob, MODEL_THRESHOLD)
    confidence = round((1.0 - abs(xgb_prob - (1.0 if is_fraud else 0.0))) * 100.0, 2)

    top_items: list[dict] = []
    top_str = ""
    if explainer is not None:
        shap_values = explainer.shap_values(arr)
        row_shap = shap_values[0] if np.ndim(shap_values) == 2 else shap_values
        feature_importance = sorted(
            zip(FEATURE_NAMES, row_shap), key=lambda x: abs(float(x[1])), reverse=True
        )[:5]
        top_items = [
            {"feature": f, "impact": round(float(v), 4)} for f, v in feature_importance
        ]
        top_str = ", ".join(
            [f"{item['feature']} (Impact: {item['impact']:+.4f})" for item in top_items[:3]]
        )

    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
    return xgb_prob, is_fraud, risk_level, confidence, top_items, top_str, elapsed_ms


class TransactionInput(BaseModel):
    Time: float
    V1: float
    V2: float
    V3: float
    V4: float
    V5: float
    V6: float
    V7: float
    V8: float
    V9: float
    V10: float
    V11: float
    V12: float
    V13: float
    V14: float
    V15: float
    V16: float
    V17: float
    V18: float
    V19: float
    V20: float
    V21: float
    V22: float
    V23: float
    V24: float
    V25: float
    V26: float
    V27: float
    V28: float
    Amount: float


class FeedbackInput(BaseModel):
    transaction_id: str
    feedback: Literal["up", "down"]


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy" if MODELS_LOADED else "degraded",
        "models_loaded": MODELS_LOADED,
        "scaler_loaded": SCALERS_LOADED,
        "gemini_enabled": gemini_client is not None,
        "model_name": "XGBoost",
        "threshold": MODEL_THRESHOLD,
        "sample_count": int(len(sample_df)) if sample_df is not None else 0,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/api/feedback")
def submit_feedback(feedback: FeedbackInput, db: Session = Depends(get_db)):
    record = (
        db.query(TransactionRecord)
        .filter(TransactionRecord.id == feedback.transaction_id)
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=404,
            detail=f"Transaction '{feedback.transaction_id}' not found in history database.",
        )
    record.feedback_rating = feedback.feedback
    db.commit()
    return {"status": "success", "transaction_id": feedback.transaction_id, "feedback": feedback.feedback}


@app.post("/api/predict")
def predict(transaction: TransactionInput, db: Session = Depends(get_db)):
    if not MODELS_LOADED or xgb_model is None:
        raise HTTPException(status_code=503, detail="Models not loaded")

    data = transaction.model_dump()
    (
        xgb_prob,
        is_fraud,
        risk_level,
        confidence,
        top_shap_items,
        top_features_str,
        prediction_time_ms,
    ) = run_model_inference(data)

    txn_id = str(uuid.uuid4())[:8].upper()

    ai_explanation = ""
    ai_thought_process = ""

    if gemini_client is not None:
        try:
            recent_txns = (
                db.query(TransactionRecord)
                .order_by(TransactionRecord.date.desc())
                .limit(3)
                .all()
            )
            if recent_txns:
                history_context = "Recent Logged Transactions (global demo log):\n" + "\n".join(
                    f"- ${tx.amount:.2f} at t={tx.time:.0f}s (Prediction: {tx.prediction}, Prob: {tx.probability:.2f}%)"
                    for tx in recent_txns
                )
            else:
                history_context = "No recent transactions logged yet."

            fraud_stats = lookup_fraud_stats(data["Amount"])

            prompt = f"""
You are a fraud detection analysis assistant.
Analyze this transaction and output a JSON object with exactly two keys:
1. "thought_process": Concise step-by-step reasoning based on the model probability, SHAP impacts, and historical bucket rate.
2. "explanation": A clear 1-2 sentence objective summary for the analyst.

Rules:
- NEVER make definitive accusatory claims; use probabilistic phrasing.
- Be concise, professional, and grounded only in the provided numbers.

Transaction Data:
- Amount: ${data['Amount']:.2f} (raw USD; scaled internally before scoring)
- Time elapsed: {data['Time']:.0f}s
- XGBoost Fraud Probability: {xgb_prob * 100:.2f}%
- Active Threshold: {MODEL_THRESHOLD * 100:.2f}%
- Risk Level: {risk_level}

Top SHAP Feature Contributions (positive pushes toward fraud, negative toward genuine):
{top_features_str}

Real Dataset Reference:
{fraud_stats}

{history_context}
"""
            response = gemini_client.models.generate_content(
                model="gemini-2.5-flash",
                contents=prompt,
                config=types.GenerateContentConfig(response_mime_type="application/json"),
            )
            result_json = json.loads((response.text or "{}").strip())
            ai_thought_process = str(result_json.get("thought_process", "No thought process returned."))
            ai_explanation = str(result_json.get("explanation", "No explanation returned."))
        except Exception as e:
            print(f"Gemini API Error: {e}")
            ai_explanation = "AI explanation failed due to a Gemini API error."
            ai_thought_process = "See backend server logs for API error details."
    else:
        ai_explanation = "AI explanation disabled. Configure GEMINI_API_KEY in .env to enable it."
        ai_thought_process = "Gemini client is not configured."

    record = TransactionRecord(
        id=txn_id,
        amount=float(data["Amount"]),
        time=float(data["Time"]),
        prediction="fraud" if is_fraud else "genuine",
        probability=round(xgb_prob * 100, 4),
        status="blocked" if is_fraud else "approved",
        risk_level=risk_level,
        threshold=MODEL_THRESHOLD,
        date=datetime.now(timezone.utc),
        ai_explanation=ai_explanation,
    )
    db.add(record)
    db.commit()

    return {
        "transaction_id": txn_id,
        "fraud_probability": round(xgb_prob * 100, 4),
        "is_fraud": is_fraud,
        "risk_level": risk_level,
        "threshold": MODEL_THRESHOLD,
        "prediction_time_ms": prediction_time_ms,
        "confidence": confidence,
        "model": "XGBoost",
        "top_shap_features": top_features_str,
        "top_shap_items": top_shap_items,
        "ai_explanation": ai_explanation,
        "ai_thought_process": ai_thought_process,
    }


@app.get("/api/metrics")
def get_metrics():
    if metrics_data is None:
        raise HTTPException(
            status_code=503,
            detail="Authoritative metrics file models/metrics.json not found. Run prepare_data.py and train_xgboost.py.",
        )
    return metrics_data


def pick_sample_row(label_type: str) -> dict:
    if sample_df is None or sample_df.empty:
        raise HTTPException(status_code=503, detail="Sample dataset not loaded")
    target = 1 if label_type == "fraud" else 0
    subset = sample_df[sample_df["Class"] == target]
    if subset.empty:
        raise HTTPException(status_code=404, detail=f"No {label_type} samples available")
    row = subset.sample(n=1).iloc[0]
    return {name: round(float(row[name]), 6) for name in FEATURE_NAMES}


@app.get("/api/sample")
def get_sample(type: Literal["genuine", "fraud"] = "genuine"):
    sample = pick_sample_row(type)
    return {"transaction": sample, "actual_label": type}


@app.get("/api/history")
def get_history(
    page: int = Query(1, ge=1),
    per_page: int = Query(10, ge=1, le=1000),
    search: Optional[str] = None,
    filter_status: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(TransactionRecord)

    if search:
        query = query.filter(TransactionRecord.id.ilike(f"%{search.strip()}%"))

    if filter_status and filter_status != "all":
        query = query.filter(TransactionRecord.status == filter_status)

    # True DB-wide aggregates over the filtered result set
    agg = query.with_entities(
        func.count(TransactionRecord.id),
        func.sum(case((TransactionRecord.prediction == "fraud", 1), else_=0)),
        func.sum(case((TransactionRecord.prediction == "genuine", 1), else_=0)),
        func.sum(
            case(
                (TransactionRecord.risk_level.in_(["high", "critical"]), 1),
                else_=0,
            )
        ),
        func.avg(TransactionRecord.probability),
        func.max(TransactionRecord.amount),
    ).one()

    total = int(agg[0] or 0)
    fraud_total = int(agg[1] or 0)
    genuine_total = int(agg[2] or 0)
    high_risk_total = int(agg[3] or 0)
    avg_probability = round(float(agg[4] or 0.0), 2)
    max_amount = round(float(agg[5] or 0.0), 2)

    risk_rows = (
        query.with_entities(TransactionRecord.risk_level, func.count(TransactionRecord.id))
        .group_by(TransactionRecord.risk_level)
        .all()
    )
    risk_counts = {str(level): int(cnt) for level, cnt in risk_rows if level}

    start = (page - 1) * per_page
    results = (
        query.order_by(TransactionRecord.date.desc())
        .offset(start)
        .limit(per_page)
        .all()
    )

    data = [
        {
            "id": r.id,
            "amount": r.amount,
            "time": r.time,
            "prediction": r.prediction,
            "probability": r.probability,
            "status": r.status,
            "risk_level": r.risk_level,
            "threshold": r.threshold,
            "date": r.date.isoformat() if r.date else "",
            "ai_explanation": r.ai_explanation,
            "feedback_rating": r.feedback_rating,
        }
        for r in results
    ]

    return {
        "data": data,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": max(1, (total + per_page - 1) // per_page),
        "summary": {
            "total": total,
            "fraud": fraud_total,
            "genuine": genuine_total,
            "high_risk": high_risk_total,
            "avg_probability": avg_probability,
            "max_amount": max_amount,
            "risk_distribution": {
                "low": risk_counts.get("low", 0),
                "medium": risk_counts.get("medium", 0),
                "high": risk_counts.get("high", 0),
                "critical": risk_counts.get("critical", 0),
            },
        },
    }


@app.websocket("/ws/live")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    if not MODELS_LOADED or xgb_model is None or sample_df is None:
        await websocket.close(code=1011, reason="Models or sample data not loaded")
        return

    try:
        while True:
            t_type = "fraud" if random.random() < 0.05 else "genuine"
            sample = pick_sample_row(t_type)

            t0 = time.perf_counter()
            arr = prepare_scaled_array(sample)
            xgb_prob = float(xgb_model.predict_proba(arr)[0][1])
            is_fraud = xgb_prob >= MODEL_THRESHOLD
            risk_level = classify_risk(xgb_prob, MODEL_THRESHOLD)
            confidence = round((1.0 - abs(xgb_prob - (1.0 if is_fraud else 0.0))) * 100.0, 2)
            elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)

            payload = {
                "id": f"LIVE-{str(uuid.uuid4())[:6].upper()}",
                "amount": sample["Amount"],
                "time": sample["Time"],
                "probability": round(xgb_prob * 100, 4),
                "is_fraud": is_fraud,
                "risk_level": risk_level,
                "confidence": confidence,
                "threshold": MODEL_THRESHOLD,
                "prediction_time_ms": elapsed_ms,
                "actual_label": t_type,
                "is_live": True,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
            await websocket.send_json(payload)
            await asyncio.sleep(random.uniform(1.0, 2.5))
    except WebSocketDisconnect:
        print("Client disconnected from live stream")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
