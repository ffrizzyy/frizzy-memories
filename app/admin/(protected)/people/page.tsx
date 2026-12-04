import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Icon } from "@/components/admin/icons";
import {
  PeopleList,
  type ListedPerson,
} from "@/components/admin/people-list";
import { listPeopleCards } from "@/lib/db/people";
import { mediaUrl } from "@/lib/storage/url";

async function PeopleSection() {
  await connection();
  const cards = await listPeopleCards();
  const rows: ListedPerson[] = cards.map((card) => ({
    id: card.id,
    slug: card.slug,
    name: card.name,
    relationEn: card.relationEn,
    relationId: card.relationId,
    unlisted: card.unlisted,
    coverUrl: mediaUrl(card.coverKey),
  }));
  return <PeopleList people={rows} />;
}

export default function AdminPeoplePage() {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <div className="flex flex-wrap items-center gap-[var(--space-3)]">
        <div className="flex flex-col gap-[var(--space-1)]">
          <h1 className="font-[var(--font-display)] text-3xl font-semibold">
            People
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Family and friends that memories belong to.
          </p>
        </div>
        <Link
          href="/admin/people/new"
          className="ml-auto inline-flex min-h-11 items-center gap-[var(--space-2)] rounded-full bg-[var(--accent)] px-[var(--space-4)] text-sm font-medium text-[var(--bg)] transition-[filter] duration-[var(--motion-fast)] hover:brightness-110"
        >
          <Icon name="plus" className="h-4 w-4" />
          Add person
        </Link>
      </div>
      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-muted)]">Loading people…</p>
        }
      >
        <PeopleSection />
      </Suspense>
    </section>
  );
}
