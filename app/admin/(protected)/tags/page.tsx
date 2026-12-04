import { Suspense } from "react";
import { connection } from "next/server";
import { TagForm } from "@/components/admin/tag-form";
import { TagRow } from "@/components/admin/tag-row";
import { cardClass } from "@/components/admin/form";
import { listTags } from "@/lib/db/tags";

async function TagList() {
  await connection();
  const tags = await listTags();

  if (tags.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--text-muted)]/30 p-[var(--space-6)] text-center">
        <p className="text-sm text-[var(--text-muted)]">
          No tags yet. Add the first one above.
        </p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-[var(--space-2)]">
      {tags.map((tag) => (
        <TagRow key={tag.id} tag={tag} />
      ))}
    </ul>
  );
}

export default function AdminTagsPage() {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <div className="flex flex-col gap-[var(--space-1)]">
        <h1 className="font-[var(--font-display)] text-2xl font-semibold">
          Tags
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Small themes that connect memories, like Childhood or Travel.
        </p>
      </div>

      <div className={cardClass}>
        <h2 className="text-sm font-semibold">Add a tag</h2>
        <TagForm />
      </div>

      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-muted)]">Loading tags…</p>
        }
      >
        <TagList />
      </Suspense>
    </section>
  );
}
