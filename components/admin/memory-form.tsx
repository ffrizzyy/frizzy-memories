"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Field,
  SectionTitle,
  cardClass,
  inputClass,
} from "@/components/admin/form";
import {
  PhotoPicker,
  VoicePicker,
  YouTubePicker,
  type AudioDraft,
  type ImageDraft,
} from "@/components/admin/memory-media";
import type { AdminMemory } from "@/lib/db/memories";
import type { Person } from "@/lib/db/people";
import type { Tag } from "@/lib/db/tags";
import { parseYouTubeId } from "@/lib/media/youtube";
import { removeMemory, saveMemory } from "@/lib/memories/actions";
import type { MemoryFormState } from "@/lib/memories/form";

export type MemoryType = "photo" | "video" | "story" | "voice";

const initialState: MemoryFormState = { status: "idle" };

const TYPES: { value: MemoryType; label: string; hint: string }[] = [
  { value: "photo", label: "Photo", hint: "One or more pictures." },
  { value: "video", label: "Video", hint: "A link to a YouTube video." },
  { value: "story", label: "Story", hint: "Words only, no media." },
  { value: "voice", label: "Voice", hint: "A recorded voice note." },
];

function imageDrafts(
  memory: AdminMemory | undefined,
  mediaUrls: Record<string, string>,
): ImageDraft[] {
  if (!memory) return [];
  return memory.media
    .filter((row) => row.kind === "image" && row.storageKey)
    .map((row) => ({
      localId: row.id,
      storageKey: row.storageKey as string,
      thumbKey: row.thumbKey,
      width: row.width,
      height: row.height,
      bytes: row.bytes,
      altEn: row.altEn ?? "",
      altId: row.altId ?? "",
      thumbUrl: row.thumbKey
        ? (mediaUrls[row.thumbKey] ?? null)
        : (mediaUrls[row.storageKey as string] ?? null),
    }));
}

function audioDraft(
  memory: AdminMemory | undefined,
  mediaUrls: Record<string, string>,
): AudioDraft | null {
  const row = memory?.media.find(
    (item) => item.kind === "audio" && item.storageKey,
  );
  if (!row || !row.storageKey) return null;
  return {
    localId: row.id,
    storageKey: row.storageKey,
    bytes: row.bytes,
    durationS: row.durationS,
    audioUrl: mediaUrls[row.storageKey] ?? null,
  };
}

function youtubeDraft(memory: AdminMemory | undefined): string {
  const row = memory?.media.find(
    (item) => item.kind === "youtube" && item.youtubeId,
  );
  return row?.youtubeId ? `https://youtu.be/${row.youtubeId}` : "";
}

function mediaPayload(
  type: MemoryType,
  images: ImageDraft[],
  audio: AudioDraft | null,
  youtube: string,
): unknown[] {
  if (type === "photo") {
    return images.map((item, index) => ({
      kind: "image",
      storageKey: item.storageKey,
      thumbKey: item.thumbKey,
      width: item.width,
      height: item.height,
      bytes: item.bytes,
      altEn: item.altEn.trim() || null,
      altId: item.altId.trim() || null,
      sort: index,
    }));
  }
  if (type === "voice") {
    return audio
      ? [
          {
            kind: "audio",
            storageKey: audio.storageKey,
            bytes: audio.bytes,
            durationS: audio.durationS,
            sort: 0,
          },
        ]
      : [];
  }
  if (type === "video") {
    const youtubeId = parseYouTubeId(youtube);
    return youtubeId ? [{ kind: "youtube", youtubeId, sort: 0 }] : [];
  }
  return [];
}

function pickerLabel(en: string | null, id: string | null, slug: string): string {
  return en?.trim() || id?.trim() || slug;
}

