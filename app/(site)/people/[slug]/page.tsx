import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { GuestbookForm } from "@/components/guestbook/guestbook-form";
import { GuestbookList } from "@/components/guestbook/guestbook-list";
import { MemoryGrid } from "@/components/memory/memory-grid";
import { PersonDeck, type PersonDeckItem } from "@/components/people/person-deck";
import { PageFallback, PageShell } from "@/components/site/page-shell";
import {
  GUESTBOOK_PAGE_SIZE,
  countApprovedGuestbook,
  listApprovedGuestbook,
} from "@/lib/db/guestbook";
import { listMemoriesForPerson, listPersonPhotos } from "@/lib/db/memories";
import { getPersonBySlug } from "@/lib/db/people";
import { env } from "@/lib/env";
import { createFormToken } from "@/lib/guestbook/hash";
import { getLangDict } from "@/lib/i18n/server";
import type { Lang } from "@/lib/i18n";
import { formatMemoryDate, pick } from "@/lib/lang";
import { mediaUrl } from "@/lib/storage/url";

function deckItems(
  photos: Awaited<ReturnType<typeof listPersonPhotos>>,
  personName: string,
  lang: Lang,
): PersonDeckItem[] {
  return photos.flatMap((photo) => {
    const src = mediaUrl(photo.media.thumbKey ?? photo.media.storageKey);
    if (!src) return [];
    const title =
      pick(photo.titleEn, photo.titleId, lang).text || personName;
    const alt =
      pick(photo.media.altEn, photo.media.altId, lang).text ||
      `${personName} — ${title}`;
    return [
      {
        shareId: photo.shareId,
        src,
        alt,
        title,
        date: formatMemoryDate(photo.occurredOn, photo.datePrecision, lang),
        width: photo.media.width,
        height: photo.media.height,
      },
    ];
  });
}

function guestbookPage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number.parseInt(raw ?? "", 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

async function PersonView({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const { slug } = await params;
  const query = await searchParams;
  const { lang, dict } = await getLangDict();
  const person = await getPersonBySlug(slug);
  if (!person) notFound();

  const page = guestbookPage(query.gb);
  const [memories, photos, guestbook, guestbookCount] = await Promise.all([
    listMemoriesForPerson(person.id),
    listPersonPhotos(person.id),
    listApprovedGuestbook(person.id, page),
    countApprovedGuestbook(person.id),
  ]);

  const guestbookPages = Math.max(
    1,
    Math.ceil(guestbookCount / GUESTBOOK_PAGE_SIZE),
  );
  const guestbookHref = (target: number) =>
    `/people/${encodeURIComponent(person.slug)}?gb=${target}#guestbook`;

  const intro = pick(person.introEn, person.introId, lang).text;
  const relation = pick(person.relationEn, person.relationId, lang).text;
  const deck = deckItems(photos, person.name, lang);

  return (
    <PageShell lang={lang} dict={dict} backHref="/">
      <article className="flex flex-col gap-[var(--space-8)]">
        <header className="flex flex-col gap-[var(--space-2)]">
          {relation ? (
            <p className="text-sm uppercase tracking-wide text-[var(--accent)]">
              {relation}
            </p>
          ) : null}
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {person.name}
          </h1>
          {intro ? (
            <p className="max-w-2xl text-[var(--text-muted)] leading-relaxed">
              {intro}
            </p>
          ) : null}
        </header>

        {deck.length > 0 ? (
          <PersonDeck
            items={deck}
            labels={{
              photos: dict.person.photos,
              hint: dict.person.deckHint,
              pause: dict.person.pause,
              play: dict.person.play,
              previous: dict.person.previous,
              next: dict.person.next,
            }}
          />
        ) : null}

        <section
          className="flex flex-col gap-[var(--space-3)]"
          aria-labelledby="person-memories"
        >
          <h2
            id="person-memories"
            className="font-display text-xl font-semibold"
          >
            {dict.person.memories}
          </h2>
          {memories.length > 0 ? (
            <MemoryGrid memories={memories} lang={lang} dict={dict} />
          ) : (
            <p className="text-[var(--text-muted)]">{dict.person.empty}</p>
          )}
        </section>

        <section
          id="guestbook"
          aria-labelledby="person-guestbook"
          className="flex flex-col gap-[var(--space-3)]"
        >
          <h2
            id="person-guestbook"
            className="font-display text-xl font-semibold"
          >
            {dict.guestbook.title}
          </h2>
          <GuestbookList
            entries={guestbook}
            lang={lang}
            labels={dict.guestbook}
          />
          {guestbookPages > 1 ? (
            <nav
              aria-label={dict.guestbook.title}
              className="flex flex-wrap items-center gap-[var(--space-4)] text-sm"
            >
              {page > 1 ? (
                <Link
                  href={guestbookHref(page - 1)}
                  className="text-[var(--accent)] underline-offset-4 hover:underline"
                >
                  {dict.guestbook.previous}
                </Link>
              ) : null}
              {page < guestbookPages ? (
                <Link
                  href={guestbookHref(page + 1)}
                  className="text-[var(--accent)] underline-offset-4 hover:underline"
                >
                  {dict.guestbook.next}
                </Link>
              ) : null}
            </nav>
          ) : null}
          <GuestbookForm
            person={person.slug}
            token={createFormToken(env.FORM_SIGN_SECRET)}
            labels={dict.guestbook}
          />
        </section>
      </article>
    </PageShell>
  );
}

export default function PersonPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageFallback />}>
      <PersonView params={params} searchParams={searchParams} />
    </Suspense>
  );
}
