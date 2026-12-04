import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";
import type { Memory } from "@/lib/db/memories";
import type { Dict, Lang } from "@/lib/i18n";
import { formatMemoryDate, pick } from "@/lib/lang";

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
  memory: Memory;
  lang: Lang;
  dict: Dict;
}) {
  const title = pick(memory.titleEn, memory.titleId, lang).text;

  return (
    <Link
      href={`/m/${memory.shareId}`}
      className="flex flex-col gap-[var(--space-1)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-3)] transition duration-[var(--motion-fast)] hover:border-[var(--accent)]/40 motion-safe:hover:-translate-y-0.5"
    >
      <span className="flex flex-wrap items-center gap-[var(--space-2)] text-xs">
        <span className="flex items-center text-[var(--accent)]">
          <Icon name={typeIcon[memory.type]} className="h-4 w-4" />
          <span className="sr-only">{dict.memory.types[memory.type]}</span>
        </span>
        <span className="text-[var(--text-muted)]">
          {formatMemoryDate(memory.occurredOn, memory.datePrecision, lang)}
        </span>
      </span>
      <span className="font-medium">{title}</span>
    </Link>
  );
}
