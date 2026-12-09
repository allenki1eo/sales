"use client";

import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/brand/brand-mark";
import { ThemeToggle } from "@/components/layout/theme-toggle";

interface HeaderProps {
  onCollapseClick: () => void;
  collapsed: boolean;
}

export function Header({ onCollapseClick, collapsed }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 box-content flex h-14 items-center gap-2 border-b bg-background/85 px-4 pt-safe backdrop-blur-lg supports-[backdrop-filter]:bg-background/70 lg:h-16 lg:px-6 print:hidden">
      {/* Phones: brand on the left (navigation lives in the bottom bar) */}
      <Link href="/dashboard" className="flex items-center gap-2.5 rounded-lg lg:hidden" aria-label="East African Spirit Sales, home">
        <BrandMark className="h-8 w-8 rounded-lg" iconClassName="h-4 w-4" />
        <span className="text-sm font-semibold tracking-tight">EAS Sales</span>
      </Link>

      <Button
        variant="ghost"
        size="icon"
        className="hidden lg:inline-flex"
        onClick={onCollapseClick}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
      </Button>

      <div className="flex-1" />
      <ThemeToggle />
    </header>
  );
}
