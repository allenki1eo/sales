/**
 * Tiny IndexedDB wrapper for offline sales entry.
 *  - "kv":    form data snapshot (customers, products, prices) and last user
 *  - "queue": sales requests captured while offline, waiting to sync
 * Client-side only. Everything is wrapped so a failure (private mode, quota)
 * degrades to "no offline support" instead of breaking the app.
 */

const DB_NAME = "eas-sales-offline";
const DB_VERSION = 1;

export const QUEUE_EVENT = "eas-queue-changed";

export interface QueuedRequestPayload {
  client_ref: string;
  customer_id: number;
  request_date: string;
  truck_number: string;
  driver_name: string;
  route: string;
  items: { product_id: number; quantity: number; unit_price: number }[];
}

export interface QueuedRequest {
  client_ref: string;
  user_id: string;
  created_at: string;
  payload: QueuedRequestPayload;
  /** For display only. */
  summary: { customer_name: string; cartons: number; total: number };
  status: "pending" | "failed";
  error?: string;
  attempts: number;
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB unavailable"));
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
      if (!db.objectStoreNames.contains("queue")) db.createObjectStore("queue", { keyPath: "client_ref" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(store: "kv" | "queue", mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const req = fn(tx.objectStore(store));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

function notify() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(QUEUE_EVENT));
}

export async function kvGet<T>(key: string): Promise<T | undefined> {
  try {
    return await run<T | undefined>("kv", "readonly", (s) => s.get(key));
  } catch {
    return undefined;
  }
}

export async function kvSet(key: string, value: unknown): Promise<boolean> {
  try {
    await run("kv", "readwrite", (s) => s.put(value, key));
    return true;
  } catch {
    return false;
  }
}

/** Remove cached business data (call on sign-out). Queued requests are kept so nothing is lost. */
export async function clearCachedData(): Promise<void> {
  try {
    await run("kv", "readwrite", (s) => s.clear());
  } catch {
    /* nothing to clear */
  }
}

export async function queueAll(): Promise<QueuedRequest[]> {
  try {
    const all = await run<QueuedRequest[]>("queue", "readonly", (s) => s.getAll());
    return all.sort((a, b) => a.created_at.localeCompare(b.created_at));
  } catch {
    return [];
  }
}

export async function queuePut(item: QueuedRequest): Promise<boolean> {
  try {
    await run("queue", "readwrite", (s) => s.put(item));
    notify();
    return true;
  } catch {
    return false;
  }
}

export async function queueDelete(clientRef: string): Promise<void> {
  try {
    await run("queue", "readwrite", (s) => s.delete(clientRef));
  } finally {
    notify();
  }
}
