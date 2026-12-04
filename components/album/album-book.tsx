"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";

export type AlbumBookPhoto = {
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
};

export type AlbumBookItem = {
  id: string;
  shareId: string;
  title: string;
  body: string;
  date: string;
  photos: AlbumBookPhoto[];
};

export type AlbumBookLabels = {
  hint: string;
  previous: string;
  next: string;
  page: string;
  open: string;
};

const FLIP_MS = 620;
const DRAG_THRESHOLD = 0.16;

export function AlbumBook({
  items,
  label,
  labels,
}: {
  items: AlbumBookItem[];
  label: string;
  labels: AlbumBookLabels;
}) {
  const [index, setIndex] = useState(0);
  const [turning, setTurning] = useState<number | null>(null);
  const [drag, setDrag] = useState<{
    startX: number;
    dx: number;
    width: number;
  } | null>(null);
  const [reduced, setReduced] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const lock = useRef(false);
  const timer = useRef<number | null>(null);
  const last = items.length - 1;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const turn = (direction: 1 | -1) => {
    if (lock.current) return;
    const target = index + direction;
    if (target < 0 || target > last) return;
    if (reduced) {
      setIndex(target);
      return;
    }
    lock.current = true;
    setTurning(direction === 1 ? index : target);
    setIndex(target);
    timer.current = window.setTimeout(() => {
      setTurning(null);
      lock.current = false;
    }, FLIP_MS);
  };

  const dx = drag?.dx ?? 0;
  const width = drag?.width ?? 1;
  const nextDrag = dx < 0 ? Math.min(1, -dx / width) : 0;
  const prevDrag = dx > 0 && index > 0 ? Math.min(1, dx / width) : 0;

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (lock.current || items.length < 2) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if ((event.target as HTMLElement).closest("a, button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({
      startX: event.clientX,
      dx: 0,
      width: event.currentTarget.clientWidth || 1,
    });
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    setDrag({ ...drag, dx: event.clientX - drag.startX });
  };

  const endDrag = () => {
    if (!drag) return;
    const threshold = drag.width * DRAG_THRESHOLD;
    const moved = drag.dx;
    setDrag(null);
    if (moved <= -threshold) turn(1);
    else if (moved >= threshold) turn(-1);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      turn(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      turn(-1);
    }
  };

  const pageLabel = labels.page
    .replace("{n}", String(index + 1))
    .replace("{total}", String(items.length));

  return (
    <div className="album">
      <div
        ref={stageRef}
        className="album-window"
        data-dragging={drag ? "" : undefined}
        role="group"
        aria-roledescription="album"
        aria-label={label}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
      >
        {items.map((item, page) => {
          let rotation = page < index ? -180 : 0;
          let zIndex = page === index ? 30 : page === index + 1 ? 20 : 10;
          let moving = false;

          if (turning === page) zIndex = 40;
          if (page === index && nextDrag > 0) {
            rotation = -180 * nextDrag;
            zIndex = 40;
            moving = true;
          } else if (page === index - 1 && prevDrag > 0) {
            rotation = -180 + 180 * prevDrag;
            zIndex = 40;
            moving = true;
          }

          return (
            <article
              key={item.id}
              className="album-page"
              data-current={page === index || undefined}
              aria-hidden={page !== index}
              style={{
                transform: `rotateY(${rotation}deg)`,
                zIndex,
                transition: moving ? "none" : undefined,
              }}
            >
              <div className="album-page-face">
                <header className="album-page-head">
                  <span className="album-page-no">
                    {String(page + 1).padStart(2, "0")}
                  </span>
                  <span className="album-date">{item.date}</span>
                </header>

                <div
                  className="album-photos"
                  data-count={Math.min(item.photos.length, 4)}
                >
                  {item.photos.map((photo, photoIndex) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`${item.id}-${photoIndex}`}
                      src={photo.src}
                      alt={photo.alt}
                      width={photo.width ?? undefined}
                      height={photo.height ?? undefined}
                      draggable={false}
                      loading={page <= index + 1 ? "eager" : "lazy"}
                      decoding="async"
                      className="album-photo"
                    />
                  ))}
                </div>

                <div className="album-page-copy">
                  <h2 className="album-title">{item.title}</h2>
                  {item.body ? <p className="album-blurb">{item.body}</p> : null}
                  <Link
                    href={`/m/${item.shareId}`}
                    className="album-open"
                    tabIndex={page === index ? 0 : -1}
                  >
                    <span>{labels.open}</span>
                    <Icon name="arrow-right" className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="album-controls">
        <button
          type="button"
          className="album-nav-btn"
          onClick={() => turn(-1)}
          disabled={index === 0}
          aria-label={labels.previous}
        >
          <Icon name="arrow-left" className="h-4 w-4" />
        </button>
        <p className="album-counter" aria-live="polite">
          {pageLabel}
        </p>
        <button
          type="button"
          className="album-nav-btn"
          onClick={() => turn(1)}
          disabled={index === last}
          aria-label={labels.next}
        >
          <Icon name="arrow-right" className="h-4 w-4" />
        </button>
      </div>

      <p className="album-hint">
        <Icon name="album" className="h-4 w-4" />
        {labels.hint}
      </p>
    </div>
  );
}
