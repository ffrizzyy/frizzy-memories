import { Suspense } from "react";
import { connection } from "next/server";
import { AlbumBook, type AlbumBookItem } from "@/components/album/album-book";
import { PageFallback, PageShell } from "@/components/site/page-shell";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page-header";
import { listAlbumMemories } from "@/lib/db/memories";
import { getLangDict } from "@/lib/i18n/server";
import { formatMemoryDate, pick } from "@/lib/lang";
import { mediaUrl } from "@/lib/storage/url";

async function AlbumView() {
  await connection();
  const { lang, dict } = await getLangDict();
  const memories = await listAlbumMemories();

  const items: AlbumBookItem[] = memories
    .map((memory) => {
      const date = formatMemoryDate(
        memory.occurredOn,
        memory.datePrecision,
        lang,
      );
      const photos = memory.photos.flatMap((photo) => {
        const src = mediaUrl(photo.thumbKey ?? photo.storageKey);
        if (!src) return [];
        return [
          {
            src,
            alt: pick(photo.altEn, photo.altId, lang).text,
            width: photo.width,
            height: photo.height,
          },
        ];
      });
      return {
        id: memory.id,
        shareId: memory.shareId,
        title: pick(memory.titleEn, memory.titleId, lang).text || date,
        body: pick(memory.bodyEn, memory.bodyId, lang).text,
        date,
        photos,
      };
    })
    .filter((item) => item.photos.length > 0);

  return (
    <PageShell lang={lang} dict={dict} backHref="/">
      <div className="flex flex-col gap-[var(--space-6)]">
        <PageHeader title={dict.album.title} icon="album" />

        {items.length === 0 ? (
          <div className="site-empty">
            <Icon name="album" className="site-float h-5 w-5" />
            <p>{dict.album.empty}</p>
          </div>
        ) : (
          <AlbumBook
            items={items}
            label={dict.album.title}
            labels={dict.album}
          />
        )}
      </div>
    </PageShell>
  );
}

export default function AlbumPage() {
  return (
    <Suspense fallback={<PageFallback />}>
      <AlbumView />
    </Suspense>
  );
}
