import { cn } from "@/lib/utils";

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Compact TZS figure for tight spaces, e.g. 1,234,567,890 -> "1.23B". */
export function formatCompactAmount(v: number): string {
  const a = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (a >= 1e9) return `${sign}${(a / 1e9).toFixed(a >= 1e10 ? 1 : 2)}B`;
  if (a >= 1e6) return `${sign}${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M`;
  if (a >= 1e4) return `${sign}${(a / 1e3).toFixed(0)}K`;
  return fmt.format(Math.round(v));
}

/**
 * TZS amount with a small currency prefix and thousands separators
 * (same digits as formatCurrency, just typeset for big numbers).
 */
export function Money({
  value,
  compact = false,
  compactAbove,
  className,
  prefixClassName,
}: {
  value: number;
  compact?: boolean;
  /** Switch to the compact form (12.4B) once the amount reaches this size. */
  compactAbove?: number;
  className?: string;
  prefixClassName?: string;
}) {
  const n = Number(value) || 0;
  if (compactAbove !== undefined && Math.abs(n) >= compactAbove) compact = true;
  const full = `TSh ${fmt.format(Math.round(n))}`;
  return (
    <span className={cn("tabular whitespace-nowrap", className)} title={compact ? full : undefined}>
      <span className={cn("mr-1 align-[0.1em] text-[0.6em] font-medium text-muted-foreground", prefixClassName)}>TSh</span>
      {compact ? formatCompactAmount(n) : fmt.format(Math.round(n))}
    </span>
  );
}

/** Compact on phones, full figure from sm up. */
export function ResponsiveMoney({ value, className }: { value: number; className?: string }) {
  return (
    <>
      <Money value={value} compact className={cn("sm:hidden", className)} />
      <Money value={value} className={cn("hidden sm:inline", className)} />
    </>
  );
}
