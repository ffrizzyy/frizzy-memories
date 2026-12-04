import { describe, expect, it } from "vitest";
import { FakeStorageAdapter } from "@/lib/storage/fake";
import { findOrphanKeys, listOrphanKeys } from "@/lib/storage/orphans";

describe("findOrphanKeys", () => {
  it("returns keys that have no database row", () => {
    expect(
      findOrphanKeys(
        ["images/a/1.jpg", "thumbs/a/1.jpg", "audio/a/2.m4a"],
        ["images/a/1.jpg"],
      ),
    ).toEqual(["audio/a/2.m4a", "thumbs/a/1.jpg"]);
  });

  it("deduplicates storage listings and tolerates empty input", () => {
    expect(findOrphanKeys(["x", "x"], [])).toEqual(["x"]);
    expect(findOrphanKeys([], ["a"])).toEqual([]);
  });
});

describe("listOrphanKeys", () => {
  it("differs the bucket listing against known keys", async () => {
    const storage = new FakeStorageAdapter();
    storage.recordUpload("images/m/1.jpg", 10, "image/jpeg");
    storage.recordUpload("thumbs/m/1.jpg", 2, "image/jpeg");
    storage.recordUpload("images/m/orphan.jpg", 10, "image/jpeg");

    expect(await listOrphanKeys(storage, ["images/m/1.jpg"])).toEqual([
      "images/m/orphan.jpg",
      "thumbs/m/1.jpg",
    ]);
  });
});
