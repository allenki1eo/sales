import type { LucideIcon } from "lucide-react";
import { ChartCard } from "@/components/charts/chart-card";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

export interface RankedRow {
  key: string | number;
  label: string;
  value: React.ReactNode;
  detail?: React.ReactNode;
  /** 0..1 share of the top row, drawn as a bar */
  share?: number;
}

const MEDALS = [
  "bg-gold/20 text-[hsl(30_70%_30%)] dark:text-gold",
  "bg-muted text-foreground/70",
  "bg-primary/10 text-primary",
];

export function RankedList({
  title,
  description,
  icon,
  rows,
  actions,
  className,
}: {
  title: string;
  description?: string;
  icon: LucideIcon;
  rows: RankedRow[];
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <ChartCard title={title} description={description} actions={actions} className={className} bodyClassName="px-5 pb-5 pt-3">
      {rows.length === 0 ? (
        <EmptyState icon={icon} title="No data available" className="py-6" />
      ) : (
        <ol className="space-y-4">
          {rows.map((r, i) => (
            <li key={r.key} className="flex items-start gap-3">
              <span
                className={cn(
                  "tabular mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  MEDALS[i] ?? "bg-muted text-muted-foreground"
                )}
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm font-medium">{r.label}</span>
                  <span className="tabular shrink-0 text-sm font-semibold">{r.value}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary/60 to-primary"
                    style={{ width: `${Math.max(3, Math.round((r.share ?? 0) * 100))}%` }}
                  />
                </div>
                {r.detail && <p className="tabular mt-1 text-xs text-muted-foreground">{r.detail}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </ChartCard>
  );
}
