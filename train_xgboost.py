"""
Train XGBoost and Random Forest models on the clean, deduplicated split,
tune classification thresholds strictly on out-of-fold / validation predictions
(NOT the test set), evaluate both models on the untouched test set, generate
all plots, and write authoritative metrics to `models/metrics.json`.
"""

import json
import os
import time
import joblib
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from imblearn.over_sampling import SMOTE
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    auc,
    confusion_matrix,
    f1_score,
    matthews_corrcoef,
    precision_recall_curve,
    precision_score,
    recall_score,
)
from sklearn.model_selection import GridSearchCV, StratifiedKFold, cross_val_predict
from xgboost import XGBClassifier


def find_optimal_f1_threshold(y_true: np.ndarray, y_proba: np.ndarray) -> float:
    """Select the threshold maximizing F1 on validation / OOF probabilities."""
    precision, recall, thresholds = precision_recall_curve(y_true, y_proba)
    # thresholds has length len(precision) - 1
    f1_scores = (2 * precision[:-1] * recall[:-1]) / (
        precision[:-1] + recall[:-1] + 1e-12
    )
    best_idx = int(np.argmax(f1_scores))
    return float(thresholds[best_idx])


def compute_metrics(y_true: np.ndarray, y_proba: np.ndarray, threshold: float) -> dict:
    """Compute full classification + PR metrics at a given threshold."""
    y_pred = (y_proba >= threshold).astype(int)
    precision, recall, _ = precision_recall_curve(y_true, y_proba)
    auprc = float(auc(recall, precision))
    cm = confusion_matrix(y_true, y_pred)
    tn, fp, fn, tp = (int(v) for v in cm.ravel())
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "mcc": round(float(matthews_corrcoef(y_true, y_pred)), 4),
        "auprc": round(auprc, 4),
        "threshold": round(float(threshold), 4),
        "confusion_matrix": {"tn": tn, "fp": fp, "fn": fn, "tp": tp},
    }, (precision, recall, cm)


def save_plots(
    prefix: str,
    model_label: str,
    cm: np.ndarray,
    precision: np.ndarray,
    recall: np.ndarray,
    auprc: float,
    threshold: float,
    cmap: str,
    color: str,
) -> None:
    os.makedirs("plots", exist_ok=True)
    plt.figure(figsize=(8, 6))
    sns.heatmap(
        cm,
        annot=True,
        fmt="d",
        cmap=cmap,
        xticklabels=["Normal", "Fraud"],
        yticklabels=["Normal", "Fraud"],
    )
    plt.ylabel("Actual")
    plt.xlabel("Predicted")
    plt.title(f"{model_label} Confusion Matrix (Threshold={threshold:.4f})")
    plt.tight_layout()
    plt.savefig(f"plots/{prefix}confusion_matrix.png")
    plt.close()

    plt.figure(figsize=(8, 6))
    plt.plot(recall, precision, marker=".", color=color, label=f"{model_label} (AUPRC = {auprc:.4f})")
    plt.xlabel("Recall")
    plt.ylabel("Precision")
    plt.title(f"Precision-Recall Curve ({model_label})")
    plt.legend()
    plt.tight_layout()
    plt.savefig(f"plots/{prefix}pr_curve.png")
    plt.close()


