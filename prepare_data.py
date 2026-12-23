"""
Clean, leak-free data preparation for Credit Card Fraud Detection.

Fixes vs. original version:
1. Removes exact duplicate rows BEFORE splitting (prevents train/test leakage).
2. Fits separate StandardScalers for `Time` and `Amount` on X_train ONLY.
3. Saves fitted scalers to `models/scalers.pkl` so inference accepts raw Time/Amount.
4. Saves raw (unscaled) dataset summary statistics and a compact raw sample set
   (`models/sample_transactions.csv`) so the API works even without the full `data/` folder.
"""

import json
import os
import joblib
import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler


def compute_dataset_stats(df: pd.DataFrame, deduplicated_df: pd.DataFrame) -> dict:
    """Compute real descriptive stats and fraud rates directly from the dataset."""
    bins = [-1e-9, 10, 100, 1000, float("inf")]
    labels = ["< $10", "$10–$100", "$100–$1,000", "$1,000+"]
    tmp = deduplicated_df[["Time", "Amount", "Class"]].copy()
    tmp["bucket"] = pd.cut(tmp["Amount"], bins=bins, labels=labels)

    amount_fraud_rates = []
    for label in labels:
        sub = tmp[tmp["bucket"] == label]
        count = int(len(sub))
        fraud_count = int(sub["Class"].sum())
        rate_pct = round((fraud_count / count) * 100, 4) if count else 0.0
        amount_fraud_rates.append(
            {
                "bucket": label,
                "transactions": count,
                "fraud_cases": fraud_count,
                "fraud_rate_pct": rate_pct,
            }
        )

    # Real hourly volume (dataset spans ~48 hours from Time=0 to ~172,792s)
    tmp["hour"] = (tmp["Time"] // 3600).astype(int)
    hourly_volume = []
    for hour, grp in tmp.groupby("hour", sort=True):
        hourly_volume.append(
            {
                "hour": int(hour),
                "label": f"Hr {int(hour)}",
                "transactions": int(len(grp)),
                "frauds": int(grp["Class"].sum()),
            }
        )

    total_clean = int(len(deduplicated_df))
    fraud_clean = int(deduplicated_df["Class"].sum())
    valid_clean = total_clean - fraud_clean

    return {
        "raw_total_transactions": int(len(df)),
        "duplicates_removed": int(len(df) - len(deduplicated_df)),
        "total_transactions": total_clean,
        "fraud_cases": fraud_clean,
        "valid_transactions": valid_clean,
        "fraud_percentage": round((fraud_clean / total_clean) * 100, 4),
        "features": 30,
        "amount_fraud_rates": amount_fraud_rates,
        "hourly_volume": hourly_volume,
    }


def prepare_data() -> None:
    os.makedirs("data", exist_ok=True)
    os.makedirs("models", exist_ok=True)
    os.makedirs("plots", exist_ok=True)

    print("Loading raw dataset...")
    try:
        df = pd.read_csv("data/creditcard.csv")
    except FileNotFoundError:
        print("Error: data/creditcard.csv not found.")
        return

    raw_rows = len(df)
    dupes = int(df.duplicated().sum())
    print(f"Raw shape: {df.shape} | Duplicate rows: {dupes}")

    # Drop exact duplicates before splitting to prevent train/test leakage
    dedup_df = df.drop_duplicates().reset_index(drop=True)
    print(f"Deduplicated shape: {dedup_df.shape}")
    print(f"Class counts:\n{dedup_df['Class'].value_counts().to_dict()}")

    # Save dataset statistics computed directly from the cleaned dataset
    dataset_stats = compute_dataset_stats(df, dedup_df)
    with open("models/dataset_stats.json", "w", encoding="utf-8") as f:
        json.dump(dataset_stats, f, indent=2)
    print("Saved models/dataset_stats.json")

    # Correlation matrix plot
    print("Generating correlation matrix plot...")
    corrmat = dedup_df.corr()
    plt.figure(figsize=(12, 9))
    sns.heatmap(corrmat, vmax=0.8, square=True)
    plt.title("Feature Correlation Matrix (Deduplicated Dataset)")
    plt.tight_layout()
    plt.savefig("plots/correlation_matrix.png")
    plt.close()

    # Stratified split on RAW features first (no leakage)
    X_raw = dedup_df.drop(["Class"], axis=1)
    y = dedup_df["Class"]

    X_train_raw, X_test_raw, y_train, y_test = train_test_split(
        X_raw, y, test_size=0.2, random_state=42, stratify=y
    )

    # Fit separate StandardScalers on X_train ONLY
    time_scaler = StandardScaler()
    amount_scaler = StandardScaler()

    X_train = X_train_raw.copy()
    X_test = X_test_raw.copy()

    X_train["Time"] = time_scaler.fit_transform(X_train_raw[["Time"]])
    X_test["Time"] = time_scaler.transform(X_test_raw[["Time"]])

    X_train["Amount"] = amount_scaler.fit_transform(X_train_raw[["Amount"]])
    X_test["Amount"] = amount_scaler.transform(X_test_raw[["Amount"]])

    # Save fitted scalers for production inference
    scalers = {"Time": time_scaler, "Amount": amount_scaler}
    joblib.dump(scalers, "models/scalers.pkl")
    print("Saved models/scalers.pkl (fitted on X_train only)")

    # Verify zero feature overlap between train and test
    overlap = len(pd.merge(X_train_raw.round(6), X_test_raw.round(6), how="inner"))
    print(f"Train/test exact feature overlap after deduplication: {overlap}")

    # Save processed scaled splits
    X_train.to_csv("data/X_train.csv", index=False)
    X_test.to_csv("data/X_test.csv", index=False)
    y_train.to_csv("data/y_train.csv", index=False)
    y_test.to_csv("data/y_test.csv", index=False)

    # Also save raw (unscaled) test set locally for evaluation verification & sampling
    sample_test = X_test_raw.copy()
    sample_test["Class"] = y_test.values
    fraud_samples = sample_test[sample_test["Class"] == 1]
    genuine_samples = sample_test[sample_test["Class"] == 0].sample(
        n=min(500, int((sample_test["Class"] == 0).sum())), random_state=42
    )
    compact_samples = pd.concat([fraud_samples, genuine_samples], axis=0).sample(
        frac=1.0, random_state=42
    )
    compact_samples.to_csv("models/sample_transactions.csv", index=False)
    print(
        f"Saved models/sample_transactions.csv ({len(compact_samples)} rows: "
        f"{len(fraud_samples)} fraud, {len(genuine_samples)} genuine, raw scale)"
    )
    print(
        f"Data preparation complete. Raw rows: {raw_rows}, Cleaned rows: {len(dedup_df)}."
    )


if __name__ == "__main__":
    prepare_data()
