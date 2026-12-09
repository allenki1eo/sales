import { cn } from "@/lib/utils";
import { statusMeta, type StatusTone } from "@/lib/status";

const toneClasses: Record<StatusTone, { badge: string; dot: string }> = {
  amber:   { badge: "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/25", dot: "bg-amber-500" },
  emerald: { badge: "bg-emerald-50 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/25", dot: "bg-emerald-500" },
  sky:     { badge: "bg-sky-50 text-sky-800 ring-sky-600/20 dark:bg-sky-400/10 dark:text-sky-300 dark:ring-sky-400/25", dot: "bg-sky-500" },
  red:     { badge: "bg-red-50 text-red-800 ring-red-600/20 dark:bg-red-400/10 dark:text-red-300 dark:ring-red-400/25", dot: "bg-red-500" },
  slate:   { badge: "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-400/10 dark:text-slate-300 dark:ring-slate-400/25", dot: "bg-slate-400" },
};

export function StatusBadge({
  status,
  label,
  className,
  size = "sm",
}: {
  status: string;
  label?: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const meta = statusMeta(status);
  const tone = toneClasses[meta.tone];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-medium ring-1 ring-inset",
        size === "md" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs",
        tone.badge,
        className
      )}
    >
      <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", tone.dot)} />
      {label ?? meta.label}
    </span>
  );
}
