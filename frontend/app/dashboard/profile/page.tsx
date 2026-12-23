"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Brain, Code, Database, BarChart3, Server, Shield } from "lucide-react";
import { AnimatedCounter } from "@/components/shared/animated-counter";
import { apiService } from "@/services/api";
import type { MetricsResponse } from "@/types";

const skills = [
  { label: "Machine Learning", icon: Brain, color: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
  { label: "Python / FastAPI", icon: Code, color: "bg-green-500/10 text-green-400 border-green-500/20" },
  { label: "XGBoost & SHAP", icon: BarChart3, color: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  { label: "React 19", icon: Code, color: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" },
  { label: "Next.js 16", icon: Server, color: "bg-white/10 text-foreground border-border" },
  { label: "SQLAlchemy / SQL", icon: Database, color: "bg-purple-500/10 text-purple-400 border-purple-500/20" },
];

export default function ProfilePage() {
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);

  useEffect(() => {
    apiService
      .metrics()
      .then(setMetrics)
      .catch(() => setMetrics(null));
  }, []);

  const stats = [
    { label: "Clean Dataset Rows", value: metrics?.dataset.total_transactions ?? 0 },
    { label: "Models Compared", value: 2 },
    { label: "Fraud Cases", value: metrics?.dataset.fraud_cases ?? 0 },
    { label: "Features Used", value: metrics?.dataset.features ?? 30 },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Project Profile</h2>
        <p className="text-muted-foreground text-sm">Overview and live stack summary for FraudShield AI.</p>
      </div>

      <Card className="bg-card/50 border-border overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 relative">
          <div className="absolute inset-0 grid-pattern opacity-30" />
        </div>
        <CardContent className="relative px-6 pb-6">
          <Avatar className="w-20 h-20 border-4 border-card -mt-10 mb-4">
            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white text-xl font-bold">
              <Shield className="w-8 h-8" />
            </AvatarFallback>
          </Avatar>
          <h3 className="text-xl font-bold">FraudShield AI</h3>
          <p className="text-muted-foreground text-sm mt-1">
            Credit Card Fraud Detection — End-to-End ML &amp; Full-Stack Portfolio Project
          </p>
        </CardContent>
      </Card>

      <Card className="bg-card/50 border-border">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-4">Stack &amp; Techniques</h3>
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <Badge key={skill.label} variant="outline" className={`${skill.color} border gap-1.5 px-3 py-1.5`}>
                <skill.icon className="w-3.5 h-3.5" />
                {skill.label}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card/50 border-border">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-4">Live Project Statistics</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center p-4 rounded-xl bg-muted/40 border border-border">
                <div className="text-2xl font-bold text-foreground">
                  {metrics || stat.label === "Models Compared" ? (
                    <AnimatedCounter value={stat.value} />
                  ) : (
                    "—"
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card/50 border-border">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-3">About This Project</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Built with Next.js 16, React 19, TypeScript, Tailwind CSS, FastAPI, SQLAlchemy, XGBoost,
            Random Forest (SMOTE), SHAP, and optional Gemini 2.5 Flash explanations. Data is
            deduplicated before stratified splitting, scalers are fitted on training data only, and
            XGBoost&apos;s threshold is tuned strictly on out-of-fold training predictions.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
