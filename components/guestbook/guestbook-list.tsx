import type { GuestbookEntry } from "@/lib/db/guestbook";
import type { Dict, Lang } from "@/lib/i18n";

function formatWhen(value: string, lang: Lang): string | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "id", {
    dateStyle: "medium",
  }).format(date);
}

export function GuestbookList({
  entries,
  lang,
  labels,
}: {
  entries: GuestbookEntry[];
  lang: Lang;
  labels: Dict["guestbook"];
}) {
  if (entries.length === 0) {
    return <p className="person-empty">{labels.empty}</p>;
  }

  return (
    <ul className="person-notes">
      {entries.map((entry, index) => {
        const when = formatWhen(entry.createdAt, lang);
        return (
          <li
            key={entry.id}
            className={`person-note${index % 2 === 1 ? " person-note-alt" : ""}`}
          >
            <span className="person-note-mark" aria-hidden="true">
              &ldquo;
            </span>
            <p className="person-note-message">{entry.message}</p>
            <div className="person-note-meta">
              <span className="person-note-name">{entry.name}</span>
              {when ? (
                <time className="person-note-date" dateTime={entry.createdAt}>
                  {when}
                </time>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
