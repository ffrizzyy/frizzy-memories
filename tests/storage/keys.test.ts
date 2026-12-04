import { describe, expect, it } from "vitest";
import { audioKey, imageKey, isMediaKey, thumbKey } from "@/lib/storage/keys";

const MEMORY_ID = "6f1c2b54-9f0e-4d2a-8b6c-1a2b3c4d5e6f";
const FILE_ID = "1a2b3c4d-5e6f-4a7b-9c8d-0e1f2a3b4c5d";

describe("storage keys", () => {
  it("builds image and thumbnail keys", () => {
    expect(imageKey(MEMORY_ID, FILE_ID)).toBe(`images/${MEMORY_ID}/${FILE_ID}.jpg`);
    expect(thumbKey(MEMORY_ID, FILE_ID)).toBe(`thumbs/${MEMORY_ID}/${FILE_ID}.jpg`);
  });

  it("builds audio keys with the extension", () => {
    expect(audioKey(MEMORY_ID, FILE_ID, "m4a")).toBe(
      `audio/${MEMORY_ID}/${FILE_ID}.m4a`,
    );
    expect(audioKey(MEMORY_ID, FILE_ID, "webm")).toBe(
      `audio/${MEMORY_ID}/${FILE_ID}.webm`,
    );
  });

  it("rejects non-uuid ids", () => {
    expect(() => imageKey("../../etc", FILE_ID)).toThrow(/memoryId/);
    expect(() => imageKey(MEMORY_ID, "not-a-uuid")).toThrow(/fileId/);
    expect(() => thumbKey("x", FILE_ID)).toThrow(/memoryId/);
    expect(() => audioKey(MEMORY_ID, FILE_ID, "../evil" as never)).toThrow(
      /invalid audio extension/,
    );
  });

  it("accepts only keys this app writes", () => {
    expect(isMediaKey(imageKey(MEMORY_ID, FILE_ID))).toBe(true);
    expect(isMediaKey(thumbKey(MEMORY_ID, FILE_ID))).toBe(true);
    expect(isMediaKey(audioKey(MEMORY_ID, FILE_ID, "mp3"))).toBe(true);
    expect(isMediaKey("images/../secret.jpg")).toBe(false);
    expect(isMediaKey(`images/${MEMORY_ID}/${FILE_ID}.png`)).toBe(false);
    expect(isMediaKey(`other/${MEMORY_ID}/${FILE_ID}.jpg`)).toBe(false);
    expect(isMediaKey("seed/beach-1.jpg")).toBe(false);
  });
});
