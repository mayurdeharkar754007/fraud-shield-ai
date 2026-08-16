// ============================================================
// Type definitions for the Credit Card Fraud Detection System
// ============================================================

// --- API Request/Response Types ---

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

export interface PredictionResult {
  transaction_id: string;
  fraud_probability: number;
  is_fraud: boolean;
  risk_level: "low" | "medium" | "high" | "critical";
  threshold: number;
  prediction_time_ms: number;
  confidence: number;
  model: string;
  top_shap_features?: string;
  ai_explanation?: string;
  ai_thought_process?: string;
}

export interface ModelMetrics {
  name: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  mcc: number;
  auprc: number;
  training_time: string;
  is_primary: boolean;
}

export interface DatasetInfo {
  total_transactions: number;
  fraud_cases: number;
  valid_transactions: number;
  fraud_percentage: number;
  features: number;
  threshold: number;
}

export interface MetricsResponse {
  xgboost: ModelMetrics;
  random_forest: ModelMetrics;
  dataset: DatasetInfo;
}

export interface HistoryRecord {
  id: string;
  amount: number;
  time: number;
  prediction: "fraud" | "genuine";
  probability: number;
  status: "blocked" | "approved";
  risk_level: "low" | "medium" | "high" | "critical";
  threshold: number;
  date: string;
}

export interface HistoryResponse {
  data: HistoryRecord[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

export interface SampleResponse {
  transaction: TransactionInput;
  actual_label: string;
}

export interface HealthResponse {
  status: string;
  models_loaded: boolean;
  timestamp: string;
}

// --- UI State Types ---

export type RiskLevel = "low" | "medium" | "high" | "critical";

export interface NavItem {
  title: string;
  href: string;
  icon: string;
  badge?: string;
}

export interface StatCard {
  title: string;
  value: string | number;
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
  icon: string;
}
