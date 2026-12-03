"use client";

import { useRouter } from "next/navigation";
import {
  LANG_COOKIE,
  LANG_MAX_AGE,
  type Lang,
} from "@/lib/i18n";

export function LanguageToggle({ lang, label }: { lang: Lang; label: string }) {
  const router = useRouter();
  const next: Lang = lang === "en" ? "id" : "en";
  const nextName = next === "en" ? "English" : "Bahasa Indonesia";

  function switchLanguage() {
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=${LANG_MAX_AGE}; samesite=lax`;
    document.documentElement.lang = next;
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={switchLanguage}
      aria-label={`${label}: ${nextName}`}
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-sm)] px-3 text-sm text-[var(--text-muted)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
    >
      {nextName}
    </button>
  );
}
