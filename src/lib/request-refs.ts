import db from "@/lib/db";

/**
 * Idempotency keys for request creation. The browser generates one id per
 * form; if the response is lost (flaky mobile network) and the same payload is
 * sent again, we return the original request instead of creating a duplicate.
 *
 * Created lazily (like src/lib/finance-schema.ts) so no manual migration is
 * needed. It is a new, additive table; existing tables are not altered.
 */
let ensured: Promise<void> | null = null;

export function ensureRequestRefTable(): Promise<void> {
  if (!ensured) {
    ensured = db
      .execute(
        `CREATE TABLE IF NOT EXISTS request_client_refs (
           client_ref TEXT PRIMARY KEY,
           request_id INTEGER NOT NULL,
           user_id    INTEGER NOT NULL,
           created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
         )`
      )
      .then(() => undefined)
      .catch((err) => {
        ensured = null;
        throw err;
      });
  }
  return ensured;
}

const CLIENT_REF_RE = /^[A-Za-z0-9_-]{8,64}$/;

/** Returns a safe client reference or null when absent/invalid. */
export function parseClientRef(value: unknown): string | null {
  return typeof value === "string" && CLIENT_REF_RE.test(value) ? value : null;
}

export async function findRequestByClientRef(clientRef: string, userId: number): Promise<number | null> {
  const r = await db.execute({
    sql: "SELECT request_id FROM request_client_refs WHERE client_ref = ? AND user_id = ?",
    args: [clientRef, userId],
  });
  return r.rows.length ? Number(r.rows[0].request_id) : null;
}
