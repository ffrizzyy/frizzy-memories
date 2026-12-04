import { STORAGE_BLOCK_BYTES, STORAGE_BUDGET_BYTES } from "@/lib/media/limits";
import type { StorageUsage } from "./adapter";

export type StorageSummary = {
  usedBytes: number;
  objects: number;
  budgetBytes: number;
  blockBytes: number;
  usedPercent: number;
  remainingToBlock: number;
  blocked: boolean;
};

export function summarizeStorage(usage: StorageUsage): StorageSummary {
  const usedBytes = Math.max(0, usage.bytes);
  return {
    usedBytes,
    objects: Math.max(0, usage.objects),
    budgetBytes: STORAGE_BUDGET_BYTES,
    blockBytes: STORAGE_BLOCK_BYTES,
    usedPercent: Math.min(100, (usedBytes / STORAGE_BUDGET_BYTES) * 100),
    remainingToBlock: Math.max(0, STORAGE_BLOCK_BYTES - usedBytes),
    blocked: usedBytes >= STORAGE_BLOCK_BYTES,
  };
}

export function formatStorageSize(bytes: number): string {
  const safe = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  if (safe >= 1_000_000_000) return `${(safe / 1_000_000_000).toFixed(2)} GB`;
  if (safe >= 1_000_000) {
    const mb = safe / 1_000_000;
    return `${mb >= 10 ? Math.round(mb) : mb.toFixed(1)} MB`;
  }
  if (safe >= 1_000) return `${Math.round(safe / 1_000)} kB`;
  return `${Math.round(safe)} B`;
}
