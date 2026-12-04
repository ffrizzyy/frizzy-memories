import { randomUUID } from "node:crypto";
import { Suspense } from "react";
import { connection } from "next/server";
import { MemoryForm } from "@/components/admin/memory-form";
import { listPeople } from "@/lib/db/people";
import { listTags } from "@/lib/db/tags";

async function MemoryComposer() {
  await connection();
  const [people, tags] = await Promise.all([listPeople(true), listTags()]);
  return (
    <MemoryForm memoryId={randomUUID()} people={people} tags={tags} />
  );
}

export default function NewMemoryPage() {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <h1 className="font-[var(--font-display)] text-2xl font-semibold">
        New memory
      </h1>
      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-muted)]">Loading people…</p>
        }
      >
        <MemoryComposer />
      </Suspense>
    </section>
  );
}
