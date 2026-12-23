"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Shield,
  ArrowRight,
  Brain,
  Zap,
  BarChart3,
  ScanSearch,
  Lock,
  ShieldCheck,
  TrendingUp,
  Database,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { AnimatedCounter } from "@/components/shared/animated-counter";
import { apiService } from "@/services/api";
import type { MetricsResponse } from "@/types";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.5, ease: "easeOut" as const },
  }),
};

const techStack = [
  "XGBoost",
  "Random Forest",
  "SHAP",
  "FastAPI",
  "Next.js 16",
  "SQLite / PostgreSQL",
];

const features = [
  {
    title: "Leak-Free Evaluation",
    description:
      "Exact duplicate rows are removed before splitting, and StandardScalers for Time and Amount are fitted on training data only.",
    icon: Shield,
    gradient: "from-blue-500 to-blue-700",
  },
  {
    title: "Live Inference & SHAP",
    description:
      "Analyze transactions via FastAPI with measured model latency and per-prediction top-5 SHAP feature contributions.",
    icon: Zap,
    gradient: "from-cyan-500 to-cyan-700",
  },
  {
    title: "Imbalance Handling",
    description:
      "Compares cost-sensitive XGBoost (scale_pos_weight, tuned by average precision) against SMOTE-balanced Random Forest.",
    icon: Brain,
    gradient: "from-green-500 to-green-700",
  },
  {
    title: "Validated Thresholding",
    description:
      "Classification threshold is tuned strictly on out-of-fold training predictions rather than peeking at the test set.",
    icon: ScanSearch,
    gradient: "from-amber-500 to-amber-700",
  },
  {
    title: "Live API Analytics",
    description:
      "Dashboard, analytics, model comparison, and history console pull directly from live backend metrics and database aggregates.",
    icon: BarChart3,
    gradient: "from-purple-500 to-purple-700",
  },
  {
    title: "Optional Gemini Summaries",
    description:
      "When GEMINI_API_KEY is configured, Gemini 2.5 Flash summarizes model probability, SHAP impacts, and real dataset rates.",
    icon: Lock,
    gradient: "from-red-500 to-red-700",
  },
];

