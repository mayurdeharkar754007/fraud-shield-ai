"use client";

import { motion } from "framer-motion";
import { Shield, ArrowRight, Brain, Zap, BarChart3, ScanSearch, Code, Briefcase, Globe, Lock, ShieldCheck, TrendingUp, Database } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { AnimatedCounter } from "@/components/shared/animated-counter";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: "easeOut" as const },
  }),
};

const stats = [
  { label: "Precision", value: 98, suffix: "%", icon: ShieldCheck, color: "text-blue-400" },
  { label: "Recall", value: 81, suffix: "%", icon: TrendingUp, color: "text-cyan-400" },
  { label: "Transactions Analyzed", value: 284807, suffix: "+", icon: Database, color: "text-green-400" },
  { label: "ML Model", value: "XGBoost", icon: Brain, color: "text-amber-400", isText: true },
];

const features = [
  { title: "Fraud Detection", description: "Identify fraudulent transactions with 98% precision using advanced ML models trained on 284,807+ real transactions.", icon: Shield, gradient: "from-blue-500 to-blue-700" },
  { title: "Real-Time Analysis", description: "Analyze transactions in milliseconds with our optimized XGBoost model. Lightning-fast predictions for instant decisions.", icon: Zap, gradient: "from-cyan-500 to-cyan-700" },
  { title: "AI Prediction", description: "Powered by XGBoost with SMOTE-balanced training, achieving enterprise-grade accuracy on heavily imbalanced datasets.", icon: Brain, gradient: "from-green-500 to-green-700" },
  { title: "Risk Scoring", description: "Multi-tier risk classification (Low, Medium, High, Critical) with custom threshold tuning for optimal F1 scores.", icon: ScanSearch, gradient: "from-amber-500 to-amber-700" },
  { title: "Analytics Dashboard", description: "Comprehensive visualizations including precision-recall curves, confusion matrices, and model comparison charts.", icon: BarChart3, gradient: "from-purple-500 to-purple-700" },
  { title: "Security First", description: "PCA-transformed features protect sensitive cardholder data while maintaining full predictive power.", icon: Lock, gradient: "from-red-500 to-red-700" },
];

