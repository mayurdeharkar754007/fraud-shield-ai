"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { AnimatedCounter } from "@/components/shared/animated-counter";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ErrorState } from "@/components/shared/error-state";
import {
  Activity,
  Shield,
  CheckCircle,
  AlertTriangle,
  Target,
  Crosshair,
  Eye,
  Sliders,
  ScanSearch,
  BarChart3,
  Sparkles,
  Database,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { apiService } from "@/services/api";
import type { HealthResponse, MetricsResponse } from "@/types";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.04, duration: 0.35, ease: "easeOut" as const },
  }),
};

export default function DashboardPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [loggedCount, setLoggedCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([apiService.health(), apiService.metrics(), apiService.history(1, 1)])
      .then(([h, m, hist]) => {
        setHealth(h);
        setMetrics(m);
        setLoggedCount(hist.total);
      })
      .catch(() =>
        setError("Could not reach the FastAPI backend. Ensure api_server.py is running on port 8000.")
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([apiService.health(), apiService.metrics(), apiService.history(1, 1)])
      .then(([h, m, hist]) => {
        if (!active) return;
        setHealth(h);
        setMetrics(m);
        setLoggedCount(hist.total);
      })
      .catch(() => {
        if (active)
          setError("Could not reach the FastAPI backend. Ensure api_server.py is running on port 8000.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <LoadingSkeleton />;
  }

  if (error || !metrics) {
    return (
      <ErrorState
        title="Backend Unavailable"
        message={error || "Metrics could not be loaded."}
        onRetry={loadData}
      />
    );
  }

  const statCards = [
    {
      title: "Clean Dataset Rows",
      value: metrics.dataset.total_transactions,
      subtitle: `${metrics.dataset.duplicates_removed.toLocaleString()} duplicates removed`,
      icon: Activity,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      title: "Fraud Cases (Dataset)",
      value: metrics.dataset.fraud_cases,
      subtitle: `${metrics.dataset.fraud_percentage.toFixed(2)}% class share`,
      icon: AlertTriangle,
      color: "text-red-400",
      bg: "bg-red-500/10",
    },
    {
      title: "Valid Transactions",
      value: metrics.dataset.valid_transactions,
      subtitle: `${metrics.dataset.test_transactions?.toLocaleString() ?? "—"} held-out test rows`,
      icon: CheckCircle,
      color: "text-green-400",
      bg: "bg-green-500/10",
    },
    {
      title: "Active Threshold",
      value: metrics.xgboost.threshold,
      subtitle: "Tuned via OOF train folds",
      icon: Sliders,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      decimals: 4,
    },
    {
      title: "XGBoost Accuracy",
      value: metrics.xgboost.accuracy * 100,
      subtitle: "Held-out test set",
      icon: Target,
      color: "text-cyan-400",
      bg: "bg-cyan-500/10",
      suffix: "%",
      decimals: 2,
    },
    {
      title: "XGBoost Precision",
      value: metrics.xgboost.precision * 100,
      subtitle: `FP: ${metrics.xgboost.confusion_matrix.fp}`,
      icon: Crosshair,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
      suffix: "%",
      decimals: 2,
    },
    {
      title: "XGBoost Recall",
      value: metrics.xgboost.recall * 100,
      subtitle: `TP: ${metrics.xgboost.confusion_matrix.tp} | FN: ${metrics.xgboost.confusion_matrix.fn}`,
      icon: Eye,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
      suffix: "%",
      decimals: 2,
    },
    {
      title: "Logged Scans (DB)",
      value: loggedCount,
      subtitle: `XGBoost AUPRC: ${(metrics.xgboost.auprc * 100).toFixed(2)}%`,
      icon: Shield,
      color: "text-indigo-400",
      bg: "bg-indigo-500/10",
    },
  ];

  const infraItems = [
    {
      ok: !!health && health.status === "healthy",
      title: health ? (health.status === "healthy" ? "API Online" : "API Degraded") : "API Offline",
      desc: "FastAPI /api/health",
    },
    {
      ok: !!health?.models_loaded && !!health?.scaler_loaded,
      title: health?.models_loaded ? "Model & Scalers Loaded" : "Model Missing",
      desc: health?.scaler_loaded ? "XGBoost + train-only scalers" : "Scalers not loaded",
    },
    {
      ok: !!health?.gemini_enabled,
      title: health?.gemini_enabled ? "Gemini AI Ready" : "Gemini Disabled",
      desc: health?.gemini_enabled ? "GEMINI_API_KEY configured" : "Set GEMINI_API_KEY in .env",
    },
  ];

  return (
    <div className="space-y-8 relative">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="relative overflow-hidden rounded-[24px] border border-blue-200/80 dark:border-white/10 bg-gradient-to-br from-blue-50 via-indigo-50 to-sky-100 dark:from-[#172554] dark:via-[#1E3A8A] dark:to-[#312E81] shadow-sm dark:shadow-[0_20px_60px_rgba(0,0,0,0.45)] transition-colors">
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-400/20 rounded-full blur-[80px]" />
          <div className="relative p-8 md:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 dark:bg-white/10 border border-blue-200 dark:border-white/10 text-blue-700 dark:text-white text-xs font-medium mb-4">
                <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-300" />
                Live Backend Metrics Active
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground dark:text-white mb-3">
                FraudShield AI Overview
              </h2>
              <p className="text-muted-foreground dark:text-slate-200 text-sm md:text-base">
                Real test-set metrics computed directly from models/metrics.json (evaluated after deduplication and train-only scaling).
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/dashboard/scanner">
                <Button className="w-full sm:w-auto h-11 px-6 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-sm font-semibold">
                  <ScanSearch className="w-4 h-4 mr-2" />
                  Transaction Scanner
                </Button>
              </Link>
              <Link href="/dashboard/analytics">
                <Button
                  variant="outline"
                  className="w-full sm:w-auto h-11 px-6 rounded-xl bg-card/70 dark:bg-white/10 hover:bg-card dark:hover:bg-white/20 text-foreground dark:text-white border-border dark:border-white/15 text-sm font-semibold"
                >
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Analytics
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {statCards.map((card, i) => (
          <motion.div key={card.title} initial="hidden" animate="visible" variants={fadeUp} custom={i}>
            <Card className="bg-card border-border hover:border-blue-500/30 transition-all duration-200 rounded-[18px]">
              <CardContent className="p-6">
                <div className={`w-11 h-11 rounded-[12px] ${card.bg} flex items-center justify-center mb-4`}>
                  <card.icon className={`w-5 h-5 ${card.color}`} />
                </div>
                <div className="text-2xl md:text-3xl font-bold text-foreground tracking-tight">
                  <AnimatedCounter
                    value={card.value}
                    decimals={card.decimals || 0}
                    suffix={card.suffix || ""}
                  />
                </div>
                <p className="text-sm text-foreground/90 mt-1 font-medium">{card.title}</p>
                <p className="text-xs text-muted-foreground mt-1">{card.subtitle}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-card border-border md:col-span-2 rounded-[18px]">
          <CardContent className="p-6 md:p-8">
            <h3 className="text-lg font-bold mb-6 text-foreground">Live System Status</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {infraItems.map((item) => (
                <div
                  key={item.title}
                  className="text-center p-5 rounded-2xl bg-muted/40 border border-border"
                >
                  <div
                    className={`w-3.5 h-3.5 rounded-full mx-auto mb-3 ${
                      item.ok ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                    }`}
                  />
                  <p className="text-sm font-semibold text-foreground mb-1">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border rounded-[18px]">
          <CardContent className="p-6 md:p-8">
            <h3 className="text-lg font-bold mb-5 text-foreground">Quick Actions</h3>
            <div className="space-y-3">
              <Link
                href="/dashboard/scanner"
                className="flex items-center gap-3 p-3.5 rounded-xl hover:bg-muted/60 border border-border transition-all"
              >
                <div className="w-9 h-9 rounded-full bg-blue-500/10 flex items-center justify-center">
                  <ScanSearch className="w-4 h-4 text-blue-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Live Scanner</p>
                  <p className="text-xs text-muted-foreground">Score raw transactions</p>
                </div>
              </Link>
              <Link
                href="/dashboard/history"
                className="flex items-center gap-3 p-3.5 rounded-xl hover:bg-muted/60 border border-border transition-all"
              >
                <div className="w-9 h-9 rounded-full bg-cyan-500/10 flex items-center justify-center">
                  <Database className="w-4 h-4 text-cyan-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">History Console</p>
                  <p className="text-xs text-muted-foreground">{loggedCount} logged predictions</p>
                </div>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
