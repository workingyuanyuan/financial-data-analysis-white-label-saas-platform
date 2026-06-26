"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Gauge, ShieldCheck, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";

const metrics = [
  { label: "API Latency", value: "42ms", tone: "text-emerald-300" },
  { label: "Tenant SLA", value: "99.95%", tone: "text-sky-300" },
  { label: "Invoice Sync", value: "Auto", tone: "text-amber-300" }
];

export function HeroSection() {
  return (
    <section className="grid min-h-[calc(100vh-8rem)] items-center gap-10 lg:grid-cols-[1.02fr_0.98fr]">
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.72, ease: "easeOut" }}
        className="space-y-8"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-sm text-primary">
          <Zap className="h-4 w-4" />
          White-label financial intelligence cloud
        </div>
        <div className="space-y-5">
          <h1 className="max-w-4xl text-4xl font-semibold leading-tight tracking-normal sm:text-5xl lg:text-6xl">
            B2B 財經數據分析白牌 SaaS 平台
          </h1>
          <p className="max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg">
            從多租戶品牌設定、授權方案、訂閱金流、電子發票，到 TradingView K
            線圖與即時報價架構，完整示範可線上部署的金融數據產品基礎。
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/dashboard">
              進入互動儀表板
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link href="#pricing">查看授權方案</Link>
          </Button>
        </div>
        <div className="grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
          {metrics.map((metric) => (
            <div key={metric.label} className="glass-panel rounded-lg p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                {metric.label}
              </p>
              <p className={`mt-2 text-2xl font-semibold ${metric.tone}`}>
                {metric.value}
              </p>
            </div>
          ))}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.18, duration: 0.7, ease: "easeOut" }}
        className="glass-panel relative overflow-hidden rounded-lg p-4"
      >
        <div className="absolute inset-x-0 top-0 h-24 animate-scanline bg-gradient-to-b from-primary/15 to-transparent" />
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Market data cockpit
            </p>
            <h2 className="mt-2 text-xl font-semibold">TWSE / US Equity Signal</h2>
          </div>
          <div className="rounded-md border border-emerald-300/30 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-200">
            Live-ready
          </div>
        </div>

        <div className="mt-5 grid grid-cols-12 gap-3">
          <div className="col-span-12 rounded-lg border border-white/10 bg-black/25 p-4 lg:col-span-8">
            <div className="flex h-64 items-end gap-2">
              {[42, 58, 44, 70, 62, 88, 76, 96, 82, 104, 92, 118].map(
                (height, index) => (
                  <motion.div
                    key={height + index}
                    initial={{ height: 0 }}
                    animate={{ height }}
                    transition={{ delay: 0.4 + index * 0.04, duration: 0.48 }}
                    className="min-w-0 flex-1 rounded-t bg-gradient-to-t from-primary/25 to-primary"
                  />
                )
              )}
            </div>
          </div>
          <div className="col-span-12 space-y-3 lg:col-span-4">
            {[
              ["Tenant Theme", "Synced", "text-primary"],
              ["Webhook Guard", "Idempotent", "text-amber-200"],
              ["Invoice Queue", "Ready", "text-emerald-200"]
            ].map(([label, value, tone]) => (
              <div
                key={label}
                className="rounded-lg border border-white/10 bg-white/[0.045] p-4"
              >
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className={`mt-2 text-sm font-semibold ${tone}`}>{value}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" />
          Signature validation, tenant isolation, and replay-safe billing events.
          <Gauge className="ml-auto h-4 w-4 text-amber-300" />
        </div>
      </motion.div>
    </section>
  );
}
