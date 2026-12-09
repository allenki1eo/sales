"use client";

import { useEffect, useState } from "react";
import {
  Clock, Users, Package, TrendingUp, Trophy, Route, Wallet, CalendarDays, Receipt, Globe2, CheckCircle2,
} from "lucide-react";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
import { SalesChart } from "@/components/dashboard/sales-chart";
import { RankedList } from "@/components/dashboard/ranked-list";
import { RecentRequests, RecentRequest } from "@/components/dashboard/recent-requests";
import { DashboardHeader, localToday } from "@/components/dashboard/dashboard-header";
import { generateMonthOptions } from "@/components/dashboard/dashboard-utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Money } from "@/components/ui/money";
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
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-[320px] rounded-xl lg:col-span-2" />
        <Skeleton className="h-[320px] rounded-xl" />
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
  const topP = data.topProducts.filter((p) => Number(p.total_cartons) > 0);
  const topC = data.topCustomers.filter((c) => Number(c.total_orders) > 0);
  const maxP = Math.max(1, ...topP.map((p) => Number(p.total_revenue)));
  const maxC = Math.max(1, ...topC.map((c) => Number(c.total_revenue)));
  const maxR = Math.max(1, ...data.topRoutes.map((r) => Number(r.cartons)));
  const local = data.exportVsLocal.find((e) => !Number(e.is_export));
  const exp = data.exportVsLocal.find((e) => Number(e.is_export));
  const marketTotal = (Number(local?.revenue) || 0) + (Number(exp?.revenue) || 0);
  const localShare = marketTotal ? (Number(local?.revenue) || 0) / marketTotal : 0;

  return (
    <div className="space-y-6">
      <DashboardHeader months={months} selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />

      {/* Headline numbers */}
      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          className="col-span-2 sm:col-span-1"
          title="Today's sales"
          value={<Money value={stats.today_revenue ?? 0} />}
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
          href="/requests"
        />
        <StatCard
          title="Outstanding"
          value={
            <>
              <Money value={stats.outstanding_balance ?? 0} compact className="sm:hidden" />
              <Money value={stats.outstanding_balance ?? 0} className="hidden sm:inline" />
            </>
          }
          subtitle={`${(stats.customers_with_balance ?? 0).toLocaleString()} customers owe`}
          icon={Wallet}
          tone="rose"
          href="/payments"
        />
        <StatCard
          className="col-span-2 sm:col-span-1"
          title="This month"
          value={<Money value={stats.monthly_revenue} />}
          subtitle={`${stats.monthly_cartons.toLocaleString()} cartons · ${monthLabel}`}
          icon={CalendarDays}
          tone="brand"
        />
      </section>

      {/* Chart + at a glance */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SalesChart data={data.trend} metric="revenue" />
        </div>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">At a glance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-0 divide-y text-sm">
            <GlanceRow icon={TrendingUp} label="All-time sales" value={<Money value={stats.total_revenue} />} />
            <GlanceRow icon={CalendarDays} label={`${selectedMonth.slice(0, 4)} sales`} value={<Money value={stats.yearly_revenue} />} />
            <GlanceRow icon={Package} label={`${selectedMonth.slice(0, 4)} cartons`} value={stats.yearly_cartons.toLocaleString()} />
            <GlanceRow icon={CheckCircle2} label="Approved, not dispatched" value={stats.approved_requests.toLocaleString()} />
            <GlanceRow icon={Users} label="Customers" value={stats.total_customers.toLocaleString()} />
            <GlanceRow icon={Package} label="Products" value={stats.total_products.toLocaleString()} />
            {marketTotal > 0 && (
              <div className="space-y-2 pt-3">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5"><Globe2 className="h-3.5 w-3.5" /> Local vs export</span>
                  <span className="tabular">{Math.round(localShare * 100)}% / {100 - Math.round(localShare * 100)}%</span>
                </div>
                <div className="flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <div className="bg-primary" style={{ width: `${localShare * 100}%` }} />
                  <div className="bg-chart-2" style={{ width: `${(1 - localShare) * 100}%` }} />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <RankedList
          title="Top products"
          description="By sales value"
          icon={Trophy}
          rows={topP.map((p) => ({
            key: p.product_id,
            label: p.product_name,
            value: <Money value={Number(p.total_revenue)} compact />,
            detail: `${Number(p.total_cartons).toLocaleString()} ctn`,
            share: Number(p.total_revenue) / maxP,
          }))}
        />
        <RankedList
          title="Top customers"
          description="By sales value"
          icon={Users}
          rows={topC.map((c) => ({
            key: c.customer_id,
            label: c.customer_name,
            value: <Money value={Number(c.total_revenue)} compact />,
            detail: `${Number(c.total_orders).toLocaleString()} orders`,
            share: Number(c.total_revenue) / maxC,
          }))}
        />
        <RankedList
          title="Top routes"
          description="By cartons delivered"
          icon={Route}
          rows={data.topRoutes.map((r) => ({
            key: r.route,
            label: r.route,
            value: `${Number(r.cartons).toLocaleString()} ctn`,
            detail: `${Number(r.orders).toLocaleString()} trips`,
            share: Number(r.cartons) / maxR,
          }))}
        />
      </div>

      <RecentRequests requests={data.recentRequests} />
    </div>
  );
}

function GlanceRow({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="flex items-center gap-2 text-muted-foreground">
        <Icon className="h-4 w-4" aria-hidden="true" />
        {label}
      </span>
      <span className="tabular font-medium">{value}</span>
    </div>
  );
}
