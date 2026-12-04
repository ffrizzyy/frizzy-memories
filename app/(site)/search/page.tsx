import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { MemoryCard } from "@/components/memory/memory-card";
import { PageFallback, PageShell } from "@/components/site/page-shell";
import { Icon } from "@/components/ui/icon";
import { searchMemories } from "@/lib/db/memories";
import { listPeople } from "@/lib/db/people";
import { listTags } from "@/lib/db/tags";
import { getLangDict } from "@/lib/i18n/server";
import { pick } from "@/lib/lang";

const PAGE_SIZE = 20;

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function pageNumber(raw: string): number {
  const value = Number.parseInt(raw, 10);
  return Number.isInteger(value) && value > 0 ? value : 1;
}

function hrefWith(
  params: { q: string; person: string; tag: string },
  page: number,
): string {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.person) search.set("person", params.person);
  if (params.tag) search.set("tag", params.tag);
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `/search?${query}` : "/search";
}

async function SearchView({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const params = await searchParams;
  const { lang, dict } = await getLangDict();

  const q = first(params.q).trim();
  const person = first(params.person).trim();
  const tag = first(params.tag).trim();
  const page = pageNumber(first(params.page));
  const hasInput = q.length > 0 || person.length > 0 || tag.length > 0;

  const [people, tags, rows] = hasInput
    ? await Promise.all([
        listPeople(),
        listTags(),
        searchMemories(q, {
          personSlug: person || undefined,
          tagSlug: tag || undefined,
          limit: PAGE_SIZE + 1,
          offset: (page - 1) * PAGE_SIZE,
        }),
      ])
    : await Promise.all([listPeople(), listTags(), Promise.resolve([])]);

  const hasNext = rows.length > PAGE_SIZE;
  const results = rows.slice(0, PAGE_SIZE);
  const filters = { q, person, tag };

  return (
    <PageShell lang={lang} dict={dict} backHref="/">
      <div className="flex flex-col gap-[var(--space-5)]">
        <header>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {dict.search.title}
          </h1>
        </header>

        <form
          action="/search"
          method="get"
          className="grid gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-4)] sm:grid-cols-2"
        >
          <label className="flex flex-col gap-[var(--space-1)] sm:col-span-2">
            <span className="text-sm font-medium">{dict.search.query}</span>
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder={dict.search.queryPlaceholder}
              className="min-h-11 rounded-[var(--radius-sm)] border border-[var(--text-muted)]/30 bg-[var(--bg)] px-[var(--space-3)] text-[var(--text)]"
            />
          </label>
          <label className="flex flex-col gap-[var(--space-1)]">
            <span className="text-sm font-medium">{dict.search.person}</span>
            <select
              name="person"
              defaultValue={person}
              className="min-h-11 rounded-[var(--radius-sm)] border border-[var(--text-muted)]/30 bg-[var(--bg)] px-[var(--space-3)] text-[var(--text)]"
            >
              <option value="">{dict.search.anyPerson}</option>
              {person && !people.some((item) => item.slug === person) ? (
                <option value={person}>{person}</option>
              ) : null}
              {people.map((item) => (
                <option key={item.id} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-[var(--space-1)]">
            <span className="text-sm font-medium">{dict.search.tag}</span>
            <select
              name="tag"
              defaultValue={tag}
              className="min-h-11 rounded-[var(--radius-sm)] border border-[var(--text-muted)]/30 bg-[var(--bg)] px-[var(--space-3)] text-[var(--text)]"
            >
              <option value="">{dict.search.anyTag}</option>
              {tag && !tags.some((item) => item.slug === tag) ? (
                <option value={tag}>{tag}</option>
              ) : null}
              {tags.map((item) => (
                <option key={item.id} value={item.slug}>
                  {pick(item.labelEn ?? item.slug, item.labelId ?? item.slug, lang).text}
                </option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              aria-label={dict.search.submit}
              className="site-icon-btn bg-[var(--accent)] px-[var(--space-4)] text-[var(--bg)] hover:brightness-110"
            >
              <Icon name="search" className="h-5 w-5" />
            </button>
          </div>
        </form>

        {!hasInput ? (
          <p className="text-[var(--text-muted)]">{dict.search.hint}</p>
        ) : results.length === 0 ? (
          <p className="text-[var(--text-muted)]">{dict.search.empty}</p>
        ) : (
          <>
            <ul className="flex flex-col gap-[var(--space-2)]">
              {results.map((memory) => (
                <li key={memory.id}>
                  <MemoryCard memory={memory} lang={lang} dict={dict} />
                </li>
              ))}
            </ul>
            {page > 1 || hasNext ? (
              <nav className="flex items-center justify-between">
                {page > 1 ? (
                  <Link
                    href={hrefWith(filters, page - 1)}
                    className="inline-flex min-h-11 items-center gap-[var(--space-1)] rounded-[var(--radius-sm)] border border-[var(--text-muted)]/30 px-[var(--space-3)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/40 hover:text-[var(--text)]"
                  >
                    <Icon name="arrow-left" className="h-4 w-4" />
                    {dict.search.previous}
                  </Link>
                ) : (
                  <span />
                )}
                {hasNext ? (
                  <Link
                    href={hrefWith(filters, page + 1)}
                    className="inline-flex min-h-11 items-center gap-[var(--space-1)] rounded-[var(--radius-sm)] border border-[var(--text-muted)]/30 px-[var(--space-3)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/40 hover:text-[var(--text)]"
                  >
                    {dict.search.next}
                    <Icon name="arrow-right" className="h-4 w-4" />
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            ) : null}
          </>
        )}
      </div>
    </PageShell>
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageFallback />}>
      <SearchView searchParams={searchParams} />
    </Suspense>
  );
}
