import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const host = request.headers.get("host");

  if (host) {
    // Forwarding the host as an explicit tenant hint keeps route handlers and
    // server components independent from CDN-specific header names.
    requestHeaders.set("x-tenant-host", host);
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders
    }
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
