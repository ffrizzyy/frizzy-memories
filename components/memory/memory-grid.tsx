import type { Memory } from "@/lib/db/memories";
import type { Dict, Lang } from "@/lib/i18n";
import { MemoryCard } from "./memory-card";

export function MemoryGrid({
  memories,
  lang,
  dict,
}: {
  memories: Memory[];
  lang: Lang;
  dict: Dict;
}) {
  return (
    <ul className="grid grid-cols-1 gap-[var(--space-2)] sm:grid-cols-2 lg:grid-cols-3">
      {memories.map((memory) => (
        <li key={memory.id}>
          <MemoryCard memory={memory} lang={lang} dict={dict} />
        </li>
      ))}
    </ul>
  );
}
