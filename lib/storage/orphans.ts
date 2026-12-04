import type { StorageAdapter } from "./adapter";

export function findOrphanKeys(
  storageKeys: Iterable<string>,
  knownKeys: Iterable<string>,
): string[] {
  const known = new Set(knownKeys);
  const orphans = new Set<string>();
  for (const key of storageKeys) {
    if (!known.has(key)) orphans.add(key);
  }
  return [...orphans].sort();
}

export async function listOrphanKeys(
  storage: Pick<StorageAdapter, "list">,
  knownKeys: Iterable<string>,
): Promise<string[]> {
  return findOrphanKeys(await storage.list(), knownKeys);
}
