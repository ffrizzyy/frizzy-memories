/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { Dict, Lang } from "@/lib/i18n";
import { formatMemoryDate, pick } from "@/lib/lang";
import type { PersonMemoryView } from "./person-memory-view";

export function PersonHighlights({
  memories,
  lang,
  dict,
}: {
  memories: PersonMemoryView[];
  lang: Lang;
  dict: Dict;
}) {
  return (
    <section aria-labelledby="person-highlights" className="person-section">
      <div className="person-section-head">
        <h2 id="person-highlights" className="person-section-title">
          {dict.person.highlights}
        </h2>
      </div>

      <ul className="person-highlights">
        {memories.map((memory) => {
          const title = pick(memory.titleEn, memory.titleId, lang).text;
          const body = pick(memory.bodyEn, memory.bodyId, lang).text;
          const typeLabel = dict.memory.types[memory.type];
          const label = title || body || typeLabel;
          const excerpt = title && body ? body : "";
          const date = formatMemoryDate(
            memory.occurredOn,
            memory.datePrecision,
            lang,
          );

          return (
            <li key={memory.id}>
              <Link href={`/m/${memory.shareId}`} className="person-highlight">
                {memory.coverUrl ? (
                  <img
                    src={memory.coverUrl}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className="person-highlight-glyph" aria-hidden="true">
                    {label.slice(0, 1)}
                  </span>
                )}
                <span className="person-highlight-shade" aria-hidden="true" />
                <span className="person-highlight-body">
                  <span className="person-highlight-meta">
                    {typeLabel} <span aria-hidden="true">·</span> {date}
                  </span>
                  <span className="person-highlight-title">{label}</span>
                  {excerpt ? (
                    <span className="person-highlight-excerpt">{excerpt}</span>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
