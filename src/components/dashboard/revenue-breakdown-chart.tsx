"use client";

import { MarketDonut, type MarketSegment } from "@/components/charts/market-donut";
import { formatCurrency } from "@/lib/utils";

/** Admin: revenue split between export and local customers. */
export function RevenueBreakdownChart({ data }: { data: Array<MarketSegment & { revenue: number }> }) {
  return <MarketDonut title="Revenue by market" metric="revenue" data={data} formatFull={formatCurrency} />;
}
