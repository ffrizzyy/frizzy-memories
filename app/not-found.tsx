import Link from "next/link";
import { Suspense } from "react";
import { SiteBackground } from "@/components/site/site-tunnel";
import { Footer } from "@/components/ui/footer";
import { Header } from "@/components/ui/header";
import { getLangDict } from "@/lib/i18n/server";

async function NotFoundBody() {
  const { lang, dict } = await getLangDict();

  return (
    <div className="site-canvas flex min-h-dvh flex-col">
      <SiteBackground />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-[var(--space-4)] focus:top-[var(--space-4)] focus:z-50 focus:rounded-[var(--radius-sm)] focus:bg-[var(--surface)] focus:px-[var(--space-3)] focus:py-[var(--space-2)]"
      >
        {dict.common.skipToContent}
      </a>
      <Header lang={lang} dict={dict} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-[var(--space-3)] px-[var(--space-4)] py-[var(--space-16)] text-center"
      >
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          {dict.errors.notFoundTitle}
        </h1>
        <p className="max-w-md text-[var(--text-muted)]">
          {dict.errors.notFoundBody}
        </p>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-[var(--radius-sm)] bg-[var(--accent)] px-[var(--space-4)] font-medium text-[var(--bg)]"
        >
          {dict.errors.home}
        </Link>
      </main>
      <Footer dict={dict} />
    </div>
  );
}

export default function NotFound() {
  return (
    <Suspense
      fallback={
        <main className="site-canvas flex min-h-dvh items-center justify-center">
          <SiteBackground />
          <p className="text-sm text-[var(--text-muted)]" role="status">
            Loading…
          </p>
        </main>
      }
    >
      <NotFoundBody />
    </Suspense>
  );
}
