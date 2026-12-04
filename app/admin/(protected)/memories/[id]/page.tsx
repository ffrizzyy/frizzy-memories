import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { MemoryForm } from "@/components/admin/memory-form";
import {
  adminGetMemory,
  type AdminMemory,
} from "@/lib/db/memories";
import { listPeople } from "@/lib/db/people";
import { listTags } from "@/lib/db/tags";
import { mediaUrl } from "@/lib/storage/url";

const TYPE_LABELS: Record<AdminMemory["type"], string> = {
  photo: "Photo",
  video: "Video",
  story: "Story",
  voice: "Voice",
};

function mediaUrlsFor(memory: AdminMemory): Record<string, string> {
  const urls: Record<string, string> = {};
  for (const row of memory.media) {
    if (!row.storageKey) continue;
    const previewKey =
      row.kind === "image" ? (row.thumbKey ?? row.storageKey) : row.storageKey;
    const url = mediaUrl(previewKey);
    if (url) urls[previewKey] = url;
  }
  return urls;
}

async function MemoryEditor({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const [memory, people, tags] = await Promise.all([
    adminGetMemory(id),
    listPeople(true),
    listTags(),
  ]);
  if (!memory) notFound();
  return (
    <div className="flex flex-col gap-[var(--space-3)]">
      <p className="text-sm text-[var(--text-muted)]">
        Editing {memory.titleEn ?? memory.titleId ?? "untitled"}
        <span aria-hidden> · </span>
        {TYPE_LABELS[memory.type]}
        <span aria-hidden> · </span>
        /m/{memory.shareId}
      </p>
      <MemoryForm
        memory={memory}
        memoryId={memory.id}
        people={people}
        tags={tags}
        mediaUrls={mediaUrlsFor(memory)}
      />
    </div>
  );
}

export default function EditMemoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <h1 className="font-[var(--font-display)] text-2xl font-semibold">
        Edit memory
      </h1>
      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-muted)]">Loading memory…</p>
        }
      >
        <MemoryEditor params={params} />
      </Suspense>
    </section>
  );
}
