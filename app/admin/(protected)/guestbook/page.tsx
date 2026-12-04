import { Suspense } from "react";
import { connection } from "next/server";
import { GuestbookQueue } from "@/components/admin/guestbook-queue";
import {
  adminListGuestbook,
  type GuestbookEntry,
} from "@/lib/db/guestbook";
import { listPeople } from "@/lib/db/people";

const STATUS_ORDER: Record<GuestbookEntry["status"], number> = {
  pending: 0,
  approved: 1,
  rejected: 2,
};

function sortForReview(entries: GuestbookEntry[]): GuestbookEntry[] {
  return [...entries].sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

async function GuestbookSection() {
  await connection();
  const [entries, people] = await Promise.all([
    adminListGuestbook(),
    listPeople(true),
  ]);

  if (entries.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--text-muted)]/30 p-[var(--space-6)] text-center">
        <p className="text-sm text-[var(--text-muted)]">
          No messages yet. New guestbook messages appear here for approval.
        </p>
      </div>
    );
  }

  const personNames = Object.fromEntries(
    people.map((person) => [person.id, person.name]),
  );
  const pending = entries.filter((entry) => entry.status === "pending").length;

  return (
    <div className="flex flex-col gap-[var(--space-3)]">
      <p className="text-sm text-[var(--text-muted)]">
        {pending === 0
          ? "Nothing is waiting for review."
          : `${pending} ${pending === 1 ? "message is" : "messages are"} waiting for review.`}
      </p>
      <GuestbookQueue
        entries={sortForReview(entries)}
        personNames={personNames}
      />
    </div>
  );
}

export default function AdminGuestbookPage() {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <div className="flex flex-col gap-[var(--space-1)]">
        <h1 className="font-[var(--font-display)] text-2xl font-semibold">
          Guestbook
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Messages wait here until you approve them. Only approved messages
          appear on public pages.
        </p>
      </div>

      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-muted)]">Loading messages…</p>
        }
      >
        <GuestbookSection />
      </Suspense>
    </section>
  );
}
