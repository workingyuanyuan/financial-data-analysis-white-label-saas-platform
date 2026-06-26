# 架構指南

## Step 1: 專案目錄架構

```text
.
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts
│   │   ├── checkout/route.ts
│   │   ├── market-data/[symbol]/route.ts
│   │   ├── realtime/route.ts
│   │   ├── tenant/theme/route.ts
│   │   └── webhooks/stripe/route.ts
│   ├── dashboard/page.tsx
│   ├── error.tsx
│   ├── globals.css
│   ├── layout.tsx
│   ├── not-found.tsx
│   ├── page.tsx
│   └── providers.tsx
├── components/
│   ├── ui/button.tsx
│   ├── ui/modal.tsx
│   ├── ui/toast.tsx
│   ├── dashboard-shell.tsx
│   ├── hero-section.tsx
│   ├── pricing-table.tsx
│   ├── site-header.tsx
│   └── trading-view-chart.tsx
├── hooks/
│   └── use-market-data.ts
├── lib/
│   ├── auth.ts
│   ├── ecpay.ts
│   ├── invoice.ts
│   ├── market-data.ts
│   ├── prisma.ts
│   ├── realtime.ts
│   ├── stripe.ts
│   ├── tenant-theme.ts
│   ├── tenant.ts
│   ├── types.ts
│   └── utils.ts
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── stores/
│   └── use-tenant-store.ts
├── types/
│   └── next-auth.d.ts
├── middleware.ts
├── tailwind.config.ts
├── next.config.mjs
├── .env.example
└── README.md
```

`app/` 放 Next.js App Router 頁面與 API Route Handlers；`components/` 放可重用 UI 與互動圖表；`lib/` 放付款、發票、租戶、資料供應商與工具函式；`prisma/` 放核心資料模型與 seed；`stores/` 放前端租戶主題狀態；`middleware.ts` 將 Host 轉成租戶解析提示。

## Step 2: 核心資料庫 Schema

`prisma/schema.prisma` 包含 `Tenant`、`User`、`Subscription`、`Invoice`、`PaymentEvent`、`ApiKey`、`AuditLog` 與 NextAuth 所需模型。`PaymentEvent.eventId` 是唯一鍵，用來防止 Stripe webhook 重複執行；`Tenant.customDomain` 與 `Tenant.slug` 支援白牌網域解析；`Invoice.providerPaymentId` 與 `providerInvoiceNumber` 防止發票重複開立。

## Step 3: 前端架構與 TradingView 封裝

`app/layout.tsx` 會根據 Host 載入租戶主題，並透過 CSS variable `--tenant-primary` 套用品牌主色。`components/trading-view-chart.tsx` 封裝 TradingView Lightweight Charts，支援 K 線、縮放、十字線提示與模擬即時更新。`components/dashboard-shell.tsx` 提供 symbol、range、realtime toggle 與租戶主色切換。

## Step 4: 金流與 Webhook 核心邏輯

`app/api/checkout/route.ts` 會依方案與週期建立 Stripe Checkout Session，並使用 `x-request-id` 組成 Stripe idempotency key。若未設定金流密鑰，會回傳 Demo URL，避免本機開發誤觸外部付款。

`app/api/webhooks/stripe/route.ts` 會先使用 Stripe webhook secret 驗證原始 body，再寫入 `PaymentEvent`。付款成功後會更新租戶與訂閱狀態，並透過 `lib/invoice.ts` 觸發 mock 或 ECPay 電子發票流程。若發票開立失敗，事件會標記為 `FAILED`，等待 Stripe 重送後重新處理。

## Step 5: 部署與啟動

本機啟動請看 `README.md`。Vercel 部署時需設定 PostgreSQL、NextAuth、Stripe、ECPay 與報價 Gateway 環境變數。Stripe Webhook URL 為：

```text
https://your-domain.com/api/webhooks/stripe
```

正式上線前建議補上 CI migration、Webhook replay runbook、ECPay sandbox certification、API key rotation 與行情供應商 SLA 監控。
