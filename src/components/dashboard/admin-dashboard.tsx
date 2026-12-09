"use client";

import { useEffect, useState } from "react";
import {
  Clock, Users, Package, TrendingUp, Trophy, Wallet, CalendarDays, Receipt, CheckCircle2, Boxes, Coins,
} from "lucide-react";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
import { MiniStat, MiniStatSkeleton } from "@/components/dashboard/mini-stat";
import { SalesChart } from "@/components/dashboard/sales-chart";
import { RevenueBreakdownChart } from "@/components/dashboard/revenue-breakdown-chart";
import { TopRoutesChart } from "@/components/dashboard/top-routes-chart";
import { RankedList } from "@/components/dashboard/ranked-list";
import { RecentRequests, RecentRequest } from "@/components/dashboard/recent-requests";
import { DashboardHeader, localToday } from "@/components/dashboard/dashboard-header";
import { generateMonthOptions } from "@/components/dashboard/dashboard-utils";
import { PeriodChip } from "@/components/charts/chart-kit";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Money, ResponsiveMoney } from "@/components/ui/money";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface DashboardData {
  stats: {
    pending_requests: number;
    approved_requests: number;
    total_customers: number;
    total_products: number;
    total_revenue: number;
    monthly_revenue: number;
    monthly_cartons: number;
    yearly_revenue: number;
    yearly_cartons: number;
    today_revenue?: number;
    outstanding_balance?: number;
    customers_with_balance?: number;
  };
  trend: Array<{ month: string; revenue: number; cartons: number }>;
  topProducts: Array<{ product_id: number; product_name: string; total_revenue: number; total_cartons: number }>;
  topCustomers: Array<{ customer_id: number; customer_name: string; total_revenue: number; total_orders: number }>;
  recentRequests: RecentRequest[];
  exportVsLocal: Array<{ is_export: number; revenue: number; cartons: number; orders: number }>;
  topRoutes: Array<{ route: string; cartons: number; revenue: number; orders: number }>;
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <StatCardSkeleton key={i} />)}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => <MiniStatSkeleton key={i} />)}
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <Skeleton className="h-[380px] rounded-xl lg:col-span-8" />
        <Skeleton className="h-[380px] rounded-xl lg:col-span-4" />
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <Skeleton className="h-[340px] rounded-xl lg:col-span-7" />
        <Skeleton className="h-[340px] rounded-xl lg:col-span-5" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const months = generateMonthOptions();
  const [selectedMonth, setSelectedMonth] = useState(months[0].value);

  useEffect(() => {
    setLoading(true);
    setFailed(false);
    const tz = -new Date().getTimezoneOffset();
    fetch(`/api/dashboard?month=${selectedMonth}&today=${localToday()}&tz=${tz}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) {
          toast.error(d.error || "Failed to load dashboard");
          setData(null);
          setFailed(true);
        } else {
          setData(d);
        }
        setLoading(false);
      })
      .catch(() => { setData(null); setFailed(true); setLoading(false); });
  }, [selectedMonth, reload]);

  if (loading) return <DashboardSkeleton />;

  if (!data) {
    return (
      <Card>
        <EmptyState
          icon={TrendingUp}
          title="Couldn't load the dashboard"
          description={failed ? "Check your connection and try again." : undefined}
          action={<Button onClick={() => setReload((n) => n + 1)}>Try again</Button>}
        />
      </Card>
    );
  }

  const { stats } = data;
  const monthLabel = months.find((m) => m.value === selectedMonth)?.label;
  const year = selectedMonth.slice(0, 4);
  const maxP = Math.max(1, ...data.topProducts.map((p) => Number(p.total_revenue)));
  const maxC = Math.max(1, ...data.topCustomers.map((c) => Number(c.total_revenue)));

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeader months={months} selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />

      {/* Headline numbers */}
      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          className="col-span-2 sm:col-span-1"
          title="Today's sales"
          value={<Money value={stats.today_revenue ?? 0} compactAbove={1e9} />}
          subtitle="Approved & dispatched today"
          icon={Receipt}
          tone="gold"
        />
        <StatCard
          title="Pending approvals"
          value={stats.pending_requests.toLocaleString()}
          subtitle="Awaiting a decision"
          icon={Clock}
          tone="amber"
          href="/requests?status=pending"
        />
        <StatCard
          title="Outstanding"
          value={<Money value={stats.outstanding_balance ?? 0} compactAbove={1e9} />}
          subtitle={`${(stats.customers_with_balance ?? 0).toLocaleString()} customers owe`}
          icon={Wallet}
          tone="rose"
          href="/payments"
        />
        <StatCard
          className="col-span-2 sm:col-span-1"
          title="This month"
          value={<Money value={stats.monthly_revenue} compactAbove={1e9} />}
          subtitle={`${stats.monthly_cartons.toLocaleString()} cartons · ${monthLabel}`}
          icon={CalendarDays}
          tone="brand"
        />
      </section>

      {/* Everything else the dashboard has always shown */}
      <section aria-label="More figures" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <MiniStat label="All-time revenue" icon={TrendingUp} value={<ResponsiveMoney value={stats.total_revenue} />} hint="All approved & dispatched" />
        <MiniStat label={`${year} revenue`} icon={Coins} value={<ResponsiveMoney value={stats.yearly_revenue} />} hint={`${stats.yearly_cartons.toLocaleString()} cartons`} />
        <MiniStat label="Monthly cartons" icon={Boxes} value={stats.monthly_cartons.toLocaleString()} hint={monthLabel} />
        <MiniStat label="Approved requests" icon={CheckCircle2} value={stats.approved_requests.toLocaleString()} hint="Ready to dispatch" />
        <MiniStat label="Customers" icon={Users} value={stats.total_customers.toLocaleString()} />
        <MiniStat label="Products" icon={Package} value={stats.total_products.toLocaleString()} />
      </section>

      {/* Bento: trend + market split */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <SalesChart data={data.trend} />
        </div>
        <div className="lg:col-span-4">
          <RevenueBreakdownChart data={data.exportVsLocal} />
        </div>
      </div>

      {/* Bento: routes + products */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <TopRoutesChart data={data.topRoutes} />
        </div>
        <div className="lg:col-span-5">
          <RankedList
            title="Top products"
            description="By revenue (approved/dispatched)"
            icon={Trophy}
            actions={<PeriodChip>All time</PeriodChip>}
            rows={data.topProducts.map((p) => ({
              key: p.product_id,
              label: p.product_name,
              value: <Money value={Number(p.total_revenue)} compactAbove={1e11} />,
              detail: `${Number(p.total_cartons).toLocaleString()} cartons`,
              share: Number(p.total_revenue) / maxP,
            }))}
          />
        </div>
      </div>

      {/* Bento: customers + recent */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <RankedList
            title="Top customers"
            description="By revenue (approved/dispatched)"
            icon={Users}
            actions={<PeriodChip>All time</PeriodChip>}
            rows={data.topCustomers.map((c) => ({
              key: c.customer_id,
              label: c.customer_name,
              value: <Money value={Number(c.total_revenue)} compactAbove={1e11} />,
              detail: `${Number(c.total_orders).toLocaleString()} orders`,
              share: Number(c.total_revenue) / maxC,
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
