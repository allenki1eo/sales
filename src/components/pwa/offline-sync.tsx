"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CloudOff, RefreshCw, Loader2, AlertTriangle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { QUEUE_EVENT, queueAll, queueDelete, type QueuedRequest } from "@/lib/offline-store";
import { syncQueue } from "@/lib/offline-queue";
import { useAppUser, useOnline } from "@/lib/use-app-user";

const RETRY_MS = 30_000;

/**
 * Status strip under the header:
 *  - offline notice
 *  - requests saved on this device waiting to sync (auto-sends when back online)
 *  - requests the server rejected (with a Discard action)
 * Renders nothing when everything is normal.
 */
export function OfflineSync() {
  const { user } = useAppUser();
  const online = useOnline();
  const [items, setItems] = useState<QueuedRequest[]>([]);
  const [busy, setBusy] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [unreachable, setUnreachable] = useState(false);
  const userId = user?.id;
  const busyRef = useRef(false);

  const refresh = useCallback(async () => {
    const all = await queueAll();
    setItems(userId ? all.filter((i) => i.user_id === userId) : []);
  }, [userId]);

  const sync = useCallback(
    async (manual = false) => {
      if (!userId || busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      try {
        const r = await syncQueue(userId);
        setNeedsLogin(r.needsLogin);
        setUnreachable(!r.needsLogin && r.sent === 0 && r.failed === 0 && r.remaining > 0);
        if (r.sent > 0) {
          toast.success(r.sent === 1 ? "1 offline request sent" : `${r.sent} offline requests sent`);
        }
        if (r.failed > 0) toast.error("Some offline requests were rejected. See the notice at the top.");
        if (manual && r.sent === 0 && r.failed === 0 && r.remaining > 0) {
          toast.error("Still can't reach the server. We'll keep trying.");
        }
      } finally {
        busyRef.current = false;
        setBusy(false);
        void refresh();
      }
    },
    [userId, refresh]
  );

  useEffect(() => {
    void refresh();
    const onChange = () => void refresh();
    window.addEventListener(QUEUE_EVENT, onChange);
    return () => window.removeEventListener(QUEUE_EVENT, onChange);
  }, [refresh]);

  // Try on load, whenever the connection returns, and on a slow timer while anything is waiting.
  const pending = items.filter((i) => i.status === "pending");
  const failed = items.filter((i) => i.status === "failed");

  useEffect(() => {
    if (online && pending.length > 0) void sync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, userId, pending.length === 0]);

  useEffect(() => {
    if (!online || pending.length === 0) return;
    const t = setInterval(() => void sync(), RETRY_MS);
    return () => clearInterval(t);
  }, [online, pending.length, sync]);

  if (!user) return null;
  if (online && pending.length === 0 && failed.length === 0) return null;

  return (
    <div className="space-y-2" role="status" aria-live="polite">
      {!online && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
          <CloudOff className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <span className="font-medium">You&apos;re offline.</span> You can still create new sales requests; they&apos;re
            saved on this device and sent automatically when you reconnect.
          </p>
        </div>
      )}

      {pending.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary">
          {busy ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <RefreshCw className="h-4 w-4 shrink-0" />}
          <p className="min-w-0 flex-1">
            <span className="font-medium">
              {pending.length} request{pending.length === 1 ? "" : "s"} waiting to send
            </span>
            {needsLogin
              ? " — your session expired, please sign in again to send them."
              : !online
                ? " — will send when you're back online."
                : unreachable
                  ? " — can't reach the server right now, will retry automatically."
                  : " — sending now."}
          </p>
          {online && !needsLogin && (
            <Button size="sm" variant="outline" className="h-10 sm:h-8" disabled={busy} onClick={() => void sync(true)}>
              Send now
            </Button>
          )}
        </div>
      )}

      {failed.map((item) => (
        <div
          key={item.client_ref}
          className="flex flex-wrap items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="min-w-0 flex-1">
            <span className="font-medium">Couldn&apos;t send the request for {item.summary.customer_name}</span>{" "}
            ({item.summary.cartons.toLocaleString()} ctns, {formatCurrency(item.summary.total)}): {item.error}. Please
            re-enter it as a new request.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="h-10 sm:h-8"
            onClick={async () => {
              await queueDelete(item.client_ref);
              void refresh();
            }}
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            Discard
          </Button>
        </div>
      ))}
    </div>
  );
}
