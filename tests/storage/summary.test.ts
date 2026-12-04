import { describe, expect, it } from "vitest";
import { STORAGE_BLOCK_BYTES, STORAGE_BUDGET_BYTES } from "@/lib/media/limits";
import { FakeStorageAdapter } from "@/lib/storage/fake";
import { formatStorageSize, summarizeStorage } from "@/lib/storage/summary";

describe("summarizeStorage", () => {
  it("reports usage from the fake adapter", async () => {
    const storage = new FakeStorageAdapter();
    storage.recordUpload("images/1.jpg", 1_000_000_000, "image/jpeg");
    storage.recordUpload("thumbs/1.jpg", 20_000, "image/jpeg");

    const summary = summarizeStorage(await storage.usage());

    expect(summary.usedBytes).toBe(1_000_020_000);
    expect(summary.objects).toBe(2);
    expect(summary.usedPercent).toBeCloseTo(20.0004);
    expect(summary.blocked).toBe(false);
    expect(summary.remainingToBlock).toBe(STORAGE_BLOCK_BYTES - 1_000_020_000);
  });

  it("blocks uploads at exactly the 4.5 GB threshold", async () => {
    const storage = new FakeStorageAdapter();
    storage.recordUpload("big.bin", STORAGE_BLOCK_BYTES, "application/octet-stream");

    const summary = summarizeStorage(await storage.usage());

    expect(summary.blocked).toBe(true);
    expect(summary.remainingToBlock).toBe(0);
  });

  it("clamps the bar at the 5 GB budget", () => {
    const summary = summarizeStorage({
      bytes: STORAGE_BUDGET_BYTES * 2,
      objects: 1,
    });
    expect(summary.usedPercent).toBe(100);
    expect(summary.blocked).toBe(true);
  });
});

describe("formatStorageSize", () => {
  it("formats each unit", () => {
    expect(formatStorageSize(0)).toBe("0 B");
    expect(formatStorageSize(950)).toBe("950 B");
    expect(formatStorageSize(1_500)).toBe("2 kB");
    expect(formatStorageSize(1_250_000)).toBe("1.3 MB");
    expect(formatStorageSize(12_600_000)).toBe("13 MB");
    expect(formatStorageSize(1_234_000_000)).toBe("1.23 GB");
  });
});
