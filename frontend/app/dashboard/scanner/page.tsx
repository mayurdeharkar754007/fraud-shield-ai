"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  ScanSearch,
  RotateCcw,
  AlertTriangle,
  CheckCircle,
  Shield,
  Loader2,
  BrainCircuit,
  Activity,
  ChevronRight,
  Server,
  Lightbulb,
  Copy,
  Check,
  Download,
  DollarSign,
  Timer,
  Target,
  Sliders,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Clock,
  Play,
  Square,
} from "lucide-react";
import { apiService } from "@/services/api";
import type { HealthResponse, PredictionResult, TransactionInput } from "@/types";

const featureNames = ["Time", ...Array.from({ length: 28 }, (_, i) => `V${i + 1}`), "Amount"];

const schema = z.object(
  Object.fromEntries(
    featureNames.map((name) => [
      name,
      z.coerce.number({ message: `${name} must be a number` }),
    ])
  )
) as z.ZodObject<Record<string, z.ZodNumber>>;

type FormData = z.infer<typeof schema>;

const riskColors = {
  low: { bg: "bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400" },
  medium: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" },
  high: { bg: "bg-orange-500/10", text: "text-orange-600 dark:text-orange-400" },
  critical: { bg: "bg-rose-500/10", text: "text-rose-600 dark:text-rose-400" },
};

interface RecentItem extends PredictionResult {
  localTime: string;
  amount: number;
}

