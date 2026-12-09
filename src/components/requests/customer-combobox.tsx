"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, MapPin, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SnapshotCustomer } from "@/lib/offline-snapshot";

const MAX_RESULTS = 50;

function CustomerTags({ c }: { c: SnapshotCustomer }) {
  return (
    <>
      {!!c.is_export && (
        <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-300">Export</span>
      )}
      {!!c.charges_efd && (
        <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">EFD</span>
      )}
    </>
  );
}

/**
 * Search-as-you-type customer picker (WAI-ARIA combobox with a listbox).
 * Arrow keys move, Enter picks, Escape closes.
 */
export function CustomerCombobox({
  customers,
  value,
  onSelect,
  invalid,
  errorId,
  disabled,
  inputRef,
}: {
  customers: SnapshotCustomer[];
  value: SnapshotCustomer | null;
  onSelect: (c: SnapshotCustomer) => void;
  invalid?: boolean;
  errorId?: string;
  disabled?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [query, setQuery] = useState(value?.name ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  // Keep the text in sync when the form is reset or a customer is picked.
  useEffect(() => {
    setQuery(value?.name ?? "");
  }, [value]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const showAll = !q || (value && q === value.name.toLowerCase());
    const matches = showAll
      ? customers
      : customers.filter(
          (c) => c.name.toLowerCase().includes(q) || (c.location ?? "").toLowerCase().includes(q) || (c.phone ?? "").includes(q)
        );
    return matches.slice(0, MAX_RESULTS);
  }, [customers, query, value]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const pick = (c: SnapshotCustomer) => {
    onSelect(c);
    setQuery(c.name);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      if (open && results[active]) {
        e.preventDefault();
        pick(results[active]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          ref={inputRef}
          id={`${id}-input`}
          type="text"
          role="combobox"
          aria-label="Customer"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && results[active] ? `${id}-opt-${results[active].id}` : undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? errorId : undefined}
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          placeholder="Search customer by name or location…"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onClick={() => setOpen(true)}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          className={cn(
            "flex h-12 w-full rounded-lg border border-input bg-background pl-9 pr-10 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-50 sm:h-11 sm:text-sm",
            invalid && "border-destructive focus-visible:ring-destructive/50"
          )}
        />
        {query && !disabled && (
          <button
            type="button"
            aria-label="Clear search"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => { setQuery(""); setOpen(true); }}
            className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Customers"
          onMouseDown={(e) => e.preventDefault()}
          className="absolute z-30 mt-1.5 max-h-[min(22rem,55dvh)] w-full overflow-y-auto rounded-xl border bg-popover p-1 text-popover-foreground shadow-xl"
        >
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-muted-foreground" role="presentation">
              No customer matches &ldquo;{query.trim()}&rdquo;
            </li>
          ) : (
            results.map((c, i) => {
              const selected = value?.id === c.id;
              return (
                <li
                  key={c.id}
                  id={`${id}-opt-${c.id}`}
                  data-index={i}
                  role="option"
                  aria-selected={selected}
                  onClick={() => pick(c)}
                  onMouseMove={() => setActive(i)}
                  className={cn(
                    "flex min-h-[52px] cursor-pointer items-center gap-3 rounded-lg px-3 py-2",
                    i === active && "bg-accent"
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{c.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {c.location || "No location"}
                      {c.phone && <span className="truncate">· {c.phone}</span>}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <CustomerTags c={c} />
                    {selected && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
                  </div>
                </li>
              );
            })
          )}
          {customers.length > MAX_RESULTS && results.length === MAX_RESULTS && (
            <li role="presentation" className="px-3 py-2 text-center text-xs text-muted-foreground">
              Keep typing to narrow the list
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
