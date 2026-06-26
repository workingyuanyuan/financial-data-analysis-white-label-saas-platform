import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center gap-5 px-6 text-center">
      <p className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm text-muted-foreground">
        404 / Route not found
      </p>
      <h1 className="text-3xl font-semibold">找不到這個白牌工作區</h1>
      <p className="text-sm leading-6 text-muted-foreground">
        可能是租戶網域尚未綁定，或目前路由不在此 Prototype 的功能範圍內。
      </p>
      <Button asChild>
        <Link href="/">
          <ArrowLeft className="h-4 w-4" />
          回到首頁
        </Link>
      </Button>
    </div>
  );
}
