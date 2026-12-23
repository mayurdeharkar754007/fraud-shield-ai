"use client";

import { Suspense, useEffect, useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  History as HistoryIcon,
  AlertTriangle,
  CheckCircle,
  Shield,
  ShieldAlert,
  Cpu,
  Activity,
  Database,
  X,
  Target,
  FileJson,
  FileSpreadsheet,
  Network,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import { apiService } from "@/services/api";
import type { HealthResponse, HistoryRecord, HistoryResponse } from "@/types";
import { EmptyState } from "@/components/shared/error-state";
import { AnimatedCounter } from "@/components/shared/animated-counter";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";

const riskColors = {
  low: { bg: "bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400" },
  medium: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" },
  high: { bg: "bg-orange-500/10", text: "text-orange-600 dark:text-orange-400" },
  critical: { bg: "bg-rose-500/10", text: "text-rose-600 dark:text-rose-400" },
};

function csvEscape(val: string | number | null | undefined): string {
  const s = String(val ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function HistoryConsoleInner() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") || "";

  const [data, setData] = useState<HistoryResponse | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [selectedTxn, setSelectedTxn] = useState<HistoryRecord | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchAll = () => {
      Promise.all([
        apiService.history(page, 10, search || undefined, statusFilter),
        apiService.health().catch(() => null),
      ])
        .then(([hist, h]) => {
          if (!active) return;
          setData(hist);
          setHealth(h);
        })
        .catch(() => {
          if (active) setHealth(null);
        });
    };
    fetchAll();
    const interval = setInterval(fetchAll, 5000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [page, search, statusFilter]);

  const summary = data?.summary;

  const riskChartData = useMemo(() => {
    if (!summary) return [];
    const dist = summary.risk_distribution;
    return [
      { name: "Low", value: dist.low, color: "#10B981" },
      { name: "Medium", value: dist.medium, color: "#F59E0B" },
      { name: "High", value: dist.high, color: "#F97316" },
      { name: "Critical", value: dist.critical, color: "#EF4444" },
    ].filter((d) => d.value > 0);
  }, [summary]);

  const toggleRow = (id: string) => {
    const next = new Set(selectedRows);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedRows(next);
  };

  const toggleAll = () => {
    if (!data) return;
    if (selectedRows.size === data.data.length) setSelectedRows(new Set());
    else setSelectedRows(new Set(data.data.map((r) => r.id)));
  };

  const rowsForExport = (): HistoryRecord[] => {
    if (!data) return [];
    if (selectedRows.size > 0) {
      return data.data.filter((r) => selectedRows.has(r.id));
    }
    return data.data;
  };

  const exportToCSV = () => {
    const exportRows = rowsForExport();
    if (exportRows.length === 0) return;
    const headers = [
      "ID",
      "Time_s",
      "Amount_USD",
      "Prediction",
      "Fraud_Probability_Pct",
      "Status",
      "Risk_Level",
      "Threshold",
      "Date",
      "Feedback",
      "AI_Explanation",
    ];
    const lines = [
      headers.join(","),
      ...exportRows.map((r) =>
        [
          r.id,
          r.time,
          r.amount.toFixed(2),
          r.prediction,
          r.probability.toFixed(4),
          r.status,
          r.risk_level,
          r.threshold,
          r.date,
          r.feedback_rating ?? "",
          r.ai_explanation ?? "",
        ]
          .map(csvEscape)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fraudshield_history_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setIsExportOpen(false);
  };

  const exportToJSON = () => {
    const exportRows = rowsForExport();
    if (exportRows.length === 0) return;
    const blob = new Blob([JSON.stringify(exportRows, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fraudshield_history_${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setIsExportOpen(false);
  };

  const pageButtons = useMemo(() => {
    const totalPages = data?.total_pages ?? 1;
    const windowSize = 5;
    let start = Math.max(1, page - Math.floor(windowSize / 2));
    const end = Math.min(totalPages, start + windowSize - 1);
    start = Math.max(1, end - windowSize + 1);
    const pages: number[] = [];
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [data?.total_pages, page]);

  return (
    <div className="max-w-[1500px] mx-auto space-y-8 relative">
      {/* Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[24px] border border-purple-200/80 dark:border-white/10 bg-gradient-to-br from-purple-50 via-card to-blue-50 dark:from-[#08111F] dark:via-[#141C2F] dark:to-[#1A2742] shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.4)] p-8 transition-colors"
      >
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-700 dark:text-purple-400 text-xs font-bold mb-3">
              <ShieldAlert className="w-3.5 h-3.5" />
              Transaction Investigation Console
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
              Prediction History
            </h1>
            <p className="text-muted-foreground text-sm md:text-base max-w-xl">
              KPI totals and risk distribution reflect all matching rows in the database (not just the current page).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              className={`border px-3 py-1.5 flex items-center gap-2 ${
                health
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                  : "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  health ? "bg-emerald-500 dark:bg-emerald-400 animate-pulse" : "bg-rose-500 dark:bg-rose-400"
                }`}
              />
              {health ? "Live Sync (5s)" : "Backend Offline"}
            </Badge>
            <Badge className="bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/25 px-3 py-1.5 flex items-center gap-2">
              <Database className="w-3.5 h-3.5" /> {summary ? `${summary.total} Rows` : "Connecting..."}
            </Badge>
          </div>
        </div>
      </motion.div>

      {/* True DB-wide KPI Cards */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="bg-card border-border rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center">
                <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Total</span>
            </div>
            <p className="text-2xl font-bold text-foreground">
              <AnimatedCounter value={summary.total} />
            </p>
          </Card>
          <Card className="bg-card border-border rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Genuine</span>
            </div>
            <p className="text-2xl font-bold text-foreground">
              <AnimatedCounter value={summary.genuine} />
            </p>
          </Card>
          <Card className="bg-card border-border rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-rose-500/10 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              </div>
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Fraud</span>
            </div>
            <p className="text-2xl font-bold text-foreground">
              <AnimatedCounter value={summary.fraud} />
            </p>
          </Card>
          <Card className="bg-card border-border rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-orange-500/10 flex items-center justify-center">
                <Target className="w-4 h-4 text-orange-600 dark:text-orange-400" />
              </div>
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">High/Crit</span>
            </div>
            <p className="text-2xl font-bold text-foreground">
              <AnimatedCounter value={summary.high_risk} />
            </p>
          </Card>
          <Card className="bg-card border-border rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center">
                <Cpu className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              </div>
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Avg Fraud Prob</span>
            </div>
            <p className="text-2xl font-bold text-foreground">
              <AnimatedCounter value={summary.avg_probability} decimals={1} suffix="%" />
            </p>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-9 space-y-6">
          {/* Toolbar */}
          <Card className="bg-card border-border rounded-[24px]">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
                <div className="relative flex-1 w-full">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search Transaction ID..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="pl-10 bg-muted/40 border-border focus:border-blue-500 h-11 rounded-xl text-sm w-full md:max-w-md text-foreground"
                  />
                </div>
                <div className="flex items-center gap-3 w-full md:w-auto">
                  <Select
                    value={statusFilter}
                    onValueChange={(v) => {
                      setStatusFilter(v || "all");
                      setPage(1);
                    }}
                  >
                    <SelectTrigger className="w-full md:w-[160px] bg-muted/40 border-border h-11 rounded-xl text-sm text-foreground">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border rounded-xl text-popover-foreground">
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="blocked">Blocked</SelectItem>
                    </SelectContent>
                  </Select>

                  <div className="relative">
                    <Button
                      onClick={() => setIsExportOpen((v) => !v)}
                      className="bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-400 border border-blue-500/25 h-11 px-4 rounded-xl gap-2"
                    >
                      <Download className="w-4 h-4" />
                      {selectedRows.size > 0 ? `Export (${selectedRows.size})` : "Export Page"}
                    </Button>
                    <AnimatePresence>
                      {isExportOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 8 }}
                          className="absolute right-0 top-14 w-44 bg-popover border border-border rounded-xl shadow-lg z-50 overflow-hidden"
                        >
                          <button
                            onClick={exportToCSV}
                            className="w-full text-left px-4 py-3 text-sm text-popover-foreground hover:bg-accent flex items-center gap-2"
                          >
                            <FileSpreadsheet className="w-4 h-4" /> Export CSV
                          </button>
                          <button
                            onClick={exportToJSON}
                            className="w-full text-left px-4 py-3 text-sm text-popover-foreground hover:bg-accent flex items-center gap-2"
                          >
                            <FileJson className="w-4 h-4" /> Export JSON
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Table */}
          <Card className="bg-card border-border rounded-[24px] overflow-hidden">
            <CardContent className="p-0">
              {!data || data.data.length === 0 ? (
                <div className="py-20">
                  <EmptyState
                    title="No Transactions Found"
                    message="Run a scan in Transaction Scanner or adjust your search/status filters."
                    icon={HistoryIcon}
                  />
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-muted-foreground uppercase tracking-wider bg-muted/50 border-b border-border">
                        <tr>
                          <th className="px-6 py-4">
                            <input
                              type="checkbox"
                              aria-label="Select all rows"
                              checked={selectedRows.size === data.data.length && data.data.length > 0}
                              onChange={toggleAll}
                              className="rounded border-border bg-transparent"
                            />
                          </th>
                          <th className="px-6 py-4 font-semibold">Transaction ID</th>
                          <th className="px-6 py-4 font-semibold">Date</th>
                          <th className="px-6 py-4 font-semibold">Amount</th>
                          <th className="px-6 py-4 font-semibold">Prediction</th>
                          <th className="px-6 py-4 font-semibold w-[200px]">Fraud Prob.</th>
                          <th className="px-6 py-4 font-semibold text-right">Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.data.map((row) => {
                          const isSelected = selectedRows.has(row.id);
                          return (
                            <tr
                              key={row.id}
                              onClick={() => setSelectedTxn(row)}
                              className={`border-b border-border hover:bg-muted/40 transition-all cursor-pointer group ${
                                isSelected ? "bg-blue-500/5" : ""
                              }`}
                            >
                              <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="checkbox"
                                  aria-label={`Select row ${row.id}`}
                                  checked={isSelected}
                                  onChange={() => toggleRow(row.id)}
                                  className="rounded border-border bg-transparent"
                                />
                              </td>
                              <td className="px-6 py-4">
                                <div className="font-mono text-foreground">{row.id}</div>
                                <div className="text-xs text-muted-foreground capitalize">
                                  {row.risk_level} risk
                                </div>
                              </td>
                              <td className="px-6 py-4 text-muted-foreground text-xs">
                                {new Date(row.date).toLocaleString(undefined, {
                                  dateStyle: "short",
                                  timeStyle: "short",
                                })}
                              </td>
                              <td className="px-6 py-4 font-mono font-semibold text-foreground">
                                ${row.amount.toFixed(2)}
                              </td>
                              <td className="px-6 py-4">
                                <Badge
                                  className={`${
                                    row.prediction === "fraud"
                                      ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25"
                                      : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                                  } border uppercase text-[10px] font-bold px-2.5 py-1`}
                                >
                                  {row.prediction}
                                </Badge>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                                    <div
                                      className={`h-full ${
                                        row.prediction === "fraud" ? "bg-rose-500" : "bg-blue-500"
                                      }`}
                                      style={{ width: `${Math.min(100, row.probability)}%` }}
                                    />
                                  </div>
                                  <span className="text-xs font-semibold text-foreground w-12 text-right">
                                    {row.probability.toFixed(1)}%
                                  </span>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-full"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedTxn(row);
                                  }}
                                >
                                  <ChevronRight className="w-4 h-4" />
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Centered Pagination */}
                  <div className="flex flex-col sm:flex-row items-center justify-between p-6 border-t border-border bg-muted/30">
                    <p className="text-xs text-muted-foreground">
                      Showing <span className="font-bold text-foreground">{data.data.length}</span> of{" "}
                      <span className="font-bold text-foreground">{data.total}</span> • Page{" "}
                      <span className="font-bold text-foreground">{data.page}</span> of {data.total_pages}
                    </p>
                    <div className="flex items-center gap-2 mt-4 sm:mt-0">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 px-3 rounded-xl border-border bg-transparent text-foreground"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => p - 1)}
                      >
                        <ChevronLeft className="w-4 h-4 mr-1" /> Prev
                      </Button>
                      <div className="flex items-center gap-1">
                        {pageButtons.map((p) => (
                          <button
                            key={p}
                            onClick={() => setPage(p)}
                            className={`w-9 h-9 rounded-xl text-xs font-semibold transition-all ${
                              page === p
                                ? "bg-blue-600 text-white"
                                : "bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground"
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 px-3 rounded-xl border-border bg-transparent text-foreground"
                        disabled={page >= data.total_pages}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        Next <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar */}
        <div className="xl:col-span-3 space-y-6">
          {riskChartData.length > 0 && (
            <Card className="bg-card border-border rounded-[24px]">
              <CardContent className="p-6">
                <h3 className="text-sm font-bold text-foreground mb-1">Risk Distribution</h3>
                <p className="text-[11px] text-muted-foreground mb-3">
                  Across all {summary?.total ?? 0} matching rows
                </p>
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={riskChartData}
                        innerRadius={55}
                        outerRadius={78}
                        paddingAngle={4}
                        dataKey="value"
                        stroke="none"
                      >
                        {riskChartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: "var(--popover)",
                          borderColor: "var(--border)",
                          borderRadius: "10px",
                          color: "var(--popover-foreground)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap gap-3 justify-center mt-2">
                  {riskChartData.map((d) => (
                    <div key={d.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                      {d.name} ({d.value})
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {summary && (
            <Card className="bg-gradient-to-b from-purple-500/10 to-card border-purple-500/25 rounded-[24px] overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-blue-500 to-purple-500" />
              <CardContent className="p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-purple-500/15 flex items-center justify-center">
                    <Network className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground">Database Summary</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {summary.total === 0
                    ? "No logged transactions match the current filter."
                    : `${summary.fraud} of ${summary.total} logged transaction(s) crossed the fraud threshold, and ${summary.high_risk} are classified high/critical risk.`}
                </p>
                {summary.total > 0 && (
                  <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t border-border">
                    <div className="flex justify-between">
                      <span>Avg Fraud Probability</span>
                      <span className="text-foreground font-mono">
                        {summary.avg_probability.toFixed(2)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Largest Logged Amount</span>
                      <span className="text-foreground font-mono">${summary.max_amount.toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Transaction Details Drawer */}
      <AnimatePresence>
        {selectedTxn && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
              onClick={() => setSelectedTxn(null)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 h-screen w-full max-w-md bg-card border-l border-border shadow-2xl z-50 flex flex-col"
            >
              <div className="p-6 border-b border-border flex items-center justify-between bg-muted/40">
                <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                  <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" /> Transaction Details
                </h2>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedTxn(null)}
                  className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-full"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="text-center">
                  <div
                    className={`w-20 h-20 rounded-full mx-auto mb-3 flex items-center justify-center ${
                      selectedTxn.prediction === "fraud" ? "bg-rose-500/15" : "bg-emerald-500/15"
                    }`}
                  >
                    {selectedTxn.prediction === "fraud" ? (
                      <ShieldAlert className="w-10 h-10 text-rose-600 dark:text-rose-400" />
                    ) : (
                      <CheckCircle className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
                    )}
                  </div>
                  <h3
                    className={`text-2xl font-black ${
                      selectedTxn.prediction === "fraud"
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {selectedTxn.prediction === "fraud" ? "Flagged as Fraud" : "Approved"}
                  </h3>
                  <Badge
                    className={`mt-2 ${riskColors[selectedTxn.risk_level].bg} ${
                      riskColors[selectedTxn.risk_level].text
                    } border-transparent uppercase text-[10px] font-bold`}
                  >
                    {selectedTxn.risk_level} RISK
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-muted/40 rounded-xl p-4 border border-border">
                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider block mb-1">
                      Fraud Probability
                    </span>
                    <span className="text-xl font-bold text-foreground">
                      {selectedTxn.probability.toFixed(2)}%
                    </span>
                  </div>
                  <div className="bg-muted/40 rounded-xl p-4 border border-border">
                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider block mb-1">
                      Amount
                    </span>
                    <span className="text-xl font-bold text-foreground font-mono">
                      ${selectedTxn.amount.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Metadata
                  </h4>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Transaction ID</span>
                    <span className="text-foreground font-mono">{selectedTxn.id}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Logged Date</span>
                    <span className="text-foreground">
                      {new Date(selectedTxn.date).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Dataset Time</span>
                    <span className="text-foreground font-mono">{selectedTxn.time}s</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Threshold Used</span>
                    <span className="text-foreground font-mono">{selectedTxn.threshold.toFixed(4)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Feedback</span>
                    <span className="text-foreground flex items-center gap-1 capitalize">
                      {selectedTxn.feedback_rating === "up" && (
                        <>
                          <ThumbsUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Helpful
                        </>
                      )}
                      {selectedTxn.feedback_rating === "down" && (
                        <>
                          <ThumbsDown className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" /> Not helpful
                        </>
                      )}
                      {!selectedTxn.feedback_rating && "None"}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 pt-4 border-t border-border">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    AI Explanation
                  </h4>
                  <p className="text-sm text-foreground/90 leading-relaxed bg-muted/40 p-4 rounded-xl border border-border">
                    {selectedTxn.ai_explanation || "No AI explanation stored for this record."}
                  </p>
                </div>
              </div>

              <div className="p-6 border-t border-border bg-muted/40">
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white h-11 rounded-xl gap-2"
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(selectedTxn, null, 2)], {
                      type: "application/json",
                    });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = `txn_${selectedTxn.id}.json`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    URL.revokeObjectURL(url);
                  }}
                >
                  <Download className="w-4 h-4" /> Export Record JSON
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">Loading history...</div>}>
      <HistoryConsoleInner />
    </Suspense>
  );
}
