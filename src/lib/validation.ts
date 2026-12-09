/**
 * Small server-side input helpers shared by the API routes.
 * No dependencies so they can be unit tested with `node --test`.
 */

export const MAX_PAGE_SIZE = 100;
export const MAX_ITEMS_PER_REQUEST = 100;
export const MAX_QUANTITY = 1_000_000;
export const MAX_UNIT_PRICE = 1_000_000_000; // TZS
export const MAX_PAYMENT_AMOUNT = 100_000_000_000; // TZS

export const REQUEST_STATUSES = ["pending", "approved", "dispatched", "rejected"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const USER_ROLES = ["admin", "accountant", "sales_officer"] as const;

/** Page/limit from a query string. Never NaN, never negative, limit is capped. */
export function parsePagination(
  searchParams: URLSearchParams,
  defaultLimit = 10
): { page: number; limit: number; offset: number } {
  const rawPage = parseInt(searchParams.get("page") || "1", 10);
  const rawLimit = parseInt(searchParams.get("limit") || String(defaultLimit), 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.min(rawPage, 1_000_000) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, MAX_PAGE_SIZE) : defaultLimit;
  return { page, limit, offset: (page - 1) * limit };
}

/** Trimmed string capped at `max` characters; "" for non-strings. */
export function cleanText(value: unknown, max = 200): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

/** Round to 2 decimal places to keep float noise out of stored money. */
export function roundMoney(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export interface CleanItem {
  product_id: number;
  quantity: number;
  unit_price: number;
  total_price: number;
}

/**
 * Validate request line items from untrusted JSON. The line total is always
 * computed here, never taken from the client.
 */
export function parseLineItems(
  raw: unknown
): { ok: true; items: CleanItem[] } | { ok: false; error: string } {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { ok: false, error: "At least one product line is required" };
  }
  if (raw.length > MAX_ITEMS_PER_REQUEST) {
    return { ok: false, error: `A request can have at most ${MAX_ITEMS_PER_REQUEST} lines` };
  }
  const items: CleanItem[] = [];
  for (const line of raw) {
    const r = (line ?? {}) as Record<string, unknown>;
    const productId = Number(r.product_id);
    const quantity = Number(r.quantity);
    const unitPrice = Number(r.unit_price);
    if (!Number.isInteger(productId) || productId <= 0) {
      return { ok: false, error: "Each line needs a valid product" };
    }
    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > MAX_QUANTITY) {
      return { ok: false, error: "Quantity must be a whole number greater than zero" };
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0 || unitPrice > MAX_UNIT_PRICE) {
      return { ok: false, error: "Unit price must be zero or more" };
    }
    items.push({
      product_id: productId,
      quantity,
      unit_price: unitPrice,
      total_price: roundMoney(quantity * unitPrice),
    });
  }
  return { ok: true, items };
}

/** Non-negative finite number or null. */
export function parseNonNegative(value: unknown, max = MAX_UNIT_PRICE): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= max ? n : null;
}

/** Roles allowed to move a request through the approval workflow. */
export function canManageStatus(role: string | undefined): boolean {
  return role === "admin" || role === "accountant";
}

/** Roles allowed to change prices, products and per-customer pricing. */
export function canManagePricing(role: string | undefined): boolean {
  return role === "admin" || role === "accountant";
}
