import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Footer } from "@/components/ui/footer";
import { Header } from "@/components/ui/header";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { getLangDict } from "@/lib/i18n/server";

// Localized text depends on the lang cookie, so this route renders per request.
export const instant = false;

export default async function GalleryPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const { lang, dict } = await getLangDict();

  return (
    <div className="flex min-h-dvh flex-col">
      <Header lang={lang} dict={dict} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-[var(--space-4)] py-[var(--space-12)]">
        <h1 className="font-display text-3xl font-semibold">
          {dict.gallery.title}
        </h1>
        <p className="mt-[var(--space-2)] text-[var(--text-muted)]">
          {dict.gallery.description}
        </p>

        <section className="mt-[var(--space-12)]">
          <h2 className="font-display text-xl font-semibold">
            {dict.gallery.typography}
          </h2>
          <div className="mt-[var(--space-4)] space-y-[var(--space-4)]">
            <p className="font-display text-2xl">
              Bricolage Grotesque display sample
            </p>
            <p>Body text sample at the base size.</p>
            <p className="text-[var(--text-muted)]">Muted body text sample.</p>
            <p>
              <VisuallyHidden>{dict.gallery.visuallyHiddenNote}</VisuallyHidden>
              Text followed by screen-reader-only content.
            </p>
          </div>
        </section>

        <section className="mt-[var(--space-12)]">
          <h2 className="font-display text-xl font-semibold">
            {dict.gallery.buttons}
          </h2>
          <div className="mt-[var(--space-4)] flex flex-wrap items-center gap-[var(--space-3)]">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button disabled>Disabled</Button>
          </div>
        </section>

        <section className="mt-[var(--space-12)]">
          <h2 className="font-display text-xl font-semibold">
            {dict.gallery.chips}
          </h2>
          <div className="mt-[var(--space-4)] flex flex-wrap gap-[var(--space-2)]">
            <Chip>family</Chip>
            <Chip>travel</Chip>
            <Chip>childhood</Chip>
          </div>
        </section>
      </main>
      <Footer dict={dict} />
    </div>
  );
}
