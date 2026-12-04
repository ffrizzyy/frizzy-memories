import type { ReactNode } from "react";
import { Footer } from "@/components/ui/footer";
import { Header } from "@/components/ui/header";
import type { Dict, Lang } from "@/lib/i18n";

export function PageShell({
  lang,
  dict,
  backHref,
  children,
}: {
  lang: Lang;
  dict: Dict;
  backHref?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-[var(--space-4)] focus:top-[var(--space-4)] focus:z-50 focus:rounded-[var(--radius-sm)] focus:bg-[var(--surface)] focus:px-[var(--space-3)] focus:py-[var(--space-2)]"
      >
        {dict.common.skipToContent}
      </a>
      <Header lang={lang} dict={dict} backHref={backHref} />
      <main
        id="main-content"
        className="mx-auto w-full max-w-5xl flex-1 px-[var(--space-4)] py-[var(--space-8)]"
      >
        {children}
      </main>
      <Footer dict={dict} />
    </div>
  );
}

export function PageFallback() {
  return (
    <main className="mx-auto w-full max-w-5xl px-[var(--space-4)] py-[var(--space-8)]">
      <p className="text-sm text-[var(--text-muted)]" role="status">
        Loading…
      </p>
    </main>
  );
}
