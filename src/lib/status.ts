// One place for status labels and colours so every list, card and detail
// page shows the same badge for the same state.
export type StatusTone = "amber" | "emerald" | "sky" | "red" | "slate";

export const STATUS_META: Record<string, { label: string; tone: StatusTone }> = {
  pending:    { label: "Pending",        tone: "amber" },
  approved:   { label: "Approved",       tone: "emerald" },
  dispatched: { label: "Dispatched",     tone: "sky" },
  rejected:   { label: "Rejected",       tone: "red" },
  paid:       { label: "Paid",           tone: "emerald" },
  partial:    { label: "Partially paid", tone: "amber" },
  unpaid:     { label: "Unpaid",         tone: "red" },
  queued:     { label: "Waiting to sync", tone: "slate" },
};

export function statusMeta(status: string) {
  return (
    STATUS_META[status] ?? {
      label: status ? status.charAt(0).toUpperCase() + status.slice(1) : "Unknown",
      tone: "slate" as StatusTone,
    }
  );
}
