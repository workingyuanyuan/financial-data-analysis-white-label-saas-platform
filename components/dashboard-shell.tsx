"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Building2,
  CircleDollarSign,
  Palette,
  Radio,
  RefreshCw,
  type LucideIcon
} from "lucide-react";
import { useState } from "react";

import { TradingViewChart } from "@/components/trading-view-chart";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useMarketData } from "@/hooks/use-market-data";
import { cn, formatCurrency, formatPercent } from "@/lib/utils";
import { useTenantStore } from "@/stores/use-tenant-store";

const symbols = ["AAPL", "NVDA", "TSM", "2330.TW"];
const ranges = ["1M", "3M", "6M", "1Y"];
const themeSwatches = ["#28f0d4", "#7c3aed", "#f59e0b", "#22c55e"];

export function DashboardShell() {
  const toast = useToast((state) => state.push);
  const theme = useTenantStore((state) => state.theme);
  const previewPrimaryColor = useTenantStore((state) => state.previewPrimaryColor);
  const [symbol, setSymbol] = useState("TSM");
  const [range, setRange] = useState("3M");
  const [live, setLive] = useState(true);
  const { data, isLoading, isFetching, refetch } = useMarketData(symbol, range);

  function applyTenantColor(color: string) {
    previewPrimaryColor(color);
    document.body.style.setProperty("--tenant-primary", color);
    toast({
      kind: "success",
      title: "租戶主色已套用",
      description: "正式版會由 Tenant.primaryColor 與自訂網域自動載入。"
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pb-16 pt-24 sm:px-6 lg:px-8">
      <section className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="glass-panel rounded-lg p-5">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-primary">
                Tenant Workspace
              </p>
              <h1 className="mt-2 text-2xl font-semibold">
                {theme.displayName}
              </h1>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                以租戶隔離資料、授權與主題設定；圖表資料目前由模擬市場資料 API 產生。
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {symbols.map((item) => (
                <Button
                  key={item}
                  variant={symbol === item ? "default" : "secondary"}
                  size="sm"
                  onClick={() => setSymbol(item)}
                >
                  {item}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-lg p-5">
          <div className="flex items-center gap-3">
            <Building2 className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm font-medium">White-label Theme</p>
              <p className="text-xs text-muted-foreground">Custom domain + brand color</p>
            </div>
          </div>
          <div className="mt-5 flex gap-2">
            {themeSwatches.map((color) => (
              <button
                key={color}
                aria-label={`套用 ${color}`}
                className={cn(
                  "h-9 w-9 rounded-md border border-white/20 transition hover:scale-105",
                  theme.primaryColor === color && "ring-2 ring-white/80"
                )}
                style={{ backgroundColor: color }}
                onClick={() => applyTenantColor(color)}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard
          icon={CircleDollarSign}
          label="Last Price"
          value={data ? formatCurrency(data.lastPrice) : "--"}
          detail={data ? formatPercent(data.changePercent) : "等待資料"}
          positive={(data?.changePercent ?? 0) >= 0}
        />
        <MetricCard
          icon={Radio}
          label="Realtime Mode"
          value={live ? "Enabled" : "Paused"}
          detail="WebSocket-ready boundary"
          positive={live}
        />
        <MetricCard
          icon={Palette}
          label="Tenant Primary"
          value={theme.primaryColor}
          detail={theme.customDomain ?? "localhost"}
          positive
        />
      </section>

      <section className="glass-panel rounded-lg p-4">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {ranges.map((item) => (
              <Button
                key={item}
                variant={range === item ? "default" : "secondary"}
                size="sm"
                onClick={() => setRange(item)}
              >
                {item}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={live ? "default" : "secondary"}
              size="sm"
              onClick={() => setLive((value) => !value)}
            >
              <Activity className="h-4 w-4" />
              {live ? "即時更新中" : "已暫停"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
              重新抓取
            </Button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {isLoading || !data ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex h-[520px] items-center justify-center rounded-lg border border-white/10 bg-black/20 text-sm text-muted-foreground"
            >
              載入市場資料中...
            </motion.div>
          ) : (
            <motion.div
              key={`${data.symbol}-${range}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <TradingViewChart
                candles={data.candles}
                symbol={data.symbol}
                live={live}
                height={500}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}

type MetricCardProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
  positive: boolean;
};

function MetricCard({ icon: Icon, label, value, detail, positive }: MetricCardProps) {
  return (
    <div className="glass-panel rounded-lg p-5">
      <div className="flex items-center justify-between">
        <Icon className="h-5 w-5 text-primary" />
        <span
          className={cn(
            "rounded-md px-2 py-1 text-xs",
            positive
              ? "bg-emerald-400/10 text-emerald-200"
              : "bg-rose-400/10 text-rose-200"
          )}
        >
          {positive ? "Active" : "Watch"}
        </span>
      </div>
      <p className="mt-5 text-xs uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 break-words text-2xl font-semibold">{value}</p>
      <p className="mt-2 text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}
