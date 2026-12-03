'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Hyperspeed from './Hyperspeed';
import ReflectiveCard from './ReflectiveCard';
import WarpText from './WarpText';
import CircularCarousel, { type CircularCarouselItem } from './CircularCarousel';
import { people, coverOf } from '../data/people';
import './Landing.css';

type Stage = 0 | 1 | 2;

// Edit these: this is the only copy on the landing page.
const PROFILE = {
  name: 'Frizzy',
  role: 'Keeper of my people’s memories',
  badge: 'Personal archive',
  status: 'Open',
  idLabel: 'Website',
  idValue: 'frizzy.my.id',
  // Short, muted, looping mp4 that the metal card reflects.
  // If the file is missing the card falls back to a plain studio reflection.
  video: '/videos/reflection.mp4'
};
const WELCOME = 'Welcome to\nmy memories';

const STEP_LABELS = ['My profile', 'Welcome', 'Everyone'];
const HINTS = [
  'Hold to go faster. Click or scroll to come in.',
  'Click or scroll to meet everyone.',
  'Drag to turn. Click the front photo to open their page.'
];

const STAGE_COUNT = 3;
const JUMP_MS = 1100; // input lock + warp-speed burst on every stage change
const HOLD_MS = 350; // a press longer than this is a "hold to boost", not a click

// Only people with at least one photo can appear in the carousel.
const visiblePeople = people.filter(person => coverOf(person));
const carouselItems: CircularCarouselItem[] = visiblePeople.map(person => ({
  src: coverOf(person),
  alt: `Photo of ${person.name}`,
  title: person.name,
  subtitle: person.relation
}));

export interface LandingProps {
  /** Called with the person's slug. Defaults to a plain page load of /people/<slug>. */
  onOpenPerson?: (slug: string) => void;
}

