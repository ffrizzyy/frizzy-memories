"use server";

import { listMediaStorageKeys } from "@/lib/db/media";
import { requireOwner, UnauthorizedError } from "@/lib/require-owner";
import { isMediaKey } from "@/lib/storage/keys";
import { neonStorageFromEnv } from "@/lib/storage/neon";
import { listOrphanKeys } from "@/lib/storage/orphans";

export type OrphanScanResult =
  | { ok: true; keys: string[] }
  | { ok: false; error: string };

export async function scanOrphans(): Promise<OrphanScanResult> {
  try {
    await requireOwner();
  } catch (cause) {
    if (cause instanceof UnauthorizedError) {
      return { ok: false, error: "Not authorized." };
    }
    throw cause;
  }

  try {
    const storage = neonStorageFromEnv();
    const known = await listMediaStorageKeys();
    return { ok: true, keys: await listOrphanKeys(storage, known) };
  } catch {
    return { ok: false, error: "Could not read the storage bucket." };
  }
}

export async function removeOrphanedObject(
  key: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireOwner();
  } catch (cause) {
    if (cause instanceof UnauthorizedError) {
      return { ok: false, error: "Not authorized." };
    }
    throw cause;
  }

  if (!isMediaKey(key)) {
    return { ok: false, error: "That key does not look like a media file." };
  }

  try {
    await neonStorageFromEnv().delete(key);
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not delete the file." };
  }
}
