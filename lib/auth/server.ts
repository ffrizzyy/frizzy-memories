import { createNeonAuth, type NeonAuth } from "@neon/auth/next/server";

let instance: NeonAuth | null = null;

// Lazy so builds, CI and unit tests without NEON_AUTH_* env still succeed;
// misconfiguration fails at the first auth request instead of at import time.
export function getAuth(): NeonAuth {
  if (instance) return instance;
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret) {
    throw new Error(
      "auth is not configured: set NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET",
    );
  }
  instance = createNeonAuth({ baseUrl, cookies: { secret } });
  return instance;
}
