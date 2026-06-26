import type { Candle } from "@/lib/types";

export type QuoteMessage = {
  type: "quote";
  symbol: string;
  candle: Candle;
  sequence: number;
};

export type QuoteConnectionConfig = {
  tenantId: string;
  symbol: string;
  token: string;
};

export function buildQuoteWebSocketUrl(config: QuoteConnectionConfig) {
  const baseUrl = process.env.NEXT_PUBLIC_QUOTE_WS_URL;
  if (!baseUrl) {
    return null;
  }

  const url = new URL(baseUrl);
  url.searchParams.set("tenantId", config.tenantId);
  url.searchParams.set("symbol", config.symbol);
  url.searchParams.set("token", config.token);
  return url.toString();
}
