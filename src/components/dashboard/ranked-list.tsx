import type { LucideIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export interface RankedRow {
  key: string | number;
  label: string;
  value: React.ReactNode;
  detail?: React.ReactNode;
  /** 0..1 share of the top row, drawn as a bar */
  share?: number;
}

export function RankedList({
  title,
  description,
  icon: Icon,
  rows,
}: {
  title: string;
  description?: string;
  icon: LucideIcon;
  rows: RankedRow[];
}) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
          {title}
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <EmptyState icon={Icon} title="Nothing yet" description="Data appears once requests are approved." className="py-6" />
        ) : (
          <ol className="space-y-3.5">
            {rows.map((r, i) => (
              <li key={r.key} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="tabular w-4 shrink-0 text-xs font-semibold text-muted-foreground">{i + 1}</span>
                    <span className="truncate font-medium">{r.label}</span>
                  </span>
                  <span className="tabular shrink-0 text-sm font-medium">{r.value}</span>
                </div>
                <div className="ml-6 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary/70" style={{ width: `${Math.max(4, Math.round((r.share ?? 0) * 100))}%` }} />
                  </div>
                  {r.detail && <span className="tabular shrink-0 text-xs text-muted-foreground">{r.detail}</span>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
