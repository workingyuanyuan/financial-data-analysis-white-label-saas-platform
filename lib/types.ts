export type BillingCycle = "monthly" | "yearly";

export type PlanKey = "pro" | "enterprise";

export type CheckoutProvider = "stripe" | "ecpay";

export type TenantTheme = {
  tenantId: string;
  tenantSlug: string;
  displayName: string;
  logoText: string;
  primaryColor: string;
  customDomain?: string | null;
};

export type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type MarketSnapshot = {
  symbol: string;
  candles: Candle[];
  previousClose: number;
  lastPrice: number;
  changePercent: number;
  generatedAt: string;
};

export type PricingPlan = {
  key: PlanKey;
  name: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  limits: string[];
  highlighted?: boolean;
};
