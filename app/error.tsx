"use client";

import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="zh-Hant" className="dark">
      <body className="min-h-screen bg-background text-foreground">
        <div className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-5 px-6 text-center">
          <div className="rounded-full border border-rose-400/40 bg-rose-400/10 px-4 py-2 text-sm text-rose-200">
            系統保護已啟動
          </div>
          <h1 className="text-3xl font-semibold">資料流暫時中斷</h1>
          <p className="text-sm leading-6 text-muted-foreground">
            前端錯誤邊界攔截了這次例外，避免整個 B2B 工作台白畫面。請重新載入目前視圖。
          </p>
          <Button onClick={() => reset()}>
            <RotateCcw className="h-4 w-4" />
            重新嘗試
          </Button>
        </div>
      </body>
    </html>
  );
}
