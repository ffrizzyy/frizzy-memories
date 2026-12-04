export const RATE_LIMITS = {
  perIpPerHour: 3,
  perIpPerDay: 10,
  sitePerDay: 30,
} as const;

export const GUESTBOOK_SCOPE = "guestbook";

const HOUR_MS = 60 * 60 * 1_000;
const DAY_MS = 24 * HOUR_MS;

export type RateWindows = { hourStart: Date; dayStart: Date };

export function rateWindows(nowMs: number): RateWindows {
  return {
    hourStart: new Date(nowMs - HOUR_MS),
    dayStart: new Date(nowMs - DAY_MS),
  };
}

export type RateCounts = {
  perIpLastHour: number;
  perIpLastDay: number;
  siteLastDay: number;
};

export type RateDecision = "allowed" | "ip_hour" | "ip_day" | "site_day";

export function decideRateLimit(
  counts: RateCounts,
  limits = RATE_LIMITS,
): RateDecision {
  if (counts.perIpLastHour >= limits.perIpPerHour) return "ip_hour";
  if (counts.perIpLastDay >= limits.perIpPerDay) return "ip_day";
  if (counts.siteLastDay >= limits.sitePerDay) return "site_day";
  return "allowed";
}
