import { Suspense } from "react";
import { connection } from "next/server";
import { MemoryCard } from "@/components/memory/memory-card";
import { PageFallback, PageShell } from "@/components/site/page-shell";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page-header";
import { listTimeline } from "@/lib/db/memories";
import { getLangDict } from "@/lib/i18n/server";

async function TimelineView() {
  await connection();
  const { lang, dict } = await getLangDict();
  const groups = await listTimeline();

  return (
    <PageShell lang={lang} dict={dict} backHref="/">
      <div className="flex flex-col gap-[var(--space-6)]">
        <PageHeader title={dict.timeline.title} icon="memories" />

        {groups.length === 0 ? (
          <div className="site-empty">
            <Icon name="calendar" className="site-float h-5 w-5" />
            <p>{dict.timeline.empty}</p>
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.year} className="site-year-group">
              <h2 className="site-year-heading">
                <Icon name="calendar" className="h-4 w-4" />
                {group.year}
                <span className="site-year-line" aria-hidden="true" />
              </h2>
              <ul className="site-memory-grid">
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
