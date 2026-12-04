import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { AudioPlayer } from "@/components/memory/audio-player";
import { CopyLink } from "@/components/memory/copy-link";
import { Lightbox, type LightboxImage } from "@/components/memory/lightbox";
import { VideoEmbed } from "@/components/memory/video-embed";
import { PageFallback, PageShell } from "@/components/site/page-shell";
import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icon";
import { getPublicMemory, type PublicMemory } from "@/lib/db/memories";
import { getLangDict } from "@/lib/i18n/server";
import type { Lang } from "@/lib/i18n";
import { formatMemoryDate, pick } from "@/lib/lang";
import { mediaUrl } from "@/lib/storage/url";

type UrlBuilder = (key: string | null) => string | null;

function altText(memory: PublicMemory, mediaIndex: number, lang: Lang): string {
  const media = memory.media[mediaIndex];
  const own = media ? pick(media.altEn, media.altId, lang).text : "";
  if (own) return own;
  const title = pick(memory.titleEn, memory.titleId, lang).text;
  const people = memory.people.map((person) => person.name).join(", ");
  return [title, people].filter(Boolean).join(" — ") || "Memory";
}

function MemoryBody({
  memory,
  lang,
  labels,
}: {
  memory: PublicMemory;
  lang: Lang;
  labels: { close: string; previous: string; next: string };
}) {
  const urlFor: UrlBuilder = mediaUrl;
  const title = pick(memory.titleEn, memory.titleId, lang).text;

  if (memory.type === "photo") {
    const images: LightboxImage[] = memory.media
      .map((media, index) => {
        const src = urlFor(media.storageKey);
        if (media.kind !== "image" || !src) return null;
        return {
          id: media.id,
          src,
          thumbSrc: urlFor(media.thumbKey) ?? src,
          width: media.width,
          height: media.height,
          alt: altText(memory, index, lang),
        };
      })
      .filter((image): image is LightboxImage => image !== null);

    if (images.length === 0) return null;
    return <Lightbox images={images} labels={labels} />;
  }

  if (memory.type === "video") {
    const video = memory.media.find(
      (media) => media.kind === "youtube" && media.youtubeId,
    );
    if (!video?.youtubeId) return null;
    return <VideoEmbed id={video.youtubeId} title={title || "Video"} />;
  }

  if (memory.type === "voice") {
    const audio = memory.media.find((media) => media.kind === "audio");
    const src = urlFor(audio?.storageKey ?? null);
    if (!audio || !src) return null;
    return <AudioPlayer src={src} label={title || "Voice note"} />;
  }

  const body = pick(memory.bodyEn, memory.bodyId, lang).text;
  if (!body) return null;
  return (
    <p className="whitespace-pre-wrap text-[var(--text)] leading-relaxed">
      {body}
    </p>
  );
}

async function MemoryView({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  await connection();
  const { shareId } = await params;
  const { lang, dict } = await getLangDict();
  const memory = await getPublicMemory(shareId);
  if (!memory) notFound();

  const title = pick(memory.titleEn, memory.titleId, lang).text;
  const body = pick(memory.bodyEn, memory.bodyId, lang).text;

  return (
    <PageShell lang={lang} dict={dict} backHref="/">
      <article className="flex flex-col gap-[var(--space-4)]">
        <header className="flex flex-col gap-[var(--space-2)]">
          <p className="flex flex-wrap items-center gap-[var(--space-2)] text-sm">
            <span className="flex items-center gap-[var(--space-2)] uppercase tracking-wide text-[var(--accent)]">
              <Icon name={memory.type} className="h-4 w-4" />
              {dict.memory.types[memory.type]}
            </span>
            <time
              dateTime={memory.occurredOn}
              className="text-[var(--text-muted)]"
            >
              {formatMemoryDate(memory.occurredOn, memory.datePrecision, lang)}
            </time>
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {title || dict.memory.types[memory.type]}
          </h1>
          {memory.type !== "story" && body ? (
            <p className="whitespace-pre-wrap text-[var(--text-muted)] leading-relaxed">
              {body}
            </p>
          ) : null}
        </header>

        <MemoryBody
          memory={memory}
          lang={lang}
          labels={{
            close: dict.memory.close,
            previous: dict.memory.previous,
            next: dict.memory.next,
          }}
        />

        {memory.people.length > 0 ? (
          <section className="flex flex-col gap-[var(--space-2)]">
            <h2 className="flex items-center gap-[var(--space-2)] text-sm font-medium text-[var(--text-muted)]">
              <Icon name="people" className="h-4 w-4" />
              {dict.memory.people}
            </h2>
            <ul className="flex flex-wrap gap-[var(--space-2)]">
              {memory.people.map((person) => (
                <li key={person.id}>
                  <Link href={`/people/${encodeURIComponent(person.slug)}`}>
                    <Chip className="hover:text-[var(--text)]">
                      {person.name}
                    </Chip>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {memory.tags.length > 0 ? (
          <section className="flex flex-col gap-[var(--space-2)]">
            <h2 className="flex items-center gap-[var(--space-2)] text-sm font-medium text-[var(--text-muted)]">
              <Icon name="tag" className="h-4 w-4" />
              {dict.memory.tags}
            </h2>
            <ul className="flex flex-wrap gap-[var(--space-2)]">
              {memory.tags.map((tag) => (
                <li key={tag.id}>
                  <Link href={`/search?tag=${encodeURIComponent(tag.slug)}`}>
                    <Chip className="hover:text-[var(--text)]">
                      {pick(tag.labelEn ?? tag.slug, tag.labelId ?? tag.slug, lang).text}
                    </Chip>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div>
          <CopyLink label={dict.memory.copy} copiedLabel={dict.memory.copied} />
        </div>
      </article>
    </PageShell>
  );
}

export default function MemoryPage({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  return (
    <Suspense fallback={<PageFallback />}>
      <MemoryView params={params} />
    </Suspense>
  );
}
