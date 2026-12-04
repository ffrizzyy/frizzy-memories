"use client";

import { en } from "@/lib/i18n/en";
import { id } from "@/lib/i18n/id";

function dictForBrowser() {
  if (typeof document === "undefined") return en;
  const match = document.cookie.match(/(?:^|; )lang=(en|id)(?:;|$)/);
  return match?.[1] === "id" ? id : en;
}

export default function ErrorPage({ reset }: { reset: () => void }) {
  const dict = dictForBrowser();

  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col items-center justify-center gap-[var(--space-3)] px-[var(--space-4)] text-center"
    >
      <h1 className="font-display text-3xl font-semibold tracking-tight">
        {dict.errors.errorTitle}
      </h1>
      <p className="max-w-md text-[var(--text-muted)]">{dict.errors.errorBody}</p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex min-h-11 items-center rounded-[var(--radius-sm)] bg-[var(--accent)] px-[var(--space-4)] font-medium text-[var(--bg)]"
      >
        {dict.errors.retry}
      </button>
    </main>
  );
}
