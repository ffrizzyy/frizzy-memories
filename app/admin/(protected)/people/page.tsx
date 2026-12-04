import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { listPeople } from "@/lib/db/people";

function Initial({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--bg)] font-[var(--font-display)] text-sm font-semibold text-[var(--accent)]"
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

async function PeopleList() {
  await connection();
  const people = await listPeople(true);

  if (people.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--text-muted)]/30 p-[var(--space-6)] text-center">
        <p className="text-sm text-[var(--text-muted)]">
          No people yet. Add the first person, then attach memories to them.
        </p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-[var(--space-2)]">
      {people.map((person) => (
        <li key={person.id}>
          <Link
            href={`/admin/people/${person.id}`}
            className="flex min-h-14 items-center gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] px-[var(--space-4)] py-[var(--space-2)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/40"
          >
            <Initial name={person.name} />
            <span className="flex min-w-0 flex-col">
              <span className="flex flex-wrap items-center gap-[var(--space-2)]">
                <span className="font-medium">{person.name}</span>
                {person.unlisted ? (
                  <span className="rounded-full border border-[var(--text-muted)]/30 px-[var(--space-2)] py-0.5 text-xs text-[var(--text-muted)]">
                    Hidden
                  </span>
                ) : null}
              </span>
              <span className="truncate text-xs text-[var(--text-muted)]">
                {person.relationEn ?? person.relationId}
                <span aria-hidden> · </span>/{person.slug}
              </span>
            </span>
            <span className="ml-auto text-sm text-[var(--accent)]">Edit</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function AdminPeoplePage() {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <div className="flex flex-wrap items-center gap-[var(--space-3)]">
        <div className="flex flex-col gap-[var(--space-1)]">
          <h1 className="font-[var(--font-display)] text-2xl font-semibold">
            People
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Family and friends that memories belong to.
          </p>
        </div>
        <Link
          href="/admin/people/new"
          className="ml-auto inline-flex min-h-11 items-center rounded-full bg-[var(--accent)] px-[var(--space-4)] text-sm font-medium text-[var(--bg)] hover:brightness-110"
        >
          Add person
        </Link>
      </div>
      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-muted)]">Loading people…</p>
        }
      >
        <PeopleList />
      </Suspense>
    </section>
  );
}
