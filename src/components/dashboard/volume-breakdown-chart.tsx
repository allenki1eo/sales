"use client";

import { MarketDonut, type MarketSegment } from "@/components/charts/market-donut";

/** Operations: carton split between export and local customers. */
export function VolumeBreakdownChart({ data }: { data: MarketSegment[] }) {
  return (
    <MarketDonut title="Volume by market" metric="cartons" data={data} formatFull={(v) => `${v.toLocaleString()} cartons`} />
  );
}
