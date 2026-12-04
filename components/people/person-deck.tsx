'use client';
/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import CardSwap, { Card, type CardSwapHandle } from '@/components/landing/card-swap';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useReducedMotion } from '@/components/ui/use-reduced-motion';
import './person-deck.css';

export type PersonDeckItem = {
  shareId: string;
  src: string;
  alt: string;
  title: string;
  date: string;
  width: number | null;
  height: number | null;
};

export interface PersonDeckProps {
  items: PersonDeckItem[];
  labels: {
    photos: string;
    hint: string;
    pause: string;
    play: string;
    previous: string;
    next: string;
  };
}

export function PersonDeck({ items, labels }: PersonDeckProps) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const handle = useRef<CardSwapHandle>(null);
  const [front, setFront] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const playing = autoplay && !reduce;

  const stop = () => setAutoplay(false);

  return (
    <section className="person-deck" aria-labelledby="person-photos">
      <div className="person-deck-head">
        <h2 id="person-photos" className="person-deck-eyebrow">
          {labels.photos}
        </h2>
      </div>

      <div className="person-deck-stage">
        <CardSwap
          ref={handle}
          width={420}
          height={320}
          cardDistance={44}
          verticalDistance={52}
          depth={80}
          visibleCards={3}
          delay={5000}
          autoplay={playing}
          pauseOnHover
          draggable
          intro={!reduce}
          theme="light"
          cardRadius={22}
          onCardClick={(index) => {
            stop();
            if (index === front) {
              router.push(`/m/${items[index].shareId}`);
            }
          }}
          onChange={(index) => setFront(index)}
        >
          {items.map((item, index) => (
            <Card key={item.shareId} className="person-deck-card">
              <div className="person-deck-media">
                <img
                  src={item.src}
                  alt={item.alt}
                  width={item.width ?? undefined}
                  height={item.height ?? undefined}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  decoding="async"
                  draggable={false}
                />
              </div>
              <div className="person-deck-caption">
                <span className="person-deck-date">{item.date}</span>
                <span className="person-deck-title">{item.title}</span>
              </div>
            </Card>
          ))}
        </CardSwap>
      </div>

      <div className="person-deck-controls">
        <Button
          variant="secondary"
          onClick={() => {
            stop();
            handle.current?.prev();
          }}
          aria-label={labels.previous}
        >
          <Icon name="arrow-left" className="h-4 w-4" />
          {labels.previous}
        </Button>
        <button
          type="button"
          className="person-deck-toggle"
          aria-pressed={playing}
          disabled={reduce}
          onClick={() => setAutoplay((value) => !value)}
        >
          {playing ? labels.pause : labels.play}
        </button>
        <Button
          variant="secondary"
          onClick={() => {
            stop();
            handle.current?.next();
          }}
          aria-label={labels.next}
        >
          {labels.next}
          <Icon name="arrow-right" className="h-4 w-4" />
        </Button>
      </div>

      <p className="person-deck-hint">{labels.hint}</p>
    </section>
  );
}
