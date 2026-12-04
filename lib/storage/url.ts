import { neonStorageFromEnv } from "./neon";

// Storage keys are bucket paths in production. Seed fixtures point at committed
// files under /public via a leading slash, which this helper passes through.
export function mediaUrl(
  key: string | null | undefined,
  source: Record<string, string | undefined> = process.env,
): string | null {
  if (!key) return null;
  if (key.startsWith("/")) return key;
  try {
    return neonStorageFromEnv(source).publicUrl(key);
  } catch {
    return null;
  }
}
