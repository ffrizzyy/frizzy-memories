import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { adminListMemories, type Memory } from "@/lib/db/memories";
import { formatMemoryDate } from "@/lib/lang";

const TYPE_LABELS: Record<Memory["type"], string> = {
  photo: "Photo",
  video: "Video",
  story: "Story",
  voice: "Voice",
};

function memoryTitle(memory: Memory): string {
  return memory.titleEn ?? memory.titleId ?? "Untitled memory";
}

async function MemoryList() {
  await connection();
  const memories = await adminListMemories();

  if (memories.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--text-muted)]/30 p-[var(--space-6)] text-center">
        <p className="text-sm text-[var(--text-muted)]">
          No memories yet. Add the first one above.
        </p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-[var(--space-2)]">
      {memories.map((memory) => (
        <li key={memory.id}>
          <Link
            href={`/admin/memories/${memory.id}`}
            className="flex flex-col gap-[var(--space-1)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-3)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/40"
          >
            <span className="flex flex-wrap items-center gap-[var(--space-2)]">
              <span className="text-xs uppercase tracking-wide text-[var(--accent)]">
                {TYPE_LABELS[memory.type]}
              </span>
              <span className="text-xs text-[var(--text-muted)]">
                {formatMemoryDate(memory.occurredOn, memory.datePrecision, "en")}
              </span>
              {memory.published ? null : (
                <span className="rounded-full bg-[var(--accent-2)]/15 px-[var(--space-2)] text-xs text-[var(--accent-2)]">
                  Not published
                </span>
              )}
            </span>
            <span className="font-medium">{memoryTitle(memory)}</span>
            <span className="text-xs text-[var(--text-muted)]">
              /m/{memory.shareId}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function AdminMemoriesPage() {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <div className="flex flex-wrap items-start justify-between gap-[var(--space-3)]">
        <div className="flex flex-col gap-[var(--space-1)]">
          <h1 className="font-[var(--font-display)] text-2xl font-semibold">
            Memories
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Photos, videos, stories and voice notes, newest first.
          </p>
        </div>
        <Link
          href="/admin/memories/new"
          className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--bg)] transition-colors duration-[var(--motion-fast)] hover:brightness-110"
        >
          New memory
        </Link>
      </div>

      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-muted)]">Loading memories…</p>
        }
      >
        <MemoryList />
      </Suspense>
    </section>
  );
}
