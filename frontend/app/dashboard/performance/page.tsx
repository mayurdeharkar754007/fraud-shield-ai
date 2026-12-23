"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { Trophy, Clock, Target, Crosshair, Eye, TrendingUp, BarChart3, Award } from "lucide-react";
import { apiService } from "@/services/api";
import type { MetricsResponse, ModelMetrics } from "@/types";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.35, ease: "easeOut" as const },
  }),
};

export default function PerformancePage() {
  const [data, setData] = useState<MetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(() => {
    setLoading(true);
    setError(null);
    apiService
      .metrics()
      .then((res) => setData(res))
      .catch(() => setError("Could not fetch live model metrics from /api/metrics."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let active = true;
    apiService
      .metrics()
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) setError("Could not fetch live model metrics from /api/metrics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        title="Performance Data Unavailable"
        message={error || "No metrics loaded."}
        onRetry={loadMetrics}
      />
    );
  }

  const models: ModelMetrics[] = [data.xgboost, data.random_forest];
  const bestPrecision = [...models].sort((a, b) => b.precision - a.precision)[0];
  const bestRecall = [...models].sort((a, b) => b.recall - a.recall)[0];
  const bestAuprc = [...models].sort((a, b) => b.auprc - a.auprc)[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Model Performance</h2>
        <p className="text-muted-foreground text-sm">
          Side-by-side held-out test metrics loaded directly from models/metrics.json.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {models.map((model, mi) => {
          const rows = [
            { label: "Accuracy", value: model.accuracy * 100, icon: Target, color: "text-cyan-400" },
            { label: "Precision", value: model.precision * 100, icon: Crosshair, color: "text-blue-400" },
            { label: "Recall", value: model.recall * 100, icon: Eye, color: "text-purple-400" },
            { label: "F1-Score", value: model.f1_score * 100, icon: TrendingUp, color: "text-green-400" },
            { label: "MCC", value: model.mcc * 100, icon: BarChart3, color: "text-amber-400" },
            { label: "AUPRC", value: model.auprc * 100, icon: Award, color: "text-rose-400" },
          ];
          return (
            <motion.div key={model.name} initial="hidden" animate="visible" variants={fadeUp} custom={mi}>
              <Card
                className={`bg-card/50 relative overflow-hidden ${
                  model.is_primary ? "border-blue-500/30 glow-blue" : "border-border"
                }`}
              >
                {model.is_primary && (
                  <div className="absolute top-4 right-4">
                    <Badge className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white border-0 gap-1">
                      <Trophy className="w-3 h-3" />
                      Active API Model
                    </Badge>
                  </div>
                )}
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center ${
                        model.is_primary ? "from-blue-500 to-cyan-500" : "from-slate-500 to-slate-600"
                      }`}
                    >
                      <BarChart3 className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-xl">{model.name}</CardTitle>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> Train: {model.training_time}
                        </span>
                        <span>Threshold: {model.threshold.toFixed(4)}</span>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {rows.map((metric) => (
                    <div key={metric.label} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-sm text-muted-foreground">
                          <metric.icon className={`w-4 h-4 ${metric.color}`} />
                          {metric.label}
                        </span>
                        <span className="text-sm font-bold">{metric.value.toFixed(2)}%</span>
                      </div>
                      <Progress value={Math.max(0, Math.min(100, metric.value))} className="h-2" />
                    </div>
                  ))}

                  <div className="pt-4 border-t border-border">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                      Test Confusion Matrix ({data.dataset.test_transactions?.toLocaleString() ?? "—"} rows)
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-center text-xs">
                      <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                        <span className="block text-muted-foreground">True Neg</span>
                        <span className="text-base font-bold text-emerald-400">
                          {model.confusion_matrix.tn.toLocaleString()}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
                        <span className="block text-muted-foreground">False Pos</span>
                        <span className="text-base font-bold text-amber-400">
                          {model.confusion_matrix.fp.toLocaleString()}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20">
                        <span className="block text-muted-foreground">False Neg</span>
                        <span className="text-base font-bold text-rose-400">
                          {model.confusion_matrix.fn.toLocaleString()}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/20">
                        <span className="block text-muted-foreground">True Pos</span>
                        <span className="text-base font-bold text-blue-400">
                          {model.confusion_matrix.tp.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <Card className="bg-card/50 border-border">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-3">Key Measured Comparisons</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/15">
              <h4 className="text-sm font-medium text-blue-400 mb-1">Highest Precision</h4>
              <p className="text-2xl font-bold">{(bestPrecision.precision * 100).toFixed(2)}%</p>
              <p className="text-xs text-muted-foreground mt-1">{bestPrecision.name}</p>
            </div>
            <div className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/15">
              <h4 className="text-sm font-medium text-purple-400 mb-1">Highest Recall</h4>
              <p className="text-2xl font-bold">{(bestRecall.recall * 100).toFixed(2)}%</p>
              <p className="text-xs text-muted-foreground mt-1">{bestRecall.name}</p>
            </div>
            <div className="p-4 rounded-xl bg-green-500/5 border border-green-500/15">
              <h4 className="text-sm font-medium text-green-400 mb-1">Highest AUPRC</h4>
              <p className="text-2xl font-bold">{(bestAuprc.auprc * 100).toFixed(2)}%</p>
              <p className="text-xs text-muted-foreground mt-1">{bestAuprc.name}</p>
            </div>
          </div>
          {data.threshold_note && (
            <p className="text-xs text-muted-foreground mt-4">{data.threshold_note}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
