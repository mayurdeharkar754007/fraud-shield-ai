"""
Re-evaluate saved XGBoost and Random Forest models on the held-out test set
using the saved threshold from models/metrics.json (or 0.5 fallback), and
print exact confusion matrix & classification report.
"""

import json
import os
import joblib
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.metrics import (
    accuracy_score,
    auc,
    classification_report,
    confusion_matrix,
    f1_score,
    matthews_corrcoef,
    precision_recall_curve,
    precision_score,
    recall_score,
)


def evaluate_model(name: str, model_path: str, X_test: pd.DataFrame, y_test: np.ndarray, threshold: float, prefix: str, cmap: str, color: str) -> dict:
    print(f"\n=== {name} ({model_path}) @ threshold={threshold:.4f} ===")
    model = joblib.load(model_path)
    y_proba = model.predict_proba(X_test)[:, 1]
    y_pred = (y_proba >= threshold).astype(int)

    precision, recall, _ = precision_recall_curve(y_test, y_proba)
    auprc = float(auc(recall, precision))
    cm = confusion_matrix(y_test, y_pred)

    print(classification_report(y_test, y_pred, target_names=["Normal", "Fraud"], zero_division=0))
    metrics = {
        "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
        "precision": round(float(precision_score(y_test, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_test, y_pred, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_test, y_pred, zero_division=0)), 4),
        "mcc": round(float(matthews_corrcoef(y_test, y_pred)), 4),
        "auprc": round(auprc, 4),
        "threshold": round(float(threshold), 4),
    }
    print(f"Summary: {metrics}")
    print(f"Confusion Matrix [[TN, FP], [FN, TP]]: {cm.tolist()}")

    os.makedirs("plots", exist_ok=True)
    plt.figure(figsize=(8, 6))
    sns.heatmap(cm, annot=True, fmt="d", cmap=cmap, xticklabels=["Normal", "Fraud"], yticklabels=["Normal", "Fraud"])
    plt.ylabel("Actual")
    plt.xlabel("Predicted")
    plt.title(f"{name} Confusion Matrix (Threshold={threshold:.4f})")
    plt.tight_layout()
    plt.savefig(f"plots/{prefix}confusion_matrix.png")
    plt.close()

    plt.figure(figsize=(8, 6))
    plt.plot(recall, precision, marker=".", color=color, label=f"{name} (AUPRC = {auprc:.4f})")
    plt.xlabel("Recall")
    plt.ylabel("Precision")
    plt.title(f"Precision-Recall Curve ({name})")
    plt.legend()
    plt.tight_layout()
    plt.savefig(f"plots/{prefix}pr_curve.png")
    plt.close()
    return metrics


def evaluate() -> None:
    X_test = pd.read_csv("data/X_test.csv")
    y_test = pd.read_csv("data/y_test.csv").squeeze().to_numpy()

    xgb_threshold = 0.5
    rf_threshold = 0.5
    if os.path.exists("models/metrics.json"):
        with open("models/metrics.json", "r", encoding="utf-8") as f:
            saved = json.load(f)
        xgb_threshold = float(saved.get("xgboost", {}).get("threshold", 0.5))
        rf_threshold = float(saved.get("random_forest", {}).get("threshold", 0.5))

    evaluate_model("XGBoost", "models/xgboost_model.pkl", X_test, y_test, xgb_threshold, "xgb_", "Oranges", "orange")
    if os.path.exists("models/fraud_detection_model.pkl"):
        evaluate_model("Random Forest", "models/fraud_detection_model.pkl", X_test, y_test, rf_threshold, "", "Blues", "steelblue")


if __name__ == "__main__":
    evaluate()
