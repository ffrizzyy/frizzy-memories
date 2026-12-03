import { connection, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  await connection();
  try {
    await sql`select 1`;
    return NextResponse.json({ status: "ok", db: true });
  } catch (error) {
    console.error("health check: database ping failed", error);
    return NextResponse.json({ status: "degraded", db: false }, { status: 503 });
  }
}
