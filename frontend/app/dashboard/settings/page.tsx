"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Moon, Download, Server, Palette, CheckCircle, AlertTriangle } from "lucide-react";
import { apiService } from "@/services/api";
import type { HealthResponse } from "@/types";

export default function SettingsPage() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiService
      .health()
      .then((res) => {
        if (active) setHealth(res);
      })
      .catch(() => {
        if (active) setHealth(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const exportHistory = async (format: "csv" | "json") => {
    setExportStatus("Exporting...");
    try {
      const res = await apiService.history(1, 1000);
      if (res.data.length === 0) {
        setExportStatus("No history rows available to export.");
        return;
      }
      let content = "";
      let mime = "application/json";
      if (format === "json") {
        content = JSON.stringify(res.data, null, 2);
      } else {
        mime = "text/csv;charset=utf-8;";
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
        ];
        const rows = res.data.map((r) =>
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
          ].join(",")
        );
        content = [headers.join(","), ...rows].join("\n");
      }
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `fraudshield_export_${Date.now()}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setExportStatus(`Exported ${res.data.length} record(s) as ${format.toUpperCase()}.`);
    } catch {
      setExportStatus("Export failed: could not reach /api/history.");
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Settings</h2>
        <p className="text-muted-foreground text-sm">
          Theme preference, live backend configuration status, and real history exports.
        </p>
      </div>

      {/* Appearance */}
      <Card className="bg-card/50 border-border">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
              <Palette className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <CardTitle className="text-base">Appearance</CardTitle>
              <CardDescription>Toggle between light and dark mode</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Moon className="w-4 h-4 text-muted-foreground" />
              <div>
                <Label className="text-sm font-medium">Dark Mode</Label>
                <p className="text-xs text-muted-foreground">Synced with next-themes across all pages</p>
              </div>
            </div>
            {mounted && (
              <Switch
                checked={resolvedTheme === "dark"}
                onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
              />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Active Backend Config (read-only truth) */}
      <Card className="bg-card/50 border-border">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Server className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <CardTitle className="text-base">Active Backend Configuration</CardTitle>
              <CardDescription>Read-only values reported by FastAPI /api/health</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">API Base URL (via NEXT_PUBLIC_API_URL)</Label>
            <Input
              readOnly
              value={apiService.getBaseUrl()}
              className="bg-muted/40 font-mono text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
            <div className="p-3 rounded-xl bg-muted/40 border border-border flex items-center gap-2">
              {health?.models_loaded ? (
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span>Model: {health?.models_loaded ? health.model_name : "Unavailable"}</span>
            </div>
            <div className="p-3 rounded-xl bg-muted/40 border border-border flex items-center gap-2">
              {health?.scaler_loaded ? (
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span>
                Threshold: {health ? health.threshold.toFixed(4) : "—"}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-muted/40 border border-border flex items-center gap-2">
              {health?.gemini_enabled ? (
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span>Gemini: {health?.gemini_enabled ? "Configured" : "Disabled"}</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            To change the threshold, re-run <code className="font-mono">train_xgboost.py</code> (or edit{" "}
            <code className="font-mono">models/metrics.json</code>) and restart the API server.
          </p>
        </CardContent>
      </Card>

      {/* Export */}
      <Card className="bg-card/50 border-border">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center">
              <Download className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <CardTitle className="text-base">Export Logged History</CardTitle>
              <CardDescription>Download up to 1,000 most recent predictions from the database</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-3">
            <Button variant="outline" className="border-border gap-2" onClick={() => exportHistory("csv")}>
              <Download className="w-4 h-4" /> Export CSV
            </Button>
            <Button variant="outline" className="border-border gap-2" onClick={() => exportHistory("json")}>
              <Download className="w-4 h-4" /> Export JSON
            </Button>
          </div>
          {exportStatus && <p className="text-xs text-muted-foreground">{exportStatus}</p>}
        </CardContent>
      </Card>
    </div>
  );
}
