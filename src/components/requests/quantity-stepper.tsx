"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

/** Big +/- carton stepper. The middle field stays typeable for large orders. */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 1_000_000,
  invalid,
  label,
  inputProps,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  invalid?: boolean;
  label: string;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement> };
}) {
  const n = Number.isFinite(value) ? value : 0;
  const btn =
    "flex h-11 w-11 shrink-0 items-center justify-center text-foreground transition-colors hover:bg-accent active:bg-accent/80 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex h-11 items-stretch overflow-hidden rounded-lg border border-input bg-background shadow-sm",
        invalid && "border-destructive"
      )}
    >
      <button type="button" className={btn} aria-label="One carton less" disabled={n <= min} onClick={() => onChange(Math.max(min, n - 1))}>
        <Minus className="h-4 w-4" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        pattern="[0-9]*"
        min={min}
        max={max}
        aria-label="Cartons"
        aria-invalid={invalid || undefined}
        className="tabular w-16 border-x border-input bg-transparent text-center text-base font-semibold [appearance:textfield] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:w-20 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        {...inputProps}
      />
      <button type="button" className={btn} aria-label="One carton more" disabled={n >= max} onClick={() => onChange(Math.min(max, n + 1))}>
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
