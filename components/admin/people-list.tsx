"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Icon } from "@/components/admin/icons";
import { removePerson } from "@/lib/people/actions";

export type ListedPerson = {
  id: string;
  slug: string;
  name: string;
  relationEn: string | null;
  relationId: string | null;
  unlisted: boolean;
  coverUrl: string | null;
};

function Initial({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="grid h-14 w-14 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[var(--bg)] font-[var(--font-display)] text-lg font-semibold text-[var(--accent)]"
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function PeopleList({ people }: { people: ListedPerson[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return people;
    return people.filter((person) =>
      [person.name, person.slug, person.relationEn, person.relationId]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [people, query]);

  async function handleDelete(person: ListedPerson) {
    if (
      !window.confirm(
        `Delete “${person.name}”? Their memories stay, but they will no longer appear on this person's pages.`,
      )
    ) {
      return;
    }
    setError(null);
    setDeleting(person.id);
    const result = await removePerson(person.id);
    setDeleting(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-[var(--space-3)]">
      <div className="relative">
        <label htmlFor="people-search" className="sr-only">
          Search people
        </label>
        <Icon
          name="search"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
        />
        <input
          id="people-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search people"
          className="min-h-11 w-full rounded-[var(--radius-sm)] border border-[var(--text-muted)]/25 bg-[var(--bg)]/70 pl-9 pr-[var(--space-3)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/70"
        />
      </div>

      <p className="text-xs text-[var(--text-muted)]">
        {visible.length === people.length
          ? `${people.length} ${people.length === 1 ? "person" : "people"}`
          : `${visible.length} of ${people.length} people`}
      </p>

      {error ? (
        <p role="alert" className="text-sm text-[var(--accent-2)]">
          {error}
        </p>
      ) : null}

      {visible.length === 0 ? (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--text-muted)]/30 p-[var(--space-6)] text-center">
          <p className="text-sm text-[var(--text-muted)]">
            {people.length === 0
              ? "No people yet. Add the first person, then attach memories to them."
              : "No people match that search."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-[var(--space-2)]">
          {visible.map((person) => {
            const rowBusy = deleting === person.id;
            return (
              <li
                key={person.id}
                className="flex items-center gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-2)] pr-[var(--space-3)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/40"
              >
                <Link
                  href={`/admin/people/${person.id}`}
                  className="shrink-0"
                  aria-label={`Edit ${person.name}`}
                >
                  {person.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- remote bucket thumbs, not next/image assets
                    <img
                      src={person.coverUrl}
                      alt=""
                      loading="lazy"
                      className="h-14 w-14 rounded-[var(--radius-sm)] object-cover"
                    />
                  ) : (
                    <Initial name={person.name} />
                  )}
                </Link>
                <Link
                  href={`/admin/people/${person.id}`}
                  className="flex min-w-0 flex-1 flex-col gap-0.5"
                >
                  <span className="flex flex-wrap items-center gap-[var(--space-2)]">
                    <span className="truncate text-sm font-medium">
                      {person.name}
                    </span>
                    {person.unlisted ? (
                      <span className="rounded-full border border-[var(--text-muted)]/30 px-[var(--space-2)] py-0.5 text-[10px] uppercase tracking-wide text-[var(--text-muted)]">
                        Hidden
                      </span>
                    ) : null}
                  </span>
                  <span className="truncate text-xs text-[var(--text-muted)]">
                    {person.relationEn ?? person.relationId ?? "No relation"}
                    <span aria-hidden> · </span>/{person.slug}
                  </span>
                </Link>
                <div className="flex shrink-0 items-center gap-0.5">
                  <Link
                    href={`/admin/people/${person.id}`}
                    className="inline-flex min-h-10 items-center rounded-full px-[var(--space-3)] text-xs font-medium text-[var(--accent)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--bg)]"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleDelete(person)}
                    disabled={rowBusy}
                    aria-label={`Delete ${person.name}`}
                    title="Delete"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--bg)] hover:text-[var(--accent-2)] disabled:opacity-50"
                  >
                    <Icon name="trash" className="h-[18px] w-[18px]" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
