import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type Tone = "brand" | "gold" | "emerald" | "amber" | "sky" | "rose" | "slate";

const toneMap: Record<Tone, string> = {
  brand:   "bg-primary/10 text-primary",
  gold:    "bg-gold/15 text-[hsl(30_70%_32%)] dark:text-gold",
  emerald: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  amber:   "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  sky:     "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  rose:    "bg-rose-500/10 text-rose-700 dark:text-rose-400",
  slate:   "bg-muted text-muted-foreground",
};

interface StatCardProps {
  title: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  icon: LucideIcon;
  tone?: Tone;
  href?: string;
  /** Hero cards get the big number treatment */
  size?: "lg" | "sm";
  className?: string;
}

export function StatCard({ title, value, subtitle, icon: Icon, tone = "brand", href, size = "lg", className }: StatCardProps) {
  const body = (
    <Card
      className={cn(
        "relative h-full overflow-hidden bg-gradient-to-br from-card to-muted/40 transition-shadow",
        href && "hover:shadow-md focus-within:ring-2 focus-within:ring-ring",
        className
      )}
    >
      <div className={cn("flex h-full flex-col", size === "lg" ? "gap-3 p-4 sm:p-5" : "gap-2 p-4")}>
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-medium text-muted-foreground">{title}</p>
          <span className={cn("flex shrink-0 items-center justify-center rounded-lg", size === "lg" ? "h-9 w-9" : "h-8 w-8", toneMap[tone])}>
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
        </div>
        <p
          className={cn(
            "tabular font-semibold tracking-tight",
            size === "lg" ? "text-[1.35rem] leading-tight sm:text-[1.75rem]" : "text-xl"
          )}
        >
          {value}
        </p>
        {subtitle && <p className="mt-auto text-xs text-muted-foreground">{subtitle}</p>}
        {href && (
          <ArrowUpRight className="absolute bottom-3 right-3 h-4 w-4 text-muted-foreground/60" aria-hidden="true" />
        )}
      </div>
    </Card>
  );
  return href ? (
    <Link href={href} className="block h-full rounded-xl focus-visible:outline-none" aria-label={`${title}: view details`}>
      {body}
    </Link>
  ) : (
    body
  );
}

export function StatCardSkeleton({ size = "lg" }: { size?: "lg" | "sm" }) {
  return (
    <Card className={cn("space-y-3", size === "lg" ? "p-4 sm:p-5" : "p-4")}>
      <div className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-9 w-9" />
      </div>
      <Skeleton className={cn(size === "lg" ? "h-8 w-3/4" : "h-6 w-1/2")} />
      <Skeleton className="h-3 w-1/2" />
    </Card>
  );
}
