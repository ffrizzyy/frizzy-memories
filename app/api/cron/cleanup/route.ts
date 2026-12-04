import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { cleanupGuestbookPrivacy } from "@/lib/db/guestbook";
import { env } from "@/lib/env";

const RETENTION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1_000;

function isAuthorized(request: Request): boolean {
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  return (
    provided.length === expected.length && timingSafeEqual(provided, expected)
  );
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const cutoff = new Date(Date.now() - RETENTION_DAYS * DAY_MS);
    const result = await cleanupGuestbookPrivacy(cutoff);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("guestbook cleanup failed", error);
    return NextResponse.json({ error: "cleanup_failed" }, { status: 500 });
  }
}
