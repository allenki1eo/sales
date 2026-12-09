"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { BarChart3 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface MonthlySales {
  month: string;
  revenue?: number;
  cartons: number;
}

function formatMonth(m: string) {
  const [year, month] = m.split("-");
  return new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString("en-US", { month: "short" });
}

function compact(value: number) {
  if (Math.abs(value) >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)}B`;
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return value.toLocaleString();
}

/**
 * The one dashboard chart: last 6 months. Admins see revenue (with cartons in
 * the tooltip); everyone else sees cartons only.
 */
export function SalesChart({ data, metric = "revenue" }: { data: MonthlySales[]; metric?: "revenue" | "cartons" }) {
  // Always show the last 6 calendar months; months with no sales read as 0.
  const byMonth = new Map(data.map((d) => [d.month, d]));
  const now = new Date();
  const chartData = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const row = byMonth.get(key);
    return {
      label: formatMonth(key),
      revenue: Number(row?.revenue) || 0,
      cartons: Number(row?.cartons) || 0,
    };
  });
  const hasData = data.length > 0;
  const key = metric;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{metric === "revenue" ? "Sales trend" : "Cartons trend"}</CardTitle>
        <CardDescription>
          {metric === "revenue" ? "Approved and dispatched sales, last 6 months" : "Cartons approved and dispatched, last 6 months"}
        </CardDescription>
      </CardHeader>
      <CardContent className="px-2 pb-4 sm:px-4">
        {!hasData ? (
          <EmptyState icon={BarChart3} title="No sales yet" description="Approved requests will show up here." />
        ) : (
          <div className="h-[220px] sm:h-[280px]" style={{ ["--c" as string]: "hsl(var(--chart-1))" }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--c)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--c)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="4 4" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  width={48}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={compact}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                />
                <Tooltip
                  cursor={{ stroke: "hsl(var(--border))" }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload as { revenue: number; cartons: number };
                    return (
                      <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
                        <p className="mb-1 font-medium text-popover-foreground">{label}</p>
                        {metric === "revenue" && (
                          <p className="tabular text-popover-foreground">{formatCurrency(p.revenue)}</p>
                        )}
                        <p className="tabular text-muted-foreground">{p.cartons.toLocaleString()} cartons</p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={key}
                  stroke="var(--c)"
                  strokeWidth={2.5}
                  fill="url(#salesFill)"
                  activeDot={{ r: 5, strokeWidth: 2, stroke: "hsl(var(--background))" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
