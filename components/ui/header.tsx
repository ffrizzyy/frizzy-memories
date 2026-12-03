import Link from "next/link";
import type { Dict, Lang } from "@/lib/i18n";
import { LanguageToggle } from "./language-toggle";

export function Header({
  lang,
  dict,
  backHref,
}: {
  lang: Lang;
  dict: Dict;
  backHref?: string;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--text-muted)]/15 bg-[var(--bg)]">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-[var(--space-4)] px-[var(--space-4)]">
        <div className="flex items-center gap-[var(--space-2)]">
          {backHref ? (
            <Link
              href={backHref}
              className="inline-flex min-h-11 items-center rounded-[var(--radius-sm)] px-2 text-sm text-[var(--text-muted)] transition-colors duration-[var(--motion-fast)] hover:text-[var(--text)]"
            >
              &larr; {dict.nav.back}
            </Link>
          ) : null}
          <Link
            href="/"
            className="font-display text-lg font-semibold tracking-tight"
          >
            frizzy<span className="text-[var(--accent)]">.my.id</span>
          </Link>
        </div>
        <LanguageToggle lang={lang} label={dict.lang.toggle} />
      </div>
    </header>
  );
}
