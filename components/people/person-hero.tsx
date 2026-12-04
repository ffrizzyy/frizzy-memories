"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/components/ui/use-reduced-motion";

export type PersonHeroImage = {
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
};

export function PersonHero({
  name,
  relation,
  intro,
  image,
  stats,
  exploreLabel,
}: {
  name: string;
  relation: string;
  intro: string;
  image: PersonHeroImage | null;
  stats: { value: number; label: string }[];
  exploreLabel: string;
}) {
  const reduce = useReducedMotion();
  const mediaRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (reduce) return;
    let frame = 0;

    const update = () => {
      frame = 0;
      const media = mediaRef.current;
      const img = imgRef.current;
      if (!media || !img) return;
      const rect = media.getBoundingClientRect();
      if (rect.bottom < 0) return;
      const shift = Math.min(70, Math.max(0, -rect.top * 0.14));
      img.style.transform = `translate3d(0, ${shift}px, 0) scale(1.08)`;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [reduce]);

  return (
    <section className="person-hero" aria-labelledby="person-name">
      <div className="person-hero-media" ref={mediaRef}>
        {image ? (
          <img
            ref={imgRef}
            src={image.src}
            alt={image.alt}
            width={image.width ?? undefined}
            height={image.height ?? undefined}
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
        ) : null}
      </div>
      <div className="person-hero-veil" aria-hidden="true" />
      <div className="person-hero-content">
        <p className="person-hero-eyebrow">{relation || "frizzy.my.id"}</p>
        <h1 id="person-name" className="person-hero-name">
          {name}
        </h1>
        {intro ? <p className="person-hero-intro">{intro}</p> : null}
        {stats.length > 0 ? (
          <ul className="person-hero-stats">
            {stats.map((stat) => (
              <li key={stat.label} className="person-hero-stat">
                <span className="person-hero-stat-value">{stat.value}</span>
                <span>{stat.label}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="person-hero-scroll" aria-hidden="true">
          {exploreLabel}
          <span className="person-hero-scroll-line" />
        </p>
      </div>
    </section>
  );
}
