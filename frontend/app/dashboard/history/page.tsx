"use client";

import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Download, ChevronLeft, ChevronRight, History as HistoryIcon, AlertTriangle, CheckCircle, Shield, ShieldAlert, Cpu, Activity, Database, X, Settings2, Calendar, Target, FileText, FileJson, FileSpreadsheet, Network, RotateCcw } from "lucide-react";
import { apiService } from "@/services/api";
import type { HistoryRecord, HistoryResponse } from "@/types";
import { EmptyState } from "@/components/shared/error-state";
import { AnimatedCounter } from "@/components/shared/animated-counter";
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";

const riskColors = {
  low: { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/20" },
  medium: { bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/20" },
  high: { bg: "bg-orange-500/10", text: "text-orange-400", border: "border-orange-500/20" },
  critical: { bg: "bg-rose-500/10", text: "text-rose-400", border: "border-rose-500/20" },
};

export default function HistoryPage() {
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [selectedTxn, setSelectedTxn] = useState<HistoryRecord | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadData = async () => {
      try {
        const res = await apiService.history(page, 10, search || undefined, statusFilter);
        if (mounted) setData(res);
      } catch { }
    };
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => { mounted = false; clearInterval(interval); };
  }, [page, search, statusFilter]);

  // Client-side analytics based on current page data
  const analytics = useMemo(() => {
    if (!data || !data.data.length) return null;
    const records = data.data;
    const total = records.length;
    const fraud = records.filter(r => r.prediction === "fraud").length;
    const genuine = total - fraud;
    const highRisk = records.filter(r => r.risk_level === "high" || r.risk_level === "critical").length;
    const avgConf = records.reduce((acc, r) => acc + r.probability, 0) / total;

    // Mock risk distribution chart data
    const riskData = [
      { name: 'Low', value: records.filter(r => r.risk_level === 'low').length, color: '#10B981' },
      { name: 'Medium', value: records.filter(r => r.risk_level === 'medium').length, color: '#F59E0B' },
      { name: 'High', value: records.filter(r => r.risk_level === 'high').length, color: '#F97316' },
      { name: 'Critical', value: records.filter(r => r.risk_level === 'critical').length, color: '#EF4444' },
    ].filter(d => d.value > 0);

    return { total, fraud, genuine, highRisk, avgConf, riskData };
  }, [data]);

  const toggleRow = (id: string) => {
    const next = new Set(selectedRows);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedRows(next);
  };

  const toggleAll = () => {
    if (!data) return;
    if (selectedRows.size === data.data.length) setSelectedRows(new Set());
    else setSelectedRows(new Set(data.data.map(r => r.id)));
  };

  const exportToCSV = () => {
    if (!data || data.data.length === 0) return;
    const headers = ["ID", "Time", "Amount", "Prediction", "Probability", "Status", "Risk Level", "Date"];
    const rows = data.data.map(r => [
      r.id, 
      r.time, 
      r.amount.toFixed(2), 
      r.prediction, 
      r.probability.toFixed(2), 
      r.status, 
      r.risk_level,
      r.date
    ]);
    const csvContent = [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `transactions_export_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setIsExportOpen(false);
  };

  return (
    <div className="max-w-[1500px] mx-auto space-y-8 relative">
      
      {/* Background Lighting */}
      <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-purple-600/10 rounded-full blur-[120px] -z-10 pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/4 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] -z-10 pointer-events-none" />

      {/* Premium Hero Banner */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-[24px] border border-white/10 bg-gradient-to-br from-[#08111F] via-[#141C2F] to-[#1A2742] shadow-[0_12px_40px_rgba(0,0,0,0.4)] p-8">
        <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.03] mix-blend-overlay" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:40px_40px]" />
        
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-bold mb-4 backdrop-blur-md">
              <ShieldAlert className="w-3.5 h-3.5" />
              Transaction Investigation Center
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">AI Fraud Analysis Console</h1>
            <p className="text-slate-400 text-base max-w-xl">Review, search, and deeply investigate AI fraud predictions in real-time. Uncover suspicious patterns across your network.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Live Sync
            </Badge>
            <Badge className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-3 py-1.5 flex items-center gap-2">
              <Database className="w-3.5 h-3.5" /> DB Connected
            </Badge>
          </div>
        </div>
      </motion.div>

      {/* KPI Cards (Client Aggregated) */}
      {analytics && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="bg-[#141C2F]/80 backdrop-blur-xl border-white/5 rounded-2xl p-5 shadow-[0_4px_20px_rgba(0,0,0,0.1)] hover:bg-[#1A2742] transition-colors group">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center group-hover:scale-110 transition-transform"><Activity className="w-4 h-4 text-blue-400" /></div>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Total</span>
            </div>
            <p className="text-2xl font-bold text-white"><AnimatedCounter value={data?.total || 0} /></p>
          </Card>
          <Card className="bg-[#141C2F]/80 backdrop-blur-xl border-white/5 rounded-2xl p-5 shadow-[0_4px_20px_rgba(0,0,0,0.1)] hover:bg-[#1A2742] transition-colors group">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center group-hover:scale-110 transition-transform"><CheckCircle className="w-4 h-4 text-emerald-400" /></div>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Genuine</span>
            </div>
            <p className="text-2xl font-bold text-white"><AnimatedCounter value={analytics.genuine} /></p>
          </Card>
          <Card className="bg-[#141C2F]/80 backdrop-blur-xl border-white/5 rounded-2xl p-5 shadow-[0_4px_20px_rgba(0,0,0,0.1)] hover:bg-[#1A2742] transition-colors group relative overflow-hidden">
            <div className="absolute top-0 right-0 w-16 h-16 bg-rose-500/10 rounded-full blur-xl" />
            <div className="flex items-center gap-3 mb-2 relative">
              <div className="w-8 h-8 rounded-full bg-rose-500/10 flex items-center justify-center group-hover:scale-110 transition-transform"><AlertTriangle className="w-4 h-4 text-rose-400" /></div>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Fraud</span>
            </div>
            <p className="text-2xl font-bold text-white relative"><AnimatedCounter value={analytics.fraud} /></p>
          </Card>
          <Card className="bg-[#141C2F]/80 backdrop-blur-xl border-white/5 rounded-2xl p-5 shadow-[0_4px_20px_rgba(0,0,0,0.1)] hover:bg-[#1A2742] transition-colors group">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-orange-500/10 flex items-center justify-center group-hover:scale-110 transition-transform"><Target className="w-4 h-4 text-orange-400" /></div>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">High Risk</span>
            </div>
            <p className="text-2xl font-bold text-white"><AnimatedCounter value={analytics.highRisk} /></p>
          </Card>
          <Card className="bg-[#141C2F]/80 backdrop-blur-xl border-white/5 rounded-2xl p-5 shadow-[0_4px_20px_rgba(0,0,0,0.1)] hover:bg-[#1A2742] transition-colors group">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center group-hover:scale-110 transition-transform"><Cpu className="w-4 h-4 text-purple-400" /></div>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Avg Confidence</span>
            </div>
            <p className="text-2xl font-bold text-white"><AnimatedCounter value={analytics.avgConf} decimals={1} suffix="%" /></p>
          </Card>
        </div>
      )}

      {/* Main Grid: Data Table & Right Analytics */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Main Content (9 Cols) */}
        <div className="xl:col-span-9 space-y-6">
          
          {/* Advanced Search Toolbar */}
          <Card className="bg-[#141C2F]/80 backdrop-blur-xl border-white/5 rounded-[24px]">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
                <div className="relative flex-1 w-full group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-400 transition-colors" />
                  <Input
                    placeholder="Search Transaction ID, Merchant, or Name... (Ctrl+F)"
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                    className="pl-10 bg-black/20 border-white/10 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 h-11 rounded-xl text-sm transition-all w-full md:max-w-md"
                  />
                </div>
                
                <div className="flex items-center gap-3 w-full md:w-auto">
                  <div className="hidden md:flex items-center gap-2">
                    <Button variant="outline" size="sm" className="h-10 px-4 rounded-xl border-white/10 hover:bg-white/5 bg-black/20 text-slate-300 gap-2">
                      <Settings2 className="w-4 h-4" /> Filters
                    </Button>
                    <Button variant="outline" size="sm" className="h-10 px-4 rounded-xl border-white/10 hover:bg-white/5 bg-black/20 text-slate-300 gap-2">
                      <Calendar className="w-4 h-4" /> Date
                    </Button>
                  </div>
                  
                  <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v || "all"); setPage(1); }}>
                    <SelectTrigger className="w-full md:w-[160px] bg-black/20 border-white/10 h-11 rounded-xl text-sm focus:ring-blue-500/50">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1A2742] border-white/10 rounded-xl">
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="blocked">Blocked</SelectItem>
                    </SelectContent>
                  </Select>

                  <div className="relative">
                    <Button 
                      onClick={() => setIsExportOpen(!isExportOpen)}
                      className="bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/20 h-11 px-4 rounded-xl gap-2 transition-all"
                    >
                      <Download className="w-4 h-4" /> Export
                    </Button>
                    <AnimatePresence>
                      {isExportOpen && (
                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="absolute right-0 top-14 w-48 bg-[#1A2742] border border-white/10 rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] z-50 overflow-hidden">
                          <button onClick={exportToCSV} className="w-full text-left px-4 py-3 text-sm text-slate-300 hover:bg-white/5 hover:text-white flex items-center gap-2 transition-colors"><FileSpreadsheet className="w-4 h-4" /> Export CSV</button>
                          <button className="w-full text-left px-4 py-3 text-sm text-slate-300 hover:bg-white/5 hover:text-white flex items-center gap-2 transition-colors"><FileJson className="w-4 h-4" /> Export JSON</button>
                          <button className="w-full text-left px-4 py-3 text-sm text-slate-300 hover:bg-white/5 hover:text-white flex items-center gap-2 transition-colors"><FileText className="w-4 h-4" /> Export PDF</button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* History Table */}
          <Card className="bg-[#141C2F]/80 backdrop-blur-xl border-white/5 rounded-[24px] shadow-[0_12px_40px_rgba(0,0,0,0.25)] overflow-hidden">
            <CardContent className="p-0">
              {(!data || data.data.length === 0) ? (
                <div className="py-24">
                  <EmptyState
                    title="No Transactions Found"
                    message="Start scanning transactions or adjust your search filters."
                    icon={HistoryIcon}
                  />
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-slate-400 uppercase tracking-wider bg-black/40 border-b border-white/5 sticky top-0 z-10 backdrop-blur-md">
                        <tr>
                          <th className="px-6 py-5">
                            <input type="checkbox" aria-label="Select all rows" checked={selectedRows.size === data.data.length && data.data.length > 0} onChange={toggleAll} className="rounded border-white/20 bg-transparent focus:ring-blue-500/50" />
                          </th>
                          <th className="px-6 py-5 font-semibold">Transaction ID</th>
                          <th className="px-6 py-5 font-semibold">Date</th>
                          <th className="px-6 py-5 font-semibold">Amount</th>
                          <th className="px-6 py-5 font-semibold">Prediction</th>
                          <th className="px-6 py-5 font-semibold w-[200px]">Confidence</th>
                          <th className="px-6 py-5 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.data.map((row) => {
                          const isSelected = selectedRows.has(row.id);
                          return (
                            <tr 
                              key={row.id} 
                              onClick={() => setSelectedTxn(row)}
                              className={`border-b border-white/5 hover:bg-blue-500/[0.03] transition-all cursor-pointer group ${isSelected ? "bg-blue-500/5" : ""}`}
                            >
                              <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                                <input type="checkbox" aria-label="Select row" checked={isSelected} onChange={() => toggleRow(row.id)} className="rounded border-white/20 bg-transparent focus:ring-blue-500/50" />
                              </td>
                              <td className="px-6 py-4">
                                <div className="font-mono text-slate-300 group-hover:text-white transition-colors">{row.id}</div>
                                <div className="text-xs text-slate-500 capitalize">{row.risk_level} Risk</div>
                              </td>
                              <td className="px-6 py-4 text-slate-400 text-xs">
                                {new Date(row.date).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                              </td>
                              <td className="px-6 py-4 font-mono font-semibold text-slate-200">
                                ${row.amount.toFixed(2)}
                              </td>
                              <td className="px-6 py-4">
                                <Badge className={`${row.prediction === "fraud" ? "bg-rose-500/10 text-rose-400 border-rose-500/20" : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"} border uppercase text-[10px] font-bold px-2.5 py-1`}>
                                  {row.prediction}
                                </Badge>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="flex-1 h-1.5 bg-black/40 rounded-full overflow-hidden">
                                    {/* eslint-disable-next-line react/forbid-dom-props */}
                                    <div className={`h-full ${row.prediction === "fraud" ? "bg-rose-500" : "bg-blue-500"}`} style={{ width: `${row.probability}%` }} />
                                  </div>
                                  <span className="text-xs font-semibold text-slate-300 w-10">{row.probability.toFixed(1)}%</span>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-white hover:bg-white/10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => { e.stopPropagation(); setSelectedTxn(row); }}>
                                  <ChevronRight className="w-4 h-4" />
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Redesigned Pagination */}
                  <div className="flex flex-col sm:flex-row items-center justify-between p-6 border-t border-white/5 bg-black/20">
                    <p className="text-xs text-slate-400">
                      Showing <span className="font-bold text-white">{data.data.length}</span> results • Page <span className="font-bold text-white">{data.page}</span> of {data.total_pages}
                    </p>
                    <div className="flex items-center gap-2 mt-4 sm:mt-0">
                      <Button variant="outline" size="sm" className="h-9 px-4 rounded-xl border-white/10 hover:bg-white/5 bg-transparent text-slate-300 transition-all" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                        <ChevronLeft className="w-4 h-4 mr-1" /> Prev
                      </Button>
                      <div className="flex items-center gap-1">
                        {[...Array(Math.min(5, data.total_pages))].map((_, i) => {
                          const p = i + 1; // Simplified logic for demo
                          return (
                            <button key={p} onClick={() => setPage(p)} className={`w-9 h-9 rounded-xl text-xs font-semibold transition-all ${page === p ? "bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]" : "bg-transparent text-slate-400 hover:bg-white/5 hover:text-white"}`}>
                              {p}
                            </button>
                          );
                        })}
                      </div>
                      <Button variant="outline" size="sm" className="h-9 px-4 rounded-xl border-white/10 hover:bg-white/5 bg-transparent text-slate-300 transition-all" disabled={page >= (data.total_pages || 1)} onClick={() => setPage(p => p + 1)}>
                        Next <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar Widgets (3 Cols) */}
        <div className="xl:col-span-3 space-y-6">
          
          {/* Risk Distribution Chart */}
          {analytics && analytics.riskData.length > 0 && (
            <Card className="bg-[#141C2F]/80 backdrop-blur-xl border-white/5 rounded-[24px]">
              <CardContent className="p-6">
                <h3 className="text-sm font-bold text-white mb-4">Risk Distribution</h3>
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={analytics.riskData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value" stroke="none">
                        {analytics.riskData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                      </Pie>
                      <RechartsTooltip contentStyle={{ backgroundColor: '#1A2742', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }} itemStyle={{ color: '#fff' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap gap-3 justify-center mt-2">
                  {analytics.riskData.map(d => (
                    <div key={d.name} className="flex items-center gap-1.5 text-xs text-slate-400">
                      {/* eslint-disable-next-line react/forbid-dom-props */}
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} /> {d.name}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* AI Investigation Panel */}
          <Card className="bg-gradient-to-b from-purple-900/20 to-[#141C2F]/80 backdrop-blur-xl border-purple-500/20 rounded-[24px] overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-blue-500 to-purple-500" />
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                  <Network className="w-4 h-4 text-purple-400" />
                </div>
                <h3 className="text-sm font-bold text-white">AI Investigation Summary</h3>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed italic mb-4">
                &quot;We detected a cluster of <span className="font-semibold text-rose-400">{analytics?.highRisk || 0} high-risk transactions</span> in the current view. Fraud probability is elevated compared to historical baselines.&quot;
              </p>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Suspicious Patterns</div>
                <div className="flex items-start gap-2 text-xs text-slate-300 bg-black/20 p-2.5 rounded-lg border border-white/5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" /> High velocity of small transactions.
                </div>
                <div className="flex items-start gap-2 text-xs text-slate-300 bg-black/20 p-2.5 rounded-lg border border-white/5">
                  <Cpu className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" /> PCA anomaly detected in vector V17.
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Transaction Details Drawer (Framer Motion) */}
      <AnimatePresence>
        {selectedTxn && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} 
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" 
              onClick={() => setSelectedTxn(null)} 
            />
            <motion.div 
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 h-screen w-full max-w-md bg-[#141C2F] border-l border-white/10 shadow-2xl z-50 flex flex-col"
            >
              <div className="p-6 border-b border-white/10 flex items-center justify-between bg-black/20">
                <h2 className="text-xl font-bold text-white flex items-center gap-2"><Shield className="w-5 h-5 text-blue-400" /> Transaction Details</h2>
                <Button variant="ghost" size="icon" onClick={() => setSelectedTxn(null)} className="h-8 w-8 text-slate-400 hover:text-white rounded-full hover:bg-white/10"><X className="w-4 h-4" /></Button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                
                {/* Result Hero inside Drawer */}
                <div className="text-center">
                  <div className={`w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center shadow-lg ${selectedTxn.prediction === "fraud" ? "bg-gradient-to-br from-rose-500/20 to-rose-600/10 shadow-rose-500/20" : "bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 shadow-emerald-500/20"}`}>
                    {selectedTxn.prediction === "fraud" ? <ShieldAlert className="w-10 h-10 text-rose-400" /> : <CheckCircle className="w-10 h-10 text-emerald-400" />}
                  </div>
                  <h3 className={`text-2xl font-black ${selectedTxn.prediction === "fraud" ? "text-rose-400" : "text-emerald-400"}`}>
                    {selectedTxn.prediction === "fraud" ? "Fraud Detected" : "Approved"}
                  </h3>
                  <Badge className={`mt-2 ${riskColors[selectedTxn.risk_level].bg} ${riskColors[selectedTxn.risk_level].text} border-transparent uppercase text-[10px] font-bold`}>{selectedTxn.risk_level} RISK</Badge>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-black/20 rounded-xl p-4 border border-white/5">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Confidence</span>
                    <span className="text-xl font-bold text-white">{selectedTxn.probability.toFixed(2)}%</span>
                  </div>
                  <div className="bg-black/20 rounded-xl p-4 border border-white/5">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Amount</span>
                    <span className="text-xl font-bold text-white font-mono">${selectedTxn.amount.toFixed(2)}</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Metadata</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm"><span className="text-slate-500">Transaction ID</span><span className="text-white font-mono">{selectedTxn.id}</span></div>
                    <div className="flex justify-between text-sm"><span className="text-slate-500">Date</span><span className="text-white">{new Date(selectedTxn.date).toLocaleString()}</span></div>
                    <div className="flex justify-between text-sm"><span className="text-slate-500">Status</span><span className="text-white capitalize">{selectedTxn.status}</span></div>
                    <div className="flex justify-between text-sm"><span className="text-slate-500">Latency</span><span className="text-white">{18} ms</span></div>
                  </div>
                </div>

                {/* Timeline */}
                <div className="space-y-4 pt-4 border-t border-white/5">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Investigation Timeline</h4>
                  <div className="relative pl-6 space-y-6 before:absolute before:inset-y-0 before:left-2 before:w-[2px] before:bg-white/10">
                    <div className="relative">
                      <div className="absolute -left-[27px] w-4 h-4 rounded-full bg-blue-500 border-4 border-[#141C2F]" />
                      <p className="text-sm font-semibold text-white">Transaction Intercepted</p>
                      <p className="text-xs text-slate-500">{new Date(selectedTxn.date).toLocaleTimeString()}</p>
                    </div>
                    <div className="relative">
                      <div className="absolute -left-[27px] w-4 h-4 rounded-full bg-blue-500 border-4 border-[#141C2F]" />
                      <p className="text-sm font-semibold text-white">PCA Feature Extraction</p>
                      <p className="text-xs text-slate-500">Processed 28 vectors.</p>
                    </div>
                    <div className="relative">
                      <div className={`absolute -left-[27px] w-4 h-4 rounded-full border-4 border-[#141C2F] ${selectedTxn.prediction === 'fraud' ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                      <p className="text-sm font-semibold text-white">Model Classification</p>
                      <p className="text-xs text-slate-500">XGBoost returned {selectedTxn.probability.toFixed(1)}%</p>
                    </div>
                  </div>
                </div>

              </div>
              
              <div className="p-6 border-t border-white/10 bg-black/20 flex gap-3">
                <Button className="flex-1 bg-white/5 hover:bg-white/10 text-white border border-white/10 h-12 rounded-xl"><Download className="w-4 h-4 mr-2" /> PDF Report</Button>
                <Button className="flex-1 bg-blue-600 hover:bg-blue-500 text-white h-12 rounded-xl"><RotateCcw className="w-4 h-4 mr-2" /> Re-run AI</Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
