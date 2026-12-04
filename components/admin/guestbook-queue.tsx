"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/admin/icons";
import type { GuestbookEntry, GuestbookStatus } from "@/lib/db/guestbook";
import {
  moderateGuestbook,
  removeGuestbookEntry,
  restoreGuestbook,
} from "@/lib/guestbook/actions";

const STATUS_STYLES: Record<GuestbookStatus, string> = {
  pending: "bg-[var(--text-muted)]/10 text-[var(--text-muted)]",
  approved: "bg-[var(--accent)]/15 text-[var(--accent)]",
  rejected: "bg-[var(--accent-2)]/15 text-[var(--accent-2)]",
};

const STATUS_LABELS: Record<GuestbookStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Hidden",
};

const FILTERS: { value: "all" | GuestbookStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Hidden" },
];

function formatWhen(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

type Busy = { id: string; action: "approve" | "hide" | "undo" | "delete" } | null;

export function GuestbookQueue({
  entries,
  personNames,
}: {
  entries: GuestbookEntry[];
  personNames: Record<string, string>;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | GuestbookStatus>("all");
  const [overrides, setOverrides] = useState<Record<string, GuestbookStatus>>({});
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);

  const statusOf = (entry: GuestbookEntry): GuestbookStatus =>
    overrides[entry.id] ?? entry.status;

  function setStatus(entry: GuestbookEntry, status: GuestbookStatus | null) {
    setOverrides((current) => {
      const next = { ...current };
      if (status) next[entry.id] = status;
      else delete next[entry.id];
      return next;
    });
  }

  async function moderate(
    entry: GuestbookEntry,
    action: "approve" | "hide" | "undo",
  ) {
    setError(null);
    setBusy({ id: entry.id, action });
    const result =
      action === "undo"
        ? await restoreGuestbook(entry.id)
        : await moderateGuestbook(
            entry.id,
            action === "approve" ? "approved" : "rejected",
          );
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (action === "undo") {
      setStatus(entry, null);
      router.refresh();
      return;
    }
    setStatus(entry, action === "approve" ? "approved" : "rejected");
  }

  async function remove(entry: GuestbookEntry) {
    if (
      !window.confirm(
        "Delete this message? This cannot be undone.",
      )
    ) {
      return;
    }
    setError(null);
    setBusy({ id: entry.id, action: "delete" });
    const result = await removeGuestbookEntry(entry.id);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  const counts = {
    all: entries.length,
    pending: entries.filter((entry) => statusOf(entry) === "pending").length,
    approved: entries.filter((entry) => statusOf(entry) === "approved").length,
    rejected: entries.filter((entry) => statusOf(entry) === "rejected").length,
  };

  const visible = entries.filter(
    (entry) => filter === "all" || statusOf(entry) === filter,
  );

  return (
    <div className="flex flex-col gap-[var(--space-3)]">
      <div className="flex flex-wrap gap-[var(--space-1)]" role="group" aria-label="Filter messages">
        {FILTERS.map((option) => {
          const active = filter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(option.value)}
              className={`inline-flex min-h-9 items-center gap-1 rounded-full px-[var(--space-3)] text-xs font-medium transition-colors duration-[var(--motion-fast)] ${
                active
                  ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                  : "text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
              }`}
            >
              {option.label}
              <span className="text-[11px] opacity-70">{counts[option.value]}</span>
            </button>
          );
        })}
      </div>

      {error ? (
        <p role="alert" className="text-sm text-[var(--accent-2)]">
          {error}
        </p>
      ) : null}

      {visible.length === 0 ? (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--text-muted)]/30 p-[var(--space-6)] text-center">
          <p className="text-sm text-[var(--text-muted)]">
            {entries.length === 0
              ? "No messages yet. New guestbook messages appear here for approval."
              : "No messages in this filter."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-[var(--space-2)]">
          {visible.map((entry) => {
            const status = statusOf(entry);
            const rowBusy = busy?.id === entry.id;
            return (
              <li
                key={entry.id}
                className="flex flex-col gap-[var(--space-2)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-3)]"
              >
                <div className="flex flex-wrap items-center gap-[var(--space-2)]">
                  <span className="font-medium">{entry.name}</span>
                  <span
                    className={`rounded-full px-[var(--space-2)] py-0.5 text-xs ${STATUS_STYLES[status]}`}
                  >
                    {STATUS_LABELS[status]}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {entry.personId
                      ? `on ${personNames[entry.personId] ?? "a person"}`
                      : "General guestbook"}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {formatWhen(entry.createdAt)}
                  </span>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm">
                  {entry.message}
                </p>
                <div className="flex flex-wrap items-center gap-[var(--space-1)]">
                  {status !== "approved" ? (
                    <button
                      type="button"
                      onClick={() => void moderate(entry, "approve")}
                      disabled={rowBusy}
                      className="inline-flex min-h-9 items-center gap-1 rounded-full bg-[var(--accent)] px-[var(--space-3)] text-xs font-medium text-[var(--bg)] transition-[filter] duration-[var(--motion-fast)] hover:brightness-110 disabled:opacity-50"
                    >
                      <Icon name="check" className="h-4 w-4" />
                      {busy?.id === entry.id && busy.action === "approve"
                        ? "Saving…"
                        : "Approve"}
                    </button>
                  ) : null}
                  {status !== "rejected" ? (
                    <button
                      type="button"
                      onClick={() => void moderate(entry, "hide")}
                      disabled={rowBusy}
                      className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[var(--text-muted)]/25 px-[var(--space-3)] text-xs font-medium text-[var(--text)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--bg)] disabled:opacity-50"
                    >
                      <Icon name="x" className="h-4 w-4" />
                      {busy?.id === entry.id && busy.action === "hide"
                        ? "Saving…"
                        : "Hide"}
                    </button>
                  ) : null}
                  {status !== "pending" ? (
                    <button
                      type="button"
                      onClick={() => void moderate(entry, "undo")}
                      disabled={rowBusy}
                      className="inline-flex min-h-9 items-center gap-1 rounded-full px-[var(--space-3)] text-xs font-medium text-[var(--text-muted)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--bg)] hover:text-[var(--text)] disabled:opacity-50"
                    >
                      <Icon name="undo" className="h-4 w-4" />
                      {busy?.id === entry.id && busy.action === "undo"
                        ? "Undoing…"
                        : "Undo"}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => void remove(entry)}
                    disabled={rowBusy}
                    className="ml-auto inline-flex min-h-9 items-center gap-1 rounded-full px-[var(--space-3)] text-xs text-[var(--text-muted)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--bg)] hover:text-[var(--accent-2)] disabled:opacity-50"
                  >
                    <Icon name="trash" className="h-4 w-4" />
                    {busy?.id === entry.id && busy.action === "delete"
                      ? "Deleting…"
                      : "Delete"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
