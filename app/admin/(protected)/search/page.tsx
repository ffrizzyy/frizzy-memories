import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Icon, type IconName } from "@/components/admin/icons";
import { adminSearch } from "@/lib/db/search";
import { formatMemoryDate } from "@/lib/lang";

const TYPE_ICONS: Record<string, IconName> = {
  photo: "photo",
  video: "video",
  story: "story",
  voice: "voice",
};

function readTerm(params: Record<string, string | string[] | undefined>): string {
  const raw = params.q;
  return typeof raw === "string" ? raw.trim() : "";
}

function SearchForm({ term }: { term: string }) {
  return (
    <form action="/admin/search" role="search" className="flex gap-[var(--space-2)]">
      <label htmlFor="search-q" className="sr-only">
        Search memories, people and tags
      </label>
      <input
        id="search-q"
        type="search"
        name="q"
        defaultValue={term}
        placeholder="Try a name, a title or a theme"
        className="min-h-11 min-w-0 flex-1 rounded-[var(--radius-sm)] border border-[var(--text-muted)]/25 bg-[var(--bg)]/70 px-[var(--space-3)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/70"
      />
      <button
        type="submit"
        className="inline-flex min-h-11 items-center rounded-[var(--radius-sm)] bg-[var(--accent)] px-[var(--space-4)] text-sm font-medium text-[var(--bg)] transition-[filter] duration-[var(--motion-fast)] hover:brightness-110"
      >
        Search
      </button>
    </form>
  );
}

async function SearchResults({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const term = readTerm(await searchParams);

  if (!term) {
    return (
      <div className="flex flex-col gap-[var(--space-4)]">
        <SearchForm term="" />
        <p className="rounded-[var(--radius-lg)] border border-dashed border-[var(--text-muted)]/30 p-[var(--space-6)] text-center text-sm text-[var(--text-muted)]">
          Type a word to search memories, people and tags.
        </p>
      </div>
    );
  }

  const results = await adminSearch(term);
  const total =
    results.memories.length + results.people.length + results.tags.length;

  if (total === 0) {
    return (
      <div className="flex flex-col gap-[var(--space-4)]">
        <SearchForm term={term} />
        <p className="rounded-[var(--radius-lg)] border border-dashed border-[var(--text-muted)]/30 p-[var(--space-6)] text-center text-sm text-[var(--text-muted)]">
          Nothing matches “{term}”.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[var(--space-4)]">
      <SearchForm term={term} />
      <div className="flex flex-col gap-[var(--space-3)]">
      {results.memories.length > 0 ? (
        <section className="flex flex-col gap-[var(--space-2)]">
          <h2 className="text-sm font-semibold">
            Memories
            <span className="ml-2 text-xs font-normal text-[var(--text-muted)]">
              {results.memories.length}
            </span>
          </h2>
          <ul className="flex flex-col gap-[var(--space-1)]">
            {results.memories.map((memory) => (
              <li key={memory.id}>
                <Link
                  href={`/admin/memories/${memory.id}`}
                  className="flex items-center gap-[var(--space-3)] rounded-[var(--radius-sm)] border border-[var(--text-muted)]/15 bg-[var(--surface)] px-[var(--space-3)] py-[var(--space-2)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/40"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--bg)] text-[var(--text-muted)]">
                    <Icon name={TYPE_ICONS[memory.type] ?? "memories"} className="h-4 w-4" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">
                      {memory.titleEn ?? memory.titleId ?? "Untitled memory"}
                    </span>
                    <span className="truncate text-xs text-[var(--text-muted)]">
                      {formatMemoryDate(
                        memory.occurredOn,
                        memory.datePrecision,
                        "en",
                      )}
                      {memory.published ? null : " · Draft"}
                    </span>
                  </span>
                  <Icon
                    name="chevron-right"
                    className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {results.people.length > 0 ? (
        <section className="flex flex-col gap-[var(--space-2)]">
          <h2 className="text-sm font-semibold">
            People
            <span className="ml-2 text-xs font-normal text-[var(--text-muted)]">
              {results.people.length}
            </span>
          </h2>
          <ul className="flex flex-col gap-[var(--space-1)]">
            {results.people.map((person) => (
              <li key={person.id}>
                <Link
                  href={`/admin/people/${person.id}`}
                  className="flex items-center gap-[var(--space-3)] rounded-[var(--radius-sm)] border border-[var(--text-muted)]/15 bg-[var(--surface)] px-[var(--space-3)] py-[var(--space-2)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/40"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--bg)] text-xs font-semibold text-[var(--accent)]">
                    {person.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">
                      {person.name}
                    </span>
                    <span className="truncate text-xs text-[var(--text-muted)]">
                      {person.relationEn ?? person.relationId ?? "No relation"}
                      <span aria-hidden> · </span>/{person.slug}
                    </span>
                  </span>
                  <Icon
                    name="chevron-right"
                    className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {results.tags.length > 0 ? (
        <section className="flex flex-col gap-[var(--space-2)]">
          <h2 className="text-sm font-semibold">
            Tags
            <span className="ml-2 text-xs font-normal text-[var(--text-muted)]">
              {results.tags.length}
            </span>
          </h2>
          <div className="flex flex-wrap gap-[var(--space-2)]">
            {results.tags.map((tag) => (
              <Link
                key={tag.id}
                href="/admin/tags"
                className="inline-flex min-h-9 items-center rounded-full border border-[var(--text-muted)]/25 px-[var(--space-3)] text-sm text-[var(--text)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/50 hover:bg-[var(--surface)]"
              >
                {tag.labelEn ?? tag.labelId ?? tag.slug}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
      </div>
    </div>
  );
}

export default function AdminSearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <div className="flex flex-col gap-[var(--space-1)]">
        <h1 className="font-[var(--font-display)] text-3xl font-semibold">
          Search
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          One field across memories, people and tags.
        </p>
      </div>

      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-muted)]">Searching…</p>
        }
      >
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
