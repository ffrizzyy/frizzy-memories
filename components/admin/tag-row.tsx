"use client";

import { useState } from "react";
import { TagForm } from "@/components/admin/tag-form";
import type { Tag } from "@/lib/db/tags";
import { removeTag } from "@/lib/tags/actions";

export function TagRow({ tag }: { tag: Tag }) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const label = tag.labelEn ?? tag.labelId ?? tag.slug;

  async function handleDelete() {
    if (!window.confirm(`Delete the tag “${label}”?`)) return;
    setDeleting(true);
    setError(null);
    const result = await removeTag(tag.id);
    setDeleting(false);
    if (!result.ok) setError(result.error);
  }

  return (
    <li className="rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)]">
      <div className="flex flex-wrap items-center gap-[var(--space-2)] px-[var(--space-4)] py-[var(--space-2)]">
        <span className="flex min-w-0 flex-col">
          <span className="font-medium">{label}</span>
          <span className="truncate text-xs text-[var(--text-muted)]">
            /{tag.slug}
          </span>
        </span>
        <div className="ml-auto flex items-center gap-[var(--space-1)]">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            className="inline-flex min-h-11 items-center rounded-full px-[var(--space-3)] text-sm text-[var(--accent)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--bg)]"
          >
            {open ? "Close" : "Edit"}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex min-h-11 items-center rounded-full px-[var(--space-3)] text-sm text-[var(--accent-2)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--bg)] disabled:opacity-50"
          >
            {deleting ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
      {error ? (
        <p
          role="alert"
          className="px-[var(--space-4)] pb-[var(--space-3)] text-sm text-[var(--accent-2)]"
        >
          {error}
        </p>
      ) : null}
      {open ? (
        <div className="border-t border-[var(--text-muted)]/15 px-[var(--space-4)] py-[var(--space-3)]">
          <TagForm tag={tag} />
        </div>
      ) : null}
    </li>
  );
}
