/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import type { Dict, Lang } from "@/lib/i18n";
import { formatMemoryDate, pick } from "@/lib/lang";
import { groupByYear } from "@/lib/memories/timeline";
import type { PersonMemoryView } from "./person-memory-view";

export function PersonTimeline({
  memories,
  lang,
  dict,
}: {
  memories: PersonMemoryView[];
  lang: Lang;
  dict: Dict;
}) {
  const groups = groupByYear(memories);

  return (
    <section aria-labelledby="person-memories" className="person-section">
      <div className="person-section-head">
        <p className="person-eyebrow">{dict.person.timelineTitle}</p>
        <h2 id="person-memories" className="person-section-title">
          {dict.person.memories}
        </h2>
      </div>

      {memories.length === 0 ? (
        <p className="person-empty">{dict.person.empty}</p>
      ) : (
        <ol className="person-timeline">
          {groups.map((group) => (
            <li key={group.year} className="person-timeline-year">
              <span className="person-timeline-dot" aria-hidden="true" />
              <h3 className="person-timeline-heading">
                <span>{group.year}</span>
                <span className="person-timeline-rule" aria-hidden="true" />
              </h3>
              <ul className="person-timeline-items">
                {group.memories.map((memory) => {
                  const title = pick(
                    memory.titleEn,
                    memory.titleId,
                    lang,
                  ).text;
                  const label = title || dict.memory.types[memory.type];
                  const date = formatMemoryDate(
                    memory.occurredOn,
                    memory.datePrecision,
                    lang,
                  );
                  return (
                    <li key={memory.id}>
                      <Link
                        href={`/m/${memory.shareId}`}
                        className="person-timeline-item"
                      >
                        <span className="person-timeline-thumb" aria-hidden="true">
                          {memory.coverUrl ? (
                            <img
                              src={memory.coverUrl}
                              alt=""
                              loading="lazy"
                              decoding="async"
                            />
                          ) : (
                            label.slice(0, 1)
                          )}
                        </span>
                        <span className="person-timeline-text">
                          <span className="person-timeline-meta">
                            {dict.memory.types[memory.type]}
                            <span aria-hidden="true"> · </span>
                            {date}
                          </span>
                          <span className="person-timeline-title">{label}</span>
                        </span>
                        <span className="person-timeline-arrow" aria-hidden="true">
                          <Icon name="arrow-right" className="h-4 w-4" />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
