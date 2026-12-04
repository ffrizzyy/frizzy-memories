"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Icon, type IconName } from "@/components/admin/icons";
import { removeMemory } from "@/lib/memories/actions";
import { formatMemoryDate } from "@/lib/lang";

export type ListedMemory = {
  id: string;
  shareId: string;
  type: "photo" | "video" | "story" | "voice";
  titleEn: string | null;
  titleId: string | null;
  occurredOn: string;
  datePrecision: "day" | "month" | "year";
  published: boolean;
  thumbUrl: string | null;
};

const TYPE_LABELS: Record<ListedMemory["type"], string> = {
  photo: "Photo",
  video: "Video",
  story: "Story",
  voice: "Voice",
};

const TYPE_ICONS: Record<ListedMemory["type"], IconName> = {
  photo: "photo",
  video: "video",
  story: "story",
  voice: "voice",
};

function memoryTitle(memory: ListedMemory): string {
  return memory.titleEn ?? memory.titleId ?? "Untitled memory";
}

export function MemoryList({ memories }: { memories: ListedMemory[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<"all" | ListedMemory["type"]>("all");
  const [visibility, setVisibility] = useState<"all" | "published" | "draft">(
    "all",
  );
  const [copied, setCopied] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return memories.filter((memory) => {
      if (type !== "all" && memory.type !== type) return false;
      if (visibility === "published" && !memory.published) return false;
      if (visibility === "draft" && memory.published) return false;
      if (!needle) return true;
      const haystack = [memory.titleEn, memory.titleId, memory.shareId]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [memories, query, type, visibility]);

  async function copyLink(memory: ListedMemory) {
    setError(null);
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/m/${memory.shareId}`,
      );
      setCopied(memory.id);
      window.setTimeout(() => {
        setCopied((current) => (current === memory.id ? null : current));
      }, 2000);
    } catch {
      setError("Could not copy the link. Open the memory and copy it there.");
    }
  }

  async function handleDelete(memory: ListedMemory) {
    if (
      !window.confirm(
        `Delete “${memoryTitle(memory)}”? Its photos and recordings are removed too. This cannot be undone.`,
      )
    ) {
      return;
    }
    setError(null);
    setDeleting(memory.id);
    const result = await removeMemory(memory.id);
    setDeleting(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-[var(--space-3)]">
      <div className="flex flex-wrap items-center gap-[var(--space-2)]">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="memory-search" className="sr-only">
            Search memories
          </label>
          <Icon
            name="search"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            id="memory-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search titles or links"
            className="min-h-11 w-full rounded-[var(--radius-sm)] border border-[var(--text-muted)]/25 bg-[var(--bg)]/70 pl-9 pr-[var(--space-3)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/70"
          />
        </div>
        <label className="sr-only" htmlFor="memory-type">
          Filter by type
        </label>
        <select
          id="memory-type"
          value={type}
          onChange={(event) => setType(event.target.value as typeof type)}
          className="min-h-11 rounded-[var(--radius-sm)] border border-[var(--text-muted)]/25 bg-[var(--bg)]/70 px-[var(--space-3)] text-sm text-[var(--text)]"
        >
          <option value="all">All types</option>
          <option value="photo">Photo</option>
          <option value="video">Video</option>
          <option value="story">Story</option>
          <option value="voice">Voice</option>
        </select>
        <label className="sr-only" htmlFor="memory-visibility">
          Filter by visibility
        </label>
        <select
          id="memory-visibility"
          value={visibility}
          onChange={(event) =>
            setVisibility(event.target.value as typeof visibility)
          }
          className="min-h-11 rounded-[var(--radius-sm)] border border-[var(--text-muted)]/25 bg-[var(--bg)]/70 px-[var(--space-3)] text-sm text-[var(--text)]"
        >
          <option value="all">All status</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
        </select>
      </div>

      <p className="text-xs text-[var(--text-muted)]">
        {visible.length === memories.length
          ? `${memories.length} ${memories.length === 1 ? "memory" : "memories"}`
          : `${visible.length} of ${memories.length} memories`}
      </p>

      {error ? (
        <p role="alert" className="text-sm text-[var(--accent-2)]">
          {error}
        </p>
      ) : null}

      {visible.length === 0 ? (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--text-muted)]/30 p-[var(--space-6)] text-center">
          <p className="text-sm text-[var(--text-muted)]">
            {memories.length === 0
              ? "No memories yet. Add the first one above."
              : "No memories match these filters."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-[var(--space-2)]">
          {visible.map((memory) => {
            const rowBusy = deleting === memory.id;
            return (
              <li
                key={memory.id}
                className="flex items-center gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-2)] pr-[var(--space-3)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/40"
              >
                <Link
                  href={`/admin/memories/${memory.id}`}
                  className="shrink-0"
                  aria-label={`Edit ${memoryTitle(memory)}`}
                >
                  {memory.thumbUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- remote bucket thumbs, not next/image assets
                    <img
                      src={memory.thumbUrl}
                      alt=""
                      loading="lazy"
                      className="h-16 w-16 rounded-[var(--radius-sm)] object-cover"
                    />
                  ) : (
                    <span className="grid h-16 w-16 place-items-center rounded-[var(--radius-sm)] bg-[var(--bg)] text-[var(--text-muted)]">
                      <Icon name={TYPE_ICONS[memory.type]} />
                    </span>
                  )}
                </Link>
                <Link
                  href={`/admin/memories/${memory.id}`}
                  className="flex min-w-0 flex-1 flex-col gap-0.5"
                >
                  <span className="flex flex-wrap items-center gap-[var(--space-2)]">
                    <span className="truncate text-sm font-medium">
                      {memoryTitle(memory)}
                    </span>
                    {memory.published ? null : (
                      <span className="rounded-full bg-[var(--accent-2)]/15 px-[var(--space-2)] py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--accent-2)]">
                        Draft
                      </span>
                    )}
                  </span>
                  <span className="truncate text-xs text-[var(--text-muted)]">
                    {TYPE_LABELS[memory.type]}
                    <span aria-hidden> · </span>
                    {formatMemoryDate(memory.occurredOn, memory.datePrecision, "en")}
                    <span aria-hidden> · </span>
                    /m/{memory.shareId}
                  </span>
                </Link>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => void copyLink(memory)}
                    aria-label={`Copy link to ${memoryTitle(memory)}`}
                    title="Copy link"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--bg)] hover:text-[var(--text)]"
                  >
                    <Icon
                      name={copied === memory.id ? "check" : "copy"}
                      className="h-[18px] w-[18px]"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(memory)}
                    disabled={rowBusy}
                    aria-label={`Delete ${memoryTitle(memory)}`}
                    title="Delete"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--bg)] hover:text-[var(--accent-2)] disabled:opacity-50"
                  >
                    <Icon name="trash" className="h-[18px] w-[18px]" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p aria-live="polite" className="sr-only">
        {copied ? "Link copied." : ""}
      </p>
    </div>
  );
}
