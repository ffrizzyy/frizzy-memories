import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export function hashIp(ip: string, salt: string): string {
  return createHash("sha256").update(`${ip}${salt}`).digest("hex");
}

export type FormToken = { ts: string; sig: string };

export const MIN_FILL_MS = 3_000;
export const MAX_TOKEN_AGE_MS = 24 * 60 * 60 * 1_000;

function sign(ts: string, secret: string): string {
  return createHmac("sha256", secret).update(ts).digest("base64url");
}

export function createFormToken(
  secret: string,
  nowMs = Date.now(),
): FormToken {
  const ts = String(nowMs);
  return { ts, sig: sign(ts, secret) };
}

export type FormTokenCheck =
  | "ok"
  | "too_fast"
  | "expired"
  | "invalid";

export function verifyFormToken(
  token: Partial<FormToken>,
  secret: string,
  nowMs: number,
): FormTokenCheck {
  const { ts = "", sig = "" } = token;
  if (!/^\d{10,16}$/.test(ts) || !Number.isSafeInteger(Number(ts))) {
    return "invalid";
  }

  const expected = Buffer.from(sign(ts, secret));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return "invalid";
  }

  const elapsed = nowMs - Number(ts);
  if (elapsed < MIN_FILL_MS) return "too_fast";
  if (elapsed > MAX_TOKEN_AGE_MS) return "expired";
  return "ok";
}