const trustedBy = ["Visa", "Mastercard", "American Express", "JPMorgan Chase", "Goldman Sachs", "Citibank"];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Navbar */}
      <nav className="fixed top-0 inset-x-0 z-50 glass">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg text-foreground">FraudShield<span className="text-blue-400">AI</span></span>
          </Link>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</a>
            <a href="#stats" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Performance</a>
            <a href="#workflow" className="text-sm text-muted-foreground hover:text-foreground transition-colors">How it Works</a>
          </div>
          <Link href="/login">
            <Button variant="outline" className="border-blue-500/30 text-blue-400 hover:bg-blue-500/10">
              Sign In
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6 grid-pattern">
        {/* Gradient orbs */}
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            <motion.div initial="hidden" animate="visible" variants={fadeUp} custom={0}>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-light text-xs font-medium text-cyan-400 mb-8">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                AI-Powered Fraud Detection System
              </div>
            </motion.div>

            <motion.h1 initial="hidden" animate="visible" variants={fadeUp} custom={1} className="text-5xl md:text-7xl font-bold tracking-tight mb-6">
              Detect Fraud{" "}
              <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-500 bg-clip-text text-transparent">
                Before It Happens
              </span>
            </motion.h1>

            <motion.p initial="hidden" animate="visible" variants={fadeUp} custom={2} className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
              Enterprise-grade credit card fraud detection powered by XGBoost machine learning.
              Analyze transactions in real-time with 98% precision and protect against financial threats.
            </motion.p>

            <motion.div initial="hidden" animate="visible" variants={fadeUp} custom={3} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/dashboard/scanner">
                <Button size="lg" className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white px-8 h-12 text-base gap-2 glow-blue">
                  Start Detection
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/dashboard/analytics">
                <Button size="lg" variant="outline" className="border-white/10 hover:bg-white/5 px-8 h-12 text-base">
                  View Analytics
                </Button>
              </Link>
            </motion.div>
          </div>

          {/* Animated Shield Illustration */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, duration: 0.8, ease: "easeOut" }}
            className="mt-16 flex justify-center"
          >
            <div className="relative">
              <div className="w-32 h-32 rounded-full bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500/30 to-cyan-500/30 flex items-center justify-center">
                  <Shield className="w-12 h-12 text-blue-400" />
                </div>
              </div>
              <div className="absolute inset-0 rounded-full border-2 border-blue-500/20 pulse-ring" />
              <div className="absolute inset-0 rounded-full border-2 border-cyan-500/20 pulse-ring [animation-delay:500ms]" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section id="stats" className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {stats.map((stat, i) => (
              <motion.div key={stat.label} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={i}>
                <Card className="bg-card/50 border-border hover:border-blue-500/30 transition-all duration-300 group">
                  <CardContent className="p-6 text-center">
                    <stat.icon className={`w-8 h-8 ${stat.color} mx-auto mb-3 group-hover:scale-110 transition-transform`} />
                    <div className="text-3xl md:text-4xl font-bold text-foreground mb-1">
                      {stat.isText ? (
                        stat.value
                      ) : (
                        <AnimatedCounter value={stat.value as number} suffix={stat.suffix} />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Trusted By */}
      <section className="py-12 px-6 border-y border-border/50">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-8">Designed for enterprise financial institutions</p>
          <div className="flex flex-wrap items-center justify-center gap-8 md:gap-16">
            {trustedBy.map((name) => (
              <span key={name} className="text-lg font-semibold text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors">
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={0} className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Powerful Features for{" "}
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                Fraud Prevention
              </span>
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Our machine learning pipeline combines XGBoost, SMOTE oversampling, and custom threshold tuning to deliver enterprise-grade fraud detection.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <motion.div key={feature.title} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={i}>
                <Card className="bg-card/50 border-border hover:border-blue-500/20 transition-all duration-300 group h-full">
                  <CardContent className="p-6">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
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

      {/* ML Workflow */}
      <section id="workflow" className="py-20 px-6 grid-pattern">
        <div className="max-w-7xl mx-auto">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={0} className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Our machine learning pipeline processes transactions through multiple stages to deliver accurate fraud predictions.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: "01", title: "Data Input", desc: "Transaction features including Time, Amount, and 28 PCA-transformed variables" },
              { step: "02", title: "Preprocessing", desc: "StandardScaler normalizes Time and Amount. SMOTE balances the training data" },
              { step: "03", title: "ML Prediction", desc: "XGBoost model with scale_pos_weight analyzes patterns across all 30 features" },
              { step: "04", title: "Risk Assessment", desc: "Custom threshold (0.9862) classifies risk level and flags suspicious activity" },
            ].map((item, i) => (
              <motion.div key={item.step} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={i}>
                <div className="text-center">
                  <div className="text-5xl font-bold text-blue-500/20 mb-4">{item.step}</div>
                  <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={0}>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Protect Your Transactions?</h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              Start analyzing credit card transactions with our AI-powered fraud detection system. No setup required.
            </p>
            <Link href="/dashboard/scanner">
              <Button size="lg" className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white px-10 h-12 text-base gap-2 glow-blue">
                Launch Dashboard
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                <Shield className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-foreground">FraudShield<span className="text-blue-400">AI</span></span>
            </div>
            <p className="text-sm text-muted-foreground">
              Built with XGBoost, Next.js & Python. A Machine Learning portfolio project.
            </p>
            <div className="flex items-center gap-4">
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" title="GitHub" aria-label="GitHub" className="w-10 h-10 rounded-lg glass-light flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
                <Code className="w-5 h-5" />
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" title="LinkedIn" aria-label="LinkedIn" className="w-10 h-10 rounded-lg glass-light flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
                <Briefcase className="w-5 h-5" />
              </a>
              <a href="#" title="Website" aria-label="Website" className="w-10 h-10 rounded-lg glass-light flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
                <Globe className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
