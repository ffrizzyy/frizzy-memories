import { describe, expect, it } from "vitest";
import { tagFormResult } from "@/lib/tags/form";

function form(entries: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

describe("tagFormResult", () => {
  it("derives the slug from the English label", () => {
    const result = tagFormResult(form({ labelEn: "Childhood" }));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.input.slug).toBe("childhood");
      expect(result.input.labelEn).toBe("Childhood");
      expect(result.input.labelId).toBeNull();
      expect(result.id).toBeNull();
    }
  });

  it("falls back to the Indonesian label for the slug", () => {
    const result = tagFormResult(form({ labelId: "Masa Kecil" }));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.input.slug).toBe("masa-kecil");
  });

  it("keeps an explicit slug and trims labels", () => {
    const result = tagFormResult(
      form({ labelEn: " Trips ", slug: "travel", labelId: "Perjalanan" }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.input.slug).toBe("travel");
      expect(result.input.labelEn).toBe("Trips");
      expect(result.input.labelId).toBe("Perjalanan");
    }
  });

  it("requires a label in at least one language", () => {
    const result = tagFormResult(form({ slug: "childhood" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.labelEn).toBeDefined();
  });

  it("reports a slug problem for non-Latin-only labels", () => {
    const result = tagFormResult(form({ labelId: "インドネシア" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.slug?.[0]).toContain("slug is required");
    }
  });

  it("passes the id through for updates", () => {
    const id = "00000000-0000-4000-8000-000000000000";
    const result = tagFormResult(form({ id, labelEn: "Childhood" }));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.id).toBe(id);
  });
});
