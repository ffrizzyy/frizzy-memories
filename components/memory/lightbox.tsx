"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type LightboxImage = {
  id: string;
  src: string;
  thumbSrc: string;
  width: number | null;
  height: number | null;
  alt: string;
};

export function Lightbox({
  images,
  labels,
}: {
  images: LightboxImage[];
  labels: { close: string; previous: string; next: string };
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);

  const close = useCallback(() => {
    dialogRef.current?.close();
  }, []);

  const step = useCallback(
    (delta: number) => {
      setIndex((current) => {
        if (current === null || images.length === 0) return current;
        return (current + delta + images.length) % images.length;
      });
    },
    [images.length],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (index !== null && !dialog.open) dialog.showModal();
  }, [index]);

  if (images.length === 0) return null;

  const current = index === null ? null : images[index];

  return (
    <>
      <ul className="grid grid-cols-2 gap-[var(--space-2)] sm:grid-cols-3">
        {images.map((image, position) => (
          <li key={image.id}>
            <button
              type="button"
              onClick={() => setIndex(position)}
              aria-label={image.alt}
              className="block w-full cursor-zoom-in overflow-hidden rounded-[var(--radius-lg)] border border-[var(--text-muted)]/20"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.thumbSrc}
                alt=""
                width={image.width ?? 480}
                height={image.height ?? 480}
                loading="lazy"
                className="aspect-square w-full object-cover"
              />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label={current?.alt}
        onClose={() => setIndex(null)}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") step(-1);
          if (event.key === "ArrowRight") step(1);
        }}
        className="m-auto max-h-[92dvh] w-[min(96vw,72rem)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--text-muted)]/25 bg-[var(--bg)] p-0 backdrop:bg-black/80"
      >
        {current ? (
          <div className="relative flex flex-col">
            <div className="flex items-center justify-between gap-[var(--space-2)] px-[var(--space-3)] py-[var(--space-2)]">
              <span className="text-xs text-[var(--text-muted)]">
                {index! + 1} / {images.length}
              </span>
              <button
                type="button"
                onClick={close}
                aria-label={labels.close}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-sm)] hover:bg-[var(--surface)]"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.src}
              alt={current.alt}
              width={current.width ?? 1600}
              height={current.height ?? 1200}
              className="max-h-[78dvh] w-full object-contain"
            />
            {images.length > 1 ? (
              <div className="flex items-center justify-between px-[var(--space-3)] py-[var(--space-2)]">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label={labels.previous}
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-sm)] hover:bg-[var(--surface)]"
                >
                  &larr;
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label={labels.next}
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-sm)] hover:bg-[var(--surface)]"
                >
                  &rarr;
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
