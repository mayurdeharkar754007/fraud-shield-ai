"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Moon, Globe, Bell, Download, Server, Palette } from "lucide-react";
import { useState } from "react";

export default function SettingsPage() {
  const [threshold, setThreshold] = useState([0.9862]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Settings</h2>
        <p className="text-muted-foreground text-sm">Configure your fraud detection dashboard preferences.</p>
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
              <CardDescription>Customize how the dashboard looks</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Moon className="w-4 h-4 text-muted-foreground" />
              <div>
                <Label className="text-sm font-medium">Dark Mode</Label>
                <p className="text-xs text-muted-foreground">Enable dark theme for the dashboard</p>
              </div>
            </div>
            <Switch defaultChecked />
          </div>
          <Separator className="bg-white/5" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Globe className="w-4 h-4 text-muted-foreground" />
              <div>
                <Label className="text-sm font-medium">Language</Label>
                <p className="text-xs text-muted-foreground">Select display language</p>
              </div>
            </div>
            <Select defaultValue="en">
              <SelectTrigger className="w-32 bg-white/5 border-white/10 h-9 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="es">Spanish</SelectItem>
                <SelectItem value="fr">French</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Prediction */}
      <Card className="bg-card/50 border-border">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Server className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <CardTitle className="text-base">Prediction Settings</CardTitle>
              <CardDescription>Configure the ML model behavior</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-medium">Prediction Threshold</Label>
              <span className="text-sm font-mono text-blue-400">{threshold[0].toFixed(4)}</span>
            </div>
            <Slider value={threshold} onValueChange={(val) => setThreshold(val as number[])} min={0} max={1} step={0.0001} className="w-full" />
            <p className="text-xs text-muted-foreground mt-2">
              Transactions with fraud probability above this threshold are flagged. Default: 0.9862 (optimized for F1-score).
            </p>
          </div>
          <Separator className="bg-white/5" />
          <div>
            <Label className="text-sm font-medium">API Endpoint</Label>
            <Input defaultValue="http://localhost:8000" className="mt-2 bg-white/5 border-white/10 focus:border-blue-500 font-mono text-sm" />
            <p className="text-xs text-muted-foreground mt-1">The FastAPI backend URL for predictions</p>
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card className="bg-card/50 border-border">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
              <Bell className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <CardTitle className="text-base">Notifications</CardTitle>
              <CardDescription>Manage alert preferences</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {[
            { label: "Fraud Alerts", desc: "Get notified when fraud is detected", defaultChecked: true },
            { label: "System Status", desc: "Notify when model or API changes status", defaultChecked: true },
            { label: "Daily Summary", desc: "Receive daily transaction summary", defaultChecked: false },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">{item.label}</Label>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
              <Switch defaultChecked={item.defaultChecked} />
            </div>
          ))}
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
              <CardTitle className="text-base">Data Export</CardTitle>
              <CardDescription>Download your prediction data</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <Button variant="outline" className="border-white/10 gap-2">
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
            <Button variant="outline" className="border-white/10 gap-2">
              <Download className="w-4 h-4" />
              Export PDF
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
