import { describe, expect, it } from "vitest";
import { formatMemoryDate, pick } from "@/lib/lang";

describe("pick", () => {
  it("returns the requested language when present", () => {
    expect(pick("Beach", "Pantai", "en")).toEqual({
      text: "Beach",
      fallback: false,
    });
    expect(pick("Beach", "Pantai", "id")).toEqual({
      text: "Pantai",
      fallback: false,
    });
  });

  it("falls back to the other language and flags it", () => {
    expect(pick("Beach", null, "id")).toEqual({
      text: "Beach",
      fallback: true,
    });
    expect(pick(null, "Pantai", "en")).toEqual({
      text: "Pantai",
      fallback: true,
    });
  });

  it("treats empty and whitespace values as missing", () => {
    expect(pick("  ", "Pantai", "en")).toEqual({
      text: "Pantai",
      fallback: true,
    });
    expect(pick("Beach", "", "id")).toEqual({
      text: "Beach",
      fallback: true,
    });
  });

  it("returns an empty string when neither side has text", () => {
    expect(pick(null, undefined, "en")).toEqual({ text: "", fallback: false });
  });
});

describe("formatMemoryDate", () => {
  it("formats day precision in both languages", () => {
    expect(formatMemoryDate("2024-02-15", "day", "en")).toBe(
      "15 February 2024",
    );
    expect(formatMemoryDate("2024-02-15", "day", "id")).toBe(
      "15 Februari 2024",
    );
  });

  it("formats month precision without the stored day", () => {
    expect(formatMemoryDate("2024-02-01", "month", "en")).toBe("February 2024");
    expect(formatMemoryDate("2024-02-01", "month", "id")).toBe(
      "Februari 2024",
    );
  });

  it("formats year precision as the year only", () => {
    expect(formatMemoryDate("2024-01-01", "year", "en")).toBe("2024");
    expect(formatMemoryDate("2024-01-01", "year", "id")).toBe("2024");
  });
});
