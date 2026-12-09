"use client";

import { cn } from "@/lib/utils";

/** Compact TZS for axes: 12,400,000 -> "TSh 12.4M". */
export function compactTZS(v: number): string {
  const a = Math.abs(v);
  const trim = (n: number) => String(Number(n.toFixed(1)));
  const sign = v < 0 ? "-" : "";
  if (a >= 1e9) return `${sign}TSh ${trim(a / 1e9)}B`;
  if (a >= 1e6) return `${sign}TSh ${trim(a / 1e6)}M`;
  if (a >= 1e3) return `${sign}TSh ${trim(a / 1e3)}K`;
  return `${sign}TSh ${Math.round(a)}`;
}

/** Compact count for axes: 79,180 -> "79.2K". */
export function compactCount(v: number): string {
  const a = Math.abs(v);
  const trim = (n: number) => String(Number(n.toFixed(1)));
  if (a >= 1e6) return `${trim(v / 1e6)}M`;
  if (a >= 1e3) return `${trim(v / 1e3)}K`;
  return String(Math.round(v));
}

export const axisTick = { fontSize: 11, fill: "hsl(var(--muted-foreground))" } as const;
export const gridStroke = "hsl(var(--border))";

export const CHART_COLORS = {
  primary: "hsl(var(--chart-1))",
  gold: "hsl(var(--chart-2))",
  green: "hsl(var(--chart-3))",
  blue: "hsl(var(--chart-4))",
  rose: "hsl(var(--chart-5))",
};

export interface TooltipRow {
  label: string;
  value: string;
  color?: string;
}

/** Popover-styled tooltip body shared by every chart. */
export function TooltipCard({ title, rows }: { title?: React.ReactNode; rows: TooltipRow[] }) {
  return (
    <div className="min-w-[10rem] rounded-xl border bg-popover/95 px-3 py-2.5 text-xs shadow-xl backdrop-blur">
      {title && <p className="mb-1.5 font-semibold text-popover-foreground">{title}</p>}
      <ul className="space-y-1">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              {r.color && <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: r.color }} />}
              {r.label}
            </span>
            <span className="tabular font-medium text-popover-foreground">{r.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface LegendItem {
  label: string;
  color: string;
  kind?: "dot" | "bar" | "line";
}

export function Legend({ items, className }: { items: LegendItem[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground", className)} aria-label="Legend">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn(i.kind === "line" ? "h-0.5 w-3.5 rounded-full" : "h-2.5 w-2.5 rounded-[3px]")}
            style={{ background: i.color }}
          />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

/** Small pill used in chart headers to show the period a chart covers. */
export function PeriodChip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border bg-muted/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground", className)}>
      {children}
    </span>
  );
}

/** Segmented tabs for switching what a chart shows. */
export function SegmentedTabs<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg bg-muted p-0.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "h-8 rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** The last six calendar months, filled with zeros where the API had no sales. */
export function lastSixMonths<T extends { month: string }>(data: T[]): Array<{ key: string; label: string; full: string; row?: T }> {
  const byMonth = new Map(data.map((d) => [d.month, d]));
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return {
      key,
      // Month only keeps six ticks readable on a phone; the tooltip carries the year.
      label: d.toLocaleDateString("en-US", { month: "short" }),
      full: d.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
      row: byMonth.get(key),
    };
  });
}
