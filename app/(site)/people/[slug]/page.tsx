import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { GuestbookForm } from "@/components/guestbook/guestbook-form";
import { GuestbookList } from "@/components/guestbook/guestbook-list";
import { PersonBackground } from "@/components/people/person-background";
import {
  PersonHero,
  type PersonHeroImage,
} from "@/components/people/person-hero";
import { PersonHighlights } from "@/components/people/person-highlights";
import {
  PersonMosaic,
  type PersonPhotoView,
} from "@/components/people/person-mosaic";
import { PersonTimeline } from "@/components/people/person-timeline";
import {
  PersonDeck,
  type PersonDeckItem,
} from "@/components/people/person-deck";
import { Reveal } from "@/components/people/reveal";
import { PageFallback, PageShell } from "@/components/site/page-shell";
import { LanguageToggle } from "@/components/ui/language-toggle";
import "@/components/people/person-page.css";
import {
  GUESTBOOK_PAGE_SIZE,
  countApprovedGuestbook,
  listApprovedGuestbook,
} from "@/lib/db/guestbook";
import {
  listPersonGallery,
  listPersonMemoryCards,
  type GalleryPhoto,
} from "@/lib/db/memories";
import { getPersonBySlug } from "@/lib/db/people";
import { env } from "@/lib/env";
import { createFormToken } from "@/lib/guestbook/hash";
import { getLangDict } from "@/lib/i18n/server";
import type { Lang } from "@/lib/i18n";
import { formatMemoryDate, pick } from "@/lib/lang";
import { mediaUrl } from "@/lib/storage/url";

function deckItems(
  photos: GalleryPhoto[],
  personName: string,
  lang: Lang,
): PersonDeckItem[] {
  const firstPerMemory = new Map<string, GalleryPhoto>();
  for (const photo of photos) {
    if (!firstPerMemory.has(photo.memoryId)) {
      firstPerMemory.set(photo.memoryId, photo);
    }
  }

  return [...firstPerMemory.values()].flatMap((photo) => {
    const src = mediaUrl(photo.thumbKey ?? photo.storageKey);
    if (!src) return [];
    const title =
      pick(photo.titleEn, photo.titleId, lang).text || personName;
    const alt =
      pick(photo.altEn, photo.altId, lang).text ||
      `${personName} — ${title}`;
    return [
      {
        shareId: photo.shareId,
        src,
        alt,
        title,
        date: formatMemoryDate(photo.occurredOn, photo.datePrecision, lang),
        width: photo.width,
        height: photo.height,
      },
    ];
  });
}

function heroImage(
  photos: GalleryPhoto[],
  coverMediaId: string | null,
  personName: string,
  lang: Lang,
): PersonHeroImage | null {
  const photo =
    photos.find((candidate) => candidate.id === coverMediaId) ?? photos[0];
  const src = mediaUrl(photo?.storageKey ?? photo?.thumbKey ?? null);
  if (!photo || !src) return null;
  return {
    src,
    alt:
      pick(photo.altEn, photo.altId, lang).text ||
      pick(photo.titleEn, photo.titleId, lang).text ||
      personName,
    width: photo.width,
    height: photo.height,
  };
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
  const [memoryCards, gallery, guestbook, guestbookCount] = await Promise.all([
    listPersonMemoryCards(person.id),
    listPersonGallery(person.id),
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
  const memories = memoryCards.map((memory) => ({
    ...memory,
    coverUrl: mediaUrl(memory.coverKey),
  }));
  const deck = deckItems(gallery, person.name, lang);
  const hero = heroImage(gallery, person.coverMediaId, person.name, lang);
  const photos: PersonPhotoView[] = gallery.flatMap((photo) => {
    const src = mediaUrl(photo.thumbKey ?? photo.storageKey);
    if (!src) return [];
    const title = pick(photo.titleEn, photo.titleId, lang).text;
    const label = title || person.name;
    return [
      {
        id: photo.id,
        shareId: photo.shareId,
        src,
        alt:
          pick(photo.altEn, photo.altId, lang).text ||
          `${person.name} — ${label}`,
        width: photo.width,
        height: photo.height,
      },
    ];
  });

  const notesFor = dict.guestbook.notesFor.replace("{name}", person.name);
  const leaveNote = dict.guestbook.leaveNote.replace("{name}", person.name);

  return (
    <PageShell lang={lang} dict={dict} backHref="/" cosmic>
      <PersonBackground />
      <article className="relative flex flex-col gap-[var(--space-8)] sm:gap-[var(--space-12)]">
        <div className="person-float-nav">
          <Link href="/" className="person-float-btn">
            <span aria-hidden="true">←</span>
            {dict.nav.back}
          </Link>
          <LanguageToggle lang={lang} label={dict.lang.toggle} compact />
        </div>

        <PersonHero
          name={person.name}
          relation={relation}
          intro={intro}
          image={hero}
          stats={[
            { value: memories.length, label: dict.person.memories },
            { value: photos.length, label: dict.person.photos },
          ]}
          exploreLabel={dict.person.explore}
        />

        {memories.length > 0 ? (
          <Reveal>
            <PersonHighlights
              memories={memories.slice(0, 3)}
              lang={lang}
              dict={dict}
            />
          </Reveal>
        ) : null}

        {deck.length > 0 ? (
          <Reveal delay={60}>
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
          </Reveal>
        ) : null}

        <Reveal>
          <PersonTimeline memories={memories} lang={lang} dict={dict} />
        </Reveal>

        {photos.length > 0 ? (
          <Reveal>
            <PersonMosaic photos={photos} dict={dict} />
          </Reveal>
        ) : null}

        <Reveal>
          <section
            id="guestbook"
            aria-labelledby="person-guestbook"
            className="person-section"
          >
            <div className="person-section-head">
              <p className="person-eyebrow">{dict.guestbook.title}</p>
              <h2 id="person-guestbook" className="person-section-title">
                {notesFor}
              </h2>
            </div>

            <GuestbookList
              entries={guestbook}
              lang={lang}
              labels={dict.guestbook}
            />

            {guestbookPages > 1 ? (
              <nav
                aria-label={notesFor}
                className="flex flex-wrap items-center gap-[var(--space-2)] text-sm"
              >
                {page > 1 ? (
                  <Link
                    href={guestbookHref(page - 1)}
                    className="person-page-link"
                  >
                    <span aria-hidden="true">←</span>
                    {dict.guestbook.previous}
                  </Link>
                ) : null}
                {page < guestbookPages ? (
                  <Link
                    href={guestbookHref(page + 1)}
                    className="person-page-link"
                  >
                    {dict.guestbook.next}
                    <span aria-hidden="true">→</span>
                  </Link>
                ) : null}
              </nav>
            ) : null}

            <GuestbookForm
              person={person.slug}
              token={createFormToken(env.FORM_SIGN_SECRET)}
              labels={dict.guestbook}
              heading={leaveNote}
            />
          </section>
        </Reveal>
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
    <Suspense fallback={<PageFallback cosmic />}>
      <PersonView params={params} searchParams={searchParams} />
    </Suspense>
  );
}