export default function LandingPage() {
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);

  useEffect(() => {
    let active = true;
    apiService
      .metrics()
      .then((res) => {
        if (active) setMetrics(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const precisionPct = metrics ? metrics.xgboost.precision * 100 : null;
  const recallPct = metrics ? metrics.xgboost.recall * 100 : null;
  const totalTxns = metrics ? metrics.dataset.total_transactions : null;

  return (
    <div className="min-h-screen bg-background overflow-hidden">
      <nav className="fixed top-0 inset-x-0 z-50 glass">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg text-foreground">
              FraudShield<span className="text-blue-400">AI</span>
            </span>
          </Link>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Features
            </a>
            <a href="#stats" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Performance
            </a>
            <a href="#workflow" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              How it Works
            </a>
          </div>
          <Link href="/dashboard">
            <Button variant="outline" className="border-blue-500/30 text-blue-400 hover:bg-blue-500/10">
              Open Dashboard
            </Button>
          </Link>
        </div>
      </nav>

      <section className="relative pt-32 pb-20 px-6 grid-pattern">
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />

        <div className="max-w-7xl mx-auto relative z-10 text-center max-w-4xl">
          <motion.div initial="hidden" animate="visible" variants={fadeUp} custom={0}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-light text-xs font-medium text-cyan-400 mb-8">
              <span className={`w-2 h-2 rounded-full ${metrics ? "bg-green-400 animate-pulse" : "bg-amber-400"}`} />
              {metrics ? "Live Backend Metrics Connected" : "Credit Card Fraud Detection ML Demo"}
            </div>
          </motion.div>

          <motion.h1
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={1}
            className="text-5xl md:text-7xl font-bold tracking-tight mb-6"
          >
            Inspect Fraud{" "}
            <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-500 bg-clip-text text-transparent">
              With Real Metrics
            </span>
          </motion.h1>

          <motion.p
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={2}
            className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10"
          >
            An end-to-end machine learning fraud detection prototype built on the Kaggle Credit Card dataset
            with XGBoost, Random Forest comparison, SHAP explainability, and optional Gemini explanations.
          </motion.p>

          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={3}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link href="/dashboard/scanner">
              <Button size="lg" className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white px-8 h-12 text-base gap-2 glow-blue">
                Start Detection
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/dashboard/analytics">
              <Button size="lg" variant="outline" className="border-border hover:bg-accent px-8 h-12 text-base">
                View Analytics
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      <section id="stats" className="py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            <Card className="bg-card/50 border-border">
              <CardContent className="p-6 text-center">
                <ShieldCheck className="w-8 h-8 text-blue-400 mx-auto mb-3" />
                <div className="text-3xl md:text-4xl font-bold text-foreground mb-1">
                  {precisionPct !== null ? <AnimatedCounter value={precisionPct} decimals={2} suffix="%" /> : "—"}
                </div>
                <p className="text-sm text-muted-foreground">XGBoost Precision</p>
              </CardContent>
            </Card>
            <Card className="bg-card/50 border-border">
              <CardContent className="p-6 text-center">
                <TrendingUp className="w-8 h-8 text-cyan-400 mx-auto mb-3" />
                <div className="text-3xl md:text-4xl font-bold text-foreground mb-1">
                  {recallPct !== null ? <AnimatedCounter value={recallPct} decimals={2} suffix="%" /> : "—"}
                </div>
                <p className="text-sm text-muted-foreground">XGBoost Recall</p>
              </CardContent>
            </Card>
            <Card className="bg-card/50 border-border">
              <CardContent className="p-6 text-center">
                <Database className="w-8 h-8 text-green-400 mx-auto mb-3" />
                <div className="text-3xl md:text-4xl font-bold text-foreground mb-1">
                  {totalTxns !== null ? <AnimatedCounter value={totalTxns} /> : "—"}
                </div>
                <p className="text-sm text-muted-foreground">Clean Dataset Rows</p>
              </CardContent>
            </Card>
            <Card className="bg-card/50 border-border">
              <CardContent className="p-6 text-center">
                <Brain className="w-8 h-8 text-amber-400 mx-auto mb-3" />
                <div className="text-3xl md:text-4xl font-bold text-foreground mb-1">
                  {metrics ? `t=${metrics.xgboost.threshold.toFixed(3)}` : "XGBoost"}
                </div>
                <p className="text-sm text-muted-foreground">OOF-Tuned Threshold</p>
              </CardContent>
            </Card>
          </div>
          {!metrics && (
            <p className="text-center text-xs text-muted-foreground mt-4">
              Start the FastAPI backend on port 8000 to load live measured metrics.
            </p>
          )}
        </div>
      </section>

      <section className="py-10 px-6 border-y border-border/50">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-6">
            Built with open-source ML &amp; web stack
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 md:gap-14">
            {techStack.map((name) => (
              <span key={name} className="text-base font-semibold text-muted-foreground/60">
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              What This Project{" "}
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                Actually Implements
              </span>
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Every metric, threshold, and explanation is derived directly from the trained models and deduplicated dataset.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                custom={i}
              >
                <Card className="bg-card/50 border-border hover:border-blue-500/20 transition-all duration-300 h-full">
                  <CardContent className="p-6">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4`}>
                      <feature.icon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2 text-foreground">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="workflow" className="py-20 px-6 grid-pattern">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Pipeline Overview</h2>
          </div>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: "01", title: "Deduplicate & Split", desc: "Remove exact duplicates before stratified 80/20 train/test split" },
              { step: "02", title: "Train-Only Scaling", desc: "Fit separate StandardScalers on X_train Time & Amount and save scalers.pkl" },
              { step: "03", title: "Model Training", desc: "Tune XGBoost by average precision + compare with SMOTE Random Forest" },
              { step: "04", title: "OOF Threshold & SHAP", desc: "Tune F1 threshold via 3-fold OOF predictions, then explain inferences with SHAP" },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="text-5xl font-bold text-blue-500/20 mb-4">{item.step}</div>
                <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-10 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-foreground">
              FraudShield<span className="text-blue-400">AI</span>
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Credit card fraud detection portfolio/demo project — not intended for live banking production without authentication and bank-grade pipelines.
          </p>
        </div>
      </footer>
    </div>
  );
}
