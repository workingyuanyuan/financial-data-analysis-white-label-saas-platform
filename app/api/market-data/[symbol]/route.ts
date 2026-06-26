import { NextResponse } from "next/server";

import { generateMarketSnapshot } from "@/lib/market-data";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: { symbol: string } }
) {
  const { searchParams } = new URL(request.url);
  const range = searchParams.get("range") ?? "3M";
  const snapshot = generateMarketSnapshot(params.symbol, range);

  // The response shape mirrors what a real Yahoo Finance, Alpha Vantage, or
  // TWSE adapter would return after normalization. Frontend code therefore
  // depends on an internal contract instead of vendor-specific payloads.
  return NextResponse.json(snapshot, {
    headers: {
      "cache-control": "no-store"
    }
  });
}
