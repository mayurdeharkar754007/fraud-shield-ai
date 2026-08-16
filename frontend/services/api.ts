import axios from "axios";
import type {
  TransactionInput,
  PredictionResult,
  MetricsResponse,
  SampleResponse,
  HistoryResponse,
  HealthResponse,
} from "@/types";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Retry logic
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    if (!config || config._retryCount >= 2) {
      return Promise.reject(error);
    }
    config._retryCount = (config._retryCount || 0) + 1;
    await new Promise((r) => setTimeout(r, 1000 * config._retryCount));
    return api(config);
  }
);

export const apiService = {
  // Health check
  health: async (): Promise<HealthResponse> => {
    const { data } = await api.get("/api/health");
    return data;
  },

  // Predict fraud
  predict: async (transaction: TransactionInput): Promise<PredictionResult> => {
    const { data } = await api.post("/api/predict", transaction);
    return data;
  },

  // Get model metrics
  metrics: async (): Promise<MetricsResponse> => {
    const { data } = await api.get("/api/metrics");
    return data;
  },

  // Get sample transaction
  sample: async (type: "fraud" | "genuine" = "genuine"): Promise<SampleResponse> => {
    const { data } = await api.get(`/api/sample?type=${type}`);
    return data;
  },

  // Get prediction history
  history: async (
    page: number = 1,
    perPage: number = 10,
    search?: string,
    filterStatus?: string
  ): Promise<HistoryResponse> => {
    const params = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
    });
    if (search) params.set("search", search);
    if (filterStatus) params.set("filter_status", filterStatus);
    const { data } = await api.get(`/api/history?${params}`);
    return data;
  },
};

export default api;
