import { en, type Dict } from "./en";
import { id } from "./id";

export type Lang = "en" | "id";
export type { Dict };

export const LANG_COOKIE = "lang";
export const LANG_MAX_AGE = 60 * 60 * 24 * 365;

const dicts: Record<Lang, Dict> = { en, id };

export function resolveLang(
  cookieValue?: string | null,
  acceptLanguage?: string | null,
): Lang {
  if (cookieValue === "en" || cookieValue === "id") return cookieValue;

  if (acceptLanguage) {
    for (const part of acceptLanguage.split(",")) {
      const tag = (part.split(";")[0] ?? "").trim().toLowerCase();
      const primary = tag.split("-")[0];
      if (primary === "id") return "id";
      if (primary === "en") return "en";
    }
  }

  return "en";
}

export function getDict(lang: Lang): Dict {
  return dicts[lang];
}
