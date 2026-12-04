import type { ReactNode } from "react";
import { Footer } from "@/components/ui/footer";
import { Header } from "@/components/ui/header";
import { SiteBackground } from "@/components/site/site-tunnel";
import type { Dict, Lang } from "@/lib/i18n";

export function PageShell({
  lang,
  dict,
  backHref,
  cosmic = false,
  children,
}: {
  lang: Lang;
  dict: Dict;
  backHref?: string;
  cosmic?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`site-canvas flex min-h-dvh flex-col${cosmic ? " theme-cosmic person-cosmos" : ""}`}
    >
      <SiteBackground />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-[var(--space-4)] focus:top-[var(--space-4)] focus:z-50 focus:rounded-[var(--radius-sm)] focus:bg-[var(--surface)] focus:px-[var(--space-3)] focus:py-[var(--space-2)]"
      >
        {dict.common.skipToContent}
      </a>
      {cosmic ? null : (
        <Header lang={lang} dict={dict} backHref={backHref} />
      )}
      <main
        id="main-content"
        className={`mx-auto w-full max-w-5xl flex-1 px-[var(--space-4)] pb-[var(--space-8)] ${
          cosmic ? "pt-[var(--space-4)]" : "pt-[var(--space-8)]"
        }`}
      >
        {children}
      </main>
      <Footer dict={dict} />
    </div>
  );
}

export function PageFallback({ cosmic = false }: { cosmic?: boolean }) {
  return (
    <main
      className={`site-canvas mx-auto w-full max-w-5xl px-[var(--space-4)] py-[var(--space-8)]${cosmic ? " theme-cosmic person-cosmos" : ""}`}
    >
      <SiteBackground />
      <p className="text-sm text-[var(--text-muted)]" role="status">
        Loading…
      </p>
    </main>
  );
}
