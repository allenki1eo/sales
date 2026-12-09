import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

/** Compact secondary figure used in the strip under the headline cards. */
export function MiniStat({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: LucideIcon;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border bg-card p-3.5 shadow-sm">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs leading-tight text-muted-foreground">{label}</p>
        <p className="tabular mt-0.5 truncate text-[15px] font-semibold leading-tight">{value}</p>
        {hint && <p className="tabular mt-0.5 text-[11px] leading-tight text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}

export function MiniStatSkeleton() {
  return (
    <div className="flex items-start gap-3 rounded-xl border bg-card p-3.5">
      <Skeleton className="h-8 w-8" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-4 w-24" />
      </div>
    </div>
  );
}
