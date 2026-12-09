"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAppUser, useSignOut } from "@/lib/use-app-user";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { BrandMark } from "@/components/brand/brand-mark";
import { NAV_ITEMS, ADMIN_ITEM, ROLE_LABELS, isActivePath, type NavItem } from "@/components/layout/nav-items";

interface SidebarProps {
  collapsed: boolean;
}

export function userInitials(name?: string | null) {
  return name?.split(" ").filter(Boolean).map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "U";
}

/** Desktop navigation. Phones use the bottom tab bar instead. */
export function Sidebar({ collapsed }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAppUser();
  const signOut = useSignOut();
  const isAdmin = user?.role === "admin";

  const NavLink = ({ href, label, icon: Icon }: NavItem) => {
    const active = isActivePath(pathname, href);
    const link = (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group relative flex items-center rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          collapsed ? "mx-auto h-11 w-11 justify-center" : "h-10 gap-3 px-3",
          active
            ? "bg-sidebar-accent text-sidebar-accent-foreground"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
        )}
      >
        {active && !collapsed && (
          <span aria-hidden="true" className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-sidebar-primary" />
        )}
        <Icon className={cn("h-[18px] w-[18px] shrink-0", active && "text-sidebar-primary")} />
        {!collapsed && <span className="truncate">{label}</span>}
      </Link>
    );
    if (!collapsed) return link;
    return (
      <Tooltip>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right">{label}</TooltipContent>
      </Tooltip>
    );
  };

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        aria-label="Main navigation"
        className={cn(
          "hidden shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-in-out lg:flex",
          collapsed ? "w-[72px]" : "w-64"
        )}
      >
        <div className={cn("flex h-16 shrink-0 items-center border-b border-sidebar-border", collapsed ? "justify-center" : "gap-3 px-5")}>
          <BrandMark />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight text-sidebar-accent-foreground">East African Spirit</p>
              <p className="text-[11px] uppercase tracking-[0.14em] text-sidebar-primary/90">Sales</p>
            </div>
          )}
        </div>

        <nav className={cn("flex-1 space-y-1 overflow-y-auto py-4", collapsed ? "px-2" : "px-3")}>
          {NAV_ITEMS.map((item) => <NavLink key={item.href} {...item} />)}
          {isAdmin && (
            <>
              <div className="my-3 h-px bg-sidebar-border" />
              {!collapsed && (
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">
                  Administration
                </p>
              )}
              <NavLink {...ADMIN_ITEM} />
            </>
          )}
        </nav>

        <div className={cn("border-t border-sidebar-border", collapsed ? "p-2" : "p-3")}>
          <div className={cn("flex items-center gap-3 rounded-lg", collapsed ? "flex-col" : "p-1.5")}>
            <Avatar className="h-9 w-9 shrink-0">
              <AvatarFallback className="bg-sidebar-primary/15 text-xs font-semibold text-sidebar-primary">
                {userInitials(user?.name)}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-sidebar-accent-foreground">{user?.name}</p>
                <p className="truncate text-xs text-sidebar-foreground/55">{ROLE_LABELS[user?.role ?? ""] ?? "User"}</p>
              </div>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => signOut()}
                  aria-label="Sign out"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Sign out</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </aside>
    </TooltipProvider>
  );
}
