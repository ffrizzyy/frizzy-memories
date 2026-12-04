import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { MemoryCard } from "@/components/memory/memory-card";
import { PageFallback, PageShell } from "@/components/site/page-shell";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page-header";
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
        <PageHeader title={dict.search.title} icon="search" />

        <form action="/search" method="get" className="site-search-form">
          <label className="site-search-field">
            <span className="site-search-label">
              <Icon name="search" className="h-3.5 w-3.5" />
              {dict.search.query}
            </span>
            <Icon name="search" className="site-search-icon h-4 w-4" />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder={dict.search.queryPlaceholder}
              className="site-search-input"
            />
          </label>

          <div className="site-search-row">
            <label className="site-search-field">
              <span className="site-search-label">
                <Icon name="people" className="h-3.5 w-3.5" />
                {dict.search.person}
              </span>
              <select
                name="person"
                defaultValue={person}
                className="site-search-select"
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
              <Icon
                name="chevron-right"
                className="site-search-chevron h-4 w-4"
              />
            </label>

            <label className="site-search-field">
              <span className="site-search-label">
                <Icon name="tag" className="h-3.5 w-3.5" />
                {dict.search.tag}
              </span>
              <select
                name="tag"
                defaultValue={tag}
                className="site-search-select"
              >
                <option value="">{dict.search.anyTag}</option>
                {tag && !tags.some((item) => item.slug === tag) ? (
                  <option value={tag}>{tag}</option>
                ) : null}
                {tags.map((item) => (
                  <option key={item.id} value={item.slug}>
                    {pick(
                      item.labelEn ?? item.slug,
                      item.labelId ?? item.slug,
                      lang,
                    ).text}
                  </option>
                ))}
              </select>
              <Icon
                name="chevron-right"
                className="site-search-chevron h-4 w-4"
              />
            </label>

            <button type="submit" className="site-search-submit">
              <Icon name="search" className="h-4 w-4" />
              {dict.search.submit}
            </button>
          </div>
        </form>

        {!hasInput ? (
          <div className="flex flex-col gap-[var(--space-4)]">
            <div className="site-empty">
              <Icon name="search" className="site-float h-5 w-5" />
              <p>{dict.search.hint}</p>
            </div>

            {people.length > 0 ? (
              <div className="site-suggestions">
                <span className="site-suggestions-label">
                  <Icon name="people" className="h-3.5 w-3.5" />
                  {dict.memory.people}
                </span>
                {people.slice(0, 8).map((item) => (
                  <Link
                    key={item.id}
                    href={`/search?person=${encodeURIComponent(item.slug)}`}
                    className="site-suggestion"
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            ) : null}

            {tags.length > 0 ? (
              <div className="site-suggestions">
                <span className="site-suggestions-label">
                  <Icon name="tag" className="h-3.5 w-3.5" />
                  {dict.memory.tags}
                </span>
                {tags.slice(0, 8).map((item) => (
                  <Link
                    key={item.id}
                    href={`/search?tag=${encodeURIComponent(item.slug)}`}
                    className="site-suggestion"
                  >
                    {pick(
                      item.labelEn ?? item.slug,
                      item.labelId ?? item.slug,
                      lang,
                    ).text}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        ) : results.length === 0 ? (
          <div className="site-empty">
            <Icon name="x" className="h-5 w-5" />
            <p>{dict.search.empty}</p>
          </div>
        ) : (
          <>
            <ul className="site-memory-grid">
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
                    className="inline-flex min-h-11 items-center gap-[var(--space-1)] rounded-full border border-[var(--text-muted)]/30 px-[var(--space-3)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/40 hover:text-[var(--text)]"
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
                    className="inline-flex min-h-11 items-center gap-[var(--space-1)] rounded-full border border-[var(--text-muted)]/30 px-[var(--space-3)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/40 hover:text-[var(--text)]"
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
