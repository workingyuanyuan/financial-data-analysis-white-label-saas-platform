"use client";

import {
  ColorType,
  CrosshairMode,
  type IChartApi,
  type ISeriesApi,
  type CandlestickData,
  type UTCTimestamp,
  createChart
} from "lightweight-charts";
import { useEffect, useMemo, useRef, useState } from "react";

import type { Candle } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

type TradingViewChartProps = {
  candles: Candle[];
  symbol: string;
  height?: number;
  live?: boolean;
};

type HoveredCandle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
};

function toCandlestickData(candle: Candle): CandlestickData<UTCTimestamp> {
  return {
    time: candle.time as UTCTimestamp,
    open: candle.open,
    high: candle.high,
    low: candle.low,
    close: candle.close
  };
}

export function TradingViewChart({
  candles,
  symbol,
  height = 440,
  live = true
}: TradingViewChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const [hoveredCandle, setHoveredCandle] = useState<HoveredCandle | null>(null);

  const initialData = useMemo(() => candles.map(toCandlestickData), [candles]);

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    const chart = createChart(containerRef.current, {
      height,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "rgba(226, 232, 240, 0.86)"
      },
      grid: {
        vertLines: { color: "rgba(148, 163, 184, 0.09)" },
        horzLines: { color: "rgba(148, 163, 184, 0.09)" }
      },
      crosshair: {
        mode: CrosshairMode.Normal
      },
      rightPriceScale: {
        borderColor: "rgba(148, 163, 184, 0.16)"
      },
      timeScale: {
        borderColor: "rgba(148, 163, 184, 0.16)",
        timeVisible: true,
        secondsVisible: false
      }
    });

    const series = chart.addCandlestickSeries({
      upColor: "#34d399",
      downColor: "#fb7185",
      wickUpColor: "#86efac",
      wickDownColor: "#fda4af",
      borderVisible: false
    });

    series.setData(initialData);
    chart.timeScale().fitContent();

    chart.subscribeCrosshairMove((param) => {
      const data = seriesRef.current
        ? (param.seriesData.get(seriesRef.current) as
            | Partial<CandlestickData<UTCTimestamp>>
            | undefined)
        : null;
      if (
        !data ||
        typeof data.open !== "number" ||
        typeof data.high !== "number" ||
        typeof data.low !== "number" ||
        typeof data.close !== "number"
      ) {
        setHoveredCandle(null);
        return;
      }
      setHoveredCandle({
        time: Number(data.time),
        open: data.open,
        high: data.high,
        low: data.low,
        close: data.close
      });
    });

    const observer = new ResizeObserver(([entry]) => {
      chart.applyOptions({ width: entry.contentRect.width });
    });
    observer.observe(containerRef.current);

    chartRef.current = chart;
    seriesRef.current = series;

    return () => {
      observer.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, [height, initialData]);

  useEffect(() => {
    if (!seriesRef.current || initialData.length === 0) {
      return;
    }

    seriesRef.current.setData(initialData);
    chartRef.current?.timeScale().fitContent();
  }, [initialData]);

  useEffect(() => {
    if (!live || candles.length === 0 || !seriesRef.current) {
      return;
    }

    // Prototype realtime: the interval updates only the latest candle. The
    // boundary is intentionally the same as a future WebSocket handler, so the
    // chart can upgrade to streaming quotes without changing rendering logic.
    let latest = candles[candles.length - 1];
    const timer = window.setInterval(() => {
      const drift = (Math.random() - 0.48) * latest.close * 0.004;
      const close = Number((latest.close + drift).toFixed(2));
      latest = {
        ...latest,
        high: Math.max(latest.high, close),
        low: Math.min(latest.low, close),
        close
      };
      seriesRef.current?.update(toCandlestickData(latest));
    }, 1800);

    return () => window.clearInterval(timer);
  }, [candles, live]);

  return (
    <div className="relative overflow-hidden rounded-lg border border-white/10 bg-black/25">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            TradingView Lightweight Charts
          </p>
          <h3 className="mt-1 text-base font-semibold">{symbol} OHLCV</h3>
        </div>
        {hoveredCandle ? (
          <div className="hidden gap-3 text-xs text-muted-foreground md:flex">
            <span>O {formatCurrency(hoveredCandle.open)}</span>
            <span>H {formatCurrency(hoveredCandle.high)}</span>
            <span>L {formatCurrency(hoveredCandle.low)}</span>
            <span>C {formatCurrency(hoveredCandle.close)}</span>
          </div>
        ) : (
          <span className="rounded-md border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-primary">
            {live ? "Simulated realtime" : "Static"}
          </span>
        )}
      </div>
      <div ref={containerRef} style={{ height }} />
    </div>
  );
}
