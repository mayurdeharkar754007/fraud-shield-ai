"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend } from "recharts";

const pieData = [
  { name: "Genuine", value: 284315, color: "#22C55E" },
  { name: "Fraud", value: 492, color: "#EF4444" },
];

const modelComparison = [
  { metric: "Accuracy", "Random Forest": 99.78, XGBoost: 99.96 },
  { metric: "Precision", "Random Forest": 43.65, XGBoost: 98.73 },
  { metric: "Recall", "Random Forest": 87.76, XGBoost: 79.59 },
  { metric: "F1-Score", "Random Forest": 58.31, XGBoost: 88.14 },
  { metric: "MCC", "Random Forest": 61.81, XGBoost: 88.63 },
];

const dailyTransactions = Array.from({ length: 14 }, (_, i) => ({
  day: `Day ${i + 1}`,
  transactions: Math.floor(18000 + Math.random() * 6000),
  frauds: Math.floor(25 + Math.random() * 20),
}));

const radarData = [
  { metric: "Precision", value: 98.73 },
  { metric: "Recall", value: 79.59 },
  { metric: "F1-Score", value: 88.14 },
  { metric: "MCC", value: 88.63 },
  { metric: "AUPRC", value: 86.48 },
  { metric: "Accuracy", value: 99.96 },
];

const tooltipStyle = {
  contentStyle: { backgroundColor: "#1E293B", border: "1px solid rgba(148,163,184,0.1)", borderRadius: "8px", fontSize: "12px" },
  labelStyle: { color: "#94A3B8" },
};

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Analytics</h2>
        <p className="text-muted-foreground text-sm">Visualize model performance, transaction distribution, and comparison metrics.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie Chart — Fraud vs Genuine */}
        <Card className="bg-card/50 border-border">
          <CardHeader>
            <CardTitle className="text-base">Fraud vs Genuine Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={70} outerRadius={100} dataKey="value" strokeWidth={2} stroke="#0F172A">
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip {...tooltipStyle} formatter={(value: any) => Number(value).toLocaleString()} />
                <Legend
                  verticalAlign="bottom"
                  formatter={(value: string) => <span className="text-sm text-muted-foreground">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Radar Chart — Model Performance */}
        <Card className="bg-card/50 border-border">
          <CardHeader>
            <CardTitle className="text-base">XGBoost Performance Radar</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(148,163,184,0.1)" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: "#94A3B8", fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "#64748B", fontSize: 10 }} />
                <Radar name="XGBoost" dataKey="value" stroke="#2563EB" fill="#2563EB" fillOpacity={0.2} strokeWidth={2} />
                <Tooltip {...tooltipStyle} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Bar Chart — Model Comparison */}
        <Card className="bg-card/50 border-border">
          <CardHeader>
            <CardTitle className="text-base">Model Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={modelComparison} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.06)" />
                <XAxis dataKey="metric" tick={{ fill: "#94A3B8", fontSize: 11 }} />
                <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} domain={[0, 100]} />
                <Tooltip {...tooltipStyle} />
                <Legend formatter={(value: string) => <span className="text-sm text-muted-foreground">{value}</span>} />
                <Bar dataKey="Random Forest" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="XGBoost" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Area Chart — Daily Transactions */}
        <Card className="bg-card/50 border-border">
          <CardHeader>
            <CardTitle className="text-base">Daily Transaction Volume</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={dailyTransactions}>
                <defs>
                  <linearGradient id="gradientTx" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradientFraud" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.06)" />
                <XAxis dataKey="day" tick={{ fill: "#94A3B8", fontSize: 11 }} />
                <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} />
                <Tooltip {...tooltipStyle} />
                <Legend formatter={(value: string) => <span className="text-sm text-muted-foreground">{value}</span>} />
                <Area type="monotone" dataKey="transactions" stroke="#2563EB" fill="url(#gradientTx)" strokeWidth={2} name="Transactions" />
                <Area type="monotone" dataKey="frauds" stroke="#EF4444" fill="url(#gradientFraud)" strokeWidth={2} name="Frauds" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
