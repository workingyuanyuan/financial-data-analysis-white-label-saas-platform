import { HeroSection } from "@/components/hero-section";
import { PricingTable } from "@/components/pricing-table";

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-20 px-4 pb-20 pt-24 sm:px-6 lg:px-8">
      <HeroSection />
      <PricingTable />
    </div>
  );
}
