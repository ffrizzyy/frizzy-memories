import { describe, expect, it } from "vitest";
import { toCarouselItems, type LandingPersonRow } from "@/lib/people/landing";

const urlFor = (key: string) => `https://storage.test/${key}`;

const row = (slug: string, coverKey: string | null = `${slug}-thumb.jpg`): LandingPersonRow => ({
  slug,
  name: slug,
  relation: null,
  coverKey,
});

describe("toCarouselItems", () => {
  it("keeps one item per person with a cover, in order", () => {
    const items = toCarouselItems([row("eka"), row("rangga"), row("mama")], urlFor);
    expect(items.map((item) => item.slug)).toEqual(["eka", "rangga", "mama"]);
    expect(items[0].src).toBe("https://storage.test/eka-thumb.jpg");
  });

  it("omits people without a cover", () => {
    const items = toCarouselItems([row("eka"), row("no-cover", null)], urlFor);
    expect(items.map((item) => item.slug)).toEqual(["eka"]);
  });

  it("drops every person when storage is unavailable", () => {
    const items = toCarouselItems([row("eka"), row("rangga")], () => null);
    expect(items).toEqual([]);
  });

  it("returns an empty list for no people", () => {
    expect(toCarouselItems([], urlFor)).toEqual([]);
  });
});
