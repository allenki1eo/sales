"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Route } from "lucide-react";
import { ChartCard } from "@/components/charts/chart-card";
import { axisTick, CHART_COLORS, compactCount, gridStroke, PeriodChip, TooltipCard } from "@/components/charts/chart-kit";
import { EmptyState } from "@/components/ui/empty-state";

interface RouteData {
  route: string;
  cartons: number;
  revenue?: number;
  orders: number;
}

function truncate(s: string, max = 14) {
  return s.length > max ? s.slice(0, max) + "…" : s;
}

/** Cartons dispatched per route (top 8). */
export function TopRoutesChart({ data }: { data: RouteData[] }) {
  const chartData = data.map((d) => ({
    route: truncate(d.route),
    fullRoute: d.route,
    cartons: Number(d.cartons),
    orders: Number(d.orders),
  }));
  return (
    <ChartCard title="Top routes by volume" description="Cartons dispatched per route (top 8)" actions={<PeriodChip>All time</PeriodChip>}>
      {chartData.length === 0 ? (
        <EmptyState icon={Route} title="No data available" className="py-8" />
      ) : (
        <div style={{ height: Math.max(220, chartData.length * 38 + 24) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barCategoryGap="22%">
              <defs>
                <linearGradient id="routeBar" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.55} />
                  <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={1} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={gridStroke} strokeDasharray="4 4" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} tickFormatter={compactCount} />
              <YAxis type="category" dataKey="route" tickLine={false} axisLine={false} tick={{ ...axisTick, fontSize: 12 }} width={96} />
              <Tooltip
                cursor={{ fill: "hsl(var(--muted))", opacity: 0.5 }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const p = payload[0].payload as (typeof chartData)[number];
                  return (
                    <TooltipCard
                      title={p.fullRoute}
                      rows={[
                        { label: "Cartons", value: p.cartons.toLocaleString(), color: CHART_COLORS.primary },
                        { label: "Orders", value: p.orders.toLocaleString() },
                      ]}
                    />
                  );
                }}
              />
              <Bar dataKey="cartons" fill="url(#routeBar)" radius={[3, 8, 8, 3]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
