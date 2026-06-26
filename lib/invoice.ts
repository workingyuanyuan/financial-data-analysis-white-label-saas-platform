import { issueEcpayInvoice } from "@/lib/ecpay";

type IssueInvoiceInput = {
  invoiceId: string;
  buyerEmail?: string | null;
  buyerName?: string | null;
  buyerTaxId?: string | null;
  amount: number;
  taxAmount: number;
};

type IssueInvoiceResult = {
  providerInvoiceNumber: string;
  rawResponse: unknown;
};

export async function issueInvoiceForPayment(
  input: IssueInvoiceInput
): Promise<IssueInvoiceResult> {
  const provider = process.env.INVOICE_PROVIDER ?? "mock";

  if (provider === "ecpay") {
    return issueEcpayInvoice(input);
  }

  // Local development should not call external invoice systems. The mock branch
  // preserves the same success contract so webhook logic and dashboards can be
  // tested before ECPay credentials are issued.
  return {
    providerInvoiceNumber: `MOCK-${input.invoiceId.slice(-10).toUpperCase()}`,
    rawResponse: {
      provider: "mock",
      issuedAt: new Date().toISOString()
    }
  };
}
