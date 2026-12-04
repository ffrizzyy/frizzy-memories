import { describe, expect, it } from "vitest";
import { personFormResult } from "@/lib/people/form";
import { slugify } from "@/lib/slug";

function form(entries: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

describe("slugify", () => {
  it("lowercases words into hyphenated slugs", () => {
    expect(slugify("Bude Sri")).toBe("bude-sri");
  });

  it("strips diacritics and punctuation", () => {
    expect(slugify("  José & María! ")).toBe("jose-maria");
  });

  it("collapses runs of separators and trims hyphens", () => {
    expect(slugify("--Grand   Pa --")).toBe("grand-pa");
  });

  it("returns an empty slug for non-Latin names", () => {
    expect(slugify("インドネシアの祖母")).toBe("");
  });
});

describe("personFormResult", () => {
  it("derives the slug from the name when empty", () => {
    const result = personFormResult(
      form({ name: "Bude Sri", relationId: "Bibi" }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.input.slug).toBe("bude-sri");
      expect(result.input.unlisted).toBe(false);
      expect(result.input.sort).toBe(0);
      expect(result.id).toBeNull();
    }
  });

  it("keeps an explicit slug and trims text", () => {
    const result = personFormResult(
      form({ name: " Sri ", slug: "sri", relationEn: " Aunt " }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.input.slug).toBe("sri");
      expect(result.input.name).toBe("Sri");
      expect(result.input.relationEn).toBe("Aunt");
      expect(result.input.relationId).toBeNull();
    }
  });

  it("requires a slug when the name has no Latin letters", () => {
    const result = personFormResult(
      form({ name: "祖母", relationEn: "Grandmother" }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.slug?.[0]).toContain("slug is required");
    }
  });

  it("requires the relation in at least one language", () => {
    const result = personFormResult(form({ name: "Bude Sri" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.relationEn).toBeDefined();
    }
  });

  it("rejects a non-integer sort", () => {
    const result = personFormResult(
      form({ name: "Bude Sri", relationEn: "Aunt", sort: "1.5" }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.sort).toBeDefined();
    }
  });

  it("reads the unlisted checkbox and passes the id through", () => {
    const id = "00000000-0000-4000-8000-000000000000";
    const result = personFormResult(
      form({
        id,
        name: "Bude Sri",
        slug: "bude-sri",
        relationEn: "Aunt",
        unlisted: "on",
        sort: "3",
      }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.id).toBe(id);
      expect(result.input.unlisted).toBe(true);
      expect(result.input.sort).toBe(3);
    }
  });

  it("keeps a chosen cover and clears it for an empty value", () => {
    const cover = "00000000-0000-4000-8000-000000000001";
    const chosen = personFormResult(
      form({ name: "Bude Sri", relationEn: "Aunt", coverMediaId: cover }),
    );
    expect(chosen.ok).toBe(true);
    if (chosen.ok) expect(chosen.input.coverMediaId).toBe(cover);

    const cleared = personFormResult(
      form({ name: "Bude Sri", relationEn: "Aunt", coverMediaId: "" }),
    );
    expect(cleared.ok).toBe(true);
    if (cleared.ok) expect(cleared.input.coverMediaId).toBeNull();
  });

  it("rejects a cover that is not a uuid", () => {
    const result = personFormResult(
      form({
        name: "Bude Sri",
        relationEn: "Aunt",
        coverMediaId: "not-a-media-id",
      }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.coverMediaId).toBeDefined();
    }
  });
});
