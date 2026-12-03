import { Footer } from "@/components/ui/footer";
import { Header } from "@/components/ui/header";
import { getLangDict } from "@/lib/i18n/server";

// Localized text depends on the lang cookie, so this route renders per request.
export const instant = false;

export default async function Home() {
  const { lang, dict } = await getLangDict();

  return (
    <div className="flex min-h-dvh flex-col">
      <Header lang={lang} dict={dict} />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-[var(--space-4)] py-[var(--space-16)] text-center">
        <h1 className="font-display text-4xl font-semibold tracking-tight">
          {dict.meta.title}
        </h1>
        <p className="mt-[var(--space-4)] text-[var(--text-muted)]">
          {dict.meta.description}
        </p>
      </main>
      <Footer dict={dict} />
    </div>
  );
}
