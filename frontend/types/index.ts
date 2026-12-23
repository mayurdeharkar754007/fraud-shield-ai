// ============================================================
// Type definitions for the Credit Card Fraud Detection System
// ============================================================

export interface TransactionInput {
  Time: number;
  V1: number;
  V2: number;
  V3: number;
  V4: number;
  V5: number;
  V6: number;
  V7: number;
  V8: number;
  V9: number;
  V10: number;
  V11: number;
  V12: number;
  V13: number;
  V14: number;
  V15: number;
  V16: number;
  V17: number;
  V18: number;
  V19: number;
  V20: number;
  V21: number;
  V22: number;
  V23: number;
  V24: number;
  V25: number;
  V26: number;
  V27: number;
  V28: number;
  Amount: number;
}

export interface ShapItem {
  feature: string;
  impact: number;
}

export interface PredictionResult {
  transaction_id: string;
  fraud_probability: number;
  is_fraud: boolean;
  risk_level: RiskLevel;
  threshold: number;
  prediction_time_ms: number;
  confidence: number;
  model: string;
  top_shap_features?: string;
  top_shap_items?: ShapItem[];
  ai_explanation?: string;
  ai_thought_process?: string;
  is_live?: boolean;
}

export interface ConfusionMatrixCounts {
  tn: number;
  fp: number;
  fn: number;
  tp: number;
}

export interface ModelMetrics {
  name: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  mcc: number;
  auprc: number;
  threshold: number;
  confusion_matrix: ConfusionMatrixCounts;
  training_time: string;
  is_primary: boolean;
  best_params?: Record<string, number | string>;
}

export interface AmountFraudBucket {
  bucket: string;
  transactions: number;
  fraud_cases: number;
  fraud_rate_pct: number;
}

export interface HourlyVolumePoint {
  hour: number;
  label: string;
  transactions: number;
  frauds: number;
}

export interface DatasetInfo {
  raw_total_transactions: number;
  duplicates_removed: number;
  total_transactions: number;
  fraud_cases: number;
  valid_transactions: number;
  fraud_percentage: number;
  features: number;
  threshold: number;
  test_transactions?: number;
  test_fraud_cases?: number;
  amount_fraud_rates: AmountFraudBucket[];
  hourly_volume: HourlyVolumePoint[];
}

export interface MetricsResponse {
  xgboost: ModelMetrics;
  random_forest: ModelMetrics;
  dataset: DatasetInfo;
  threshold_note?: string;
  evaluated_at?: string;
}

export interface HistoryRecord {
  id: string;
  amount: number;
  time: number;
  prediction: "fraud" | "genuine";
  probability: number;
  status: "blocked" | "approved";
  risk_level: RiskLevel;
  threshold: number;
  date: string;
  ai_explanation?: string | null;
  feedback_rating?: string | null;
}

export interface HistorySummary {
  total: number;
  fraud: number;
  genuine: number;
  high_risk: number;
  avg_probability: number;
  max_amount: number;
  risk_distribution: Record<RiskLevel, number>;
}

export interface HistoryResponse {
  data: HistoryRecord[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
  summary: HistorySummary;
}

export interface SampleResponse {
  transaction: TransactionInput;
  actual_label: string;
}

export interface HealthResponse {
  status: string;
  models_loaded: boolean;
  scaler_loaded: boolean;
  gemini_enabled: boolean;
  model_name: string;
  threshold: number;
  sample_count: number;
  timestamp: string;
}

export type RiskLevel = "low" | "medium" | "high" | "critical";
