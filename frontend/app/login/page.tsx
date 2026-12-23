"use client";

import { motion } from "framer-motion";
import { Shield, ArrowRight, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen flex items-center justify-center px-4 grid-pattern relative">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/8 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/8 rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-foreground">
              FraudShield<span className="text-blue-400">AI</span>
            </span>
          </Link>
        </div>

        <Card className="glass border-border">
          <CardHeader className="text-center pb-2">
            <h1 className="text-2xl font-bold">Local Demo Workspace</h1>
            <p className="text-sm text-muted-foreground">
              No user authentication is enabled in this local prototype
            </p>
          </CardHeader>
          <CardContent className="pt-4 space-y-5">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-muted-foreground leading-relaxed">
              <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <span>
                This project runs without login/OAuth or API authentication. Add proper
                authentication (e.g., JWT/session auth + rate limiting) before exposing the
                dashboard or FastAPI endpoints to the public internet.
              </span>
            </div>

            <Button
              onClick={() => router.push("/dashboard")}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white h-11 gap-2"
            >
              Enter Dashboard
              <ArrowRight className="w-4 h-4" />
            </Button>

            <div className="text-center">
              <Link href="/" className="text-xs text-muted-foreground hover:text-foreground">
                Back to overview
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
