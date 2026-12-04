import Link from "next/link";
import type { Dict, Lang } from "@/lib/i18n";
import { BrandLogo } from "./brand-lockup";
import { Icon } from "./icon";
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
              className="site-icon-btn px-2 text-sm text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              <Icon name="arrow-left" className="h-4 w-4" />
              {dict.nav.back}
            </Link>
          ) : null}
          <BrandLogo />
        </div>
        <LanguageToggle lang={lang} label={dict.lang.toggle} />
      </div>
    </header>
  );
}
