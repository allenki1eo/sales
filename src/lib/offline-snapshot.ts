import { kvGet, kvSet } from "@/lib/offline-store";

export interface SnapshotCustomer {
  id: number;
  name: string;
  location: string | null;
  phone: string | null;
  is_export: number | boolean;
  charges_efd: number | boolean;
  efd_profit_per_carton: number;
}
export interface SnapshotProduct {
  id: number;
  name: string;
  default_price: number;
  carton_weight: number;
}
export interface SalesSnapshot {
  user_id: string;
  customers: SnapshotCustomer[];
  products: SnapshotProduct[];
  prices: { customer_id: number; product_id: number; price: number }[];
  generated_at: string;
}

const KEY = "sales-snapshot";

/**
 * Online: fetch fresh data and keep a copy on the device.
 * Offline (or server unreachable): fall back to the last copy for this user.
 */
export async function loadSnapshot(
  userId: string | undefined
): Promise<{ snapshot: SalesSnapshot; stale: boolean } | null> {
  if (typeof navigator === "undefined" || navigator.onLine) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch("/api/sales-snapshot", { signal: ctrl.signal }).finally(() => clearTimeout(timer));
      if (res.ok) {
        const data = await res.json();
        const snapshot: SalesSnapshot = { ...data, user_id: userId ?? "" };
        if (userId) await kvSet(KEY, snapshot);
        return { snapshot, stale: false };
      }
    } catch {
      /* fall through to the cached copy */
    }
  }
  const cached = await kvGet<SalesSnapshot>(KEY);
  if (cached && (!userId || cached.user_id === userId)) return { snapshot: cached, stale: true };
  return null;
}

/** Price for a product: the customer's own price if set, otherwise the default. */
export function priceFor(snapshot: SalesSnapshot, customerId: number, productId: number): number {
  const custom = snapshot.prices.find((p) => p.customer_id === customerId && p.product_id === productId);
  if (custom) return Number(custom.price);
  return Number(snapshot.products.find((p) => p.id === productId)?.default_price ?? 0);
}
