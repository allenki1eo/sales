"use client";

import { useSession } from "next-auth/react";
import { AdminDashboard, DashboardSkeleton } from "@/components/dashboard/admin-dashboard";
import { TeamDashboard } from "@/components/dashboard/team-dashboard";

export default function DashboardPage() {
  const { data: session, status } = useSession();

  if (status === "loading") return <DashboardSkeleton />;

  // Only administrators see the financial dashboard; everyone else gets
  // the operations dashboard with no revenue values or margins.
  return session?.user?.role === "admin" ? <AdminDashboard /> : <TeamDashboard />;
}
