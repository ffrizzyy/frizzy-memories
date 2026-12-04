import Link from "next/link";
import { Icon, type IconName } from "@/components/admin/icons";

const KINDS: {
  type: "photo" | "video" | "story" | "voice";
  icon: IconName;
  title: string;
  body: string;
}[] = [
  {
    type: "photo",
    icon: "photo",
    title: "Photo",
    body: "One or more pictures, with a date and the people in them.",
  },
  {
    type: "video",
    icon: "video",
    title: "Video",
    body: "A YouTube link and a short note about what happens in it.",
  },
  {
    type: "story",
    icon: "story",
    title: "Story",
    body: "Words only. A moment that lives in the telling.",
  },
  {
    type: "voice",
    icon: "voice",
    title: "Voice",
    body: "A recorded note, in your own voice.",
  },
];

export default function NewMemoryChooserPage() {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <div className="flex flex-col gap-[var(--space-1)]">
        <Link
          href="/admin/memories"
          className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <Icon name="arrow-left" className="h-4 w-4" />
          Memories
        </Link>
        <h1 className="font-[var(--font-display)] text-3xl font-semibold">
          New memory
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          What kind of memory is this? You can change your mind on the next
          page.
        </p>
      </div>

      <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
        {KINDS.map((kind) => (
          <Link
            key={kind.type}
            href={`/admin/memories/new/${kind.type}`}
            className="group flex items-start gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20 bg-[var(--surface)] p-[var(--space-4)] transition-colors duration-[var(--motion-fast)] hover:border-[var(--accent)]/50 hover:bg-[var(--accent)]/5"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--accent)]/15 text-[var(--accent)]">
              <Icon name={kind.icon} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-medium">{kind.title}</span>
              <span className="text-xs text-[var(--text-muted)]">{kind.body}</span>
            </span>
            <Icon
              name="chevron-right"
              className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-[var(--motion-fast)] group-hover:translate-x-0.5"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