export function MemoryForm({
  memory,
  memoryId,
  people,
  tags,
  mediaUrls = {},
  initialType,
}: {
  memory?: AdminMemory;
  memoryId: string;
  people: Person[];
  tags: Tag[];
  mediaUrls?: Record<string, string>;
  initialType?: MemoryType;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<MemoryFormState, FormData>(
    saveMemory,
    initialState,
  );
  const [type, setType] = useState<MemoryType>(
    memory?.type ?? initialType ?? "photo",
  );
  const [images, setImages] = useState<ImageDraft[]>(() =>
    imageDrafts(memory, mediaUrls),
  );
  const [audio, setAudio] = useState<AudioDraft | null>(() =>
    audioDraft(memory, mediaUrls),
  );
  const [youtube, setYoutube] = useState(() => youtubeDraft(memory));
  const [uploading, setUploading] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const errorOf = (name: string) => state.fieldErrors?.[name]?.[0];
  const busy = uploading > 0;

  function bumpUploading(delta: number) {
    setUploading((count) => Math.max(0, count + delta));
  }

  async function handleDelete() {
    if (!memory) return;
    if (
      !window.confirm(
        "Delete this memory? Its photos and recordings are removed too. This cannot be undone.",
      )
    ) {
      return;
    }
    setDeleteError(null);
    setDeleting(true);
    const result = await removeMemory(memory.id);
    if (result.ok) {
      router.push("/admin/memories");
      router.refresh();
      return;
    }
    setDeleting(false);
    setDeleteError(result.error);
  }

  return (
    <form
      action={formAction}
      className="flex w-full max-w-2xl flex-col gap-[var(--space-4)]"
    >
      {memory ? <input type="hidden" name="id" value={memory.id} /> : null}
      <input type="hidden" name="memoryId" value={memoryId} />
      <input
        type="hidden"
        name="media"
        value={JSON.stringify(mediaPayload(type, images, audio, youtube))}
      />

      <section className={cardClass}>
        <SectionTitle title="Type" hint="What kind of memory is this?" />
        <fieldset>
          <legend className="sr-only">Memory type</legend>
          <div className="flex flex-wrap gap-[var(--space-2)]">
            {TYPES.map((option) => (
              <label
                key={option.value}
                className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-[var(--space-3)] text-sm transition-colors duration-[var(--motion-fast)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--accent)] ${
                  type === option.value
                    ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                    : "border-[var(--text-muted)]/30 text-[var(--text)]"
                }`}
              >
                <input
                  type="radio"
                  name="type"
                  value={option.value}
                  checked={type === option.value}
                  onChange={() => setType(option.value)}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="text-xs text-[var(--text-muted)]">
          {TYPES.find((option) => option.value === type)?.hint}
        </p>
        {errorOf("type") ? (
          <p className="text-xs text-[var(--accent-2)]">{errorOf("type")}</p>
        ) : null}
      </section>

      <section className={cardClass}>
        <SectionTitle
          title="The memory"
          hint="A title in at least one language. Everything else is optional."
        />
        <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
          <Field label="Title — English" name="titleEn" error={errorOf("titleEn")}>
            <input
              id="titleEn"
              name="titleEn"
              maxLength={200}
              defaultValue={memory?.titleEn ?? ""}
              className={inputClass}
              placeholder="The first beach trip"
            />
          </Field>
          <Field label="Title — Indonesian" name="titleId" error={errorOf("titleId")}>
            <input
              id="titleId"
              name="titleId"
              maxLength={200}
              defaultValue={memory?.titleId ?? ""}
              className={inputClass}
              placeholder="Liburan pantai pertama"
            />
          </Field>
        </div>
        <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
          <Field label="Story — English" name="bodyEn">
            <textarea
              id="bodyEn"
              name="bodyEn"
              rows={5}
              defaultValue={memory?.bodyEn ?? ""}
              className={`${inputClass} py-[var(--space-2)]`}
            />
          </Field>
          <Field label="Story — Indonesian" name="bodyId">
            <textarea
              id="bodyId"
              name="bodyId"
              rows={5}
              defaultValue={memory?.bodyId ?? ""}
              className={`${inputClass} py-[var(--space-2)]`}
            />
          </Field>
        </div>
      </section>

      <section className={cardClass}>
        <SectionTitle title="When" />
        <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
          <Field
            label="Date"
            name="occurredOn"
            error={errorOf("occurredOn")}
            hint="Pick any day; a looser precision keeps only the month or year."
          >
            <input
              id="occurredOn"
              name="occurredOn"
              type="date"
              required
              defaultValue={memory?.occurredOn ?? ""}
              className={inputClass}
            />
          </Field>
          <Field label="Precision" name="datePrecision">
            <select
              id="datePrecision"
              name="datePrecision"
              defaultValue={memory?.datePrecision ?? "day"}
              className={inputClass}
            >
              <option value="day">Exact day</option>
              <option value="month">Month only</option>
              <option value="year">Year only</option>
            </select>
          </Field>
        </div>
      </section>

      <section className={cardClass}>
        <SectionTitle
          title="Media"
          hint={
            type === "story"
              ? "A story has no photos, video or audio."
              : "Media is uploaded before you save, so you can check it here."
          }
        />
        {type === "photo" ? (
          <PhotoPicker
            memoryId={memoryId}
            items={images}
            onChange={setImages}
            disabled={pending || deleting}
            onBusyChange={bumpUploading}
          />
        ) : null}
        {type === "video" ? (
          <YouTubePicker
            value={youtube}
            onChange={setYoutube}
            disabled={pending || deleting}
          />
        ) : null}
        {type === "voice" ? (
          <VoicePicker
            memoryId={memoryId}
            item={audio}
            onChange={setAudio}
            disabled={pending || deleting}
            onBusyChange={bumpUploading}
          />
        ) : null}
        {errorOf("media") ? (
          <p className="text-xs text-[var(--accent-2)]">{errorOf("media")}</p>
        ) : null}
      </section>

      <section className={cardClass}>
        <SectionTitle
          title="People"
          hint="Who is this memory about?"
        />
        {people.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            No people yet.{" "}
            <Link href="/admin/people" className="underline">
              Add someone first
            </Link>
            .
          </p>
        ) : (
          <fieldset className="grid gap-[var(--space-2)] sm:grid-cols-2">
            <legend className="sr-only">People</legend>
            {people.map((person) => (
              <label
                key={person.id}
                className="flex min-h-11 cursor-pointer items-center gap-[var(--space-2)] text-sm"
              >
                <input
                  type="checkbox"
                  name="personIds"
                  value={person.id}
                  defaultChecked={memory?.personIds.includes(person.id) ?? false}
                  className="h-5 w-5 shrink-0 accent-[var(--accent)]"
                />
                <span>{person.name}</span>
                {person.relationEn ?? person.relationId ? (
                  <span className="text-xs text-[var(--text-muted)]">
                    {person.relationEn ?? person.relationId}
                  </span>
                ) : null}
              </label>
            ))}
          </fieldset>
        )}
      </section>

      <section className={cardClass}>
        <SectionTitle title="Tags" hint="Themes that connect several memories." />
        {tags.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            No tags yet.{" "}
            <Link href="/admin/tags" className="underline">
              Add one first
            </Link>
            .
          </p>
        ) : (
          <fieldset className="grid gap-[var(--space-2)] sm:grid-cols-2">
            <legend className="sr-only">Tags</legend>
            {tags.map((tag) => (
              <label
                key={tag.id}
                className="flex min-h-11 cursor-pointer items-center gap-[var(--space-2)] text-sm"
              >
                <input
                  type="checkbox"
                  name="tagIds"
                  value={tag.id}
                  defaultChecked={memory?.tagIds.includes(tag.id) ?? false}
                  className="h-5 w-5 shrink-0 accent-[var(--accent)]"
                />
                <span>{pickerLabel(tag.labelEn, tag.labelId, tag.slug)}</span>
              </label>
            ))}
          </fieldset>
        )}
      </section>

      <section className={cardClass}>
        <label className="flex cursor-pointer items-start gap-[var(--space-3)]">
          <input
            type="checkbox"
            name="published"
            defaultChecked={memory?.published ?? true}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]"
          />
          <span className="flex flex-col gap-[var(--space-1)]">
            <span className="text-sm font-medium">Published</span>
            <span className="text-xs text-[var(--text-muted)]">
              Unpublished memories stay hidden from everyone but you.
            </span>
          </span>
        </label>
      </section>

      <div className="flex flex-wrap items-center gap-[var(--space-3)]">
        <Button type="submit" disabled={pending || deleting || busy}>
          {busy
            ? "Uploading…"
            : pending
              ? "Saving…"
              : memory
                ? "Save changes"
                : "Create memory"}
        </Button>
        {memory ? (
          <Button
            variant="ghost"
            onClick={() => void handleDelete()}
            disabled={pending || deleting || busy}
            className="text-[var(--accent-2)]"
          >
            {deleting ? "Deleting…" : "Delete memory"}
          </Button>
        ) : null}
        {state.status === "error" && state.message ? (
          <p role="alert" className="text-sm text-[var(--accent-2)]">
            {state.message}
          </p>
        ) : null}
        {state.status === "saved" ? (
          <p role="status" className="text-sm text-[var(--accent)]">
            {state.message}
          </p>
        ) : null}
        {deleteError ? (
          <p role="alert" className="text-sm text-[var(--accent-2)]">
            {deleteError}
          </p>
        ) : null}
      </div>
    </form>
  );
}
