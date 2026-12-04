import Link from "next/link";
import type { Memory } from "@/lib/db/memories";
import type { Dict, Lang } from "@/lib/i18n";
import { formatMemoryDate, pick } from "@/lib/lang";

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
      className="flex flex-col gap-[var(--space-1)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-3)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/40"
    >
      <span className="flex flex-wrap items-center gap-[var(--space-2)] text-xs">
        <span className="uppercase tracking-wide text-[var(--accent)]">
          {dict.memory.types[memory.type]}
        </span>
        <span className="text-[var(--text-muted)]">
          {formatMemoryDate(memory.occurredOn, memory.datePrecision, lang)}
        </span>
      </span>
      <span className="font-medium">{title}</span>
    </Link>
  );
}
