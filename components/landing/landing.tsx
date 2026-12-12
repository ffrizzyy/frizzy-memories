'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BrandLogo } from '@/components/ui/brand-lockup';
import { LanguageToggle } from '@/components/ui/language-toggle';
import { useReducedMotion } from '@/components/ui/use-reduced-motion';
import type { Dict, Lang } from '@/lib/i18n';
import InfiniteSpiral, { type InfiniteSpiralItem } from './infinite-spiral';
import Hyperspeed from './hyperspeed';
import ReflectiveCard from './reflective-card';
import WarpText from './warp-text';
import './landing.css';

type Stage = 0 | 1 | 2;

const STAGE_COUNT = 3;
const JUMP_MS = 1100; // input lock + warp-speed burst on every stage change
const REDUCED_JUMP_MS = 300;
const OPEN_MS = 620; // card-to-page zoom and warp burst before the route changes
const HOLD_MS = 350; // a press longer than this is a "hold to boost", not a click
const INTERACTIVE = 'button, a, input, select, textarea, [role="region"]';

export type LandingPersonLink = { slug: string; name: string };

export type LandingCarouselEntry = {
  slug: string;
  src: string;
  title: string;
  subtitle?: string;
};

export interface LandingProps {
  lang: Lang;
  dict: Dict['landing'];
  langLabel: string;
  people: LandingPersonLink[];
  carousel: LandingCarouselEntry[];
}

