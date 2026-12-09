import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import db from "@/lib/db";
import { parsePagination, cleanText, isIsoDate, parseLineItems } from "@/lib/validation";
import { sendOrderEvent, sendKpiUpdate } from "@/lib/ims-webhook";
import { ensureRequestRefTable, findRequestByClientRef, parseClientRef } from "@/lib/request-refs";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const { page, limit } = parsePagination(searchParams);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const from   = searchParams.get("from") || "";
    const to     = searchParams.get("to")   || "";
    const offset = (page - 1) * limit;

    let where = "WHERE 1=1";
    const args: (string | number)[] = [];

    if (search) {
      where += " AND (c.name LIKE ? OR r.truck_no LIKE ? OR r.route LIKE ?)";
      args.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status) {
      where += " AND r.status = ?";
      args.push(status);
    }
    if (from) {
      where += " AND date(r.created_at) >= ?";
      args.push(from);
    }
    if (to) {
      where += " AND date(r.created_at) <= ?";
      args.push(to);
    }

    const countResult = await db.execute({
      sql: `SELECT COUNT(*) as total FROM requests r JOIN customers c ON r.customer_id = c.id ${where}`,
      args,
    });

    const rows = await db.execute({
      sql: `SELECT r.id, r.status, r.truck_no AS truck_number, r.driver_name, r.route,
                   r.vat_percent AS vat_percentage, r.created_at,
                   c.name as customer_name, c.location as customer_location,
                   u.full_name as user_name
            FROM requests r
            JOIN customers c ON r.customer_id = c.id
            JOIN users u ON r.user_id = u.id
            ${where}
            ORDER BY r.created_at DESC
            LIMIT ? OFFSET ?`,
      args: [...args, limit, offset],
    });

    const total = Number(countResult.rows[0].total) || 0;

    return NextResponse.json({
      data: rows.rows,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err: any) {
    console.error("[API /requests GET]", err);
    return NextResponse.json({ error: err.message || "Database error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const customerId = Number(body.customer_id);
  const truckNumber = cleanText(body.truck_number, 50);
  const driverName = cleanText(body.driver_name, 100);
  const route = cleanText(body.route, 150);

  if (!Number.isInteger(customerId) || customerId <= 0 || !driverName || !route) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const parsed = parseLineItems(body.items);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const today = isIsoDate(body.request_date)
    ? body.request_date
    : new Date().toISOString().slice(0, 10);

  const userId = parseInt(session.user.id);
  const clientRef = parseClientRef(body.client_ref);

  try {
    if (clientRef) {
      await ensureRequestRefTable();
      const already = await findRequestByClientRef(clientRef, userId);
      if (already) return NextResponse.json({ id: already, duplicate: true }, { status: 200 });
    }

    const customer = await db.execute({ sql: "SELECT id FROM customers WHERE id = ?", args: [customerId] });
    if (!customer.rows.length) {
      return NextResponse.json({ error: "Customer not found" }, { status: 400 });
    }

    const productIds = Array.from(new Set(parsed.items.map((i) => i.product_id)));
    const found = await db.execute({
      sql: `SELECT id FROM products WHERE id IN (${productIds.map(() => "?").join(",")})`,
      args: productIds,
    });
    if (found.rows.length !== productIds.length) {
      return NextResponse.json({ error: "One or more products no longer exist" }, { status: 400 });
    }

    // One transaction: a failure part-way can no longer leave an empty request behind.
    const tx = await db.transaction("write");
    let requestId: number;
    try {
      const insertRequest = await tx.execute({
        sql: `INSERT INTO requests (customer_id, user_id, truck_no, driver_name, route, request_date, vat_percent, status)
              VALUES (?, ?, ?, ?, ?, ?, 18, 'pending')`,
        args: [customerId, userId, truckNumber || null, driverName, route, today],
      });
      requestId = Number(insertRequest.lastInsertRowid);
      if (clientRef) {
        await tx.execute({
          sql: "INSERT INTO request_client_refs (client_ref, request_id, user_id) VALUES (?, ?, ?)",
          args: [clientRef, requestId, userId],
        });
      }

      for (const item of parsed.items) {
        await tx.execute({
          sql: `INSERT INTO request_items (request_id, product_id, quantity, unit_price, total_price)
                VALUES (?, ?, ?, ?, ?)`,
          args: [requestId, item.product_id, item.quantity, item.unit_price, item.total_price],
        });
      }
      await tx.execute({
        sql: `INSERT INTO request_signatures (request_id, signer_id, signature_type)
              VALUES (?, ?, 'prepared_by')`,
        args: [requestId, session.user.id],
      });
      await tx.commit();
    } catch (err: any) {
      await tx.rollback().catch(() => {});
      // Two identical submissions raced: the other one won, return its request.
      if (clientRef && /UNIQUE|PRIMARY KEY/i.test(String(err?.message))) {
        const winner = await findRequestByClientRef(clientRef, userId);
        if (winner) return NextResponse.json({ id: winner, duplicate: true }, { status: 200 });
      }
      throw err;
    } finally {
      tx.close();
    }

    const month = new Date().toISOString().slice(0, 7);
    void sendOrderEvent("order.created", requestId);
    void sendKpiUpdate(month);

    return NextResponse.json({ id: requestId }, { status: 201 });
  } catch (err: any) {
    console.error("[API /requests POST]", err);
    return NextResponse.json({ error: "Could not create the request" }, { status: 500 });
  }
}
