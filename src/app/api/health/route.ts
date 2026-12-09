import { NextResponse } from "next/server";

export async function GET() {
  const checks = {
    TURSO_DATABASE_URL: !!process.env.TURSO_DATABASE_URL,
    TURSO_AUTH_TOKEN:   !!process.env.TURSO_AUTH_TOKEN,
    NEXTAUTH_SECRET:    !!process.env.NEXTAUTH_SECRET,
    NEXTAUTH_URL:       !!process.env.NEXTAUTH_URL,
    // Presence only. SSO sign-in fails closed until this is at least 32 chars
    // and different from NEXTAUTH_SECRET. Password login does not require it.
    SSO_SHARED_SECRET:
      (process.env.SSO_SHARED_SECRET?.trim().length ?? 0) >= 32 &&
      process.env.SSO_SHARED_SECRET?.trim() !== process.env.NEXTAUTH_SECRET?.trim(),
  };

  const dbOk = await (async () => {
    try {
      const { createClient } = await import("@libsql/client");
      const client = createClient({
        url:       process.env.TURSO_DATABASE_URL!,
        authToken: process.env.TURSO_AUTH_TOKEN,
      });
      await client.execute("SELECT 1");
      return true;
    } catch (e: any) {
      // Never echo driver errors (may contain hostnames) on a public endpoint.
      console.error("[health] database check failed", e?.message);
      return false;
    }
  })();

  const allOk = checks.TURSO_DATABASE_URL && checks.TURSO_AUTH_TOKEN &&
                checks.NEXTAUTH_SECRET && dbOk === true;

  return NextResponse.json({ ok: allOk, checks, db: dbOk === true }, {
    status: allOk ? 200 : 500,
  });
}
