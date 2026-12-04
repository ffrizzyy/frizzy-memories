import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { memoryFormResult } from "@/lib/memories/form";

function memoryForm(fields: Record<string, string | string[]> = {}): FormData {
  const data = new FormData();
  data.set("memoryId", randomUUID());
  data.set("type", "story");
  data.set("occurredOn", "2021-06-12");
  data.set("datePrecision", "day");

  for (const [key, value] of Object.entries(fields)) {
    data.delete(key);
    if (Array.isArray(value)) {
      for (const item of value) data.append(key, item);
    } else {
      data.set(key, value);
    }
  }
  return data;
}

function parse(fields: Record<string, string | string[]> = {}) {
  return memoryFormResult(memoryForm(fields));
}

function expectOk(result: ReturnType<typeof memoryFormResult>) {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error("expected a valid form");
  return result;
}

describe("memoryFormResult", () => {
  it("builds a story memory with a title in one language", () => {
    const result = expectOk(parse({ titleEn: "The old house", published: "on" }));
    expect(result.input.type).toBe("story");
    expect(result.input.titleEn).toBe("The old house");
    expect(result.input.titleId).toBeNull();
    expect(result.input.media).toEqual([]);
    expect(result.input.published).toBe(true);
  });

  it("keeps the date when precision is a day", () => {
    const result = expectOk(parse({ titleEn: "Day" }));
    expect(result.input.occurredOn).toBe("2021-06-12");
    expect(result.input.datePrecision).toBe("day");
  });

  it("normalizes a month to the first of the month", () => {
    const result = expectOk(parse({ titleEn: "Month", datePrecision: "month" }));
    expect(result.input.occurredOn).toBe("2021-06-01");
    expect(result.input.datePrecision).toBe("month");
  });

  it("normalizes a year to January first", () => {
    const result = expectOk(parse({ titleEn: "Year", datePrecision: "year" }));
    expect(result.input.occurredOn).toBe("2021-01-01");
    expect(result.input.datePrecision).toBe("year");
  });

  it("keeps photo rows and their order", () => {
    const media = JSON.stringify([
      {
        kind: "image",
        storageKey: "images/a/one.jpg",
        thumbKey: "thumbs/a/one.jpg",
        altEn: "A veranda",
        sort: 0,
      },
      {
        kind: "image",
        storageKey: "images/a/two.jpg",
        thumbKey: "thumbs/a/two.jpg",
        altId: "Beranda",
        sort: 1,
      },
    ]);
    const result = expectOk(parse({ type: "photo", titleEn: "Veranda", media }));
    const rows = result.input.media ?? [];
    expect(rows).toHaveLength(2);
    expect(rows[0].storageKey).toBe("images/a/one.jpg");
    expect(rows[1].sort).toBe(1);
  });

  it("rejects a photo without alt text in either language", () => {
    const media = JSON.stringify([
      { kind: "image", storageKey: "images/a/one.jpg", sort: 0 },
    ]);
    const result = parse({ type: "photo", titleEn: "Veranda", media });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.fieldErrors.media?.[0]).toMatch(/alt text/);
  });

  it("accepts a video only with exactly one youtube row", () => {
    const media = JSON.stringify([
      { kind: "youtube", youtubeId: "dQw4w9WgXcQ", sort: 0 },
    ]);
    const good = expectOk(parse({ type: "video", titleEn: "Clip", media }));
    const rows = good.input.media ?? [];
    expect(rows).toHaveLength(1);
    expect(rows[0].youtubeId).toBe("dQw4w9WgXcQ");

    const result = parse({ type: "video", titleEn: "Clip" });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.fieldErrors.media?.[0]).toMatch(/youtube/);
  });

  it("rejects malformed media data", () => {
    const result = parse({ titleEn: "Story", media: "{" });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.fieldErrors.media?.[0]).toMatch(/invalid/);
  });

  it("requires a title in at least one language", () => {
    const result = parse();
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.fieldErrors.titleEn?.[0]).toMatch(/at least one language/);
  });

  it("passes person and tag selections through", () => {
    const personA = randomUUID();
    const tagA = randomUUID();
    const result = expectOk(
      parse({ titleEn: "Linked", personIds: [personA], tagIds: [tagA] }),
    );
    expect(result.input.personIds).toEqual([personA]);
    expect(result.input.tagIds).toEqual([tagA]);
  });

  it("uses the id for updates and the generated id for new memories", () => {
    const existing = memoryForm({ id: randomUUID(), titleEn: "Edit me" });
    const edited = expectOk(memoryFormResult(existing));
    expect(edited.id).toBe(existing.get("id"));
    expect(edited.memoryId).toBe(edited.id);

    const fresh = memoryForm({ titleEn: "Fresh" });
    const created = expectOk(memoryFormResult(fresh));
    expect(created.id).toBeNull();
    expect(created.memoryId).toBe(fresh.get("memoryId"));
  });

  it("rejects a missing or invalid memory id", () => {
    const result = memoryFormResult(memoryForm({ memoryId: "nope", titleEn: "X" }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.fieldErrors.memoryId?.[0]).toMatch(/invalid/);
  });

  it("treats an unchecked published box as a draft", () => {
    const result = expectOk(parse({ titleEn: "Draft" }));
    expect(result.input.published).toBe(false);
  });
});
