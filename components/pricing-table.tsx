"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CreditCard, Landmark } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import type { BillingCycle, CheckoutProvider, PricingPlan } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";
import { useTenantStore } from "@/stores/use-tenant-store";

const plans: PricingPlan[] = [
  {
    key: "pro",
    name: "Pro Data Desk",
    description: "適合顧問公司、投研團隊與中型 B2B 客戶。",
    monthlyPrice: 149,
    yearlyPrice: 1490,
    highlighted: true,
    limits: ["10 位成員", "20,000 API credits / 月", "白牌主題與自訂網域", "Stripe 訂閱與發票事件"]
  },
  {
    key: "enterprise",
    name: "Enterprise Grid",
    description: "適合需要大量資料串接、SSO 與 SLA 的金融機構。",
    monthlyPrice: 499,
    yearlyPrice: 4990,
    limits: ["無限制成員席次", "專屬資料供應商連線", "SAML / OIDC SSO", "Webhook 重送與稽核報表"]
  }
];

export function PricingTable() {
  const router = useRouter();
  const toast = useToast((state) => state.push);
  const tenant = useTenantStore((state) => state.theme);
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [provider, setProvider] = useState<CheckoutProvider>("stripe");
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const discountLabel = useMemo(
    () => (cycle === "yearly" ? "年繳約省 17%" : "月繳彈性啟用"),
    [cycle]
  );

  async function startCheckout(plan: PricingPlan) {
    setLoadingPlan(plan.key);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-request-id": crypto.randomUUID()
        },
        body: JSON.stringify({
          plan: plan.key,
          billingCycle: cycle,
          provider,
          tenantSlug: tenant.tenantSlug
        })
      });
      const payload = (await response.json()) as {
        url?: string;
        mock?: boolean;
        error?: string;
      };

      if (!response.ok || !payload.url) {
        throw new Error(payload.error ?? "建立付款工作階段失敗");
      }

      toast({
        kind: payload.mock ? "info" : "success",
        title: payload.mock ? "已進入 Prototype 模式" : "Checkout 已建立",
        description: payload.mock
          ? "尚未設定金流密鑰，因此導向本機 Demo 工作台。"
          : "即將前往安全付款頁面。"
      });
      router.push(payload.url);
    } catch (error) {
      toast({
        kind: "error",
        title: "付款流程未啟動",
        description: error instanceof Error ? error.message : "請稍後再試。"
      });
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <section id="pricing" className="scroll-mt-24 space-y-8">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-primary">Pricing</p>
          <h2 className="mt-3 text-3xl font-semibold">白牌授權方案</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">
            每個方案都走同一套訂閱模型，正式環境以租戶、使用量與付款事件驅動授權狀態。
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="glass-panel flex rounded-lg p-1">
            {(["monthly", "yearly"] as BillingCycle[]).map((item) => (
              <button
                key={item}
                className={cn(
                  "h-9 rounded-md px-4 text-sm transition",
                  cycle === item
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => setCycle(item)}
              >
                {item === "monthly" ? "月繳" : "年繳"}
              </button>
            ))}
          </div>
          <div className="glass-panel flex rounded-lg p-1">
            {(["stripe", "ecpay"] as CheckoutProvider[]).map((item) => (
              <button
                key={item}
                className={cn(
                  "flex h-9 items-center gap-2 rounded-md px-3 text-sm transition",
                  provider === item
                    ? "bg-white/15 text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => setProvider(item)}
              >
                {item === "stripe" ? (
                  <CreditCard className="h-4 w-4" />
                ) : (
                  <Landmark className="h-4 w-4" />
                )}
                {item === "stripe" ? "Stripe" : "綠界"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {plans.map((plan) => {
          const price = cycle === "monthly" ? plan.monthlyPrice : plan.yearlyPrice;
          return (
            <article
              key={plan.key}
              className={cn(
                "glass-panel rounded-lg p-6",
                plan.highlighted && "border-primary/40 shadow-glow"
              )}
            >
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="text-xl font-semibold">{plan.name}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {plan.description}
                  </p>
                </div>
                <span className="w-fit rounded-md border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-xs text-amber-100">
                  {discountLabel}
                </span>
              </div>

              <div className="mt-7 flex items-end gap-2">
                <span className="text-4xl font-semibold">
                  {formatCurrency(price)}
                </span>
                <span className="pb-1 text-sm text-muted-foreground">
                  / {cycle === "monthly" ? "month" : "year"}
                </span>
              </div>

              <ul className="mt-7 space-y-3">
                {plan.limits.map((limit) => (
                  <li key={limit} className="flex gap-3 text-sm text-muted-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{limit}</span>
                  </li>
                ))}
              </ul>

              <Button
                className="mt-8 w-full"
                variant={plan.highlighted ? "default" : "secondary"}
                disabled={loadingPlan === plan.key}
                onClick={() => startCheckout(plan)}
              >
                {loadingPlan === plan.key ? "建立付款中..." : "啟用授權"}
              </Button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
