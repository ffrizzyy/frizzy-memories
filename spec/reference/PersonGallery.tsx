import { useRef } from 'react';
import CardSwap, { type CardSwapHandle } from './CardSwap';
import type { Person } from '../data/people';
import './PersonGallery.css';

export default function PersonGallery({ person }: { person: Person }) {
  const swap = useRef<CardSwapHandle>(null);
  const single = person.photos.length < 2;

  return (
    <section className="person-gallery">
      <header className="person-gallery-head">
        <h1>{person.name}</h1>
        <p className="person-gallery-relation">{person.relation}</p>
        {person.intro && <p className="person-gallery-intro">{person.intro}</p>}
      </header>

      {/* CardSwap fills its parent, so the parent needs an explicit height. */}
      <div className="person-gallery-stage">
        <CardSwap
          ref={swap}
          items={person.photos}
          theme="light"
          delay={5000}
          width={420}
          height={320}
          pauseOnHover
        />
      </div>

      {!single && (
        <div className="person-gallery-controls">
          <button type="button" onClick={() => swap.current?.prev()}>Previous photo</button>
          <button type="button" onClick={() => swap.current?.next()}>Next photo</button>
        </div>
      )}
    </section>
  );
}
