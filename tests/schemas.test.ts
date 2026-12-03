import { describe, expect, it } from "vitest";
import {
  checkDatePrecision,
  checkMemoryMedia,
  guestbookInputSchema,
  memoryInputSchema,
  newShareId,
  personInputSchema,
  SHARE_ID_REGEX,
  slugSchema,
} from "@/lib/db/schemas";

describe("slug validation", () => {
  it("accepts lowercase slugs with single hyphens", () => {
    expect(slugSchema.safeParse("grandma-eka").success).toBe(true);
    expect(slugSchema.safeParse("a").success).toBe(true);
  });

  it("rejects uppercase, spaces and edge hyphens", () => {
    expect(slugSchema.safeParse("Grandma").success).toBe(false);
    expect(slugSchema.safeParse("grand ma").success).toBe(false);
    expect(slugSchema.safeParse("-eka").success).toBe(false);
    expect(slugSchema.safeParse("eka-").success).toBe(false);
    expect(slugSchema.safeParse("eka--s").success).toBe(false);
  });
});

describe("share id", () => {
  it("generates 12 characters from the safe alphabet", () => {
    for (let i = 0; i < 50; i += 1) {
      const id = newShareId();
      expect(id).toMatch(SHARE_ID_REGEX);
      expect(id).toHaveLength(12);
    }
  });

  it("rejects wrong shapes", () => {
    expect(SHARE_ID_REGEX.test("short")).toBe(false);
    expect(SHARE_ID_REGEX.test("000000000000")).toBe(false);
    expect(SHARE_ID_REGEX.test("OOOOOOOOOOOO")).toBe(false);
    expect(SHARE_ID_REGEX.test("llllllllllll")).toBe(false);
  });
});

describe("date precision", () => {
  it("month precision needs the first of the month", () => {
    expect(checkDatePrecision("2024-02-01", "month")).toBeNull();
    expect(checkDatePrecision("2024-02-15", "month")).not.toBeNull();
  });

  it("year precision needs the first of January", () => {
    expect(checkDatePrecision("2024-01-01", "year")).toBeNull();
    expect(checkDatePrecision("2024-02-01", "year")).not.toBeNull();
  });

  it("day precision accepts any date", () => {
    expect(checkDatePrecision("2024-02-15", "day")).toBeNull();
  });
});

describe("memory media rules", () => {
  it("video needs exactly one youtube row", () => {
    expect(checkMemoryMedia("video", [{ kind: "youtube" }])).toBeNull();
    expect(checkMemoryMedia("video", [])).not.toBeNull();
    expect(
      checkMemoryMedia("video", [{ kind: "youtube" }, { kind: "youtube" }]),
    ).not.toBeNull();
  });

  it("voice needs exactly one audio row", () => {
    expect(checkMemoryMedia("voice", [{ kind: "audio" }])).toBeNull();
    expect(checkMemoryMedia("voice", [])).not.toBeNull();
  });

  it("photo needs at least one image row", () => {
    expect(checkMemoryMedia("photo", [{ kind: "image" }])).toBeNull();
    expect(checkMemoryMedia("photo", [])).not.toBeNull();
  });

  it("story has no media", () => {
    expect(checkMemoryMedia("story", [])).toBeNull();
    expect(checkMemoryMedia("story", [{ kind: "image" }])).not.toBeNull();
  });
});

describe("memory input", () => {
  const base = {
    type: "photo" as const,
    titleEn: "Beach day",
    occurredOn: "2024-02-15",
    media: [
      {
        kind: "image" as const,
        storageKey: "memories/beach.jpg",
        altEn: "Waves on the sand",
      },
    ],
  };

  it("accepts a complete photo memory", () => {
    expect(memoryInputSchema.safeParse(base).success).toBe(true);
  });

  it("rejects a memory with no title in either language", () => {
    const result = memoryInputSchema.safeParse({
      ...base,
      titleEn: null,
      titleId: "",
    });
    expect(result.success).toBe(false);
  });

  it("rejects month precision with a stored day", () => {
    const result = memoryInputSchema.safeParse({
      ...base,
      datePrecision: "month",
      occurredOn: "2024-02-15",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an image without alt text", () => {
    const result = memoryInputSchema.safeParse({
      ...base,
      media: [...base.media, { kind: "image", storageKey: "x.jpg" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a youtube row without an id", () => {
    const result = memoryInputSchema.safeParse({
      type: "video",
      titleId: "Video pantai",
      occurredOn: "2024-02-15",
      media: [{ kind: "youtube" }],
    });
    expect(result.success).toBe(false);
  });
});

describe("person input", () => {
  it("accepts a relation in either language", () => {
    expect(
      personInputSchema.safeParse({
        slug: "eka",
        name: "Eka",
        relationId: "Nenek",
      }).success,
    ).toBe(true);
  });

  it("rejects a person with no relation", () => {
    expect(
      personInputSchema.safeParse({ slug: "eka", name: "Eka" }).success,
    ).toBe(false);
  });
});

describe("guestbook input", () => {
  it("caps name at 60 and message at 500 characters", () => {
    expect(
      guestbookInputSchema.safeParse({
        name: "a".repeat(60),
        message: "b".repeat(500),
        ipHash: "h",
      }).success,
    ).toBe(true);
    expect(
      guestbookInputSchema.safeParse({
        name: "a".repeat(61),
        message: "b",
        ipHash: "h",
      }).success,
    ).toBe(false);
    expect(
      guestbookInputSchema.safeParse({
        name: "a",
        message: "b".repeat(501),
        ipHash: "h",
      }).success,
    ).toBe(false);
  });
});
