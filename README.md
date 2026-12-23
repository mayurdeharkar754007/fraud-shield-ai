# FraudShield AI — Credit Card Fraud Detection

A full-stack machine learning prototype for detecting fraudulent credit card transactions using **XGBoost**, **Random Forest (SMOTE)**, **SHAP explainability**, **FastAPI**, **SQLite / PostgreSQL**, **Next.js 16**, and optional **Gemini 2.5 Flash** summaries.

> **Important:** This is a portfolio/demo prototype built on the public Kaggle Credit Card Fraud dataset (`creditcard.csv`). It has no user authentication or bank-grade feature pipeline—do **not** expose it to the public internet or use it for live payments without adding auth, rate limiting, and real transaction features.

---

## Verified Model Performance (Clean, Leak-Free Split)

Exact duplicates (`1,081` rows) are removed **before** splitting (`284,807` → `283,726` clean rows; `283,253` valid, `473` fraud = `0.17%`). Separate `StandardScaler`s for `Time` and `Amount` are fitted on `X_train` only and saved to `models/scalers.pkl`. Zero feature rows overlap between train and test.

XGBoost's classification threshold (`0.8484`) is tuned strictly on **3-fold out-of-fold predictions on `X_train`** (never peeking at `X_test`). All metrics below are generated directly into `models/metrics.json` on the untouched `56,746`-row test set (`95` fraud cases):

| Model | Threshold | Accuracy | Precision | Recall | F1-Score | MCC | AUPRC | Confusion Matrix (TN / FP / FN / TP) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **XGBoost** *(active API model)* | `0.8484` | **99.96%** | **97.33%** | 76.84% | **85.88%** | **86.46%** | **82.70%** | `56,649 / 2 / 22 / 73` |
| Random Forest *(SMOTE)* | `0.5000` | 99.85% | 54.35% | **78.95%** | 64.38% | 65.44% | 78.26% | `56,588 / 63 / 20 / 75` |

---

## Project Structure

- **`prepare_data.py`** — Drops duplicates, computes real dataset stats (`models/dataset_stats.json`), splits raw data 80/20 stratified, fits train-only scalers (`models/scalers.pkl`), and saves compact raw-scale test samples (`models/sample_transactions.csv`) plus `data/X_train.csv` / `X_test.csv` / `y_train.csv` / `y_test.csv`.
- **`train_xgboost.py`** — Tunes XGBoost via `GridSearchCV(scoring="average_precision")`, tunes threshold on OOF train predictions, trains SMOTE Random Forest on the same clean split, regenerates all `plots/*.png`, and writes authoritative `models/metrics.json`.
- **`evaluate_xgboost.py`** — Re-evaluates saved models on `data/X_test.csv` using the thresholds in `models/metrics.json`.
- **`predict.py`** — Standalone CLI inference script accepting raw `Time` (seconds), `V1`–`V28`, and `Amount` (USD).
- **`api_server.py`** — FastAPI backend serving `/api/health`, `/api/metrics`, `/api/sample`, `/api/predict`, `/api/feedback`, `/api/history` (with DB-wide `summary`), and `/ws/live`.
- **`database.py` / `models_db.py`** — SQLAlchemy ORM defaulting to local `fraud_db.sqlite` (or PostgreSQL via `DATABASE_URL`).
- **`usb_hardware_scanner.py`** — Magstripe Track 1/2 parser **simulator** (synthesizes random `V1`–`V28` PCA vectors for demo testing; sends raw `Time` and `Amount`).
- **`frontend/`** — Next.js 16 + React 19 + TypeScript + Tailwind CSS dashboard (`Dashboard`, `Transaction Scanner`, `Analytics`, `History`, `Performance`, `Settings`, `Profile`).
- **`tests/test_api.py`** — Backend pytest suite (uses a temporary SQLite DB so `fraud_db.sqlite` is untouched).
- **`docker-compose.yml` / `Dockerfile` / `frontend/Dockerfile`** — Full-stack PostgreSQL + FastAPI + Next.js production container setup.

---

## Quick Start (Local)

### 1. Environment Setup
```powershell
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
```

Optional Gemini AI explanations: copy `.env.example` to `.env` (never commit `.env`!) and set `GEMINI_API_KEY`:
```powershell
Copy-Item .env.example .env
```

### 2. Run Backend (Port 8000)
```powershell
.\venv\Scripts\python.exe -m uvicorn api_server:app --reload --port 8000
```

### 3. Run Frontend (Port 3000)
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` (or go directly to `http://localhost:3000/dashboard/scanner`).

---

## Retraining, CLI, Tests & Docker

- **Retrain from `data/creditcard.csv`:**
  ```powershell
  .\venv\Scripts\python.exe prepare_data.py
  .\venv\Scripts\python.exe train_xgboost.py
  ```
- **Re-evaluate saved models:**
  ```powershell
  .\venv\Scripts\python.exe evaluate_xgboost.py
  ```
- **CLI single-transaction check (raw features):**
  ```powershell
  .\venv\Scripts\python.exe predict.py
  ```
- **Run tests & frontend checks:**
  ```powershell
  .\venv\Scripts\python.exe -m pytest tests/ -v
  cd frontend; npx tsc --noEmit; npm run lint
  ```
- **Docker Compose:**
  ```powershell
  docker compose up --build
  ```

---

## Known Limitations

- **No authentication:** All dashboard routes and API endpoints are open in local mode. Add auth and rate limiting before hosting publicly (to protect `GEMINI_API_KEY` and prediction history).
- **Simulated hardware scanner:** Real `V1`–`V28` PCA vectors cannot be derived from a physical card swipe; `usb_hardware_scanner.py` is strictly a Track 1/2 parser demo.
- **Legacy DB rows:** Any rows logged into `fraud_db.sqlite` prior to the scaler fix contain z-score scaled `Amount`/`Time` values rather than raw USD/seconds.
