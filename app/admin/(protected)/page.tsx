import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { SectionTitle, cardClass } from "@/components/admin/form";
import { StorageCleanup } from "@/components/admin/storage-cleanup";
import { getAdminCounts } from "@/lib/db/stats";
import { neonStorageFromEnv } from "@/lib/storage/neon";
import {
  formatStorageSize,
  summarizeStorage,
} from "@/lib/storage/summary";

const items = [
  {
    href: "/admin/memories",
    title: "Memories",
    body: "Add photos, videos, stories and voice notes, and pick who they belong to.",
  },
  {
    href: "/admin/people",
    title: "People",
    body: "Add the family and friends that memories belong to.",
  },
  {
    href: "/admin/tags",
    title: "Tags",
    body: "Group memories by theme, like Childhood or Travel.",
  },
  {
    href: "/admin/guestbook",
    title: "Guestbook",
    body: "Approve or hide messages that visitors leave for people.",
  },
];

async function DashboardOverview() {
  await connection();
  const [counts, usage] = await Promise.all([
    getAdminCounts(),
    (async () => {
      try {
        return await neonStorageFromEnv().usage();
      } catch {
        return null;
      }
    })(),
  ]);
  const summary = usage ? summarizeStorage(usage) : null;

  const numbers = [
    {
      href: "/admin/memories",
      label: "Memories",
      value: counts.memories,
    },
    { href: "/admin/people", label: "People", value: counts.people },
    { href: "/admin/tags", label: "Tags", value: counts.tags },
    {
      href: "/admin/guestbook",
      label: "Awaiting review",
      value: counts.pendingGuestbook,
    },
  ];

  return (
    <div className="flex flex-col gap-[var(--space-3)]">
      <div className="grid grid-cols-2 gap-[var(--space-2)] sm:grid-cols-4">
        {numbers.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex flex-col gap-[var(--space-1)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-3)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/40"
          >
            <span className="font-[var(--font-display)] text-2xl font-semibold">
              {item.value}
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              {item.label}
            </span>
          </Link>
        ))}
      </div>

      <section className={cardClass}>
        <SectionTitle
          title="Storage"
          hint="Photos, thumbnails and recordings in the media bucket."
        />
        {summary ? (
          <>
            <p className="text-2xl font-semibold">
              {formatStorageSize(summary.usedBytes)}
              <span className="text-sm font-normal text-[var(--text-muted)]">
                {" "}
                of 5 GB
              </span>
            </p>
            <div
              role="progressbar"
              aria-label="Storage used"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(summary.usedPercent)}
              className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg)]"
            >
              <div
                className="h-full bg-[var(--accent)]"
                style={{ width: `${summary.usedPercent}%` }}
              />
            </div>
            <div className="flex flex-wrap justify-between text-xs text-[var(--text-muted)]">
              <span>{summary.objects} files</span>
              <span>{summary.usedPercent.toFixed(1)}% used</span>
            </div>
            {summary.blocked ? (
              <p role="alert" className="text-sm text-[var(--accent-2)]">
                Uploads are blocked at 4.5 GB. Remove media or memories to free
                space.
              </p>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                New uploads are blocked at 4.5 GB, leaving{" "}
                {formatStorageSize(summary.remainingToBlock)} as headroom for
                cleanup.
              </p>
            )}
            <StorageCleanup />
          </>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">
            Storage usage is unavailable. Check the storage environment
            settings.
          </p>
        )}
      </section>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <h1 className="font-[var(--font-display)] text-2xl font-semibold">
        Dashboard
      </h1>

      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-muted)]">Loading totals…</p>
        }
      >
        <DashboardOverview />
      </Suspense>

      <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex flex-col gap-[var(--space-1)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-4)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/40"
          >
            <span className="font-medium">{item.title}</span>
            <span className="text-sm text-[var(--text-muted)]">
              {item.body}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
