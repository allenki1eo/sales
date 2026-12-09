"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3 } from "lucide-react";
import { ChartCard } from "@/components/charts/chart-card";
import { axisTick, CHART_COLORS, compactCount, gridStroke, Legend, lastSixMonths, PeriodChip, TooltipCard } from "@/components/charts/chart-kit";
import { EmptyState } from "@/components/ui/empty-state";

interface MonthlyVolume {
  month: string;
  cartons: number;
}

/** Operations volume trend: cartons per month over the last 6 months (no money figures). */
export function VolumeChart({ data }: { data: MonthlyVolume[] }) {
  const chartData = lastSixMonths(data).map(({ label, full, row }) => ({ label, full, cartons: Number(row?.cartons) || 0 }));
  return (
    <ChartCard
      title="Volume trend"
      description="Cartons sold per month"
      actions={<PeriodChip>Last 6 months</PeriodChip>}
      footer={<Legend items={[{ label: "Cartons", color: CHART_COLORS.green, kind: "line" }]} />}
    >
      {data.length === 0 ? (
        <EmptyState icon={BarChart3} title="No volume yet" description="Approved requests will show up here." />
      ) : (
        <div className="h-[240px] sm:h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="volFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART_COLORS.green} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={CHART_COLORS.green} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={gridStroke} strokeDasharray="4 4" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} tick={axisTick} interval={0} />
              <YAxis width={44} allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} tickFormatter={compactCount} />
              <Tooltip
                cursor={{ stroke: gridStroke }}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <TooltipCard title={payload[0].payload.full} rows={[{ label: "Cartons", value: Number(payload[0].value).toLocaleString(), color: CHART_COLORS.green }]} />
                  ) : null
                }
              />
              <Area
                type="monotone"
                dataKey="cartons"
                stroke={CHART_COLORS.green}
                strokeWidth={2.5}
                fill="url(#volFill)"
                activeDot={{ r: 5.5, strokeWidth: 2, fill: CHART_COLORS.green, stroke: "hsl(var(--card))" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
