# B2B 財經數據分析白牌 SaaS Prototype

這是一個可部署的 Next.js 14 Prototype，示範 B2B 財經數據產品常見的核心能力：多租戶白牌、動態品牌主題、訂閱金流、Webhook 冪等處理、電子發票流程、TradingView Lightweight Charts 與未來 WebSocket 報價架構。

## 快速啟動

1. 安裝依賴

```bash
pnpm install
```

2. 建立環境變數

```bash
cp .env.example .env
```

3. 初始化資料庫

```bash
pnpm db:push
pnpm db:seed
```

4. 啟動本機開發

```bash
pnpm dev
```

開啟 `http://localhost:3000`。若尚未設定 Stripe 或 ECPay，付款按鈕會進入 Prototype fallback，不會呼叫外部金流。

## 環境變數

核心變數請參考 `.env.example`：

- `DATABASE_URL`：PostgreSQL 連線字串。
- `NEXTAUTH_SECRET`：NextAuth JWT 簽章密鑰。
- `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET`：Stripe Checkout 與 Webhook 驗簽。
- `STRIPE_PRICE_*`：各方案與週期對應的 Stripe Price ID。
- `INVOICE_PROVIDER`：本機用 `mock`，台灣正式環境可切到 `ecpay`。
- `ECPAY_*`：綠界電子發票簽章與 API 設定。
- `NEXT_PUBLIC_QUOTE_WS_URL`：未來即時報價 WebSocket Gateway。

## Vercel 部署注意事項

- 在 Vercel Project Settings 加上所有環境變數。
- 將 Stripe Webhook 指到 `/api/webhooks/stripe`，並填入 Stripe 產生的 `STRIPE_WEBHOOK_SECRET`。
- Vercel Serverless 不適合直接長連線 WebSocket；即時報價建議使用獨立 Gateway，例如 Fly.io、Render、AWS API Gateway WebSocket 或專用行情服務。
- Production build 會先執行 `prisma generate`，資料庫 schema migration 請在 CI/CD 或 release 流程中管理。

## Demo 帳號

執行 `pnpm db:seed` 後可使用：

- Email：`demo@quantora.test`
- Password：`demo-password`