def train() -> None:
    os.makedirs("models", exist_ok=True)
    os.makedirs("plots", exist_ok=True)

    print("Loading prepared data...")
    X_train = pd.read_csv("data/X_train.csv")
    y_train = pd.read_csv("data/y_train.csv").squeeze().to_numpy()
    X_test = pd.read_csv("data/X_test.csv")
    y_test = pd.read_csv("data/y_test.csv").squeeze().to_numpy()

    neg_count = int((y_train == 0).sum())
    pos_count = int((y_train == 1).sum())
    scale_pos_weight = neg_count / pos_count
    print(f"Train class counts: 0={neg_count}, 1={pos_count} | scale_pos_weight={scale_pos_weight:.2f}")

    cv = StratifiedKFold(n_splits=3, shuffle=True, random_state=42)

    # ---- 1. XGBoost (tune with average_precision instead of recall alone) ----
    print("\nTraining & tuning XGBoost (scoring=average_precision)...")
    xgb_start = time.time()
    base_xgb = XGBClassifier(
        scale_pos_weight=scale_pos_weight,
        random_state=42,
        n_jobs=-1,
        eval_metric="aucpr",
    )
    param_grid = {
        "max_depth": [4, 6],
        "n_estimators": [100, 200],
        "learning_rate": [0.05, 0.1],
    }
    grid = GridSearchCV(
        estimator=base_xgb,
        param_grid=param_grid,
        scoring="average_precision",
        cv=cv,
        verbose=1,
        n_jobs=-1,
    )
    grid.fit(X_train, y_train)
    xgb_best = grid.best_estimator_

    # Tune threshold strictly on out-of-fold train predictions (not test set)
    oof_xgb = cross_val_predict(
        xgb_best, X_train, y_train, cv=cv, method="predict_proba", n_jobs=-1
    )[:, 1]
    xgb_threshold = find_optimal_f1_threshold(y_train, oof_xgb)
    xgb_train_secs = time.time() - xgb_start
    print(f"XGBoost best params: {grid.best_params_} | CV AUPRC: {grid.best_score_:.4f}")
    print(f"XGBoost OOF-tuned F1 threshold: {xgb_threshold:.4f} (total {xgb_train_secs:.1f}s)")

    joblib.dump(xgb_best, "models/xgboost_model.pkl")

    # Feature importance plot for XGBoost
    imp_df = (
        pd.DataFrame({"Feature": X_train.columns, "Importance": xgb_best.feature_importances_})
        .sort_values(by="Importance", ascending=False)
        .head(15)
    )
    plt.figure(figsize=(10, 6))
    plt.barh(imp_df["Feature"], imp_df["Importance"], color="skyblue")
    plt.gca().invert_yaxis()
    plt.xlabel("Importance")
    plt.title("Top 15 Feature Importances (XGBoost)")
    plt.tight_layout()
    plt.savefig("plots/feature_importance.png")
    plt.close()

    # Evaluate XGBoost on untouched test set
    xgb_test_proba = xgb_best.predict_proba(X_test)[:, 1]
    xgb_metrics, (xgb_p, xgb_r, xgb_cm) = compute_metrics(y_test, xgb_test_proba, xgb_threshold)
    save_plots("xgb_", "XGBoost", xgb_cm, xgb_p, xgb_r, xgb_metrics["auprc"], xgb_threshold, "Oranges", "orange")
    print(f"XGBoost TEST metrics: {xgb_metrics}")

    # ---- 2. Random Forest with SMOTE (trained on exact same clean split) ----
    print("\nTraining Random Forest with SMOTE on clean split...")
    rf_start = time.time()
    smote = SMOTE(random_state=42)
    X_train_sm, y_train_sm = smote.fit_resample(X_train, y_train)
    rf_model = RandomForestClassifier(
        n_estimators=50,
        max_depth=10,
        random_state=42,
        n_jobs=-1,
    )
    rf_model.fit(X_train_sm, y_train_sm)
    rf_train_secs = time.time() - rf_start
    joblib.dump(rf_model, "models/fraud_detection_model.pkl")

    # Evaluate Random Forest at its standard 0.5 threshold
    rf_test_proba = rf_model.predict_proba(X_test)[:, 1]
    rf_metrics, (rf_p, rf_r, rf_cm) = compute_metrics(y_test, rf_test_proba, 0.5)
    save_plots("", "Random Forest", rf_cm, rf_p, rf_r, rf_metrics["auprc"], 0.5, "Blues", "steelblue")
    print(f"Random Forest TEST metrics: {rf_metrics} ({rf_train_secs:.1f}s)")

    # ---- 3. Combine with dataset stats and write authoritative models/metrics.json ----
    with open("models/dataset_stats.json", "r", encoding="utf-8") as f:
        dataset_stats = json.load(f)

    # Set active threshold to the validated XGBoost OOF threshold
    dataset_stats["threshold"] = xgb_metrics["threshold"]
    dataset_stats["test_transactions"] = int(len(y_test))
    dataset_stats["test_fraud_cases"] = int(y_test.sum())

    metrics_payload = {
        "xgboost": {
            "name": "XGBoost",
            **xgb_metrics,
            "best_params": grid.best_params_,
            "training_time": f"{xgb_train_secs:.1f}s",
            "is_primary": True,
        },
        "random_forest": {
            "name": "Random Forest",
            **rf_metrics,
            "training_time": f"{rf_train_secs:.1f}s",
            "is_primary": False,
        },
        "dataset": dataset_stats,
        "threshold_note": "XGBoost threshold tuned strictly via 3-fold out-of-fold predictions on X_train (never X_test).",
        "evaluated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }

    with open("models/metrics.json", "w", encoding="utf-8") as f:
        json.dump(metrics_payload, f, indent=2)
    print("\nSaved authoritative metrics to models/metrics.json")


if __name__ == "__main__":
    train()
