"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/admin/icons";
import type { GuestbookEntry } from "@/lib/db/guestbook";
import {
  moderateGuestbook,
  restoreGuestbook,
} from "@/lib/guestbook/actions";

type Decision = "approved" | "rejected";

function formatWhen(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function PendingGuestbook({
  entries,
  personNames,
}: {
  entries: GuestbookEntry[];
  personNames: Record<string, string>;
}) {
  const router = useRouter();
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(entry: GuestbookEntry, status: Decision) {
    setError(null);
    setBusy(entry.id);
    const result = await moderateGuestbook(entry.id, status);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDecisions((current) => ({ ...current, [entry.id]: status }));
  }

  async function undo(entry: GuestbookEntry) {
    setError(null);
    setBusy(entry.id);
    const result = await restoreGuestbook(entry.id);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDecisions((current) => {
      const next = { ...current };
      delete next[entry.id];
      return next;
    });
    router.refresh();
  }

  if (entries.length === 0) {
    return (
      <p className="rounded-[var(--radius-sm)] bg-[var(--bg)]/50 px-[var(--space-3)] py-[var(--space-3)] text-sm text-[var(--text-muted)]">
        No messages waiting. Everything is up to date.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      {error ? (
        <p role="alert" className="text-sm text-[var(--accent-2)]">
          {error}
        </p>
      ) : null}
      <ul className="flex flex-col gap-[var(--space-2)]">
        {entries.map((entry) => {
          const decision = decisions[entry.id];
          const rowBusy = busy === entry.id;
          return (
            <li
              key={entry.id}
              className={`flex flex-col gap-[var(--space-2)] rounded-[var(--radius-sm)] bg-[var(--bg)]/50 p-[var(--space-3)] ${
                decision ? "opacity-60" : ""
              }`}
            >
              <div className="flex flex-wrap items-baseline gap-x-[var(--space-2)] gap-y-1">
                <span className="text-sm font-medium">{entry.name}</span>
                <span className="text-xs text-[var(--text-muted)]">
                  {entry.personId
                    ? `on ${personNames[entry.personId] ?? "a person"}`
                    : "General guestbook"}
                  <span aria-hidden> · </span>
                  {formatWhen(entry.createdAt)}
                </span>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm text-[var(--text)]">
                {entry.message}
              </p>
              {decision ? (
                <div className="flex flex-wrap items-center gap-[var(--space-2)]">
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--accent)]">
                    <Icon name="check" className="h-4 w-4" />
                    {decision === "approved" ? "Approved" : "Hidden"}
                  </span>
                  <button
                    type="button"
                    onClick={() => void undo(entry)}
                    disabled={rowBusy}
                    className="inline-flex min-h-9 items-center gap-1 rounded-full px-[var(--space-2)] text-xs font-medium text-[var(--text)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--surface)] disabled:opacity-50"
                  >
                    <Icon name="undo" className="h-4 w-4" />
                    {rowBusy ? "Undoing…" : "Undo"}
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-[var(--space-2)]">
                  <button
                    type="button"
                    onClick={() => void decide(entry, "approved")}
                    disabled={rowBusy}
                    className="inline-flex min-h-9 items-center gap-1 rounded-full bg-[var(--accent)] px-[var(--space-3)] text-xs font-medium text-[var(--bg)] transition-[filter] duration-[var(--motion-fast)] hover:brightness-110 disabled:opacity-50"
                  >
                    <Icon name="check" className="h-4 w-4" />
                    {rowBusy ? "Saving…" : "Approve"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void decide(entry, "rejected")}
                    disabled={rowBusy}
                    className="inline-flex min-h-9 items-center gap-1 rounded-full px-[var(--space-3)] text-xs text-[var(--text-muted)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--surface)] hover:text-[var(--text)] disabled:opacity-50"
                  >
                    <Icon name="x" className="h-4 w-4" />
                    Hide
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
