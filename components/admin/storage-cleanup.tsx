"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { removeOrphanedObject, scanOrphans } from "@/lib/storage/actions";

type Scan =
  | { status: "idle" }
  | { status: "scanning" }
  | { status: "done"; keys: string[] };

export function StorageCleanup() {
  const [scan, setScan] = useState<Scan>({ status: "idle" });
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function scanNow() {
    setError(null);
    setScan({ status: "scanning" });
    const result = await scanOrphans();
    if (result.ok) {
      setScan({ status: "done", keys: result.keys });
    } else {
      setScan({ status: "idle" });
      setError(result.error);
    }
  }

  async function remove(key: string) {
    if (!window.confirm(`Delete ${key}? This cannot be undone.`)) return;
    setError(null);
    setBusyKey(key);
    const result = await removeOrphanedObject(key);
    setBusyKey(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setScan((previous) =>
      previous.status === "done"
        ? {
            status: "done",
            keys: previous.keys.filter((candidate) => candidate !== key),
          }
        : previous,
    );
  }

  return (
    <div className="flex flex-col gap-[var(--space-2)] border-t border-[var(--text-muted)]/20 pt-[var(--space-3)]">
      <div className="flex flex-wrap items-center gap-[var(--space-2)]">
        <Button
          type="button"
          variant="secondary"
          onClick={scanNow}
          disabled={scan.status === "scanning"}
        >
          {scan.status === "scanning" ? "Scanning…" : "Scan for unused files"}
        </Button>
        {scan.status === "done" ? (
          <p className="text-xs text-[var(--text-muted)]">
            {scan.keys.length === 0
              ? "No unused files found."
              : `${scan.keys.length} unused ${
                  scan.keys.length === 1 ? "file" : "files"
                } in the bucket.`}
          </p>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="text-sm text-[var(--accent-2)]">
          {error}
        </p>
      ) : null}

      {scan.status === "done" && scan.keys.length > 0 ? (
        <ul className="flex flex-col gap-[var(--space-1)]">
          {scan.keys.map((key) => (
            <li
              key={key}
              className="flex items-center justify-between gap-[var(--space-2)] rounded-[var(--radius-sm)] border border-[var(--text-muted)]/20 px-[var(--space-2)] py-[var(--space-1)]"
            >
              <code className="truncate text-xs text-[var(--text-muted)]">
                {key}
              </code>
              <Button
                type="button"
                variant="ghost"
                onClick={() => remove(key)}
                disabled={busyKey === key}
              >
                {busyKey === key ? "Deleting…" : "Delete"}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="text-xs text-[var(--text-muted)]">
        Files in the bucket that no media row references. An upload still in
        progress can appear here, so scan again before deleting in bulk.
      </p>
    </div>
  );
}