export default function Landing({ onOpenPerson }: LandingProps) {
  const [stage, setStage] = useState<Stage>(0);
  const [leaving, setLeaving] = useState<Stage | null>(null);
  const [dir, setDir] = useState<'forward' | 'back'>('forward');
  const [jumping, setJumping] = useState(false);

  const stageRef = useRef<Stage>(0);
  const lockRef = useRef(0);
  const pressRef = useRef(0);
  const frontRef = useRef(0); // index of the carousel card currently in front
  const timers = useRef<number[]>([]);

  const goTo = useCallback((to: number) => {
    const from = stageRef.current;
    if (to === from || to < 0 || to >= STAGE_COUNT) return;
    const now = performance.now();
    if (now < lockRef.current) return;
    lockRef.current = now + JUMP_MS;
    stageRef.current = to as Stage;
    setDir(to > from ? 'forward' : 'back');
    setLeaving(from);
    setStage(to as Stage);
    setJumping(true);
    timers.current.push(
      window.setTimeout(() => setLeaving(null), 800),
      window.setTimeout(() => setJumping(false), JUMP_MS - 200)
    );
  }, []);

  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < 8 || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      const now = performance.now();
      if (now < lockRef.current) {
        // Swallow trackpad inertia: stay locked until the wheel goes quiet.
        lockRef.current = Math.max(lockRef.current, now + 200);
        return;
      }
      goTo(stageRef.current + (event.deltaY > 0 ? 1 : -1));
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as Element | null)?.closest?.('button')) return;
      if (['ArrowDown', 'PageDown', ' ', 'Enter'].includes(event.key)) {
        if (stageRef.current < STAGE_COUNT - 1) {
          event.preventDefault();
          goTo(stageRef.current + 1);
        }
      } else if (['ArrowUp', 'PageUp'].includes(event.key)) {
        event.preventDefault();
        goTo(stageRef.current - 1);
      }
    };

    let startX = 0;
    let startY = 0;
    let ignoreTouch = false;
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      // Dragging the carousel must never change stage.
      ignoreTouch = Boolean((event.target as Element | null)?.closest?.('.circular-carousel'));
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (ignoreTouch) return;
      const touch = event.changedTouches[0];
      const dy = startY - touch.clientY;
      const dx = startX - touch.clientX;
      if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx) * 1.3) goTo(stageRef.current + (dy > 0 ? 1 : -1));
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      timers.current.forEach(id => window.clearTimeout(id));
      timers.current = [];
    };
  }, [goTo]);

  const onClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest('button')) return;
    if (performance.now() - pressRef.current > HOLD_MS) return;
    if (stageRef.current < STAGE_COUNT - 1) goTo(stageRef.current + 1);
  };

  const open = (slug: string) => {
    if (onOpenPerson) onOpenPerson(slug);
    else window.location.assign(`/people/${slug}`);
  };

  const show = (n: Stage) => stage === n || leaving === n;
  const state = (n: Stage) => (stage === n ? 'in' : 'out');

  return (
    <div
      className="landing"
      data-dir={dir}
      onPointerDown={() => {
        pressRef.current = performance.now();
      }}
      onClick={onClick}
    >
      <h1 className="landing-sr">{PROFILE.name}’s memories</h1>

      <div className="landing-bg" aria-hidden="true">
        <Hyperspeed
          curve="winding"
          curvature={1}
          speed={1}
          boost={3}
          fov={90}
          boostFov={130}
          lanes={3}
          roadWidth={10}
          medianWidth={2}
          density={40}
          trailLength={1}
          lightSize={1}
          poles={20}
          dust={100}
          glow={0.6}
          reflections={0.5}
          roadOpacity={0.1}
          steer={0.35}
          tailColors={['#d856bf', '#6750a2', '#c247ac']}
          headColors={['#03b3c3', '#0e5ea5', '#324555']}
          poleColors={['#03b3c3']}
          interactive
          boosting={jumping}
        />
      </div>

      <div className="landing-layers">
        {show(0) && (
          <section className="landing-layer" data-state={state(0)} aria-label="About me" aria-hidden={stage !== 0}>
            <ReflectiveCard
              name={PROFILE.name}
              role={PROFILE.role}
              badge={PROFILE.badge}
              status={PROFILE.status}
              idLabel={PROFILE.idLabel}
              idValue={PROFILE.idValue}
              videoSrc={PROFILE.video}
              webcam={false}
              tint="#ffffff"
              metalness={1}
              roughness={0.3}
              blurStrength={6}
              shine={1}
              glare={0.5}
              width="min(320px, 82vw)"
              height="min(500px, 66dvh)"
            />
          </section>
        )}

        {show(1) && (
          <section className="landing-layer" data-state={state(1)} aria-label="Welcome" aria-hidden={stage !== 1}>
            <div className="landing-welcome">
              <WarpText
                text={WELCOME}
                warpStrength={0.08}
                warpScale={1.7}
                speed={0.55}
                pointerInfluence={0.42}
                pointerStrength={0.38}
                refraction={0.018}
                ripple
                fontSize="clamp(3rem, 10vw, 9rem)"
                fontWeight={800}
                letterSpacing="-0.06em"
                style={{ height: 'min(48dvh, 440px)' }}
              />
            </div>
          </section>
        )}

        {show(2) && (
          <section className="landing-layer" data-state={state(2)} aria-label="People" aria-hidden={stage !== 2}>
            <div className="landing-carousel">
              <CircularCarousel
                items={carouselItems}
                preset="cylinder"
                intro="rise"
                cardWidth={220}
                aspectRatio={1}
                speed={14}
                captions
                fadeColor="#05040a"
                onChange={index => {
                  frontRef.current = index;
                }}
                onItemClick={(_, index) => {
                  // Clicking a side card only rotates it to the front; the next click opens the page.
                  if (index === frontRef.current) open(visiblePeople[index].slug);
                }}
              />
            </div>
          </section>
        )}
      </div>

      <footer className="landing-hint">
        <p key={stage} className="landing-hint-text">
          {HINTS[stage]}
        </p>
        <nav className="landing-dots" aria-label="Landing steps">
          {STEP_LABELS.map((label, n) => (
            <button
              key={label}
              type="button"
              className="landing-dot"
              aria-label={label}
              aria-current={stage === n ? 'step' : undefined}
              onClick={() => goTo(n)}
            />
          ))}
        </nav>
      </footer>
    </div>
  );
}
