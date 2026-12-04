"use client";

import { useState } from "react";
import { youtubeEmbedUrl } from "@/lib/media/youtube";

export function VideoEmbed({ id, title }: { id: string; title: string }) {
  const [active, setActive] = useState(false);
  const embed = youtubeEmbedUrl(id);

  if (!embed) return null;

  if (active) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-[var(--radius-lg)] bg-black">
        <iframe
          src={`${embed}?autoplay=1&rel=0`}
          title={title}
          loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-[var(--radius-lg)] border border-[var(--text-muted)]/25 bg-[var(--surface)]">
      <button
        type="button"
        onClick={() => setActive(true)}
        aria-label={`Play video: ${title}`}
        className="group absolute inset-0 flex cursor-pointer items-center justify-center"
      >
        <span
          aria-hidden="true"
          className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--bg)] transition-transform duration-[var(--motion-fast)] group-hover:scale-105"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="ml-1 h-7 w-7">
            <path d="M8 5v14l11-7z" />
          </svg>
        </span>
      </button>
    </div>
  );
}
