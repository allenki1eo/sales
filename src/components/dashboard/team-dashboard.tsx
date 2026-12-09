"use client";

import { useEffect, useState } from "react";
import { Clock, CheckCircle2, Users, Package, Trophy, CalendarDays, Boxes, TrendingUp } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { MiniStat } from "@/components/dashboard/mini-stat";
import { PeriodChip } from "@/components/charts/chart-kit";
import { VolumeChart } from "@/components/dashboard/volume-chart";
import { VolumeBreakdownChart } from "@/components/dashboard/volume-breakdown-chart";
import { TopRoutesChart } from "@/components/dashboard/top-routes-chart";
import { RankedList } from "@/components/dashboard/ranked-list";
import { RecentRequests, RecentRequest } from "@/components/dashboard/recent-requests";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardSkeleton } from "@/components/dashboard/admin-dashboard";
import { generateMonthOptions } from "@/components/dashboard/dashboard-utils";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface TeamDashboardData {
  stats: {
    pending_requests: number;
    approved_requests: number;
    total_customers: number;
    total_products: number;
    monthly_cartons: number;
    yearly_cartons: number;
  };
  trend: Array<{ month: string; cartons: number }>;
  topProducts: Array<{ product_id: number; product_name: string; total_cartons: number }>;
  topCustomers: Array<{ customer_id: number; customer_name: string; total_cartons: number; total_orders: number }>;
  recentRequests: RecentRequest[];
  exportVsLocal: Array<{ is_export: number; cartons: number; orders: number }>;
  topRoutes: Array<{ route: string; cartons: number; orders: number }>;
}

/** Operations dashboard for non-admins: counts and cartons only, no money. */
export function TeamDashboard() {
  const [data, setData] = useState<TeamDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const months = generateMonthOptions();
  const [selectedMonth, setSelectedMonth] = useState(months[0].value);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/dashboard?month=${selectedMonth}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) {
          toast.error(d.error || "Failed to load dashboard");
          setData(null);
        } else {
          setData(d);
        }
        setLoading(false);
      })
      .catch(() => { setData(null); setLoading(false); });
  }, [selectedMonth, reload]);

  if (loading) return <DashboardSkeleton />;

  if (!data) {
    return (
      <Card>
        <EmptyState
          icon={TrendingUp}
          title="Couldn't load the dashboard"
          description="Check your connection and try again."
          action={<Button onClick={() => setReload((n) => n + 1)}>Try again</Button>}
        />
      </Card>
    );
  }

  const { stats } = data;
  const monthLabel = months.find((m) => m.value === selectedMonth)?.label;
  const year = selectedMonth.slice(0, 4);
  const maxP = Math.max(1, ...data.topProducts.map((p) => Number(p.total_cartons)));
  const maxC = Math.max(1, ...data.topCustomers.map((c) => Number(c.total_orders)));

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeader months={months} selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />

      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard title="Pending approvals" value={stats.pending_requests.toLocaleString()} subtitle="Awaiting approval" icon={Clock} tone="amber" href="/requests?status=pending" />
        <StatCard title="Approved requests" value={stats.approved_requests.toLocaleString()} subtitle="Ready to dispatch" icon={CheckCircle2} tone="emerald" href="/requests?status=approved" />
        <StatCard title="Monthly cartons" value={stats.monthly_cartons.toLocaleString()} subtitle={monthLabel} icon={CalendarDays} tone="brand" />
        <StatCard title={`${year} cartons`} value={stats.yearly_cartons.toLocaleString()} subtitle="Cartons sold this year" icon={Boxes} tone="gold" />
      </section>

      <section aria-label="More figures" className="grid grid-cols-2 gap-3 sm:gap-4">
        <MiniStat label="Total customers" icon={Users} value={stats.total_customers.toLocaleString()} />
        <MiniStat label="Products" icon={Package} value={stats.total_products.toLocaleString()} />
      </section>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <VolumeChart data={data.trend} />
        </div>
        <div className="lg:col-span-4">
          <VolumeBreakdownChart data={data.exportVsLocal} />
        </div>
      </div>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <TopRoutesChart data={data.topRoutes} />
        </div>
        <div className="lg:col-span-5">
          <RankedList
            title="Top products"
            description="By cartons sold (approved/dispatched)"
            icon={Trophy}
            actions={<PeriodChip>All time</PeriodChip>}
            rows={data.topProducts.map((p) => ({
              key: p.product_id,
              label: p.product_name,
              value: `${Number(p.total_cartons).toLocaleString()} cartons`,
              share: Number(p.total_cartons) / maxP,
            }))}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <RankedList
            title="Top customers"
            description="By orders (approved/dispatched)"
            icon={Users}
            actions={<PeriodChip>All time</PeriodChip>}
            rows={data.topCustomers.map((c) => ({
              key: c.customer_id,
              label: c.customer_name,
              value: `${Number(c.total_orders).toLocaleString()} orders`,
              detail: `${Number(c.total_cartons).toLocaleString()} cartons`,
              share: Number(c.total_orders) / maxC,
            }))}
          />
        </div>
        <div className="lg:col-span-7">
          <RecentRequests requests={data.recentRequests} />
        </div>
      </div>
    </div>
  );
}
