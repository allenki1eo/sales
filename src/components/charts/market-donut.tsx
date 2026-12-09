"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { PieChart as PieIcon } from "lucide-react";
import { ChartCard } from "@/components/charts/chart-card";
import { CHART_COLORS, compactCount, compactTZS, PeriodChip, TooltipCard } from "@/components/charts/chart-kit";
import { EmptyState } from "@/components/ui/empty-state";

export interface MarketSegment {
  is_export: number | boolean;
  cartons: number;
  orders: number;
  revenue?: number;
}

const COLORS = [CHART_COLORS.primary, CHART_COLORS.gold];

/** Local vs export donut. `metric` picks revenue (admin) or cartons (operations). */
export function MarketDonut({
  title,
  metric,
  data,
  formatFull,
}: {
  title: string;
  metric: "revenue" | "cartons";
  data: MarketSegment[];
  formatFull: (v: number) => string;
}) {
  const rows = data.map((d) => ({
    name: Number(d.is_export) === 1 ? "Export" : "Local",
    value: Number(metric === "revenue" ? d.revenue : d.cartons) || 0,
    cartons: Number(d.cartons) || 0,
    orders: Number(d.orders) || 0,
  }));
  const total = rows.reduce((s, r) => s + r.value, 0);
  const center = metric === "revenue" ? compactTZS(total) : `${compactCount(total)}`;

  return (
    <ChartCard
      title={title}
      description="Export vs local customer split (approved/dispatched)"
      actions={<PeriodChip>All time</PeriodChip>}
    >
      {rows.length === 0 ? (
        <EmptyState icon={PieIcon} title="No data available" className="py-8" />
      ) : (
        <div className="px-2">
          <div className="relative mx-auto h-[200px] max-w-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={rows}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="68%"
                  outerRadius="96%"
                  paddingAngle={rows.length > 1 ? 4 : 0}
                  cornerRadius={6}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                >
                  {rows.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload as (typeof rows)[number];
                    return (
                      <TooltipCard
                        title={p.name}
                        rows={[
                          { label: metric === "revenue" ? "Revenue" : "Cartons", value: formatFull(p.value), color: payload[0].payload.fill ?? undefined },
                          { label: "Orders", value: p.orders.toLocaleString() },
                          ...(metric === "revenue" ? [{ label: "Cartons", value: p.cartons.toLocaleString() }] : []),
                        ]}
                      />
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="tabular text-xl font-semibold leading-none tracking-tight">{center}</span>
              <span className="mt-1 text-[11px] text-muted-foreground">{metric === "revenue" ? "total revenue" : "total cartons"}</span>
            </div>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {rows.map((r, i) => (
              <li key={r.name} className="rounded-xl border p-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[3px]" style={{ background: COLORS[i % COLORS.length] }} />
                  {r.name}
                </p>
                <p className="tabular mt-1 text-lg font-semibold leading-none">{total ? ((r.value / total) * 100).toFixed(1) : "0.0"}%</p>
                <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
                  {r.orders.toLocaleString()} orders · {r.cartons.toLocaleString()} cartons
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ChartCard>
  );
}
