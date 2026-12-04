import { describe, expect, it } from "vitest";
import type { StorageAdapter } from "@/lib/storage/adapter";
import { FakeStorageAdapter } from "@/lib/storage/fake";

const MEMORY_ID = "6f1c2b54-9f0e-4d2a-8b6c-1a2b3c4d5e6f";
const KEY = `images/${MEMORY_ID}/a.jpg`;

describe("storage adapter contract", () => {
  const storage: StorageAdapter = new FakeStorageAdapter();

  it("signs an upload url that carries the key, type and cap", async () => {
    const url = await storage.putSignedUrl(KEY, "image/jpeg", 1_500_000);
    expect(url).toContain(KEY);
    expect(url).toContain("content-type=image%2Fjpeg");
    expect(url).toContain("max-bytes=1500000");
  });

  it("refuses a signed url without a positive size cap", async () => {
    await expect(storage.putSignedUrl(KEY, "image/jpeg", 0)).rejects.toThrow();
    await expect(storage.putSignedUrl(KEY, "image/jpeg", -1)).rejects.toThrow();
  });

  it("exposes a stable public url", () => {
    expect(storage.publicUrl(KEY)).toBe(`https://fake-storage.test/${KEY}`);
    expect(storage.publicUrl(KEY)).toBe(storage.publicUrl(KEY));
  });
});

describe("FakeStorageAdapter usage tracking", () => {
  it("sums bytes and counts objects", async () => {
    const storage = new FakeStorageAdapter();
    storage.recordUpload(KEY, 400_000, "image/jpeg");
    storage.recordUpload(`thumbs/${MEMORY_ID}/a.jpg`, 60_000, "image/jpeg");

    expect(await storage.usage()).toEqual({ bytes: 460_000, objects: 2 });
  });

  it("removes bytes when an object is deleted", async () => {
    const storage = new FakeStorageAdapter();
    storage.recordUpload(KEY, 400_000, "image/jpeg");
    storage.recordUpload(`thumbs/${MEMORY_ID}/a.jpg`, 60_000, "image/jpeg");

    await storage.delete(KEY);
    expect(await storage.usage()).toEqual({ bytes: 60_000, objects: 1 });

    await storage.delete("missing/key.jpg");
    expect(await storage.usage()).toEqual({ bytes: 60_000, objects: 1 });
  });

  it("lists keys, optionally by prefix", async () => {
    const storage = new FakeStorageAdapter();
    storage.recordUpload(KEY, 400_000, "image/jpeg");
    storage.recordUpload(`thumbs/${MEMORY_ID}/a.jpg`, 60_000, "image/jpeg");

    expect(await storage.list()).toEqual([
      `images/${MEMORY_ID}/a.jpg`,
      `thumbs/${MEMORY_ID}/a.jpg`,
    ]);
    expect(await storage.list("thumbs/")).toEqual([
      `thumbs/${MEMORY_ID}/a.jpg`,
    ]);
  });
});
