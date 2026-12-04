import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import {
  PersonForm,
  type CoverOption,
} from "@/components/admin/person-form";
import { getPersonById, listCoverCandidates } from "@/lib/db/people";
import { mediaUrl } from "@/lib/storage/url";

async function PersonEditor({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const person = await getPersonById(id);
  if (!person) notFound();
  const coverCandidates: CoverOption[] = (
    await listCoverCandidates(person.id, person.coverMediaId)
  ).flatMap((candidate) => {
    const url = mediaUrl(candidate.thumbKey);
    if (!url) return [];
    return [
      {
        id: candidate.mediaId,
        url,
        label:
          candidate.altEn ??
          candidate.altId ??
          candidate.titleEn ??
          candidate.titleId ??
          "Photo",
      },
    ];
  });
  return (
    <div className="flex flex-col gap-[var(--space-3)]">
      <p className="text-sm text-[var(--text-muted)]">
        Editing {person.name}
        <span aria-hidden> · </span>/{person.slug}
      </p>
      <PersonForm person={person} coverCandidates={coverCandidates} />
    </div>
  );
}

export default function EditPersonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <h1 className="font-[var(--font-display)] text-2xl font-semibold">
        Edit person
      </h1>
      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-muted)]">Loading person…</p>
        }
      >
        <PersonEditor params={params} />
      </Suspense>
    </section>
  );
}
