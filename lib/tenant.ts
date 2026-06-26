import { cache } from "react";

import { prisma } from "@/lib/prisma";
import { demoTenantTheme } from "@/lib/tenant-theme";
import type { TenantTheme } from "@/lib/types";

function normalizeHost(host: string) {
  return host.replace(/^https?:\/\//, "").split(":")[0].toLowerCase();
}

export const resolveTenantThemeByHost = cache(async (host: string): Promise<TenantTheme> => {
  const normalizedHost = normalizeHost(host);

  // The UI must still render during first deployment, preview builds, or local
  // demos before PostgreSQL exists. Falling back here keeps the SaaS shell
  // deployable while production environments resolve the real tenant record.
  if (!process.env.DATABASE_URL) {
    return demoTenantTheme;
  }

  const tenant = await prisma.tenant.findFirst({
    where: {
      OR: [{ customDomain: normalizedHost }, { slug: normalizedHost.split(".")[0] }]
    },
    select: {
      id: true,
      slug: true,
      name: true,
      logoUrl: true,
      logoText: true,
      primaryColor: true,
      customDomain: true
    }
  });

  if (!tenant) {
    return demoTenantTheme;
  }

  return {
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    displayName: tenant.name,
    logoText: tenant.logoText ?? tenant.name.slice(0, 1).toUpperCase(),
    primaryColor: tenant.primaryColor,
    customDomain: tenant.customDomain
  };
});
