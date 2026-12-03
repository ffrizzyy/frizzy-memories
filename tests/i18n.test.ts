import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/en";
import { id } from "@/lib/i18n/id";
import { resolveLang } from "@/lib/i18n";

function deepKeys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    deepKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("i18n dictionaries", () => {
  it("en and id have identical key sets", () => {
    expect(deepKeys(id).sort()).toEqual(deepKeys(en).sort());
  });

  it("no dictionary value is empty", () => {
    for (const dict of [en, id]) {
      for (const key of deepKeys(dict)) {
        const value = key.split(".").reduce<unknown>(
          (node, part) => (node as Record<string, unknown>)[part],
          dict,
        );
        expect(typeof value).toBe("string");
        expect((value as string).trim().length).toBeGreaterThan(0);
      }
    }
  });
});

describe("resolveLang", () => {
  it("returns the cookie when valid", () => {
    expect(resolveLang("id", "en-US,en;q=0.9")).toBe("id");
    expect(resolveLang("en", "id-ID,id;q=0.9")).toBe("en");
  });

  it("ignores an invalid cookie and uses Accept-Language", () => {
    expect(resolveLang("fr", "id-ID,id;q=0.9,en;q=0.8")).toBe("id");
    expect(resolveLang("", "en-US,en;q=0.9")).toBe("en");
  });

  it("falls back to English for unsupported languages", () => {
    expect(resolveLang(undefined, "fr-FR,fr;q=0.9")).toBe("en");
  });

  it("falls back to English with no signals", () => {
    expect(resolveLang(undefined, undefined)).toBe("en");
    expect(resolveLang(null, null)).toBe("en");
  });
});
