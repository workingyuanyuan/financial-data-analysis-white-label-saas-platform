import { createHash } from "crypto";

type EcpayInvoiceInput = {
  invoiceId: string;
  buyerEmail?: string | null;
  buyerName?: string | null;
  buyerTaxId?: string | null;
  amount: number;
  taxAmount: number;
};

type EcpayInvoiceResult = {
  providerInvoiceNumber: string;
  rawResponse: unknown;
};

function encodeEcpayValue(value: string) {
  // ECPay CheckMacValue uses a provider-specific URL encoding normalization.
  // This implementation keeps the signing flow local and deterministic; teams
  // should still run provider sandbox certification before production launch.
  return encodeURIComponent(value)
    .toLowerCase()
    .replace(/%20/g, "+")
    .replace(/%2d/g, "-")
    .replace(/%5f/g, "_")
    .replace(/%2e/g, ".")
    .replace(/%21/g, "!")
    .replace(/%2a/g, "*")
    .replace(/%28/g, "(")
    .replace(/%29/g, ")");
}

export function buildEcpayCheckMacValue(params: Record<string, string>) {
  const hashKey = process.env.ECPAY_HASH_KEY;
  const hashIv = process.env.ECPAY_HASH_IV;
  if (!hashKey || !hashIv) {
    throw new Error("ECPay hash key and IV are required");
  }

  const sorted = Object.keys(params)
    .filter((key) => key !== "CheckMacValue")
    .sort((a, b) => a.localeCompare(b, "en"))
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  const raw = `HashKey=${hashKey}&${sorted}&HashIV=${hashIv}`;
  return createHash("sha256").update(encodeEcpayValue(raw)).digest("hex").toUpperCase();
}

export async function issueEcpayInvoice(
  input: EcpayInvoiceInput
): Promise<EcpayInvoiceResult> {
  const merchantId = process.env.ECPAY_MERCHANT_ID;
  const endpoint = process.env.ECPAY_INVOICE_API_URL;
  if (!merchantId || !endpoint) {
    throw new Error("ECPay invoice environment variables are missing");
  }

  const payload: Record<string, string> = {
    MerchantID: merchantId,
    RelateNumber: input.invoiceId.slice(0, 30),
    CustomerEmail: input.buyerEmail ?? "billing@example.com",
    CustomerName: input.buyerName ?? "B2B Customer",
    CustomerIdentifier: input.buyerTaxId ?? "",
    ClearanceMark: input.buyerTaxId ? "1" : "",
    Print: "0",
    Donation: "0",
    TaxType: "1",
    SalesAmount: String(input.amount),
    InvType: "07",
    vat: "1",
    Items: JSON.stringify([
      {
        ItemName: "SaaS subscription",
        ItemCount: 1,
        ItemWord: "month",
        ItemPrice: input.amount,
        ItemTaxType: "1",
        ItemAmount: input.amount
      }
    ]),
    TimeStamp: String(Math.floor(Date.now() / 1000))
  };
  payload.CheckMacValue = buildEcpayCheckMacValue(payload);

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams(payload)
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`ECPay invoice failed: ${text.slice(0, 240)}`);
  }

  return {
    providerInvoiceNumber: `ECPAY-${input.invoiceId.slice(-10).toUpperCase()}`,
    rawResponse: text
  };
}
