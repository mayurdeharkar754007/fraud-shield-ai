"use client";

import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { AnimatedCounter } from "@/components/shared/animated-counter";
import { Activity, Shield, CheckCircle, AlertTriangle, Target, Crosshair, Eye, Sliders, TrendingUp, ArrowUpRight, ArrowDownRight, ScanSearch, BarChart3, Sparkles } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.05, duration: 0.4, ease: "easeOut" as const },
  }),
};

const statCards = [
  {
    title: "Total Transactions",
    value: 284807,
    icon: Activity,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    glow: "hover:shadow-[0_0_30px_rgba(59,130,246,0.15)]",
    change: "+12.5%",
    changeType: "positive" as const,
  },
  {
    title: "Fraud Detected",
    value: 492,
    icon: AlertTriangle,
    color: "text-red-400",
    bg: "bg-red-500/10",
    glow: "hover:shadow-[0_0_30px_rgba(239,68,68,0.15)]",
    change: "-3.2%",
    changeType: "positive" as const,
  },
  {
    title: "Valid Transactions",
    value: 284315,
    icon: CheckCircle,
    color: "text-green-400",
    bg: "bg-green-500/10",
    glow: "hover:shadow-[0_0_30px_rgba(34,197,94,0.15)]",
    change: "+12.8%",
    changeType: "positive" as const,
  },
  {
    title: "Prediction Threshold",
    value: 0.9862,
    icon: Sliders,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    glow: "hover:shadow-[0_0_30px_rgba(16,185,129,0.15)]",
    decimals: 4,
    change: "Optimized",
    changeType: "neutral" as const,
  },
  {
    title: "Model Accuracy",
    value: 99.96,
    icon: Target,
    color: "text-cyan-400",
    bg: "bg-cyan-500/10",
    glow: "hover:shadow-[0_0_30px_rgba(6,182,212,0.15)]",
    suffix: "%",
    decimals: 2,
    change: "+0.01%",
    changeType: "positive" as const,
  },
  {
    title: "Model Precision",
    value: 98.73,
    icon: Crosshair,
    color: "text-purple-400",
    bg: "bg-purple-500/10",
    glow: "hover:shadow-[0_0_30px_rgba(139,92,246,0.15)]",
    suffix: "%",
    decimals: 2,
    change: "+1.2%",
    changeType: "positive" as const,
  },
  {
    title: "Model Recall",
    value: 79.59,
    icon: Eye,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    glow: "hover:shadow-[0_0_30px_rgba(245,158,11,0.15)]",
    suffix: "%",
    decimals: 2,
    change: "-2.1%",
    changeType: "negative" as const,
  },
  {
    title: "Fraud Percentage",
    value: 0.17,
    icon: Shield,
    color: "text-indigo-400",
    bg: "bg-indigo-500/10",
    glow: "hover:shadow-[0_0_30px_rgba(99,102,241,0.15)]",
    suffix: "%",
    decimals: 2,
    change: "-0.02%",
    changeType: "positive" as const,
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-8 relative">
      {/* Subtle Background Glows */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[120px] -z-10 pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] bg-purple-500/10 rounded-full blur-[120px] -z-10 pointer-events-none" />

      {/* Hero Card */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <div className="relative overflow-hidden rounded-[24px] border border-white/10 bg-gradient-to-br from-[#172554] via-[#1E3A8A] to-[#312E81] shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
          <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.03] mix-blend-overlay" />
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-400/20 rounded-full blur-[80px]" />
          
          <div className="relative p-8 md:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-white text-xs font-medium mb-4 backdrop-blur-md shadow-[0_0_15px_rgba(59,130,246,0.3)]">
                <Sparkles className="w-3.5 h-3.5 text-blue-300" />
                Enterprise AI Engine Active
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">World-Class Fraud Detection.</h2>
              <p className="text-slate-300 text-base md:text-lg">Real-time inference using XGBoost on encrypted banking hardware, securing thousands of transactions per second.</p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/dashboard/scanner">
                <Button className="w-full sm:w-auto h-12 px-6 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white shadow-[0_0_20px_rgba(37,99,235,0.4)] border border-blue-400/20 text-sm font-semibold transition-all">
                  <ScanSearch className="w-4 h-4 mr-2" />
                  Live Scanner
                </Button>
              </Link>
              <Link href="/dashboard/analytics">
                <Button className="w-full sm:w-auto h-12 px-6 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 backdrop-blur-md text-sm font-semibold transition-all">
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Deep Analytics
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {statCards.map((card, i) => (
          <motion.div key={card.title} initial="hidden" animate="visible" variants={fadeUp} custom={i}>
            <Card className={`bg-card hover:bg-[#1A2742] border-border hover:border-white/10 transition-all duration-300 group rounded-[18px] shadow-[0_12px_40px_rgba(0,0,0,0.25)] hover:-translate-y-1 ${card.glow}`}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 rounded-[14px] ${card.bg} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                    <card.icon className={`w-6 h-6 ${card.color}`} />
                  </div>
                  <div className={`flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-full bg-white/5 ${
                    card.changeType === "positive" ? "text-emerald-400" :
                    card.changeType === "negative" ? "text-rose-400" :
                    "text-muted-foreground"
                  }`}>
                    {card.changeType === "positive" && <ArrowUpRight className="w-3.5 h-3.5" />}
                    {card.changeType === "negative" && <ArrowDownRight className="w-3.5 h-3.5" />}
                    {card.changeType === "neutral" && <TrendingUp className="w-3.5 h-3.5" />}
                    {card.change}
                  </div>
                </div>
                <div className="text-3xl font-bold text-foreground tracking-tight">
                  <AnimatedCounter value={card.value} decimals={card.decimals || 0} suffix={card.suffix || ""} />
                </div>
                <p className="text-sm text-muted-foreground mt-1.5 font-medium">{card.title}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-card border-border col-span-1 md:col-span-2 rounded-[18px] shadow-[0_12px_40px_rgba(0,0,0,0.25)] hover:border-white/10 transition-colors">
          <CardContent className="p-8">
            <h3 className="text-xl font-bold mb-6 text-foreground">System Infrastructure</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="text-center p-6 rounded-2xl bg-[#0F172A] border border-white/5 shadow-inner hover:bg-emerald-500/5 hover:border-emerald-500/20 transition-all duration-300 group">
                <div className="w-4 h-4 rounded-full bg-emerald-400 mx-auto mb-4 shadow-[0_0_15px_rgba(16,185,129,0.8)] animate-pulse" />
                <p className="text-base font-semibold text-foreground mb-1 group-hover:text-emerald-400 transition-colors">API Online</p>
                <p className="text-sm text-muted-foreground">FastAPI Edge Server</p>
              </div>
              <div className="text-center p-6 rounded-2xl bg-[#0F172A] border border-white/5 shadow-inner hover:bg-blue-500/5 hover:border-blue-500/20 transition-all duration-300 group">
                <div className="w-4 h-4 rounded-full bg-blue-400 mx-auto mb-4 shadow-[0_0_15px_rgba(59,130,246,0.8)] animate-pulse" />
                <p className="text-base font-semibold text-foreground mb-1 group-hover:text-blue-400 transition-colors">Model Loaded</p>
                <p className="text-sm text-muted-foreground">XGBoost Optimized</p>
              </div>
              <div className="text-center p-6 rounded-2xl bg-[#0F172A] border border-white/5 shadow-inner hover:bg-cyan-500/5 hover:border-cyan-500/20 transition-all duration-300 group">
                <div className="w-4 h-4 rounded-full bg-cyan-400 mx-auto mb-4 shadow-[0_0_15px_rgba(6,182,212,0.8)] animate-pulse" />
                <p className="text-base font-semibold text-foreground mb-1 group-hover:text-cyan-400 transition-colors">Data Ready</p>
                <p className="text-sm text-muted-foreground">284,807 Vectors</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-card border-border rounded-[18px] shadow-[0_12px_40px_rgba(0,0,0,0.25)] hover:border-white/10 transition-colors">
          <CardContent className="p-8">
            <h3 className="text-xl font-bold mb-6 text-foreground">Quick Actions</h3>
            <div className="space-y-4">
              <Link href="/dashboard/scanner" className="flex items-center gap-4 p-4 rounded-2xl hover:bg-[#1A2742] border border-transparent hover:border-blue-500/20 hover:shadow-[0_0_20px_rgba(59,130,246,0.1)] transition-all group">
                <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <ScanSearch className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">Live Scanner</p>
                  <p className="text-xs text-muted-foreground">Intercept transactions</p>
                </div>
              </Link>
              <Link href="/dashboard/history" className="flex items-center gap-4 p-4 rounded-2xl hover:bg-[#1A2742] border border-transparent hover:border-cyan-500/20 hover:shadow-[0_0_20px_rgba(6,182,212,0.1)] transition-all group">
                <div className="w-10 h-10 rounded-full bg-cyan-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Activity className="w-5 h-5 text-cyan-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">Audit Logs</p>
                  <p className="text-xs text-muted-foreground">View past predictions</p>
                </div>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
