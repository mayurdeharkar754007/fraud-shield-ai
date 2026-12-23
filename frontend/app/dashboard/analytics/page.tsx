"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ErrorState } from "@/components/shared/error-state";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
} from "recharts";
import { apiService } from "@/services/api";
import type { MetricsResponse } from "@/types";

const tooltipStyle = {
  contentStyle: {
    backgroundColor: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: "8px",
    fontSize: "12px",
    color: "var(--popover-foreground)",
  },
  labelStyle: { color: "var(--muted-foreground)" },
};

export default function AnalyticsPage() {
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(() => {
    setLoading(true);
    setError(null);
    apiService
      .metrics()
      .then((res) => setMetrics(res))
      .catch(() =>
        setError("Could not load metrics from /api/metrics. Make sure api_server.py is running.")
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let active = true;
    apiService
      .metrics()
      .then((res) => {
        if (active) setMetrics(res);
      })
      .catch(() => {
        if (active)
          setError("Could not load metrics from /api/metrics. Make sure api_server.py is running.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSkeleton />;
  if (error || !metrics) {
    return (
      <ErrorState
        title="Analytics Unavailable"
        message={error || "No metrics returned."}
        onRetry={loadMetrics}
      />
    );
  }

  const pieData = [
    { name: "Genuine", value: metrics.dataset.valid_transactions, color: "#22C55E" },
    { name: "Fraud", value: metrics.dataset.fraud_cases, color: "#EF4444" },
  ];

  const modelComparison = [
    {
      metric: "Accuracy",
      "Random Forest": Number((metrics.random_forest.accuracy * 100).toFixed(2)),
      XGBoost: Number((metrics.xgboost.accuracy * 100).toFixed(2)),
    },
    {
      metric: "Precision",
      "Random Forest": Number((metrics.random_forest.precision * 100).toFixed(2)),
      XGBoost: Number((metrics.xgboost.precision * 100).toFixed(2)),
    },
    {
      metric: "Recall",
      "Random Forest": Number((metrics.random_forest.recall * 100).toFixed(2)),
      XGBoost: Number((metrics.xgboost.recall * 100).toFixed(2)),
    },
    {
      metric: "F1-Score",
      "Random Forest": Number((metrics.random_forest.f1_score * 100).toFixed(2)),
      XGBoost: Number((metrics.xgboost.f1_score * 100).toFixed(2)),
    },
    {
      metric: "MCC",
      "Random Forest": Number((metrics.random_forest.mcc * 100).toFixed(2)),
      XGBoost: Number((metrics.xgboost.mcc * 100).toFixed(2)),
    },
    {
      metric: "AUPRC",
      "Random Forest": Number((metrics.random_forest.auprc * 100).toFixed(2)),
      XGBoost: Number((metrics.xgboost.auprc * 100).toFixed(2)),
    },
  ];

  const radarData = [
    { metric: "Precision", value: Number((metrics.xgboost.precision * 100).toFixed(2)) },
    { metric: "Recall", value: Number((metrics.xgboost.recall * 100).toFixed(2)) },
    { metric: "F1-Score", value: Number((metrics.xgboost.f1_score * 100).toFixed(2)) },
    { metric: "MCC", value: Number((metrics.xgboost.mcc * 100).toFixed(2)) },
    { metric: "AUPRC", value: Number((metrics.xgboost.auprc * 100).toFixed(2)) },
    { metric: "Accuracy", value: Number((metrics.xgboost.accuracy * 100).toFixed(2)) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Analytics</h2>
        <p className="text-muted-foreground text-sm">
          Live charts backed by the deduplicated dataset ({metrics.dataset.total_transactions.toLocaleString()} rows) and held-out test metrics.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-card/50 border-border">
          <CardHeader>
            <CardTitle className="text-base">Fraud vs Genuine Distribution</CardTitle>
            <CardDescription>
              {metrics.dataset.fraud_cases.toLocaleString()} fraud ({metrics.dataset.fraud_percentage.toFixed(2)}%) vs{" "}
              {metrics.dataset.valid_transactions.toLocaleString()} genuine
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={100}
                  dataKey="value"
                  strokeWidth={2}
                  stroke="var(--card)"
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  {...tooltipStyle}
                  formatter={(value) => Number(value ?? 0).toLocaleString()}
                />
                <Legend
                  verticalAlign="bottom"
                  formatter={(value: string) => (
                    <span className="text-sm text-muted-foreground">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border">
          <CardHeader>
            <CardTitle className="text-base">XGBoost Performance Radar</CardTitle>
            <CardDescription>Evaluated at threshold {metrics.xgboost.threshold.toFixed(4)}</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(148,163,184,0.15)" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: "#94A3B8", fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "#64748B", fontSize: 10 }} />
                <Radar
                  name="XGBoost"
                  dataKey="value"
                  stroke="#2563EB"
                  fill="#2563EB"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
                <Tooltip {...tooltipStyle} formatter={(value) => `${Number(value ?? 0).toFixed(2)}%`} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border">
          <CardHeader>
            <CardTitle className="text-base">Model Comparison (Test Set)</CardTitle>
            <CardDescription>XGBoost vs. SMOTE Random Forest on identical deduplicated split</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={modelComparison} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                <XAxis dataKey="metric" tick={{ fill: "#94A3B8", fontSize: 11 }} />
                <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} domain={[0, 100]} />
                <Tooltip {...tooltipStyle} formatter={(value) => `${Number(value ?? 0).toFixed(2)}%`} />
                <Legend
                  formatter={(value: string) => (
                    <span className="text-sm text-muted-foreground">{value}</span>
                  )}
                />
                <Bar dataKey="Random Forest" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="XGBoost" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border">
          <CardHeader>
            <CardTitle className="text-base">Actual Fraud Rate by Amount Bucket</CardTitle>
            <CardDescription>Computed directly from deduplicated creditcard.csv</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={metrics.dataset.amount_fraud_rates}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                <XAxis dataKey="bucket" tick={{ fill: "#94A3B8", fontSize: 11 }} />
                <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} unit="%" />
                <Tooltip
                  {...tooltipStyle}
                  formatter={(value) => [`${Number(value ?? 0).toFixed(3)}%`, "Fraud Rate"]}
                />
                <Bar dataKey="fraud_rate_pct" fill="#F59E0B" radius={[4, 4, 0, 0]} name="Fraud Rate (%)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card/50 border-border">
        <CardHeader>
          <CardTitle className="text-base">Dataset Hourly Transaction Volume (48-Hour Span)</CardTitle>
          <CardDescription>Real counts grouped by Time // 3600 from deduplicated creditcard.csv</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={metrics.dataset.hourly_volume}>
              <defs>
                <linearGradient id="gradientTx" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
              <XAxis dataKey="label" tick={{ fill: "#94A3B8", fontSize: 10 }} interval={5} />
              <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} />
              <Tooltip {...tooltipStyle} />
              <Area
                type="monotone"
                dataKey="transactions"
                stroke="#2563EB"
                fill="url(#gradientTx)"
                strokeWidth={2}
                name="Transactions"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
