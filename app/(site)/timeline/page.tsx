import { Suspense } from "react";
import { connection } from "next/server";
import { MemoryCard } from "@/components/memory/memory-card";
import { PageFallback, PageShell } from "@/components/site/page-shell";
import { listTimeline } from "@/lib/db/memories";
import { getLangDict } from "@/lib/i18n/server";

async function TimelineView() {
  await connection();
  const { lang, dict } = await getLangDict();
  const groups = await listTimeline();

  return (
    <PageShell lang={lang} dict={dict} backHref="/">
      <div className="flex flex-col gap-[var(--space-6)]">
        <header className="flex flex-col gap-[var(--space-1)]">
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {dict.timeline.title}
          </h1>
          <p className="text-[var(--text-muted)]">
            {dict.timeline.description}
          </p>
        </header>

        {groups.length === 0 ? (
          <p className="text-[var(--text-muted)]">{dict.timeline.empty}</p>
        ) : (
          groups.map((group) => (
            <section key={group.year} className="flex flex-col gap-[var(--space-2)]">
              <h2 className="font-display text-xl font-semibold text-[var(--accent)]">
                {group.year}
              </h2>
              <ul className="flex flex-col gap-[var(--space-2)]">
                {group.memories.map((memory) => (
                  <li key={memory.id}>
                    <MemoryCard memory={memory} lang={lang} dict={dict} />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </PageShell>
  );
}

export default function TimelinePage() {
  return (
    <Suspense fallback={<PageFallback />}>
      <TimelineView />
    </Suspense>
  );
}
