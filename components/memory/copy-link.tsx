"use client";

import { useEffect, useState } from "react";

export function CopyLink({
  label,
  copiedLabel,
}: {
  label: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      // Clipboard access can be denied; leave the button unchanged.
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="inline-flex min-h-11 items-center rounded-[var(--radius-sm)] border border-[var(--accent)]/50 px-[var(--space-3)] text-sm transition-colors duration-[var(--motion-fast)] hover:bg-[var(--surface)]"
    >
      {copied ? copiedLabel : label}
    </button>
  );
}
