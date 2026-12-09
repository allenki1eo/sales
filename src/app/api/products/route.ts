import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import db from "@/lib/db";
import { canManagePricing, cleanText, parseNonNegative } from "@/lib/validation";

export async function GET(_req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const result = await db.execute("SELECT * FROM products ORDER BY name ASC");
  return NextResponse.json(result.rows);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManagePricing(session.user.role)) {
    return NextResponse.json({ error: "Only admins and accountants can add products" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const name = cleanText(body?.name, 150);
  const price = parseNonNegative(body?.default_price);
  const weight = body?.carton_weight === undefined || body?.carton_weight === "" ? 0 : parseNonNegative(body.carton_weight, 1000);

  if (!name || price === null || weight === null) {
    return NextResponse.json({ error: "A name, a valid price and a valid carton weight are required" }, { status: 400 });
  }

  const result = await db.execute({
    sql: "INSERT INTO products (name, default_price, carton_weight) VALUES (?, ?, ?)",
    args: [name, price, weight],
  });

  return NextResponse.json({ id: Number(result.lastInsertRowid) }, { status: 201 });
}
