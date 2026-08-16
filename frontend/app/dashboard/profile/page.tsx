"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Briefcase, Globe, MapPin, Calendar, Brain, Code, Database, BarChart3, Server } from "lucide-react";
import { AnimatedCounter } from "@/components/shared/animated-counter";

const skills = [
  { label: "Machine Learning", icon: Brain, color: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
  { label: "Python", icon: Code, color: "bg-green-500/10 text-green-400 border-green-500/20" },
  { label: "XGBoost", icon: BarChart3, color: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  { label: "React", icon: Code, color: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" },
  { label: "Next.js", icon: Server, color: "bg-white/10 text-white border-white/20" },
  { label: "Data Science", icon: Database, color: "bg-purple-500/10 text-purple-400 border-purple-500/20" },
];

const stats = [
  { label: "Transactions Analyzed", value: 284807 },
  { label: "Models Trained", value: 2 },
  { label: "Fraud Detected", value: 492 },
  { label: "Features Used", value: 30 },
];

export default function ProfilePage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Developer Profile</h2>
        <p className="text-muted-foreground text-sm">About the creator of this fraud detection system.</p>
      </div>

      {/* Profile Card */}
      <Card className="bg-card/50 border-border overflow-hidden">
        {/* Banner */}
        <div className="h-32 bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 relative">
          <div className="absolute inset-0 grid-pattern opacity-30" />
        </div>
        <CardContent className="relative px-6 pb-6">
          <Avatar className="w-24 h-24 border-4 border-card -mt-12 mb-4">
            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white text-2xl font-bold">
              FS
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold">FraudShield Developer</h3>
              <p className="text-muted-foreground text-sm mt-1">Machine Learning Engineer & Full-Stack Developer</p>
              <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> Remote</span>
                <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Joined 2024</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a href="https://github.com" target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" className="border-white/10 gap-1.5">
                  <Code className="w-4 h-4" /> GitHub
                </Button>
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" className="border-white/10 gap-1.5">
                  <Briefcase className="w-4 h-4" /> LinkedIn
                </Button>
              </a>
              <a href="#">
                <Button variant="outline" size="sm" className="border-white/10 gap-1.5">
                  <Globe className="w-4 h-4" /> Portfolio
                </Button>
              </a>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Skills */}
      <Card className="bg-card/50 border-border">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-4">Skills & Technologies</h3>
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

      {/* Project Stats */}
      <Card className="bg-card/50 border-border">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-4">Project Statistics</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center p-4 rounded-xl bg-white/5 border border-white/5">
                <div className="text-2xl font-bold text-foreground">
                  <AnimatedCounter value={stat.value} />
                </div>
                <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* About */}
      <Card className="bg-card/50 border-border">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-3">About This Project</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            This Credit Card Fraud Detection System was built as a portfolio project demonstrating
            end-to-end machine learning development. The system uses XGBoost and Random Forest
            classifiers trained on the Kaggle Credit Card Fraud Dataset containing 284,807 transactions.
            The pipeline handles extreme class imbalance (0.17% fraud rate) using SMOTE oversampling
            and custom threshold tuning, achieving 98% precision and 81% recall. The frontend is built
            with Next.js 15, React 19, TypeScript, Tailwind CSS, and shadcn/ui, connected to a
            FastAPI backend serving the trained models.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
