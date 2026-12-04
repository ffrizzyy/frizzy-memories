"use client";

import { useRouter } from "next/navigation";
import {
  LANG_COOKIE,
  LANG_MAX_AGE,
  type Lang,
} from "@/lib/i18n";

export function LanguageToggle({
  lang,
  label,
  compact = false,
}: {
  lang: Lang;
  label: string;
  compact?: boolean;
}) {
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
      aria-label={compact ? undefined : `${label}: ${nextName}`}
      className={compact ? "site-lang-pill" : "site-lang-full"}
    >
      {compact ? (
        <>
          <span aria-hidden="true">{next.toUpperCase()}</span>
          <span className="sr-only">{`${label}: ${nextName}`}</span>
        </>
      ) : (
        nextName
      )}
    </button>
  );
}
