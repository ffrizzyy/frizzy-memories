import { describe, expect, it } from "vitest";
import { fitWithin } from "@/lib/media/resize-image";

describe("fitWithin", () => {
  it("scales landscape and portrait images to the longest edge", () => {
    expect(fitWithin(4000, 3000, 2000)).toEqual({ width: 2000, height: 1500 });
    expect(fitWithin(3000, 4000, 2000)).toEqual({ width: 1500, height: 2000 });
    expect(fitWithin(1200, 900, 480)).toEqual({ width: 480, height: 360 });
    expect(fitWithin(500, 100, 480)).toEqual({ width: 480, height: 96 });
  });

  it("never upscales", () => {
    expect(fitWithin(1000, 800, 2000)).toEqual({ width: 1000, height: 800 });
    expect(fitWithin(2000, 2000, 2000)).toEqual({ width: 2000, height: 2000 });
    expect(fitWithin(480, 480, 480)).toEqual({ width: 480, height: 480 });
  });

  it("keeps at least one pixel and rounds", () => {
    expect(fitWithin(1, 1, 480)).toEqual({ width: 1, height: 1 });
    expect(fitWithin(1001, 1001, 480)).toEqual({ width: 480, height: 480 });
    expect(fitWithin(3, 2000, 480)).toEqual({ width: 1, height: 480 });
  });

  it("rejects impossible dimensions", () => {
    expect(() => fitWithin(0, 100, 480)).toThrow(/positive/);
    expect(() => fitWithin(-1, 100, 480)).toThrow(/positive/);
    expect(() => fitWithin(Number.NaN, 100, 480)).toThrow(/positive/);
    expect(() => fitWithin(100, 100, 0)).toThrow(/positive/);
  });
});