export default function Landing({ lang, dict, langLabel, people, carousel }: LandingProps) {
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<Stage>(0);
  const [leaving, setLeaving] = useState<Stage | null>(null);
  const [dir, setDir] = useState<'forward' | 'back'>('forward');
  const [jumping, setJumping] = useState(false);
  const [holding, setHolding] = useState(false);
  const [opening, setOpening] = useState(false);

  const stageRef = useRef<Stage>(0);
  const lockRef = useRef(0);
  const pressRef = useRef(0);
  const holdTimer = useRef(0);
  const openingRef = useRef(false);
  const timers = useRef<number[]>([]);

  const steps = [dict.stepProfile, dict.stepWelcome, dict.stepEveryone];
  const hints = [
    dict.hintProfile,
    dict.hintWelcome,
    carousel.length > 0 ? dict.hintEveryone : dict.hintEveryoneEmpty,
  ];
  // Derived so a preserved page can never render with the layers hidden.
  const activeOpening = opening && pathname === '/';

  const goTo = useCallback(
    (to: number) => {
      if (openingRef.current) return;
      const from = stageRef.current;
      if (to === from || to < 0 || to >= STAGE_COUNT) return;
      const now = performance.now();
      if (now < lockRef.current) return;
      const jump = reduce ? REDUCED_JUMP_MS : JUMP_MS;
      lockRef.current = now + jump;
      stageRef.current = to as Stage;
      setDir(to > from ? 'forward' : 'back');
      setLeaving(from);
      setStage(to as Stage);
      setJumping(!reduce);
      timers.current.push(
        window.setTimeout(() => setLeaving(null), reduce ? 160 : 800),
        window.setTimeout(() => setJumping(false), reduce ? 100 : jump - 200),
      );
    },
    [reduce],
  );

  // The router can keep this page mounted on other routes; when we come back,
  // clear the opening guard/state so the layers can never stay hidden.
  useEffect(() => {
    if (pathname !== '/') return;
    const timer = window.setTimeout(() => {
      openingRef.current = false;
      setOpening(false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < 8 || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      // The spiral stage consumes the wheel to rotate its photos.
      if (stageRef.current === STAGE_COUNT - 1) return;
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
      if ((event.target as Element | null)?.closest?.(INTERACTIVE)) return;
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
      // Dragging the spiral must never change stage.
      ignoreTouch = Boolean((event.target as Element | null)?.closest?.('.infinite-spiral'));
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (ignoreTouch) return;
      const touch = event.changedTouches[0];
      const dy = startY - touch.clientY;
      const dx = startX - touch.clientX;
      if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx) * 1.3) {
        goTo(stageRef.current + (dy > 0 ? 1 : -1));
      }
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
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
      window.clearTimeout(holdTimer.current);
    };
  }, [goTo]);

  const releaseHold = () => {
    window.clearTimeout(holdTimer.current);
    setHolding(false);
  };

  const onClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest(INTERACTIVE)) return;
    if (performance.now() - pressRef.current > HOLD_MS) return;
    if (stageRef.current < STAGE_COUNT - 1) goTo(stageRef.current + 1);
  };

  const open = (slug: string) => {
    if (openingRef.current) return;
    openingRef.current = true;
    const href = `/people/${encodeURIComponent(slug)}`;
    if (reduce) {
      router.push(href);
      openingRef.current = false;
      return;
    }
    setOpening(true);
    timers.current.push(window.setTimeout(() => router.push(href), OPEN_MS));
  };

  const items: InfiniteSpiralItem[] = carousel.map((entry) => ({
    id: entry.slug,
    src: entry.src,
    alt: `Photo of ${entry.title}`,
    title: entry.title,
    href: `/people/${encodeURIComponent(entry.slug)}`,
    label: entry.subtitle ? `${entry.title}, ${entry.subtitle}` : entry.title,
  }));

  const show = (n: Stage) => stage === n || leaving === n;
  const state = (n: Stage) => (stage === n ? 'in' : 'out');

  return (
    <div
      className="landing theme-cosmic"
      data-dir={dir}
      data-opening={activeOpening ? '' : undefined}
      data-reduce={reduce ? '' : undefined}
      onPointerDown={(event) => {
        pressRef.current = performance.now();
        if ((event.target as Element).closest(INTERACTIVE)) return;
        window.clearTimeout(holdTimer.current);
        holdTimer.current = window.setTimeout(() => setHolding(true), HOLD_MS);
      }}
      onPointerUp={releaseHold}
      onPointerCancel={releaseHold}
      onPointerLeave={releaseHold}
      onClick={onClick}
    >
      <h1 className="landing-sr">{dict.profileName}</h1>

      <div className="landing-brand">
        <BrandLogo size="sm" />
      </div>

      {people.length > 0 ? (
        <nav className="landing-people-nav" aria-label={dict.allPeople}>
          <ul>
            {people.map((person) => (
              <li key={person.slug}>
                <Link href={`/people/${encodeURIComponent(person.slug)}`}>{person.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      <div className="landing-lang">
        <LanguageToggle lang={lang} label={langLabel} compact />
      </div>

      <div className="landing-bg" aria-hidden="true">
        <Hyperspeed
          curve="winding"
          curvature={1}
          speed={reduce ? 0.4 : 1}
          boost={reduce ? 1 : 3}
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
          boosting={!reduce && (jumping || holding || activeOpening)}
        />
      </div>

      <div className="landing-layers">
        {show(0) ? (
          <section
            className="landing-layer"
            data-state={state(0)}
            aria-label={dict.aboutMe}
            aria-hidden={stage !== 0}
            inert={stage !== 0}
          >
            <ReflectiveCard
              name={dict.profileName}
              role={dict.role}
              badge={dict.badge}
              status={dict.status}
              idLabel={dict.idLabel}
              idValue={dict.idValue}
              webcam={false}
              tint="#ffffff"
              metalness={1}
              roughness={0.3}
              blurStrength={6}
              shine={1}
              glare={0.5}
              width="min(320px, 82vw)"
              height="min(500px, 66dvh)"
              className="landing-profile"
            />
          </section>
        ) : null}

        {show(1) ? (
          <section
            className="landing-layer"
            data-state={state(1)}
            aria-label={dict.welcomeLabel}
            aria-hidden={stage !== 1}
            inert={stage !== 1}
          >
            <div className="landing-welcome">
              <WarpText
                text={dict.welcome}
                warpStrength={0.08}
                warpScale={1.7}
                speed={0.55}
                pointerInfluence={0.42}
                pointerStrength={0.38}
                refraction={0.018}
                ripple={!reduce}
                clickRipple={!reduce}
                fontSize="clamp(3rem, 10vw, 9rem)"
                fontWeight={800}
                letterSpacing="-0.06em"
                style={{ height: 'min(48dvh, 440px)' }}
              />
            </div>
          </section>
        ) : null}

        {show(2) ? (
          <section
            className="landing-layer"
            data-state={state(2)}
            aria-label={dict.peopleStage}
            aria-hidden={stage !== 2}
            inert={stage !== 2}
          >
            <div
              className="landing-carousel"
              onClick={(event) => {
                const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="/people/"]');
                if (!link) return;
                event.preventDefault();
                open(decodeURIComponent(link.getAttribute('href')!.slice('/people/'.length)));
              }}
            >
              {carousel.length > 0 ? (
                <InfiniteSpiral
                  items={items}
                  animationMode="all"
                  wheel
                  speed={0.35}
                  radius={300}
                  cardWidth={150}
                  cardHeight={188}
                  verticalSpacing={150}
                  perspective={1200}
                  cardsPerTurn={7}
                  centerScale={1.15}
                  cardRadius={16}
                  edgeBlur={4}
                  pauseOnHover
                />
              ) : (
                <p className="landing-empty">{dict.empty}</p>
              )}
            </div>
          </section>
        ) : null}
      </div>

      <footer className="landing-hint">
        <p key={stage} className="landing-hint-text">
          {hints[stage]}
        </p>
        <nav className="landing-dots" aria-label={dict.stages}>
          {steps.map((label, n) => (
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
