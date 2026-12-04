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
    return <p className="text-[var(--text-muted)]">{labels.empty}</p>;
  }

  return (
    <ul className="flex flex-col gap-[var(--space-3)]">
      {entries.map((entry) => {
        const when = formatWhen(entry.createdAt, lang);
        return (
          <li
            key={entry.id}
            className="flex flex-col gap-[var(--space-1)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-4)]"
          >
            <div className="flex flex-wrap items-baseline gap-[var(--space-2)]">
              <p className="font-medium">{entry.name}</p>
              {when ? (
                <span className="text-xs text-[var(--text-muted)]">{when}</span>
              ) : null}
            </div>
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
              {entry.message}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
