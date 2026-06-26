import bcrypt from "bcryptjs";

import { PrismaClient, SubscriptionPlan, SubscriptionStatus, BillingCycle } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.upsert({
    where: { slug: "quantora" },
    update: {},
    create: {
      name: "Quantora Capital Intelligence",
      slug: "quantora",
      status: "TRIAL",
      customDomain: "quantora.demo.local",
      logoText: "Q",
      primaryColor: "#28f0d4",
      billingEmail: "billing@quantora.test",
      taxId: "24549210",
      invoiceTitle: "Quantora Demo Ltd."
    }
  });

  const passwordHash = await bcrypt.hash("demo-password", 12);
  await prisma.user.upsert({
    where: { email: "demo@quantora.test" },
    update: { passwordHash },
    create: {
      tenantId: tenant.id,
      name: "Demo Owner",
      email: "demo@quantora.test",
      passwordHash,
      role: "OWNER"
    }
  });

  await prisma.subscription.upsert({
    where: { ecpayMerchantTradeNo: "demo-subscription-quantora" },
    update: {},
    create: {
      tenantId: tenant.id,
      provider: "STRIPE",
      plan: SubscriptionPlan.PRO,
      billingCycle: BillingCycle.MONTHLY,
      status: SubscriptionStatus.TRIALING,
      ecpayMerchantTradeNo: "demo-subscription-quantora"
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
