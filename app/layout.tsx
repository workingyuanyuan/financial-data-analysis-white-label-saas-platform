import type { Metadata } from "next";
import { headers } from "next/headers";
import type { CSSProperties } from "react";

import { SiteHeader } from "@/components/site-header";
import { resolveTenantThemeByHost } from "@/lib/tenant";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quantora B2B Finance Cloud",
  description: "White-label B2B SaaS platform for financial market intelligence.",
  metadataBase: new URL("https://example.com")
};

type TenantStyle = CSSProperties & {
  "--tenant-primary": string;
};

export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const requestHeaders = headers();
  const host =
    requestHeaders.get("x-tenant-host") ??
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:3000";
  const theme = await resolveTenantThemeByHost(host);
  const tenantStyle: TenantStyle = {
    "--tenant-primary": theme.primaryColor
  };

  return (
    <html lang="zh-Hant" className="dark" suppressHydrationWarning>
      <body style={tenantStyle}>
        <Providers initialTheme={theme}>
          <div className="fixed inset-0 -z-10 bg-tech-grid tech-grid opacity-70" />
          <div className="fixed inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-primary to-transparent" />
          <SiteHeader />
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  );
}
