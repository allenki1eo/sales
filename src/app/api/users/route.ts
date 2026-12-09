import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import db from "@/lib/db";
import bcrypt from "bcryptjs";
import { cleanText, USER_ROLES } from "@/lib/validation";

export async function GET(_req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const result = await db.execute(
    "SELECT id, username, full_name, role, created_at FROM users ORDER BY full_name ASC"
  );
  return NextResponse.json(result.rows);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const username = cleanText(body?.username, 60);
  const full_name = cleanText(body?.full_name, 100);
  const password = typeof body?.password === "string" ? body.password : "";
  const role = body?.role;

  if (!username || !full_name || !password || !role) {
    return NextResponse.json({ error: "All fields are required" }, { status: 400 });
  }
  if (!(USER_ROLES as readonly string[]).includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }
  if (password.length < 8 || password.length > 72) {
    return NextResponse.json({ error: "Password must be 8 to 72 characters" }, { status: 400 });
  }

  const existing = await db.execute({ sql: "SELECT id FROM users WHERE username = ?", args: [username] });
  if (existing.rows.length) {
    return NextResponse.json({ error: "Username already taken" }, { status: 409 });
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const result = await db.execute({
    sql: "INSERT INTO users (username, full_name, password, role) VALUES (?, ?, ?, ?)",
    args: [username, full_name, hashedPassword, role],
  });

  return NextResponse.json({ id: Number(result.lastInsertRowid) }, { status: 201 });
}
