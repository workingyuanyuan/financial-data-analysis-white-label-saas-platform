import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { resolveTenantThemeByHost } from "@/lib/tenant";

export const runtime = "nodejs";

export async function GET() {
  const requestHeaders = headers();
  const host =
    requestHeaders.get("x-tenant-host") ??
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:3000";
  const theme = await resolveTenantThemeByHost(host);

  return NextResponse.json(theme, {
    headers: {
      "cache-control": "private, max-age=60"
    }
  });
}
