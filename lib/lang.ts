import type { Lang } from "./i18n";

export type DatePrecision = "day" | "month" | "year";

export type Picked = { text: string; fallback: boolean };

function hasText(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function pick(
  en: string | null | undefined,
  id: string | null | undefined,
  lang: Lang,
): Picked {
  const wanted = lang === "en" ? en : id;
  const other = lang === "en" ? id : en;

  if (hasText(wanted)) return { text: wanted, fallback: false };
  if (hasText(other)) return { text: other, fallback: true };
  return { text: "", fallback: false };
}

export function formatMemoryDate(
  occurredOn: string,
  precision: DatePrecision,
  lang: Lang,
): string {
  const date = new Date(`${occurredOn}T00:00:00Z`);
  const locale = lang === "en" ? "en-GB" : "id";

  if (precision === "year") return String(date.getUTCFullYear());

  if (precision === "month") {
    return new Intl.DateTimeFormat(locale, {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  }

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