export default function ScannerPage() {
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState<string | null>(null);
  const [recentItems, setRecentItems] = useState<RecentItem[]>([]);
  const [feedbackStatus, setFeedbackStatus] = useState<"idle" | "up" | "down" | "error">("idle");
  const [copiedId, setCopiedId] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    let active = true;
    apiService
      .health()
      .then((res) => {
        if (active) setHealth(res);
      })
      .catch(() => {
        if (active) setHealth(null);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("scanner_form_data");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        Object.entries(parsed).forEach(([k, v]) => setValue(k as keyof FormData, Number(v)));
      } catch {
        // ignore invalid localStorage data
      }
    }
  }, [setValue]);

  const saveToLocal = useCallback((data: FormData) => {
    localStorage.setItem("scanner_form_data", JSON.stringify(data));
  }, []);

  useEffect(() => {
    if (!isLiveMode) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    const wsUrl = apiService.getBaseUrl().replace(/^http/, "ws") + "/ws/live";
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      const item: PredictionResult = {
        transaction_id: data.id,
        fraud_probability: data.probability,
        is_fraud: data.is_fraud,
        risk_level: data.risk_level,
        threshold: data.threshold,
        prediction_time_ms: data.prediction_time_ms,
        confidence: data.confidence,
        model: "XGBoost",
        top_shap_features:
          "Live stream skips SHAP and database persistence. Use manual Analyze for full SHAP + Gemini explanation.",
        ai_explanation: `Simulated live stream event (dataset label: ${data.actual_label}).`,
        is_live: true,
      };
      setResult(item);
      setFeedbackStatus("idle");
      setRecentItems((prev) =>
        [
          {
            ...item,
            localTime: new Date(data.timestamp).toLocaleTimeString(),
            amount: data.amount,
          },
          ...prev,
        ].slice(0, 10)
      );
    };

    ws.onerror = () => {
      setErrorMsg("WebSocket stream failed to connect. Ensure api_server.py is running.");
      setIsLiveMode(false);
    };

    return () => {
      ws.close();
    };
  }, [isLiveMode]);

  const onSubmit = useCallback(
    async (data: FormData) => {
      setIsLoading(true);
      setErrorMsg(null);
      setResult(null);
      setFeedbackStatus("idle");
      saveToLocal(data);
      try {
        const res = await apiService.predict(data as unknown as TransactionInput);
        setResult(res);
        setRecentItems((prev) =>
          [
            {
              ...res,
              localTime: new Date().toLocaleTimeString(),
              amount: data.Amount,
            },
            ...prev,
          ].slice(0, 10)
        );
      } catch {
        setErrorMsg("Could not connect to /api/predict. Make sure api_server.py is running.");
      } finally {
        setIsLoading(false);
      }
    },
    [saveToLocal]
  );

  const submitFeedback = async (rating: "up" | "down") => {
    if (!result || result.is_live) return;
    try {
      await apiService.feedback(result.transaction_id, rating);
      setFeedbackStatus(rating);
    } catch {
      setFeedbackStatus("error");
      setErrorMsg("Failed to save feedback for this transaction.");
    }
  };

  const loadSample = async (type: "fraud" | "genuine") => {
    setIsLoadingSample(type);
    setErrorMsg(null);
    try {
      const res = await apiService.sample(type);
      Object.entries(res.transaction).forEach(([key, value]) => {
        setValue(key as keyof FormData, Number(value));
      });
    } catch {
      setErrorMsg("Could not load sample transaction from /api/sample.");
    } finally {
      setIsLoadingSample(null);
    }
  };

  const handleCopyId = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.transaction_id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1500);
    } catch {
      setErrorMsg("Could not copy ID to clipboard.");
    }
  };

  const handleExportReport = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fraudshield_${result.transaction_id}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleReset = useCallback(() => {
    reset();
    setResult(null);
    setErrorMsg(null);
    setFeedbackStatus("idle");
    localStorage.removeItem("scanner_form_data");
  }, [reset]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "Enter") {
        handleSubmit(onSubmit)();
      }
      if (e.key === "Escape") {
        handleReset();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSubmit, onSubmit, handleReset]);

  const maxShapAbs = Math.max(
    0.001,
    ...(result?.top_shap_items?.map((item) => Math.abs(item.impact)) ?? [1])
  );
  const needleAngle = result ? -90 + (result.fraud_probability / 100) * 180 : -90;

  return (
    <div className="max-w-[1400px] mx-auto space-y-8 relative">
      {/* Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[24px] border border-blue-200/80 dark:border-white/10 bg-gradient-to-r from-blue-50 via-card to-indigo-50 dark:from-[#08111F] dark:via-[#141C2F] dark:to-[#1A2742] shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.4)] p-8 transition-colors"
      >
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-semibold mb-3">
              <Shield className="w-3.5 h-3.5" />
              AI Transaction Scanner
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
              Real-time Fraud Detection
            </h1>
            <p className="text-muted-foreground text-sm md:text-base">
              Enter raw Time (seconds), Amount ($ USD), and V1–V28 PCA vectors. Backend scales Time and Amount automatically.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              className={`border px-3 py-1.5 flex items-center gap-2 ${
                health
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                  : "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  health ? "bg-emerald-500 dark:bg-emerald-400 animate-pulse" : "bg-rose-500 dark:bg-rose-400"
                }`}
              />
              {health ? "API Online" : "API Offline"}
            </Badge>
            <Badge
              className={`border px-3 py-1.5 flex items-center gap-2 ${
                health?.models_loaded && health?.scaler_loaded
                  ? "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25"
                  : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25"
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              {health?.models_loaded && health?.scaler_loaded
                ? "Model + Scalers Ready"
                : "Model/Scaler Missing"}
            </Badge>
            <Badge
              className={`border px-3 py-1.5 flex items-center gap-2 ${
                health?.gemini_enabled
                  ? "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/25"
                  : "bg-muted text-muted-foreground border-border"
              }`}
            >
              {health?.gemini_enabled ? "Gemini Enabled" : "Gemini Disabled"}
            </Badge>
          </div>
        </div>
      </motion.div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        {/* Left Column */}
        <div className="xl:col-span-7 space-y-6">
          <Card className="bg-card border-border shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.25)] rounded-[24px] overflow-hidden">
            <div className="p-6 md:p-8 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                  <ScanSearch className="w-5 h-5 text-blue-600 dark:text-blue-400" /> Transaction Input
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Load a raw-scale test sample or enter values manually.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setIsLiveMode((v) => !v);
                  }}
                  className={`${
                    isLiveMode
                      ? "bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-400 border-rose-500/25"
                      : "bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-500/25"
                  } border rounded-full px-4 h-9 text-xs`}
                >
                  {isLiveMode ? <Square className="w-3.5 h-3.5 mr-1.5" /> : <Play className="w-3.5 h-3.5 mr-1.5" />}
                  {isLiveMode ? "Stop Live Stream" : "Start Live Stream"}
                </Button>
                <Button
                  type="button"
                  onClick={() => loadSample("genuine")}
                  disabled={!!isLoadingSample || isLiveMode}
                  className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 rounded-full px-4 h-9 text-xs disabled:opacity-50"
                >
                  {isLoadingSample === "genuine" ? (
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
                  )}
                  Load Genuine
                </Button>
                <Button
                  type="button"
                  onClick={() => loadSample("fraud")}
                  disabled={!!isLoadingSample || isLiveMode}
                  className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-400 border border-rose-500/25 rounded-full px-4 h-9 text-xs disabled:opacity-50"
                >
                  {isLoadingSample === "fraud" ? (
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 mr-1.5" />
                  )}
                  Load Fraud
                </Button>
              </div>
            </div>

            <CardContent className="p-6 md:p-8">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="Time" className="text-xs font-medium text-muted-foreground flex items-center gap-2">
                      <Timer className="w-3.5 h-3.5" /> Time (seconds since dataset start)
                    </Label>
                    <Input
                      id="Time"
                      {...register("Time")}
                      placeholder="0.0"
                      className="bg-muted/40 border-border focus:border-blue-500 h-12 rounded-xl text-foreground"
                    />
                    {errors.Time && (
                      <p className="text-xs text-rose-600 dark:text-rose-400">{errors.Time.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="Amount" className="text-xs font-medium text-muted-foreground flex items-center gap-2">
                      <DollarSign className="w-3.5 h-3.5" /> Amount (USD $)
                    </Label>
                    <Input
                      id="Amount"
                      {...register("Amount")}
                      placeholder="0.00"
                      className="bg-muted/40 border-border focus:border-blue-500 h-12 rounded-xl text-foreground"
                    />
                    {errors.Amount && (
                      <p className="text-xs text-rose-600 dark:text-rose-400">{errors.Amount.message}</p>
                    )}
                  </div>
                </div>

                <Accordion className="w-full">
                  <AccordionItem value="pca" className="border border-border rounded-xl bg-muted/30 px-4">
                    <AccordionTrigger className="text-sm font-semibold text-foreground py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <BrainCircuit className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                        PCA Feature Vectors (V1 – V28)
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pt-2 pb-6">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {Array.from({ length: 28 }, (_, i) => {
                          const name = `V${i + 1}`;
                          return (
                            <div key={name} className="space-y-1">
                              <Label htmlFor={name} className="text-[10px] text-muted-foreground uppercase tracking-wider">
                                {name}
                              </Label>
                              <Input
                                id={name}
                                {...register(name as keyof FormData)}
                                placeholder="0.0"
                                className="bg-background border-border focus:border-purple-500 h-9 text-xs rounded-lg text-foreground"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>

                <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
                  <Button
                    type="submit"
                    disabled={isLoading || isLiveMode}
                    className="w-full sm:flex-1 bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-500 hover:from-blue-500 hover:to-indigo-400 text-white h-13 rounded-xl text-base font-bold disabled:opacity-50"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" /> Analyzing...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <BrainCircuit className="w-5 h-5" /> Analyze with XGBoost
                      </span>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleReset}
                    className="w-full sm:w-auto h-13 px-6 rounded-xl border-border hover:bg-accent bg-transparent gap-2 text-foreground"
                  >
                    <RotateCcw className="w-4 h-4" /> Reset
                  </Button>
                </div>
                <p className="text-center text-[10px] text-muted-foreground uppercase tracking-wider">
                  Shortcut: Ctrl + Enter to Analyze • Esc to Reset
                </p>
              </form>
            </CardContent>
          </Card>

          <AnimatePresence>
            {result && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}>
                <Card className="bg-card border-border rounded-[24px]">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-500/15 flex items-center justify-center text-blue-600 dark:text-blue-400">
                          <DollarSign className="w-4 h-4" />
                        </div>
                        Raw Input
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground/50" />
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-purple-500/15 flex items-center justify-center text-purple-600 dark:text-purple-400">
                          <Sliders className="w-4 h-4" />
                        </div>
                        StandardScaler
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground/50" />
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-indigo-500/15 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                          <BrainCircuit className="w-4 h-4" />
                        </div>
                        XGBoost ({result.prediction_time_ms} ms)
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground/50" />
                      <div className="flex flex-col items-center gap-2">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            result.is_fraud
                              ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                              : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          <Target className="w-4 h-4" />
                        </div>
                        t ≥ {(result.threshold * 100).toFixed(1)}%
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Column */}
        <div className="xl:col-span-5 space-y-6">
          <Card className="bg-card border-border shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.25)] rounded-[24px] overflow-hidden min-h-[450px] relative">
            <AnimatePresence mode="wait">
              {!result ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
                >
                  <div className="w-20 h-20 mb-5 rounded-full bg-blue-500/10 flex items-center justify-center">
                    <BrainCircuit className="w-9 h-9 text-blue-600 dark:text-blue-400" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground mb-2">No Analysis Yet</h3>
                  <p className="text-muted-foreground text-sm max-w-xs">
                    Load a test transaction or start the live stream to see real XGBoost scores and SHAP explanations.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className={`p-8 ${
                    result.is_fraud
                      ? "border-t-4 border-rose-500 bg-rose-500/[0.03]"
                      : "border-t-4 border-emerald-500 bg-emerald-500/[0.03]"
                  }`}
                >
                  <div className="text-center mb-6">
                    <div
                      className={`w-20 h-20 rounded-full mx-auto mb-3 flex items-center justify-center ${
                        result.is_fraud ? "bg-rose-500/15" : "bg-emerald-500/15"
                      }`}
                    >
                      {result.is_fraud ? (
                        <Shield className="w-10 h-10 text-rose-600 dark:text-rose-400" />
                      ) : (
                        <CheckCircle className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
                      )}
                    </div>
                    <h3
                      className={`text-2xl font-black tracking-tight ${
                        result.is_fraud
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {result.is_fraud ? "Flagged as Fraud" : "Below Fraud Threshold"}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1 font-mono">
                      ID: {result.transaction_id} • Fraud Prob: {result.fraud_probability.toFixed(2)}% (Threshold:{" "}
                      {(result.threshold * 100).toFixed(2)}%)
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="flex flex-col items-center justify-center bg-muted/40 rounded-2xl p-4 border border-border">
                      <div className="relative w-24 h-24 mb-2">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                          <circle
                            cx="60"
                            cy="60"
                            r="52"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="10"
                            className="text-border"
                          />
                          <motion.circle
                            initial={{ strokeDasharray: "0 326.7" }}
                            animate={{
                              strokeDasharray: `${result.fraud_probability * 3.267} 326.7`,
                            }}
                            transition={{ duration: 0.6, ease: "easeOut" }}
                            cx="60"
                            cy="60"
                            r="52"
                            fill="none"
                            stroke={result.is_fraud ? "#F43F5E" : "#3B82F6"}
                            strokeWidth="10"
                            strokeLinecap="round"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-lg font-bold text-foreground">
                            {result.fraud_probability.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                        Fraud Probability
                      </span>
                    </div>

                    <div className="flex flex-col items-center justify-center bg-muted/40 rounded-2xl p-4 border border-border relative">
                      <div className="w-24 h-12 relative overflow-hidden mb-2">
                        <div className="w-24 h-24 rounded-full border-[10px] border-border border-t-emerald-500 border-r-amber-500 border-b-rose-500 border-l-rose-500 rotate-45 absolute top-0" />
                        <motion.div
                          className="w-1 h-12 bg-foreground absolute bottom-0 left-1/2 origin-bottom rounded-t-full"
                          initial={{ rotate: -90 }}
                          animate={{ rotate: needleAngle }}
                          transition={{ duration: 0.6, type: "spring" }}
                        />
                      </div>
                      <Badge
                        className={`${riskColors[result.risk_level].bg} ${
                          riskColors[result.risk_level].text
                        } border-transparent uppercase text-[10px] font-bold`}
                      >
                        {result.risk_level} RISK
                      </Badge>
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mt-2">
                        Risk Meter
                      </span>
                    </div>
                  </div>

                  {/* AI Explanation & SHAP */}
                  <div className="bg-muted/40 rounded-2xl p-5 border border-border space-y-4">
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-2">
                        <BrainCircuit className="w-4 h-4 text-purple-600 dark:text-purple-400" /> Explanation &amp; SHAP
                      </h4>
                      {!result.is_live && (
                        <div className="flex items-center gap-1 bg-background border border-border rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => submitFeedback("up")}
                            className={`p-1.5 rounded-md hover:bg-accent transition-colors ${
                              feedbackStatus === "up"
                                ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                                : "text-muted-foreground"
                            }`}
                            title="Helpful"
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => submitFeedback("down")}
                            className={`p-1.5 rounded-md hover:bg-accent transition-colors ${
                              feedbackStatus === "down"
                                ? "text-rose-600 dark:text-rose-400 bg-rose-500/10"
                                : "text-muted-foreground"
                            }`}
                            title="Not helpful"
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="text-sm text-foreground/90 leading-relaxed">
                      {result.ai_explanation || "No AI explanation returned."}
                    </p>

                    {result.ai_thought_process && (
                      <Accordion className="w-full">
                        <AccordionItem value="thoughts" className="border border-border rounded-lg bg-background/60 px-3">
                          <AccordionTrigger className="text-xs font-semibold text-muted-foreground hover:text-foreground py-3 hover:no-underline">
                            <div className="flex items-center gap-2">
                              <MessageSquare className="w-3.5 h-3.5" /> View AI Reasoning
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="text-xs text-muted-foreground leading-relaxed pb-3">
                            {result.ai_thought_process}
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    )}

                    <div className="pt-2 space-y-2">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                        Top Feature Impacts (SHAP)
                      </p>
                      {result.top_shap_items && result.top_shap_items.length > 0 ? (
                        <div className="space-y-2">
                          {result.top_shap_items.map((item) => {
                            const widthPct = Math.min(100, (Math.abs(item.impact) / maxShapAbs) * 100);
                            const towardFraud = item.impact > 0;
                            return (
                              <div key={item.feature} className="space-y-1">
                                <div className="flex justify-between text-xs">
                                  <span className="font-mono text-foreground">{item.feature}</span>
                                  <span
                                    className={
                                      towardFraud
                                        ? "text-rose-600 dark:text-rose-400"
                                        : "text-emerald-600 dark:text-emerald-400"
                                    }
                                  >
                                    {towardFraud ? "+" : ""}
                                    {item.impact.toFixed(4)}
                                  </span>
                                </div>
                                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      towardFraud ? "bg-rose-500" : "bg-emerald-500"
                                    }`}
                                    style={{ width: `${widthPct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">{result.top_shap_features}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-3 mt-5">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCopyId}
                      className="flex-1 border-border hover:bg-accent text-foreground text-xs h-10 gap-2"
                    >
                      {copiedId ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedId ? "Copied" : "Copy ID"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleExportReport}
                      className="flex-1 border-border hover:bg-accent text-foreground text-xs h-10 gap-2"
                    >
                      <Download className="w-3.5 h-3.5" /> Export JSON
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="bg-card border-border rounded-2xl p-5">
              <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-3 flex items-center gap-2">
                <Server className="w-4 h-4" /> System Status
              </h4>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">FastAPI</span>
                  <span className={health ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                    {health ? "Online" : "Offline"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Threshold</span>
                  <span className="font-mono text-foreground">
                    {health ? health.threshold.toFixed(4) : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Samples Loaded</span>
                  <span className="font-mono text-foreground">
                    {health ? health.sample_count : "—"}
                  </span>
                </div>
              </div>
            </Card>

            <Card className="bg-card border-border rounded-2xl p-5">
              <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-3 flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-500 dark:text-amber-400" /> Reading Results
              </h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>• Positive SHAP values push the score toward fraud.</li>
                <li>• Negative SHAP values push toward genuine.</li>
              </ul>
            </Card>
          </div>
        </div>
      </div>

      {/* Recent Session Predictions */}
      {recentItems.length > 0 && (
        <Card className="bg-card border-border rounded-[24px] overflow-hidden">
          <div className="p-6 border-b border-border">
            <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" /> Recent Session Predictions
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/40 border-b border-border">
                <tr>
                  <th className="px-6 py-4 font-semibold">Time</th>
                  <th className="px-6 py-4 font-semibold">Transaction ID</th>
                  <th className="px-6 py-4 font-semibold">Amount</th>
                  <th className="px-6 py-4 font-semibold">Prediction</th>
                  <th className="px-6 py-4 font-semibold">Fraud Prob.</th>
                  <th className="px-6 py-4 font-semibold">Model Time</th>
                </tr>
              </thead>
              <tbody>
                {recentItems.map((item) => (
                  <tr
                    key={`${item.transaction_id}-${item.localTime}`}
                    className="border-b border-border hover:bg-muted/40 transition-colors"
                  >
                    <td className="px-6 py-4 text-muted-foreground">{item.localTime}</td>
                    <td className="px-6 py-4 font-mono text-foreground">{item.transaction_id}</td>
                    <td className="px-6 py-4 font-mono text-foreground">${item.amount.toFixed(2)}</td>
                    <td className="px-6 py-4">
                      <Badge
                        className={`${
                          item.is_fraud
                            ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25"
                            : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                        } border uppercase text-[10px] font-bold`}
                      >
                        {item.is_fraud ? "FRAUD" : "GENUINE"}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className={`h-full ${item.is_fraud ? "bg-rose-500" : "bg-blue-500"}`}
                            style={{ width: `${Math.min(100, item.fraud_probability)}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {item.fraud_probability.toFixed(2)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{item.prediction_time_ms} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
