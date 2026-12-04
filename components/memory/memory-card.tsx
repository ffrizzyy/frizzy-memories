/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";
import type { Memory } from "@/lib/db/memories";
import type { Dict, Lang } from "@/lib/i18n";
import { formatMemoryDate, pick } from "@/lib/lang";
import { mediaUrl } from "@/lib/storage/url";

const typeIcon: Record<Memory["type"], IconName> = {
  photo: "photo",
  video: "video",
  story: "story",
  voice: "voice",
};

export function MemoryCard({
  memory,
  lang,
  dict,
}: {
  memory: Memory & { coverKey?: string | null };
  lang: Lang;
  dict: Dict;
}) {
  const title = pick(memory.titleEn, memory.titleId, lang).text;
  const body = pick(memory.bodyEn, memory.bodyId, lang).text;
  const cover = mediaUrl(memory.coverKey ?? null);

  return (
    <Link
      href={`/m/${memory.shareId}`}
      className="memory-card group"
    >
      <span className="memory-card-media" aria-hidden="true">
        {cover ? (
          <img src={cover} alt="" loading="lazy" decoding="async" />
        ) : (
          <Icon name={typeIcon[memory.type]} className="h-5 w-5" />
        )}
      </span>
      <span className="memory-card-body">
        <span className="memory-card-meta">
          <Icon name={typeIcon[memory.type]} className="h-3.5 w-3.5" />
          <span className="sr-only">{dict.memory.types[memory.type]}</span>
          <span>{formatMemoryDate(memory.occurredOn, memory.datePrecision, lang)}</span>
        </span>
        <span className="memory-card-title">{title}</span>
        {body ? <span className="memory-card-excerpt">{body}</span> : null}
      </span>
      <span className="memory-card-arrow" aria-hidden="true">
        <Icon name="chevron-right" className="h-4 w-4" />
      </span>
    </Link>
  );
}
