import type { UserRole } from "@prisma/client";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    tenantId: string;
    tenantSlug: string;
    role: UserRole;
  }

  interface Session {
    user: {
      id: string;
      tenantId: string;
      tenantSlug: string;
      role: UserRole;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    tenantId: string;
    tenantSlug: string;
    role: UserRole;
  }
}
