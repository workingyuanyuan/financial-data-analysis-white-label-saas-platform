"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "next-auth/react";
import { useEffect, useState } from "react";

import { Toaster } from "@/components/ui/toast";
import { type TenantTheme } from "@/lib/types";
import { useTenantStore } from "@/stores/use-tenant-store";

type ProvidersProps = {
  children: React.ReactNode;
  initialTheme: TenantTheme;
};

export function Providers({ children, initialTheme }: ProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            staleTime: 30_000
          }
        }
      })
  );
  const setTheme = useTenantStore((state) => state.setTheme);
  const activeTheme = useTenantStore((state) => state.theme);

  useEffect(() => {
    // Tenant theme is kept both in CSS variables and client state. This lets
    // server-rendered pages load branded, while controls can still react to
    // tenant changes without a full refresh.
    setTheme(initialTheme);
  }, [initialTheme, setTheme]);

  useEffect(() => {
    document.body.style.setProperty("--tenant-primary", activeTheme.primaryColor);
  }, [activeTheme.primaryColor]);

  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster />
      </QueryClientProvider>
    </SessionProvider>
  );
}
