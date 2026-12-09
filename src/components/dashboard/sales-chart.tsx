"use client";

import { useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3 } from "lucide-react";
import { ChartCard } from "@/components/charts/chart-card";
import {
  axisTick, CHART_COLORS, compactCount, compactTZS, gridStroke, Legend, lastSixMonths, PeriodChip, SegmentedTabs, TooltipCard,
} from "@/components/charts/chart-kit";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency } from "@/lib/utils";

interface MonthlySales {
  month: string;
  revenue: number;
  cartons: number;
}

type View = "both" | "revenue" | "cartons";

/** Admin sales trend: revenue bars + cartons line over the last 6 months (same data as before). */
export function SalesChart({ data }: { data: MonthlySales[] }) {
  const [view, setView] = useState<View>("both");
  const chartData = lastSixMonths(data).map(({ label, full, row }) => ({
    label,
    full,
    revenue: Number(row?.revenue) || 0,
    cartons: Number(row?.cartons) || 0,
  }));
  const showRev = view !== "cartons";
  const showCtn = view !== "revenue";

  return (
    <ChartCard
      title="Sales trend"
      description="Revenue and cartons sold, approved & dispatched"
      actions={
        <>
          <PeriodChip>Last 6 months</PeriodChip>
          <SegmentedTabs
            label="Series"
            value={view}
            onChange={setView}
            options={[
              { value: "both", label: "Both" },
              { value: "revenue", label: "Revenue" },
              { value: "cartons", label: "Cartons" },
            ]}
          />
        </>
      }
      footer={
        <Legend
          items={[
            ...(showRev ? [{ label: "Revenue (TZS)", color: CHART_COLORS.primary }] : []),
            ...(showCtn ? [{ label: "Cartons", color: CHART_COLORS.gold, kind: "line" as const }] : []),
          ]}
        />
      }
    >
      {data.length === 0 ? (
        <EmptyState icon={BarChart3} title="No sales yet" description="Approved requests will show up here." />
      ) : (
        <div className="h-[240px] sm:h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={1} />
                  <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={0.55} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={gridStroke} strokeDasharray="4 4" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} tick={axisTick} interval={0} />
              {showRev && (
                <YAxis yAxisId="rev" width={70} tickLine={false} axisLine={false} tick={axisTick} tickFormatter={compactTZS} />
              )}
              {showCtn && (
                <YAxis
                  yAxisId="ctn"
                  allowDecimals={false}
                  orientation={showRev ? "right" : "left"}
                  width={showRev ? 44 : 50}
                  tickLine={false}
                  axisLine={false}
                  tick={axisTick}
                  tickFormatter={compactCount}
                />
              )}
              <Tooltip
                cursor={{ fill: "hsl(var(--muted))", opacity: 0.5 }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const p = payload[0].payload as { full: string; revenue: number; cartons: number };
                  return (
                    <TooltipCard
                      title={p.full}
                      rows={[
                        ...(showRev ? [{ label: "Revenue", value: formatCurrency(p.revenue), color: CHART_COLORS.primary }] : []),
                        ...(showCtn ? [{ label: "Cartons", value: p.cartons.toLocaleString(), color: CHART_COLORS.gold }] : []),
                      ]}
                    />
                  );
                }}
              />
              {showRev && (
                <Bar yAxisId="rev" isAnimationActive={false} dataKey="revenue" fill="url(#revBar)" radius={[8, 8, 3, 3]} maxBarSize={44} />
              )}
              {showCtn && (
                <Line
                  yAxisId="ctn"
                  type="monotone"
                  isAnimationActive={false}
                  dataKey="cartons"
                  stroke={CHART_COLORS.gold}
                  strokeWidth={2.5}
                  dot={{ r: 3.5, strokeWidth: 2, fill: "hsl(var(--card))", stroke: CHART_COLORS.gold }}
                  activeDot={{ r: 5.5, strokeWidth: 2, fill: CHART_COLORS.gold, stroke: "hsl(var(--card))" }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
