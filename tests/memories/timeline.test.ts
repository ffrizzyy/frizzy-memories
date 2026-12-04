import { describe, expect, it } from "vitest";
import { groupByYear } from "@/lib/memories/timeline";

function memory(occurredOn: string) {
  return { occurredOn };
}

describe("groupByYear", () => {
  it("groups consecutive memories into year buckets", () => {
    const groups = groupByYear([
      memory("2024-08-01"),
      memory("2024-02-14"),
      memory("2023-12-31"),
      memory("2021-01-01"),
    ]);

    expect(groups.map((group) => group.year)).toEqual([2024, 2023, 2021]);
    expect(groups[0]?.memories).toHaveLength(2);
    expect(groups[1]?.memories).toHaveLength(1);
    expect(groups[2]?.memories).toHaveLength(1);
  });

  it("reads the year from month and year precision dates", () => {
    const groups = groupByYear([memory("2022-05-01"), memory("2020-01-01")]);
    expect(groups.map((group) => group.year)).toEqual([2022, 2020]);
  });

  it("returns an empty list for no memories", () => {
    expect(groupByYear([])).toEqual([]);
  });

  it("keeps input order inside each year", () => {
    const groups = groupByYear([
      memory("2023-09-01"),
      memory("2023-04-01"),
    ]);
    expect(groups[0]?.memories.map((item) => item.occurredOn)).toEqual([
      "2023-09-01",
      "2023-04-01",
    ]);
  });
});
