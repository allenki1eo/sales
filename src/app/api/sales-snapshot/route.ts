import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import db from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Everything the "New request" form needs, in one call: customers, products and
 * per-customer price overrides. The form stores a copy on the device so a sales
 * officer can still capture an order with no signal. Never cached by the
 * service worker (see src/app/sw.ts).
 */
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const [customers, products, prices] = await Promise.all([
      db.execute(
        "SELECT id, name, location, phone, is_export, charges_efd, efd_profit_per_carton FROM customers ORDER BY name ASC"
      ),
      db.execute("SELECT id, name, default_price, carton_weight FROM products ORDER BY name ASC"),
      db.execute("SELECT customer_id, product_id, price FROM customer_prices"),
    ]);

    return NextResponse.json(
      {
        customers: customers.rows,
        products: products.rows,
        prices: prices.rows,
        generated_at: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[API /sales-snapshot GET]", err);
    return NextResponse.json({ error: "Could not load form data" }, { status: 500 });
  }
}
