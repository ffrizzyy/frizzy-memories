import { randomUUID } from "node:crypto";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { MemoryForm, type MemoryType } from "@/components/admin/memory-form";
import { listPeople } from "@/lib/db/people";
import { listTags } from "@/lib/db/tags";

const KINDS = ["photo", "video", "story", "voice"] as const;

function isMemoryType(value: string): value is MemoryType {
  return (KINDS as readonly string[]).includes(value);
}

async function MemoryComposer({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  await connection();
  const { type } = await params;
  if (!isMemoryType(type)) notFound();
  const [people, tags] = await Promise.all([listPeople(true), listTags()]);
  return (
    <MemoryForm
      memoryId={randomUUID()}
      people={people}
      tags={tags}
      initialType={type}
    />
  );
}

export default function NewTypedMemoryPage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <div className="flex flex-col gap-[var(--space-1)]">
        <h1 className="font-[var(--font-display)] text-3xl font-semibold">
          New memory
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Fill in what you have. Everything except a title is optional.
        </p>
      </div>
      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-muted)]">Loading people…</p>
        }
      >
        <MemoryComposer params={params} />
      </Suspense>
    </section>
  );
}
