import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Icon } from "@/components/admin/icons";
import {
  MemoryList,
  type ListedMemory,
} from "@/components/admin/memory-list";
import { adminListMemoryCards } from "@/lib/db/memories";
import { mediaUrl } from "@/lib/storage/url";

async function MemoryListSection() {
  await connection();
  const cards = await adminListMemoryCards();
  const rows: ListedMemory[] = cards.map((card) => ({
    id: card.id,
    shareId: card.shareId,
    type: card.type,
    titleEn: card.titleEn,
    titleId: card.titleId,
    occurredOn: card.occurredOn,
    datePrecision: card.datePrecision,
    published: card.published,
    thumbUrl: mediaUrl(card.coverKey),
  }));
  return <MemoryList memories={rows} />;
}

export default function AdminMemoriesPage() {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <div className="flex flex-wrap items-start justify-between gap-[var(--space-3)]">
        <div className="flex flex-col gap-[var(--space-1)]">
          <h1 className="font-[var(--font-display)] text-3xl font-semibold">
            Memories
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Photos, videos, stories and voice notes, newest first.
          </p>
        </div>
        <Link
          href="/admin/memories/new"
          className="inline-flex min-h-11 items-center gap-[var(--space-2)] rounded-full bg-[var(--accent)] px-[var(--space-4)] text-sm font-medium text-[var(--bg)] transition-[filter] duration-[var(--motion-fast)] hover:brightness-110"
        >
          <Icon name="plus" className="h-4 w-4" />
          New memory
        </Link>
      </div>

      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-muted)]">Loading memories…</p>
        }
      >
        <MemoryListSection />
      </Suspense>
    </section>
  );
}
