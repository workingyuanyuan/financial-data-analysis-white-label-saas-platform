"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Building2, LogIn } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useTenantStore } from "@/stores/use-tenant-store";

export function SiteHeader() {
  const router = useRouter();
  const toast = useToast((state) => state.push);
  const theme = useTenantStore((state) => state.theme);
  const [open, setOpen] = useState(false);

  function enterDemoWorkspace() {
    setOpen(false);
    toast({
      kind: "success",
      title: "Demo 租戶已載入",
      description: "已使用白牌租戶設定進入財經數據工作台。"
    });
    router.push("/dashboard");
  }

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-background/72 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md border border-primary/40 bg-primary/15 text-sm font-bold text-primary shadow-glow">
            {theme.logoText}
          </span>
          <span className="hidden text-sm font-semibold tracking-wide text-foreground sm:inline">
            {theme.displayName}
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <Button asChild variant="ghost">
            <Link href="/#pricing">授權方案</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/dashboard">儀表板</Link>
          </Button>
        </nav>

        <div className="flex items-center gap-2">
          <Button asChild variant="secondary" className="hidden sm:inline-flex">
            <Link href="/dashboard">
              <BarChart3 className="h-4 w-4" />
              工作台
            </Link>
          </Button>
          <Button onClick={() => setOpen(true)}>
            <LogIn className="h-4 w-4" />
            Demo 登入
          </Button>
        </div>
      </div>

      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Demo 租戶登入"
        description="Prototype 會示範多租戶白牌介面。正式環境請使用 NextAuth Credentials / SSO 並搭配雜湊密碼。"
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-white/10 bg-black/20 p-4 text-sm leading-6">
            <div className="flex items-center gap-2 text-primary">
              <Building2 className="h-4 w-4" />
              <span className="font-medium">quantora.demo.local</span>
            </div>
            <p className="mt-3 text-muted-foreground">
              Demo 帳號：demo@quantora.test
              <br />
              Demo 密碼：demo-password
            </p>
          </div>
          <Button className="w-full" onClick={enterDemoWorkspace}>
            進入白牌工作台
          </Button>
        </div>
      </Modal>
    </header>
  );
}
