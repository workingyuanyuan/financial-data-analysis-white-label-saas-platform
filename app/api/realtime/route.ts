import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

import { authOptions } from "@/lib/auth";
import { buildQuoteWebSocketUrl } from "@/lib/realtime";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get("symbol") ?? "TSM";

  if (!session?.user.tenantId) {
    return NextResponse.json(
      { error: "登入後才能建立即時報價連線" },
      { status: 401 }
    );
  }

  // Vercel Serverless is not a durable WebSocket host. This route signs and
  // returns the future streaming endpoint, while the chart already consumes the
  // same candle message contract through its simulated realtime updater.
  const url = buildQuoteWebSocketUrl({
    tenantId: session.user.tenantId,
    symbol,
    token: crypto.randomUUID()
  });

  return NextResponse.json({
    mode: url ? "websocket" : "prototype-simulation",
    url
  });
}
