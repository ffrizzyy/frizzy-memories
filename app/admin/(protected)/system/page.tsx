import { Suspense } from "react";
import { connection } from "next/server";
import { SectionTitle, cardClass } from "@/components/admin/form";
import { StorageCleanup } from "@/components/admin/storage-cleanup";
import { neonStorageFromEnv } from "@/lib/storage/neon";
import {
  formatStorageSize,
  summarizeStorage,
} from "@/lib/storage/summary";

async function StorageSection() {
  await connection();
  const usage = await neonStorageFromEnv()
    .usage()
    .catch(() => null);
  const summary = usage ? summarizeStorage(usage) : null;

  return (
    <section className={cardClass}>
      <SectionTitle
        title="Storage"
        hint="Photos, thumbnails and recordings in the media bucket."
      />
      {summary ? (
        <>
          <p className="text-3xl font-semibold">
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
          Storage usage is unavailable. Check the storage environment settings.
        </p>
      )}
    </section>
  );
}

export default function AdminSystemPage() {
  return (
    <section className="flex flex-col gap-[var(--space-4)]">
      <div className="flex flex-col gap-[var(--space-1)]">
        <h1 className="font-[var(--font-display)] text-3xl font-semibold">
          System
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Storage health, the upload limit and clean-up tools.
        </p>
      </div>

      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-muted)]">Checking storage…</p>
        }
      >
        <StorageSection />
      </Suspense>
    </section>
  );
}
