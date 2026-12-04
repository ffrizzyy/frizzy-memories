"use client";

import { SiteBackground } from "@/components/site/site-tunnel";
import { Header } from "@/components/ui/header";
import { Icon } from "@/components/ui/icon";
import { getDict, type Lang } from "@/lib/i18n";

function langForBrowser(): Lang {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(/(?:^|; )lang=(en|id)(?:;|$)/);
  return match?.[1] === "id" ? "id" : "en";
}

export default function ErrorPage({ reset }: { reset: () => void }) {
  const lang = langForBrowser();
  const dict = getDict(lang);

  return (
    <div className="site-canvas theme-cosmic flex min-h-dvh flex-col">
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
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-[var(--space-3)] px-[var(--space-4)] py-[var(--space-8)] text-center"
      >
        <Icon
          name="system"
          className="site-float h-8 w-8 text-[var(--accent-2)]"
        />
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          {dict.errors.errorTitle}
        </h1>
        <p className="max-w-md text-[var(--text-muted)]">{dict.errors.errorBody}</p>
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 items-center rounded-full bg-[var(--accent)] px-[var(--space-4)] font-medium text-[var(--bg)] transition-transform duration-[var(--motion-fast)] hover:brightness-110 active:scale-95"
        >
          {dict.errors.retry}
        </button>
      </main>
    </div>
  );
}
