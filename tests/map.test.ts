import { describe, expect, it } from "vitest";
import { mapRow, mapRows, toCamelCase } from "@/lib/db/map";

describe("toCamelCase", () => {
  it("converts snake_case keys", () => {
    expect(toCamelCase("share_id")).toBe("shareId");
    expect(toCamelCase("cover_media_id")).toBe("coverMediaId");
    expect(toCamelCase("occurred_on")).toBe("occurredOn");
  });

  it("leaves already camel keys untouched", () => {
    expect(toCamelCase("id")).toBe("id");
    expect(toCamelCase("createdAt")).toBe("createdAt");
  });
});

describe("mapRow / mapRows", () => {
  it("maps keys and keeps values", () => {
    const row = { memory_id: "m1", storage_key: "k.jpg", sort: 2 };
    expect(mapRow(row)).toEqual({
      memoryId: "m1",
      storageKey: "k.jpg",
      sort: 2,
    });
  });

  it("maps arrays in order", () => {
    const rows = [{ a_b: 1 }, { a_b: 2 }];
    expect(mapRows(rows)).toEqual([{ aB: 1 }, { aB: 2 }]);
  });
});
