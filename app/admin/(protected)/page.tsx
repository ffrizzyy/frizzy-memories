import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { cardClass } from "@/components/admin/form";
import { Icon, type IconName } from "@/components/admin/icons";
import { PendingGuestbook } from "@/components/admin/pending-guestbook";
import { adminListGuestbook } from "@/lib/db/guestbook";
import {
  adminListMemoryCards,
  type AdminMemoryCard,
} from "@/lib/db/memories";
import { listPeople } from "@/lib/db/people";
import { getAdminCounts } from "@/lib/db/stats";
import { formatMemoryDate } from "@/lib/lang";
import { mediaUrl } from "@/lib/storage/url";

const TYPE_LABELS: Record<AdminMemoryCard["type"], string> = {
  photo: "Photo",
  video: "Video",
  story: "Story",
  voice: "Voice",
};

const TYPE_ICONS: Record<AdminMemoryCard["type"], IconName> = {
  photo: "photo",
  video: "video",
  story: "story",
  voice: "voice",
};

function memoryTitle(memory: AdminMemoryCard): string {
  return memory.titleEn ?? memory.titleId ?? "Untitled memory";
}

function RecentMemoryRow({ memory }: { memory: AdminMemoryCard }) {
  const thumb = mediaUrl(memory.coverKey);
  return (
    <Link
      href={`/admin/memories/${memory.id}`}
      className="group flex items-center gap-[var(--space-3)] rounded-[var(--radius-sm)] p-[var(--space-1)] transition-colors duration-[var(--motion-fast)] hover:bg-[var(--bg)]/60"
    >
      {thumb ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote bucket thumbs, not next/image assets
        <img
          src={thumb}
          alt=""
          loading="lazy"
          className="h-14 w-14 shrink-0 rounded-[var(--radius-sm)] object-cover"
        />
      ) : (
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[var(--bg)] text-[var(--text-muted)]">
          <Icon name={TYPE_ICONS[memory.type]} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">{memoryTitle(memory)}</span>
        <span className="truncate text-xs text-[var(--text-muted)]">
          {TYPE_LABELS[memory.type]}
          <span aria-hidden> · </span>
          {formatMemoryDate(memory.occurredOn, memory.datePrecision, "en")}
          {memory.published ? null : (
            <>
              <span aria-hidden> · </span>
              <span className="text-[var(--accent-2)]">Draft</span>
            </>
          )}
        </span>
      </span>
      <Icon
        name="chevron-right"
        className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-[var(--motion-fast)] group-hover:translate-x-0.5"
      />
    </Link>
  );
}

async function DashboardOverview() {
  await connection();
  const [cards, pending, people, counts] = await Promise.all([
    adminListMemoryCards(5),
    adminListGuestbook("pending"),
    listPeople(true),
    getAdminCounts(),
  ]);

  const personNames = Object.fromEntries(
    people.map((person) => [person.id, person.name]),
  );
  const waiting = pending.slice(0, 3);

  const actions = [
    {
      href: "/admin/memories/new",
      icon: "plus" as IconName,
      title: "New memory",
      body: "Photos, video, a story or a voice note.",
      accent: true,
    },
    {
      href: "/admin/people/new",
      icon: "people" as IconName,
      title: "Add person",
      body: "Someone new to attach memories to.",
      accent: false,
    },
    {
      href: "/admin/guestbook",
      icon: "guestbook" as IconName,
      title: "Review messages",
      body:
        counts.pendingGuestbook === 0
          ? "Nothing waiting right now."
          : `${counts.pendingGuestbook} waiting to be approved.`,
      accent: false,
    },
  ];

  return (
    <div className="flex flex-col gap-[var(--space-6)]">
      <div className="grid gap-[var(--space-3)] sm:grid-cols-3">
        {actions.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className={`flex flex-col gap-[var(--space-2)] rounded-[var(--radius-lg)] border p-[var(--space-4)] transition-colors duration-[var(--motion-fast)] ${
              action.accent
                ? "border-[var(--accent)]/40 bg-[var(--accent)]/10 hover:bg-[var(--accent)]/15"
                : "border-[var(--text-muted)]/20 bg-[var(--surface)] hover:border-[var(--accent)]/40"
            }`}
          >
            <span
              className={`grid h-10 w-10 place-items-center rounded-full ${
                action.accent
                  ? "bg-[var(--accent)] text-[var(--bg)]"
                  : "bg-[var(--accent)]/15 text-[var(--accent)]"
              }`}
            >
              <Icon name={action.icon} />
            </span>
            <span className="font-medium">{action.title}</span>
            <span className="text-xs text-[var(--text-muted)]">{action.body}</span>
          </Link>
        ))}
      </div>

      <div className="grid items-start gap-[var(--space-4)] lg:grid-cols-2">
        <section className={cardClass}>
          <div className="flex items-center justify-between gap-[var(--space-2)]">
            <h2 className="text-sm font-semibold">Recent memories</h2>
            <Link
              href="/admin/memories"
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              View all
            </Link>
          </div>
          {cards.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No memories yet. Start with{" "}
              <Link href="/admin/memories/new" className="text-[var(--accent)] underline">
                a new memory
              </Link>
              .
            </p>
          ) : (
            <div className="flex flex-col gap-[var(--space-1)]">
              {cards.map((memory) => (
                <RecentMemoryRow key={memory.id} memory={memory} />
              ))}
            </div>
          )}
        </section>

        <section className={cardClass}>
          <div className="flex items-center justify-between gap-[var(--space-2)]">
            <h2 className="text-sm font-semibold">Waiting for review</h2>
            {counts.pendingGuestbook > waiting.length ? (
              <Link
                href="/admin/guestbook"
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                +{counts.pendingGuestbook - waiting.length} more
              </Link>
            ) : null}
          </div>
          <PendingGuestbook entries={waiting} personNames={personNames} />
        </section>
      </div>

      <Link
        href="/admin/system"
        className="flex items-center gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)]/60 p-[var(--space-3)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/40"
      >
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--bg)] text-[var(--accent)]">
          <Icon name="system" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-medium">Storage &amp; cleanup</span>
          <span className="text-xs text-[var(--text-muted)]">
            Usage, the 4.5 GB upload limit and unused files.
          </span>
        </span>
        <Icon name="chevron-right" className="h-4 w-4 text-[var(--text-muted)]" />
      </Link>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <div className="flex flex-col gap-[var(--space-1)]">
        <h1 className="font-[var(--font-display)] text-3xl font-semibold">
          Welcome back
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Everything you need to keep the memories current.
        </p>
      </div>

      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-muted)]">Loading dashboard…</p>
        }
      >
        <DashboardOverview />
      </Suspense>
    </section>
  );
}
