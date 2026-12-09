"use client";

import { useState, useEffect } from "react";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { OfflineSync } from "@/components/pwa/offline-sync";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { useAppUser } from "@/lib/use-app-user";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, status } = useAppUser();
  const [mobileOpen, setMobileOpen]       = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  // Persist desktop sidebar preference
  useEffect(() => {
    const saved = localStorage.getItem("sidebar-collapsed");
    if (saved === "true") setDesktopCollapsed(true);
  }, []);

  const toggleDesktop = () => {
    setDesktopCollapsed((v) => {
      localStorage.setItem("sidebar-collapsed", String(!v));
      return !v;
    });
  };

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) redirect("/login");

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        collapsed={desktopCollapsed}
      />
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <Header
          onMenuClick={() => setMobileOpen(true)}
          onCollapseClick={toggleDesktop}
          collapsed={desktopCollapsed}
        />
        <main className="flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:p-6">
          <div className="mx-auto mb-4 max-w-6xl space-y-2 empty:hidden">
            <OfflineSync />
            <InstallPrompt />
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
