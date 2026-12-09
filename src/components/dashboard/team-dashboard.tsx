"use client";

import { useEffect, useState } from "react";
import { Clock, CheckCircle2, Users, Package, Trophy, Route, CalendarDays, Boxes, TrendingUp, Globe2 } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { SalesChart } from "@/components/dashboard/sales-chart";
import { RankedList } from "@/components/dashboard/ranked-list";
import { RecentRequests, RecentRequest } from "@/components/dashboard/recent-requests";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardSkeleton } from "@/components/dashboard/admin-dashboard";
import { generateMonthOptions } from "@/components/dashboard/dashboard-utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  const topP = data.topProducts.filter((p) => Number(p.total_cartons) > 0);
  const topC = data.topCustomers.filter((c) => Number(c.total_orders) > 0);
  const maxP = Math.max(1, ...topP.map((p) => Number(p.total_cartons)));
  const maxC = Math.max(1, ...topC.map((c) => Number(c.total_orders)));
  const maxR = Math.max(1, ...data.topRoutes.map((r) => Number(r.cartons)));
  const local = data.exportVsLocal.find((e) => !Number(e.is_export));
  const exp = data.exportVsLocal.find((e) => Number(e.is_export));
  const total = (Number(local?.cartons) || 0) + (Number(exp?.cartons) || 0);
  const localShare = total ? (Number(local?.cartons) || 0) / total : 0;

  return (
    <div className="space-y-6">
      <DashboardHeader months={months} selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />

      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard title="Pending approvals" value={stats.pending_requests.toLocaleString()} subtitle="Awaiting a decision" icon={Clock} tone="amber" href="/requests" />
        <StatCard title="Ready to dispatch" value={stats.approved_requests.toLocaleString()} subtitle="Approved requests" icon={CheckCircle2} tone="emerald" href="/requests" />
        <StatCard title="This month" value={stats.monthly_cartons.toLocaleString()} subtitle={`Cartons · ${monthLabel}`} icon={CalendarDays} tone="brand" />
        <StatCard title={`${selectedMonth.slice(0, 4)} so far`} value={stats.yearly_cartons.toLocaleString()} subtitle="Cartons this year" icon={Boxes} tone="gold" />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SalesChart data={data.trend} metric="cartons" />
        </div>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">At a glance</CardTitle>
          </CardHeader>
          <CardContent className="divide-y text-sm">
            <Row icon={Users} label="Customers" value={stats.total_customers.toLocaleString()} />
            <Row icon={Package} label="Products" value={stats.total_products.toLocaleString()} />
            {total > 0 && (
              <div className="space-y-2 pt-3">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5"><Globe2 className="h-3.5 w-3.5" /> Local vs export cartons</span>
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
          description="By cartons"
          icon={Trophy}
          rows={topP.map((p) => ({
            key: p.product_id,
            label: p.product_name,
            value: `${Number(p.total_cartons).toLocaleString()} ctn`,
            share: Number(p.total_cartons) / maxP,
          }))}
        />
        <RankedList
          title="Top customers"
          description="By number of orders"
          icon={Users}
          rows={topC.map((c) => ({
            key: c.customer_id,
            label: c.customer_name,
            value: `${Number(c.total_orders).toLocaleString()} orders`,
            detail: `${Number(c.total_cartons).toLocaleString()} ctn`,
            share: Number(c.total_orders) / maxC,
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

function Row({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: React.ReactNode }) {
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
