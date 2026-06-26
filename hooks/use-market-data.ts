import { useQuery } from "@tanstack/react-query";

import type { MarketSnapshot } from "@/lib/types";

export function useMarketData(symbol: string, range: string) {
  return useQuery({
    queryKey: ["market-data", symbol, range],
    queryFn: async () => {
      const response = await fetch(`/api/market-data/${symbol}?range=${range}`);
      if (!response.ok) {
        throw new Error("市場資料服務暫時無法回應");
      }
      return (await response.json()) as MarketSnapshot;
    }
  });
}
