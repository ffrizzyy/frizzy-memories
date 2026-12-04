"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { GuestbookEntry } from "@/lib/db/guestbook";
import {
  moderateGuestbook,
  removeGuestbookEntry,
} from "@/lib/guestbook/actions";

const STATUS_STYLES: Record<GuestbookEntry["status"], string> = {
  pending: "bg-[var(--text-muted)]/10 text-[var(--text-muted)]",
  approved: "bg-[var(--accent)]/15 text-[var(--accent)]",
  rejected: "bg-[var(--accent-2)]/15 text-[var(--accent-2)]",
};

function formatWhen(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

type Busy = { id: string; action: string } | null;

export function GuestbookQueue({
  entries,
  personNames,
}: {
  entries: GuestbookEntry[];
  personNames: Record<string, string>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(
    entry: GuestbookEntry,
    action: "approve" | "reject" | "delete",
  ) {
    if (
      action === "delete" &&
      !window.confirm("Delete this message? This cannot be undone.")
    ) {
      return;
    }

    setError(null);
    setBusy({ id: entry.id, action });
    const result =
      action === "delete"
        ? await removeGuestbookEntry(entry.id)
        : await moderateGuestbook(
            entry.id,
            action === "approve" ? "approved" : "rejected",
          );

    if (!result.ok) {
      setError(result.error);
      setBusy(null);
      return;
    }
    setBusy(null);
    router.refresh();
  }

  function label(entry: GuestbookEntry, action: "approve" | "reject" | "delete") {
    if (busy?.id === entry.id && busy.action === action) {
      return action === "delete" ? "Deleting…" : "Saving…";
    }
    if (action === "approve") return "Approve";
    if (action === "reject") return "Reject";
    return "Delete";
  }

  return (
    <div className="flex flex-col gap-[var(--space-3)]">
      {error ? (
        <p role="alert" className="text-sm text-[var(--accent-2)]">
          {error}
        </p>
      ) : null}

      <ul className="flex flex-col gap-[var(--space-2)]">
        {entries.map((entry) => {
          const rowBusy = busy?.id === entry.id;
          return (
            <li
              key={entry.id}
              className="flex flex-col gap-[var(--space-2)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-3)]"
            >
              <div className="flex flex-wrap items-center gap-[var(--space-2)]">
                <span className="font-medium">{entry.name}</span>
                <span
                  className={`rounded-full px-[var(--space-2)] text-xs ${STATUS_STYLES[entry.status]}`}
                >
                  {entry.status}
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
              <div className="flex flex-wrap items-center gap-[var(--space-2)]">
                {entry.status !== "approved" ? (
                  <Button
                    onClick={() => void run(entry, "approve")}
                    disabled={rowBusy}
                  >
                    {label(entry, "approve")}
                  </Button>
                ) : null}
                {entry.status !== "rejected" ? (
                  <Button
                    variant="secondary"
                    onClick={() => void run(entry, "reject")}
                    disabled={rowBusy}
                  >
                    {label(entry, "reject")}
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  onClick={() => void run(entry, "delete")}
                  disabled={rowBusy}
                  className="text-[var(--accent-2)]"
                >
                  {label(entry, "delete")}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
