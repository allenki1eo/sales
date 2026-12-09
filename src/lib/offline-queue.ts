import {
  queueAll,
  queueDelete,
  queuePut,
  type QueuedRequest,
  type QueuedRequestPayload,
} from "@/lib/offline-store";

export function newClientRef(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export async function enqueueRequest(
  userId: string,
  payload: QueuedRequestPayload,
  summary: QueuedRequest["summary"]
): Promise<boolean> {
  return queuePut({
    client_ref: payload.client_ref,
    user_id: userId,
    created_at: new Date().toISOString(),
    payload,
    summary,
    status: "pending",
    attempts: 0,
  });
}

export interface SyncResult {
  sent: number;
  failed: number;
  /** Items still waiting (network down, server error or signed out). */
  remaining: number;
  /** The session expired: the user must sign in again before syncing. */
  needsLogin: boolean;
}

let syncing = false;

/**
 * Send queued requests for this user, oldest first. Safe to call repeatedly:
 * the server de-duplicates on client_ref, so a request whose response was lost
 * is never created twice.
 */
export async function syncQueue(userId: string): Promise<SyncResult> {
  const result: SyncResult = { sent: 0, failed: 0, remaining: 0, needsLogin: false };
  if (syncing) return result;
  syncing = true;
  try {
    const items = (await queueAll()).filter((i) => i.user_id === userId && i.status === "pending");
    for (const item of items) {
      let res: Response;
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 20_000);
        res = await fetch("/api/requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item.payload),
          signal: ctrl.signal,
        }).finally(() => clearTimeout(timer));
      } catch {
        // Still offline. Stop; try again on the next "online" event or timer.
        result.remaining = items.length - result.sent - result.failed;
        return result;
      }

      if (res.ok) {
        await queueDelete(item.client_ref);
        result.sent += 1;
      } else if (res.status === 401) {
        result.needsLogin = true;
        result.remaining = items.length - result.sent - result.failed;
        return result;
      } else if (res.status >= 400 && res.status < 500) {
        // Rejected for good (e.g. customer deleted). Keep it visible so the user can discard or re-enter it.
        const body = await res.json().catch(() => null);
        await queuePut({
          ...item,
          status: "failed",
          error: body?.error || `Rejected (${res.status})`,
          attempts: item.attempts + 1,
        });
        result.failed += 1;
      } else {
        await queuePut({ ...item, attempts: item.attempts + 1 });
        result.remaining = items.length - result.sent - result.failed;
        return result;
      }
    }
    return result;
  } finally {
    syncing = false;
  }
}
