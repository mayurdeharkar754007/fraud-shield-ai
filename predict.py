"""
Standalone CLI inference script for Credit Card Fraud Detection.
Accepts RAW (unscaled) `Time` (seconds), `V1`..`V28`, and `Amount` (USD),
applies the saved StandardScalers from `models/scalers.pkl`, and uses the
validated threshold from `models/metrics.json`.
"""

import json
import joblib
import numpy as np
import pandas as pd

FEATURE_NAMES = ["Time"] + [f"V{i}" for i in range(1, 29)] + ["Amount"]


def check_transaction(transaction_data: dict) -> bool | None:
    try:
        model = joblib.load("models/xgboost_model.pkl")
        scalers = joblib.load("models/scalers.pkl")
        with open("models/metrics.json", "r", encoding="utf-8") as f:
            metrics = json.load(f)
        threshold = float(metrics["xgboost"]["threshold"])
    except FileNotFoundError as exc:
        print(f"Error: Missing model artifact ({exc}). Run prepare_data.py and train_xgboost.py first.")
        return None

    df = pd.DataFrame([[transaction_data[f] for f in FEATURE_NAMES]], columns=FEATURE_NAMES)
    # Apply the exact train-only StandardScalers to Time and Amount
    df["Time"] = scalers["Time"].transform(df[["Time"]])
    df["Amount"] = scalers["Amount"].transform(df[["Amount"]])

    probability = float(model.predict_proba(df.to_numpy())[0][1])
    is_fraud = probability >= threshold

    print("Transaction Analysis:")
    print(f"- Amount: ${transaction_data['Amount']:.2f} | Time: {transaction_data['Time']:.0f}s")
    print(f"- Fraud Probability: {probability * 100:.4f}% (Threshold: {threshold * 100:.2f}%)")
    if is_fraud:
        print("- Result: WARNING! FLAGGED AS FRAUD")
    else:
        print("- Result: VALID TRANSACTION")

    return is_fraud


if __name__ == "__main__":
    samples = pd.read_csv("models/sample_transactions.csv")

    print("=== TEST 1: Checking a known VALID transaction (raw features) ===")
    valid_row = samples[samples["Class"] == 0].iloc[0].drop("Class").to_dict()
    check_transaction(valid_row)

    print("\n" + "=" * 55 + "\n")

    print("=== TEST 2: Checking a known FRAUDULENT transaction (raw features) ===")
    fraud_row = samples[samples["Class"] == 1].iloc[0].drop("Class").to_dict()
    check_transaction(fraud_row)
