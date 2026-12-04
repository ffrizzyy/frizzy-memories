import { describe, expect, it } from "vitest";
import { mediaUrl } from "@/lib/storage/url";

const CONFIG = {
  STORAGE_ENDPOINT: "https://example.storage.c-9.us-east-2.aws.neon.tech",
  STORAGE_BUCKET: "bucket",
  STORAGE_KEY: "key",
  STORAGE_SECRET: "secret",
};

describe("mediaUrl", () => {
  it("passes committed public paths through untouched", () => {
    expect(mediaUrl("/seed/beach-1.jpg", CONFIG)).toBe("/seed/beach-1.jpg");
    expect(mediaUrl("/seed/beach-1.jpg", {})).toBe("/seed/beach-1.jpg");
  });

  it("builds an encoded storage URL when configured", () => {
    expect(mediaUrl("photos/a b.jpg", CONFIG)).toBe(
      "https://example.storage.c-9.us-east-2.aws.neon.tech/bucket/photos/a%20b.jpg",
    );
  });

  it("returns null for an empty key or missing configuration", () => {
    expect(mediaUrl(null, CONFIG)).toBeNull();
    expect(mediaUrl("", CONFIG)).toBeNull();
    expect(mediaUrl("photos/a.jpg", {})).toBeNull();
  });
});
