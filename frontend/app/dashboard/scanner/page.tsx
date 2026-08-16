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
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ScanSearch, RotateCcw, AlertTriangle, CheckCircle, Shield, Loader2, BrainCircuit, Activity, ChevronRight, Server, Lightbulb, Copy, Download, DollarSign, Timer, Target, Sliders, ThumbsUp, ThumbsDown, MessageSquare, Clock, Play, Square } from "lucide-react";
import { apiService } from "@/services/api";
import type { PredictionResult, TransactionInput } from "@/types";

const featureNames = ["Time", ...Array.from({ length: 28 }, (_, i) => `V${i + 1}`), "Amount"];

const schema = z.object(
  Object.fromEntries(featureNames.map((name) => [name, z.coerce.number({ message: `${name} must be a number` })]))
) as z.ZodObject<Record<string, z.ZodNumber>>;

type FormData = z.infer<typeof schema>;

const riskColors = {
  low: { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/20", glow: "shadow-[0_0_30px_rgba(16,185,129,0.15)]" },
  medium: { bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/20", glow: "shadow-[0_0_30px_rgba(245,158,11,0.15)]" },
  high: { bg: "bg-orange-500/10", text: "text-orange-400", border: "border-orange-500/20", glow: "shadow-[0_0_30px_rgba(249,115,22,0.15)]" },
  critical: { bg: "bg-rose-500/10", text: "text-rose-400", border: "border-rose-500/20", glow: "shadow-[0_0_30px_rgba(244,63,94,0.15)]" },
};

export default function ScannerPage() {
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState<string | null>(null);
  const [history, setHistory] = useState<(PredictionResult & { id: string, time: string, amount: number })[]>([]);
  const [feedbackStatus, setFeedbackStatus] = useState<"idle" | "up" | "down">("idle");
  const [isLiveMode, setIsLiveMode] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  // Auto-save form data to localStorage
  useEffect(() => {
    const saved = localStorage.getItem("scanner_form_data");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        Object.entries(parsed).forEach(([k, v]) => setValue(k as keyof FormData, Number(v)));
      } catch { }
    }
  }, [setValue]);

  const saveToLocal = useCallback((data: FormData) => {
    localStorage.setItem("scanner_form_data", JSON.stringify(data));
  }, []);

  useEffect(() => {
    if (isLiveMode) {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const wsUrl = API_URL.replace("http", "ws") + "/ws/live";
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        setResult({
          transaction_id: data.id,
          fraud_probability: data.probability,
          is_fraud: data.is_fraud,
          risk_level: data.is_fraud ? "critical" : "low",
          threshold: 0.9862,
          prediction_time_ms: Math.floor(Math.random() * 30 + 10),
          confidence: 99.9,
          model: "XGBoost",
          top_shap_features: "Live Stream Active - Check Detailed Predict for SHAP",
          ai_explanation: "Live mode real-time evaluation.",
        });
        setHistory(prev => [{
          id: data.id,
          time: new Date(data.timestamp).toLocaleTimeString(),
          amount: data.amount,
          prediction: data.is_fraud ? "fraud" : "genuine",
          probability: data.probability,
          status: data.is_fraud ? "blocked" : "approved",
          risk_level: data.is_fraud ? "critical" : "low",
          threshold: 0.9862,
          date: data.timestamp
        } as unknown as PredictionResult & { id: string, time: string, amount: number }, ...prev].slice(0, 10));
      };

      return () => {
        ws.close();
      };
    } else {
      if (wsRef.current) {
        wsRef.current.close();
      }
    }
  }, [isLiveMode]);



  const onSubmit = useCallback(async (data: FormData) => {
    setIsLoading(true);
    setResult(null);
    setFeedbackStatus("idle");
    saveToLocal(data);
    try {
      const res = await apiService.predict(data as unknown as TransactionInput);
      setResult(res);
      setHistory(prev => [{
        ...res,
        id: `TXN-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
        time: new Date().toLocaleTimeString(),
        amount: data.Amount
      }, ...prev].slice(0, 5)); // Keep last 5
    } catch {
      alert("Error: Could not connect to the API. Make sure api_server.py is running.");
    } finally {
      setIsLoading(false);
    }
  }, [saveToLocal]);

  const submitFeedback = async (rating: "up" | "down") => {
    if (!result) return;
    setFeedbackStatus(rating);
    try {
      await fetch("http://localhost:8000/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transaction_id: result.transaction_id, feedback: rating })
      });
    } catch (e) {
      console.error("Failed to submit feedback", e);
    }
  };

  const loadSample = async (type: "fraud" | "genuine") => {
    setIsLoadingSample(type);
    try {
      const res = await apiService.sample(type);
      const txn = res.transaction;
      Object.entries(txn).forEach(([key, value]) => {
        setValue(key as keyof FormData, Number(value));
      });
    } catch {
      alert("Error: Could not load sample.");
    } finally {
      setIsLoadingSample(null);
    }
  };

  const handleReset = useCallback(() => {
    reset();
    setResult(null);
    localStorage.removeItem("scanner_form_data");
  }, [reset]);

  // Keyboard shortcut listener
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

  return (
    <div className="max-w-[1400px] mx-auto space-y-8 relative">
      {/* Background Lighting */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[120px] -z-10 pointer-events-none" />
      <div className="absolute top-1/2 right-0 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[120px] -z-10 pointer-events-none" />

      {/* Hero Banner */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-[24px] border border-white/10 bg-gradient-to-r from-[#08111F] via-[#141C2F] to-[#1A2742] shadow-[0_12px_40px_rgba(0,0,0,0.4)] p-8 md:p-10">
        <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.03] mix-blend-overlay" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-4 backdrop-blur-md">
              <Shield className="w-3.5 h-3.5" />
              AI Transaction Scanner
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">Real-time Fraud Detection</h1>
            <p className="text-slate-400 text-base">Powered by XGBoost Machine Learning and advanced PCA feature analysis.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> API Online
            </Badge>
            <Badge className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-3 py-1.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" /> Model Loaded
            </Badge>
            <Badge className="bg-purple-500/10 text-purple-400 border border-purple-500/20 px-3 py-1.5 flex items-center gap-2">
              <Activity className="w-3.5 h-3.5" /> Dataset Ready
            </Badge>
          </div>
        </div>
      </motion.div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        
        {/* Left Column: Form & Features (7 cols) */}
        <div className="xl:col-span-7 space-y-8">
          
          {/* Transaction Form Card */}
          <Card className="bg-[#141C2F]/80 backdrop-blur-xl border-white/5 shadow-[0_12px_40px_rgba(0,0,0,0.25)] rounded-[24px] overflow-hidden">
            <div className="p-6 md:p-8 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <ScanSearch className="w-5 h-5 text-blue-400" /> Transaction Information
                </h2>
                <p className="text-sm text-slate-400 mt-1">Enter details or load a sample for AI analysis.</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  type="button"
                  onClick={() => setIsLiveMode(!isLiveMode)}
                  className={`${isLiveMode ? "bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/20" : "bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border-blue-500/20"} border rounded-full px-4 h-9 text-xs transition-all hover:scale-105`}
                >
                  {isLiveMode ? <Square className="w-3.5 h-3.5 mr-1.5" /> : <Play className="w-3.5 h-3.5 mr-1.5" />}
                  {isLiveMode ? "Stop Live Stream" : "Start Live Stream"}
                </Button>
                <Button
                  type="button"
                  onClick={() => loadSample("genuine")}
                  disabled={!!isLoadingSample || isLiveMode}
                  className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-full px-4 h-9 text-xs transition-all hover:scale-105 hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] disabled:opacity-50"
                >
                  {isLoadingSample === "genuine" ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5 mr-1.5" />}
                  Load Genuine
                </Button>
                <Button
                  type="button"
                  onClick={() => loadSample("fraud")}
                  disabled={!!isLoadingSample || isLiveMode}
                  className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-full px-4 h-9 text-xs transition-all hover:scale-105 hover:shadow-[0_0_15px_rgba(244,63,94,0.3)] disabled:opacity-50"
                >
                  {isLoadingSample === "fraud" ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <AlertTriangle className="w-3.5 h-3.5 mr-1.5" />}
                  Load Fraud
                </Button>
              </div>
            </div>
            
            <CardContent className="p-6 md:p-8">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                
                {/* Primary Features */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2 group">
                    <Label htmlFor="Time" className="text-xs font-medium text-slate-400 group-focus-within:text-blue-400 transition-colors flex items-center gap-2">
                      <Timer className="w-3.5 h-3.5" /> Time (seconds)
                    </Label>
                    <Input id="Time" {...register("Time")} placeholder="0.0" className="bg-black/20 border-white/10 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 h-12 rounded-xl transition-all" />
                    {errors.Time && <p className="text-xs text-rose-400">{errors.Time.message}</p>}
                  </div>
                  <div className="space-y-2 group">
                    <Label htmlFor="Amount" className="text-xs font-medium text-slate-400 group-focus-within:text-blue-400 transition-colors flex items-center gap-2">
                      <DollarSign className="w-3.5 h-3.5" /> Amount ($)
                    </Label>
                    <Input id="Amount" {...register("Amount")} placeholder="0.00" className="bg-black/20 border-white/10 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 h-12 rounded-xl transition-all" />
                    {errors.Amount && <p className="text-xs text-rose-400">{errors.Amount.message}</p>}
                  </div>
                </div>

                {/* PCA Accordion */}
                {/* @ts-expect-error shadcn accordion type */}
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="pca" className="border border-white/5 rounded-xl bg-white/[0.02] px-4">
                    <AccordionTrigger className="text-sm font-semibold text-slate-300 hover:text-white py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <BrainCircuit className="w-4 h-4 text-purple-400" />
                        Advanced PCA Features (V1 - V28)
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pt-2 pb-6">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {Array.from({ length: 28 }, (_, i) => {
                          const name = `V${i + 1}`;
                          return (
                            <div key={name} className="space-y-1.5 group">
                              <Label htmlFor={name} className="text-[10px] text-slate-500 group-focus-within:text-purple-400 uppercase tracking-wider">{name}</Label>
                              <Input
                                id={name}
                                {...register(name as keyof FormData)}
                                placeholder="0.0"
                                className="bg-black/30 border-white/5 focus:border-purple-500 focus:ring-1 focus:ring-purple-500/50 h-9 text-xs rounded-lg transition-all"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
                  <Button
                    type="submit"
                    disabled={isLoading || isLiveMode}
                    className="w-full sm:flex-1 bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-500 hover:from-blue-500 hover:to-indigo-400 text-white h-14 rounded-xl text-base font-bold shadow-[0_0_20px_rgba(59,130,246,0.3)] hover:shadow-[0_0_30px_rgba(59,130,246,0.5)] hover:scale-[1.02] transition-all disabled:opacity-50"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2"><Loader2 className="w-5 h-5 animate-spin" /> Analyzing Transaction...</span>
                    ) : (
                      <span className="flex items-center gap-2"><BrainCircuit className="w-5 h-5" /> Analyze with AI</span>
                    )}
                  </Button>
                  <Button type="button" variant="outline" onClick={handleReset} className="w-full sm:w-auto h-14 px-6 rounded-xl border-white/10 hover:border-blue-500/30 hover:bg-white/5 bg-transparent gap-2 transition-all">
                    <RotateCcw className="w-4 h-4" /> Reset
                  </Button>
                </div>
                <div className="text-center">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider">Keyboard Shortcut: Ctrl + Enter to Analyze</span>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Prediction Pipeline Animation (Shows when result exists) */}
          <AnimatePresence>
            {result && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
                <Card className="bg-[#141C2F]/80 backdrop-blur-xl border-white/5 rounded-[24px]">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400"><DollarSign className="w-4 h-4" /></div>
                        Input Data
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-600 animate-pulse" />
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400"><Sliders className="w-4 h-4" /></div>
                        Scaling
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-600 animate-pulse" />
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400"><BrainCircuit className="w-4 h-4" /></div>
                        XGBoost
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-600 animate-pulse" />
                      <div className="flex flex-col items-center gap-2">
                        <div className={`w-8 h-8 rounded-full ${result.is_fraud ? "bg-rose-500/20 text-rose-400" : "bg-emerald-500/20 text-emerald-400"} flex items-center justify-center`}>
                          <Target className="w-4 h-4" />
                        </div>
                        Prediction
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

        </div>

        {/* Right Column: AI Result Panel & Sidebar (5 cols) */}
        <div className="xl:col-span-5 space-y-8">
          
          {/* AI Result Panel */}
          <Card className="bg-[#141C2F]/80 backdrop-blur-xl border-white/5 shadow-[0_12px_40px_rgba(0,0,0,0.25)] rounded-[24px] overflow-hidden min-h-[450px] relative">
            <AnimatePresence mode="wait">
              {!result ? (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                  <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.03] mix-blend-overlay" />
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:30px_30px]" />
                  <div className="relative w-24 h-24 mb-6 rounded-full bg-blue-500/5 flex items-center justify-center before:absolute before:inset-0 before:rounded-full before:bg-blue-500/10 before:animate-ping">
                    <BrainCircuit className="w-10 h-10 text-blue-400" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2 relative">No Analysis Yet</h3>
                  <p className="text-slate-400 text-sm max-w-xs relative">Enter transaction details to receive an AI-powered fraud assessment.</p>
                </motion.div>
              ) : (
                <motion.div key="result" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className={`h-full p-8 ${result.is_fraud ? "border-t-4 border-rose-500 bg-rose-500/[0.02]" : "border-t-4 border-emerald-500 bg-emerald-500/[0.02]"}`}>
                  
                  {/* Status Header */}
                  <div className="text-center mb-8 relative">
                    <div className={`w-24 h-24 rounded-full mx-auto mb-4 flex items-center justify-center shadow-lg ${result.is_fraud ? "bg-gradient-to-br from-rose-500/20 to-rose-600/10 shadow-rose-500/20" : "bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 shadow-emerald-500/20"}`}>
                      {result.is_fraud ? <Shield className="w-12 h-12 text-rose-400" /> : <CheckCircle className="w-12 h-12 text-emerald-400" />}
                    </div>
                    <h3 className={`text-3xl font-black tracking-tight ${result.is_fraud ? "text-rose-400" : "text-emerald-400"}`}>
                      {result.is_fraud ? "Fraud Detected" : "Transaction Approved"}
                    </h3>
                    <p className="text-sm text-slate-300 mt-2 font-medium">
                      {result.is_fraud ? "Critical anomaly patterns detected." : "Transaction matches legitimate behavior."}
                    </p>
                  </div>

                  {/* Meters Row */}
                  <div className="grid grid-cols-2 gap-6 mb-8">
                    {/* Confidence Ring */}
                    <div className="flex flex-col items-center justify-center bg-black/20 rounded-2xl p-4 border border-white/5">
                      <div className="relative w-24 h-24 mb-2">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                          <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeWidth="10" className="text-white/5" />
                          <motion.circle
                            initial={{ strokeDasharray: "0 326.7" }}
                            animate={{ strokeDasharray: `${result.confidence * 3.267} 326.7` }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            cx="60" cy="60" r="52" fill="none"
                            stroke="url(#gradient)"
                            strokeWidth="10" strokeLinecap="round"
                          />
                          <defs>
                            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                              <stop offset="0%" stopColor="#2563EB" />
                              <stop offset="100%" stopColor="#8B5CF6" />
                            </linearGradient>
                          </defs>
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-xl font-bold text-white">{result.confidence}%</span>
                        </div>
                      </div>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">AI Confidence</span>
                    </div>

                    {/* Risk Gauge */}
                    <div className="flex flex-col items-center justify-center bg-black/20 rounded-2xl p-4 border border-white/5 relative overflow-hidden">
                      <div className="w-24 h-12 relative overflow-hidden mb-2">
                        <div className="w-24 h-24 rounded-full border-[10px] border-white/5 border-t-emerald-500 border-r-amber-500 border-b-rose-500 border-l-rose-500 rotate-45 absolute top-0" />
                        <motion.div 
                          className="w-1 h-12 bg-white absolute bottom-0 left-1/2 origin-bottom rounded-t-full shadow-[0_0_10px_white]"
                          initial={{ rotate: -90 }}
                          animate={{ rotate: result.is_fraud ? 60 : -60 }}
                          transition={{ duration: 1, type: "spring" }}
                        />
                      </div>
                      <Badge className={`${riskColors[result.risk_level].bg} ${riskColors[result.risk_level].text} border-transparent uppercase text-[10px] font-bold`}>
                        {result.risk_level} RISK
                      </Badge>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mt-2">Risk Meter</span>
                    </div>
                  </div>

                  {/* AI Explanation / SHAP Simulation */}
                  <div className="bg-black/20 rounded-2xl p-5 border border-white/5 space-y-4">
                    <div className="flex justify-between items-start">
                      <h4 className="text-xs uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-2">
                        <BrainCircuit className="w-4 h-4 text-purple-400" /> AI Decision Summary
                      </h4>
                      {/* Upgrade 5: Feedback / RLHF UI */}
                      <div className="flex items-center gap-1 bg-white/5 rounded-lg p-0.5">
                        <button onClick={() => submitFeedback("up")} className={`p-1.5 rounded-md hover:bg-white/10 transition-colors ${feedbackStatus === "up" ? "text-emerald-400 bg-emerald-500/10" : "text-slate-400"}`} title="Helpful">
                          <ThumbsUp className="w-3 h-3" />
                        </button>
                        <button onClick={() => submitFeedback("down")} className={`p-1.5 rounded-md hover:bg-white/10 transition-colors ${feedbackStatus === "down" ? "text-rose-400 bg-rose-500/10" : "text-slate-400"}`} title="Not helpful">
                          <ThumbsDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    
                    <p className="text-sm text-slate-300 italic leading-relaxed">
                      {result.ai_explanation ? `"${result.ai_explanation}"` : `"Generating explanation..."`}
                    </p>
                    
                    {/* Upgrade 4: Thought Process UI */}
                    {result.ai_thought_process && (
                      // @ts-expect-error shadcn accordion type
                      <Accordion type="single" collapsible className="w-full">
                        <AccordionItem value="thoughts" className="border border-white/5 rounded-lg bg-black/30 px-3">
                          <AccordionTrigger className="text-xs font-semibold text-slate-400 hover:text-slate-200 py-3 hover:no-underline">
                            <div className="flex items-center gap-2">
                              <MessageSquare className="w-3.5 h-3.5" /> View AI Thought Process
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="text-xs text-slate-400 leading-relaxed pb-3">
                            {result.ai_thought_process}
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    )}
                    <div className="space-y-3 pt-2">
                      <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                        <span>Top Feature Impact (SHAP)</span>
                      </div>
                      <div className="text-xs text-slate-300">
                        {result.top_shap_features ? result.top_shap_features : "Waiting for analysis..."}
                      </div>
                    </div>
                  </div>
                  
                  {/* Actions */}
                  <div className="flex gap-3 mt-6">
                    <Button variant="outline" className="flex-1 border-white/10 hover:bg-white/5 text-slate-300 text-xs h-10 gap-2">
                      <Copy className="w-3.5 h-3.5" /> Copy ID
                    </Button>
                    <Button variant="outline" className="flex-1 border-white/10 hover:bg-white/5 text-slate-300 text-xs h-10 gap-2">
                      <Download className="w-3.5 h-3.5" /> PDF Report
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>

          {/* Right Sidebar Widgets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="bg-[#141C2F]/80 backdrop-blur-xl border-white/5 rounded-2xl p-5">
              <h4 className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-4 flex items-center gap-2"><Server className="w-4 h-4" /> System Status</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-300">FastAPI</span>
                  <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> <span className="text-xs text-emerald-400">Online</span></div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-300">XGBoost API</span>
                  <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> <span className="text-xs text-emerald-400">Online</span></div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-300">GPU Inference</span>
                  <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-slate-500" /> <span className="text-xs text-slate-500">Disabled</span></div>
                </div>
              </div>
            </Card>
            
            <Card className="bg-[#141C2F]/80 backdrop-blur-xl border-white/5 rounded-2xl p-5">
              <h4 className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-4 flex items-center gap-2"><Lightbulb className="w-4 h-4 text-amber-400" /> Quick Tips</h4>
              <ul className="space-y-2">
                <li className="text-xs text-slate-300 flex items-start gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" /> High PCA anomaly scores indicate suspicious activity.
                </li>
                <li className="text-xs text-slate-300 flex items-start gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" /> Large overseas transactions require additional verification.
                </li>
              </ul>
            </Card>
          </div>

        </div>
      </div>

      {/* Recent Predictions Table */}
      {history.length > 0 && (
        <Card className="bg-[#141C2F]/80 backdrop-blur-xl border-white/5 shadow-[0_12px_40px_rgba(0,0,0,0.25)] rounded-[24px] overflow-hidden">
          <div className="p-6 border-b border-white/5">
            <h3 className="text-lg font-bold text-white flex items-center gap-2"><Clock className="w-5 h-5 text-blue-400" /> Recent Predictions</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-400 uppercase bg-black/20 border-b border-white/5">
                <tr>
                  <th className="px-6 py-4 font-semibold">Time</th>
                  <th className="px-6 py-4 font-semibold">Transaction ID</th>
                  <th className="px-6 py-4 font-semibold">Amount</th>
                  <th className="px-6 py-4 font-semibold">Prediction</th>
                  <th className="px-6 py-4 font-semibold">Confidence</th>
                  <th className="px-6 py-4 font-semibold">Latency</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {history.map((item) => (
                    <motion.tr 
                      key={item.id} 
                      initial={{ opacity: 0, y: -10 }} 
                      animate={{ opacity: 1, y: 0 }} 
                      className="border-b border-white/5 hover:bg-white/5 transition-colors group"
                    >
                      <td className="px-6 py-4 text-slate-300">{item.time}</td>
                      <td className="px-6 py-4 font-mono text-slate-400 group-hover:text-white transition-colors">{item.id}</td>
                      <td className="px-6 py-4 font-mono text-white">${item.amount.toFixed(2)}</td>
                      <td className="px-6 py-4">
                        <Badge className={`${item.is_fraud ? "bg-rose-500/10 text-rose-400 border-rose-500/20" : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"} border uppercase text-[10px] font-bold`}>
                          {item.is_fraud ? "FRAUD" : "GENUINE"}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-black/50 rounded-full overflow-hidden">
                            {/* eslint-disable-next-line react/forbid-dom-props */}
                            <div className="h-full bg-blue-500" style={{ width: `${item.confidence}%` }} />
                          </div>
                          <span className="text-xs text-slate-400">{item.confidence}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-400">{item.prediction_time_ms}ms</td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </Card>
      )}

    </div>
  );
}


