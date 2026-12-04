"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";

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
      className="site-icon-btn border border-[var(--accent)]/50 px-[var(--space-3)] text-sm hover:bg-[var(--surface)]"
    >
      <Icon
        name={copied ? "check" : "copy"}
        className={`h-4 w-4${copied ? " site-icon-pop" : ""}`}
      />
      {copied ? copiedLabel : label}
    </button>
  );
}
