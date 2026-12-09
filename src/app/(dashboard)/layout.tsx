"use client";

import { useState, useEffect } from "react";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { BottomNav } from "@/components/layout/bottom-nav";
import { BrandMark } from "@/components/brand/brand-mark";
import { OfflineSync } from "@/components/pwa/offline-sync";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { useAppUser } from "@/lib/use-app-user";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, status } = useAppUser();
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
      <div className="flex h-[100dvh] items-center justify-center" role="status" aria-live="polite">
        <div className="flex flex-col items-center gap-4">
          <BrandMark className="h-12 w-12 animate-pulse rounded-2xl" iconClassName="h-6 w-6" />
          <p className="text-sm text-muted-foreground">Loading…</p>
        </div>
      </div>
    );
  }

  if (!user) redirect("/login");

  return (
    <div className="app-shell flex h-[100dvh] overflow-hidden bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <Sidebar collapsed={desktopCollapsed} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header onCollapseClick={toggleDesktop} collapsed={desktopCollapsed} />
        {/* Bottom padding clears the phone tab bar (4rem) plus the home indicator */}
        <main
          id="main"
          className="flex-1 overflow-y-auto px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 lg:px-8 lg:pb-10 lg:pt-6"
        >
          <div className="mx-auto mb-4 max-w-6xl space-y-2 empty:hidden">
            <OfflineSync />
            <InstallPrompt />
          </div>
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
