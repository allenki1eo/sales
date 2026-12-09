"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, LogOut, MoreHorizontal, Plus } from "lucide-react";
import { useAppUser, useSignOut } from "@/lib/use-app-user";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { ThemeSegmented } from "@/components/layout/theme-toggle";
import { userInitials } from "@/components/layout/sidebar";
import { NAV_ITEMS, ADMIN_ITEM, ROLE_LABELS, TAB_HREFS, isActivePath } from "@/components/layout/nav-items";

/** Phone navigation: four tabs plus a "More" sheet. Hidden from lg up. */
export function BottomNav() {
  const pathname = usePathname();
  const { user } = useAppUser();
  const signOut = useSignOut();
  const [moreOpen, setMoreOpen] = useState(false);

  const tabs = TAB_HREFS.map((h) => NAV_ITEMS.find((i) => i.href === h)!);
  const moreItems = [...NAV_ITEMS.filter((i) => !TAB_HREFS.includes(i.href)), ...(user?.role === "admin" ? [ADMIN_ITEM] : [])];
  const moreActive = moreItems.some((i) => isActivePath(pathname, i.href));

  return (
    <>
      <nav
        aria-label="Main navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-safe backdrop-blur-lg supports-[backdrop-filter]:bg-background/75 lg:hidden print:hidden"
      >
        <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
          {tabs.map(({ href, short, label, icon: Icon }) => {
            const active = isActivePath(pathname, href);
            const isNew = href === "/requests/new";
            return (
              <li key={href} className="flex">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  aria-label={label}
                  className={cn(
                    "flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isNew ? (
                    <span
                      className={cn(
                        "flex h-9 w-12 items-center justify-center rounded-full shadow-sm transition-colors",
                        active ? "bg-primary text-primary-foreground" : "bg-primary/90 text-primary-foreground"
                      )}
                    >
                      <Plus className="h-5 w-5" strokeWidth={2.5} />
                    </span>
                  ) : (
                    <span className={cn("flex h-8 w-14 items-center justify-center rounded-full transition-colors", active && "bg-primary/10")}>
                      <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.25 : 1.9} />
                    </span>
                  )}
                  <span className={cn(isNew && "sr-only sm:not-sr-only")}>{short}</span>
                </Link>
              </li>
            );
          })}
          <li className="flex">
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                moreActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span className={cn("flex h-8 w-14 items-center justify-center rounded-full", moreActive && "bg-primary/10")}>
                <MoreHorizontal className="h-[22px] w-[22px]" />
              </span>
              More
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="px-4">
          <div className="flex items-center gap-3 px-1 pb-2 pt-3">
            <Avatar className="h-11 w-11">
              <AvatarFallback className="bg-primary/10 font-semibold text-primary">{userInitials(user?.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <SheetTitle className="truncate">{user?.name ?? "Signed in"}</SheetTitle>
              <SheetDescription>{ROLE_LABELS[user?.role ?? ""] ?? "User"}</SheetDescription>
            </div>
          </div>

          <ul className="mt-2 divide-y overflow-hidden rounded-xl border bg-card">
            {moreItems.map(({ href, label, icon: Icon }) => {
              const active = isActivePath(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setMoreOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-[52px] items-center gap-3 px-4 text-sm font-medium transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none",
                      active && "text-primary"
                    )}
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="flex-1">{label}</span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                </li>
              );
            })}
          </ul>

          <p className="mb-2 mt-5 px-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">Appearance</p>
          <ThemeSegmented />

          <button
            type="button"
            onClick={() => { setMoreOpen(false); signOut(); }}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl border text-sm font-medium text-destructive transition-colors hover:bg-destructive/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </SheetContent>
      </Sheet>
    </>
  );
}
