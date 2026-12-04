"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Dict, Lang } from "@/lib/i18n";
import { BrandLogo } from "./brand-lockup";
import { Icon, type IconName } from "./icon";
import { LanguageToggle } from "./language-toggle";

const LINKS: {
  href: string;
  key: "home" | "timeline" | "album" | "search";
  icon: IconName;
}[] = [
  { href: "/", key: "home", icon: "home" },
  { href: "/timeline", key: "timeline", icon: "memories" },
  { href: "/album", key: "album", icon: "album" },
  { href: "/search", key: "search", icon: "search" },
];

export function Header({
  lang,
  dict,
  backHref,
}: {
  lang: Lang;
  dict: Dict;
  backHref?: string;
}) {
  const pathname = usePathname();
  const activeFor = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="site-topbar">
      <div className="site-topbar-inner">
        <div className="site-topbar-lead">
          {backHref ? (
            <Link
              href={backHref}
              className="site-topbar-back"
              aria-label={dict.nav.back}
            >
              <Icon name="arrow-left" className="h-4 w-4" />
            </Link>
          ) : null}
          <BrandLogo size="sm" className="site-topbar-brand" />
        </div>

        <nav className="site-topbar-nav" aria-label={dict.nav.label}>
          {LINKS.map((link) => {
            const active = activeFor(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className="site-topbar-link"
                data-active={active || undefined}
                aria-current={active ? "page" : undefined}
              >
                <Icon name={link.icon} className="h-4 w-4" />
                <span>{dict.nav[link.key]}</span>
              </Link>
            );
          })}
        </nav>

        <div className="site-topbar-tail">
          <LanguageToggle lang={lang} label={dict.lang.toggle} compact />
        </div>
      </div>
    </header>
  );
}
