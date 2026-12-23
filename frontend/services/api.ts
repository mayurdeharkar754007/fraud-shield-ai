import axios from "axios";
import type {
  TransactionInput,
  PredictionResult,
  MetricsResponse,
  SampleResponse,
  HistoryResponse,
  HealthResponse,
} from "@/types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Retry only transient network/5xx errors (never 4xx client errors)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const status = error?.response?.status;
    if (!config || (status && status < 500) || (config._retryCount || 0) >= 2) {
      return Promise.reject(error);
    }
    config._retryCount = (config._retryCount || 0) + 1;
    await new Promise((r) => setTimeout(r, 750 * config._retryCount));
    return api(config);
  }
);

export const apiService = {
  getBaseUrl: (): string => API_BASE_URL,

  health: async (): Promise<HealthResponse> => {
    const { data } = await api.get("/api/health");
    return data;
  },

  predict: async (transaction: TransactionInput): Promise<PredictionResult> => {
    const { data } = await api.post("/api/predict", transaction);
    return data;
  },

  feedback: async (
    transactionId: string,
    feedback: "up" | "down"
  ): Promise<{ status: string; transaction_id: string; feedback: string }> => {
    const { data } = await api.post("/api/feedback", {
      transaction_id: transactionId,
      feedback,
    });
    return data;
  },

  metrics: async (): Promise<MetricsResponse> => {
    const { data } = await api.get("/api/metrics");
    return data;
  },

  sample: async (
    type: "fraud" | "genuine" = "genuine"
  ): Promise<SampleResponse> => {
    const { data } = await api.get(`/api/sample?type=${type}`);
    return data;
  },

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
