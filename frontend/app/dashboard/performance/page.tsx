"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Trophy, Clock, Target, Crosshair, Eye, TrendingUp, BarChart3, Award } from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.4, ease: "easeOut" as const },
  }),
};

const models = [
  {
    name: "XGBoost",
    isPrimary: true,
    trainingTime: "2.1s",
    metrics: [
      { label: "Accuracy", value: 99.96, icon: Target, color: "text-cyan-400" },
      { label: "Precision", value: 98.73, icon: Crosshair, color: "text-blue-400" },
      { label: "Recall", value: 79.59, icon: Eye, color: "text-purple-400" },
      { label: "F1-Score", value: 88.14, icon: TrendingUp, color: "text-green-400" },
      { label: "MCC", value: 88.63, icon: BarChart3, color: "text-amber-400" },
      { label: "PR-AUC", value: 86.48, icon: Award, color: "text-rose-400" },
    ],
    borderColor: "border-blue-500/30",
    glowColor: "glow-blue",
    gradientFrom: "from-blue-500",
    gradientTo: "to-cyan-500",
  },
  {
    name: "Random Forest",
    isPrimary: false,
    trainingTime: "19.7s",
    metrics: [
      { label: "Accuracy", value: 99.78, icon: Target, color: "text-cyan-400" },
      { label: "Precision", value: 43.65, icon: Crosshair, color: "text-blue-400" },
      { label: "Recall", value: 87.76, icon: Eye, color: "text-purple-400" },
      { label: "F1-Score", value: 58.31, icon: TrendingUp, color: "text-green-400" },
      { label: "MCC", value: 61.81, icon: BarChart3, color: "text-amber-400" },
      { label: "PR-AUC", value: 81.97, icon: Award, color: "text-rose-400" },
    ],
    borderColor: "border-white/10",
    glowColor: "",
    gradientFrom: "from-slate-500",
    gradientTo: "to-slate-600",
  },
];

export default function PerformancePage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Model Performance</h2>
        <p className="text-muted-foreground text-sm">Compare Random Forest and XGBoost model metrics side by side.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {models.map((model, mi) => (
          <motion.div key={model.name} initial="hidden" animate="visible" variants={fadeUp} custom={mi}>
            <Card className={`bg-card/50 ${model.borderColor} ${model.glowColor} relative overflow-hidden`}>
              {model.isPrimary && (
                <div className="absolute top-4 right-4">
                  <Badge className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white border-0 gap-1">
                    <Trophy className="w-3 h-3" />
                    Best Model
                  </Badge>
                </div>
              )}
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${model.gradientFrom} ${model.gradientTo} flex items-center justify-center`}>
                    <BarChart3 className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">{model.name}</CardTitle>
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-0.5">
                      <Clock className="w-3.5 h-3.5" />
                      Training time: {model.trainingTime}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {model.metrics.map((metric) => (
                  <div key={metric.label} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm text-muted-foreground">
                        <metric.icon className={`w-4 h-4 ${metric.color}`} />
                        {metric.label}
                      </span>
                      <span className="text-sm font-bold">{metric.value.toFixed(2)}%</span>
                    </div>
                    <Progress value={metric.value} className="h-2" />
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Summary */}
      <Card className="bg-card/50 border-border">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-3">Key Findings</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/10">
              <h4 className="text-sm font-medium text-blue-400 mb-1">Best Precision</h4>
              <p className="text-2xl font-bold">98.73%</p>
              <p className="text-xs text-muted-foreground mt-1">XGBoost — very few false alarms</p>
            </div>
            <div className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/10">
              <h4 className="text-sm font-medium text-purple-400 mb-1">Best Recall</h4>
              <p className="text-2xl font-bold">87.76%</p>
              <p className="text-xs text-muted-foreground mt-1">Random Forest — catches more fraud</p>
            </div>
            <div className="p-4 rounded-xl bg-green-500/5 border border-green-500/10">
              <h4 className="text-sm font-medium text-green-400 mb-1">Fastest Training</h4>
              <p className="text-2xl font-bold">2.1s</p>
              <p className="text-xs text-muted-foreground mt-1">XGBoost — 10x faster than RF</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
