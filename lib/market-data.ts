import type { Candle, MarketSnapshot } from "@/lib/types";

const rangeToDays: Record<string, number> = {
  "1M": 30,
  "3M": 90,
  "6M": 180,
  "1Y": 365
};

function seededRandom(seed: number) {
  const next = Math.sin(seed) * 10_000;
  return next - Math.floor(next);
}

function symbolSeed(symbol: string) {
  return symbol.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

export function generateMarketSnapshot(symbol: string, range = "3M"): MarketSnapshot {
  const days = rangeToDays[range] ?? rangeToDays["3M"];
  const now = Math.floor(Date.now() / 1000);
  const oneDay = 86_400;
  const seed = symbolSeed(symbol.toUpperCase());
  const basePrice = 80 + (seed % 220);
  const candles: Candle[] = [];

  let previousClose = basePrice;
  for (let index = days; index >= 0; index -= 1) {
    const time = now - index * oneDay;
    const wave = Math.sin((days - index + seed) / 9) * 2.8;
    const noise = (seededRandom(seed + index) - 0.46) * 4.6;
    const open = previousClose;
    const close = Math.max(4, open + wave + noise);
    const high = Math.max(open, close) + seededRandom(seed * 3 + index) * 3.8;
    const low = Math.min(open, close) - seededRandom(seed * 5 + index) * 3.2;

    candles.push({
      time,
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(Math.max(1, low).toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: Math.round(600_000 + seededRandom(seed * 7 + index) * 7_500_000)
    });
    previousClose = close;
  }

  const first = candles[0];
  const last = candles[candles.length - 1];

  return {
    symbol: symbol.toUpperCase(),
    candles,
    previousClose: first.close,
    lastPrice: last.close,
    changePercent: Number((((last.close - first.close) / first.close) * 100).toFixed(2)),
    generatedAt: new Date().toISOString()
  };
}
