import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import db from "@/lib/db";
import { sendImsEvent } from "@/lib/ims-webhook";
import { ensureFinanceTables } from "@/lib/finance-schema";
import { cleanText, isIsoDate, parseNonNegative } from "@/lib/validation";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await ensureFinanceTables();
    const result = await db.execute({ sql: "SELECT * FROM customers WHERE id = ?", args: [params.id] });
    if (!result.rows.length) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json(result.rows[0]);
  } catch (err: any) {
    console.error("[API /customers/:id GET]", err);
    return NextResponse.json({ error: err.message || "Database error" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const { opening_balance, opening_balance_date } = body ?? {};
  const name = cleanText(body?.name, 150);
  const location = cleanText(body?.location, 150);
  const phone = cleanText(body?.phone, 40);
  const efd = parseNonNegative(body?.efd_profit_per_carton ?? 0, 10_000_000);

  if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });
  if (efd === null) {
    return NextResponse.json({ error: "EFD amount per carton must be zero or more" }, { status: 400 });
  }

  const updated = await db.execute({
    sql: `UPDATE customers SET name=?, location=?, phone=?, is_export=?, charges_efd=?, efd_profit_per_carton=?
          WHERE id = ?`,
    args: [name, location, phone, body?.is_export ? 1 : 0, body?.charges_efd ? 1 : 0, efd, params.id],
  });
  if (!updated.rowsAffected) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Opening balance (pre-system debt) is money — only admins/accountants may set it
  if (opening_balance !== undefined && ["admin", "accountant"].includes(session.user.role)) {
    await ensureFinanceTables();
    const date = isIsoDate(opening_balance_date)
      ? opening_balance_date
      : new Date().toISOString().slice(0, 10);
    await db.execute({
      sql: "UPDATE customers SET opening_balance = ?, opening_balance_date = ? WHERE id = ?",
      args: [Math.max(Number(opening_balance) || 0, 0), date, params.id],
    });
  }

  void sendImsEvent("customer.updated", {
    id: String(params.id),
    code: `CUST-${String(params.id).padStart(3, "0")}`,
    name,
    email: null,
    phone: phone || null,
    address: location || null,
    contactPerson: null,
    creditLimit: 0,
    currency: "TZS",
    status: "ACTIVE",
    notes: null,
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await db.execute({ sql: "DELETE FROM customers WHERE id = ?", args: [params.id] });
  } catch (err) {
    console.error("[API /customers/:id DELETE]", err);
    return NextResponse.json({ error: "This customer has requests or payments and cannot be deleted" }, { status: 409 });
  }
  return NextResponse.json({ success: true });
}
