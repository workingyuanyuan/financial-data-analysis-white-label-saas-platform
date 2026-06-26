import { create } from "zustand";

import { demoTenantTheme } from "@/lib/tenant-theme";
import type { TenantTheme } from "@/lib/types";

type TenantState = {
  theme: TenantTheme;
  setTheme: (theme: TenantTheme) => void;
  previewPrimaryColor: (primaryColor: string) => void;
};

export const useTenantStore = create<TenantState>((set) => ({
  theme: demoTenantTheme,
  setTheme: (theme) => set({ theme }),
  previewPrimaryColor: (primaryColor) =>
    set((state) => ({
      theme: {
        ...state.theme,
        primaryColor
      }
    }))
}));
