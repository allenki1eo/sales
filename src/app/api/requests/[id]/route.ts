import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import db from "@/lib/db";
import { canManageStatus, cleanText, parseLineItems, REQUEST_STATUSES } from "@/lib/validation";
import { sendOrderEvent, sendKpiUpdate } from "@/lib/ims-webhook";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const [reqResult, itemsResult, sigsResult] = await Promise.all([
      db.execute({
        sql: `SELECT r.id, r.user_id, r.customer_id, r.status,
                     r.truck_no AS truck_number, r.driver_name, r.route,
                     r.request_date, r.vat_percent AS vat_percentage, r.created_at,
                     c.name as customer_name, c.location as customer_location,
                     c.is_export, c.charges_efd, c.efd_profit_per_carton,
                     u.full_name as user_name
              FROM requests r
              JOIN customers c ON r.customer_id = c.id
              JOIN users u ON r.user_id = u.id
              WHERE r.id = ?`,
        args: [params.id],
      }),
      db.execute({
        sql: `SELECT ri.*, p.name as product_name, p.carton_weight
              FROM request_items ri
              JOIN products p ON ri.product_id = p.id
              WHERE ri.request_id = ?`,
        args: [params.id],
      }),
      db.execute({
        sql: `SELECT rs.id, rs.request_id, rs.signer_id AS user_id, rs.signature_type, rs.signed_at,
                     u.full_name as user_name
              FROM request_signatures rs
              JOIN users u ON rs.signer_id = u.id
              WHERE rs.request_id = ?
              ORDER BY rs.signed_at ASC`,
        args: [params.id],
      }),
    ]);

    if (!reqResult.rows.length) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({
      ...reqResult.rows[0],
      items:      itemsResult.rows,
      signatures: sigsResult.rows,
    });
  } catch (err: any) {
    console.error("[API /requests/:id GET]", err);
    return NextResponse.json({ error: err.message || "Database error" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const requestId = parseInt(params.id, 10);
  if (!Number.isInteger(requestId) || requestId <= 0) {
    return NextResponse.json({ error: "Invalid request id" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const { truck_number, driver_name, route, status, items } = body;

  const existing = await db.execute({ sql: "SELECT status FROM requests WHERE id = ?", args: [requestId] });
  if (!existing.rows.length) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const currentStatus = String(existing.rows[0].status);

  // Approval workflow: only admins/accountants may change status, and
  // sales officers may only edit requests that are still pending.
  const privileged = canManageStatus(session.user.role);
  if (status !== undefined) {
    if (!(REQUEST_STATUSES as readonly string[]).includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    if (status !== currentStatus && !privileged) {
      return NextResponse.json({ error: "Only admins and accountants can change a request's status" }, { status: 403 });
    }
  }
  if (!privileged && currentStatus !== "pending") {
    return NextResponse.json({ error: "Only pending requests can be edited" }, { status: 403 });
  }

  const setClauses: string[] = [];
  const vals: (string | number | null)[] = [];

  if (truck_number !== undefined) { setClauses.push("truck_no = ?");     vals.push(cleanText(truck_number, 50) || null); }
  if (driver_name  !== undefined) {
    const v = cleanText(driver_name, 100);
    if (!v) return NextResponse.json({ error: "Driver name cannot be empty" }, { status: 400 });
    setClauses.push("driver_name = ?"); vals.push(v);
  }
  if (route !== undefined) {
    const v = cleanText(route, 150);
    if (!v) return NextResponse.json({ error: "Route cannot be empty" }, { status: 400 });
    setClauses.push("route = ?"); vals.push(v);
  }
  if (status !== undefined) { setClauses.push("status = ?"); vals.push(status); }

  let cleanItems: ReturnType<typeof parseLineItems> | null = null;
  if (items !== undefined) {
    cleanItems = parseLineItems(items);
    if (!cleanItems.ok) return NextResponse.json({ error: cleanItems.error }, { status: 400 });
  }

  try {
    const stmts: { sql: string; args: (string | number | null)[] }[] = [];

    if (setClauses.length > 0) {
      stmts.push({ sql: `UPDATE requests SET ${setClauses.join(", ")} WHERE id = ?`, args: [...vals, requestId] });
    }

    if (cleanItems && cleanItems.ok) {
      stmts.push({ sql: "DELETE FROM request_items WHERE request_id = ?", args: [requestId] });
      for (const item of cleanItems.items) {
        stmts.push({
          sql: `INSERT INTO request_items (request_id, product_id, quantity, unit_price, total_price)
                VALUES (?, ?, ?, ?, ?)`,
          args: [requestId, item.product_id, item.quantity, item.unit_price, item.total_price],
        });
      }
    }

    if (stmts.length) await db.batch(stmts, "write");
  } catch (err) {
    console.error("[API /requests/:id PUT]", err);
    return NextResponse.json({ error: "Could not update the request" }, { status: 500 });
  }

  const month = new Date().toISOString().slice(0, 7);
  if (status === "rejected") {
    void sendOrderEvent("order.cancelled", params.id);
  } else {
    void sendOrderEvent("order.updated", params.id);
  }
  void sendKpiUpdate(month);

  return NextResponse.json({ success: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await db.batch([
    { sql: "DELETE FROM request_signatures WHERE request_id = ?", args: [params.id] },
    { sql: "DELETE FROM request_items WHERE request_id = ?",      args: [params.id] },
    { sql: "DELETE FROM requests WHERE id = ?",                   args: [params.id] },
  ], "write");

  return NextResponse.json({ success: true });
}
