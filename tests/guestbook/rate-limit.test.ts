import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  RATE_LIMITS,
  decideRateLimit,
  rateWindows,
} from "@/lib/guestbook/rate-limit";

describe("rateWindows", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("computes the hour and day windows from the clock", () => {
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));
    const { hourStart, dayStart } = rateWindows(Date.now());
    expect(hourStart.toISOString()).toBe("2026-01-01T11:00:00.000Z");
    expect(dayStart.toISOString()).toBe("2025-12-31T12:00:00.000Z");
  });
});

describe("decideRateLimit", () => {
  const counts = (hour: number, day: number, site: number) => ({
    perIpLastHour: hour,
    perIpLastDay: day,
    siteLastDay: site,
  });

  it("allows submissions below every limit", () => {
    expect(decideRateLimit(counts(2, 9, 29))).toBe("allowed");
  });

  it("blocks the fourth message in an hour", () => {
    expect(decideRateLimit(counts(RATE_LIMITS.perIpPerHour, 3, 3))).toBe(
      "ip_hour",
    );
  });

  it("blocks the eleventh message in a day", () => {
    expect(decideRateLimit(counts(0, RATE_LIMITS.perIpPerDay, 3))).toBe(
      "ip_day",
    );
  });

  it("blocks the thirty-first site-wide message in a day", () => {
    expect(decideRateLimit(counts(0, 0, RATE_LIMITS.sitePerDay))).toBe(
      "site_day",
    );
  });

  it("reports the tightest limit first", () => {
    expect(decideRateLimit(counts(3, 10, 30))).toBe("ip_hour");
    expect(decideRateLimit(counts(0, 10, 30))).toBe("ip_day");
  });
});
