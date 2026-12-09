import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import db from "@/lib/db";
import { canManagePricing, cleanText, parseNonNegative } from "@/lib/validation";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManagePricing(session.user.role)) {
    return NextResponse.json({ error: "Only admins and accountants can edit products" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const name = cleanText(body?.name, 150);
  const price = parseNonNegative(body?.default_price);
  const weight = body?.carton_weight === undefined || body?.carton_weight === "" ? 0 : parseNonNegative(body.carton_weight, 1000);

  if (!name || price === null || weight === null) {
    return NextResponse.json({ error: "A name, a valid price and a valid carton weight are required" }, { status: 400 });
  }

  const result = await db.execute({
    sql: "UPDATE products SET name=?, default_price=?, carton_weight=? WHERE id=?",
    args: [name, price, weight, params.id],
  });
  if (!result.rowsAffected) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  return NextResponse.json({ success: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await db.execute({ sql: "DELETE FROM products WHERE id = ?", args: [params.id] });
  } catch (err) {
    console.error("[API /products/:id DELETE]", err);
    return NextResponse.json({ error: "This product is used by existing requests and cannot be deleted" }, { status: 409 });
  }
  return NextResponse.json({ success: true });
}
