'use client';

import { usePathname } from 'next/navigation';
import { useSyncExternalStore } from 'react';
import GhostCursor from './ghost-cursor';

const MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const POINTER_QUERY = '(hover: hover) and (pointer: fine)';

function subscribe(onChange: () => void) {
  const motion = window.matchMedia(MOTION_QUERY);
  const pointer = window.matchMedia(POINTER_QUERY);
  motion.addEventListener('change', onChange);
  pointer.addEventListener('change', onChange);
  return () => {
    motion.removeEventListener('change', onChange);
    pointer.removeEventListener('change', onChange);
  };
}

function useTrailEnabled(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => !window.matchMedia(MOTION_QUERY).matches && window.matchMedia(POINTER_QUERY).matches,
    () => false,
  );
}

export default function CursorTrail() {
  const pathname = usePathname();
  const enabled = useTrailEnabled();
  const admin = pathname === '/admin' || pathname?.startsWith('/admin/');

  if (!enabled || admin) return null;

  return (
    <div
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, zIndex: 45, pointerEvents: 'none' }}
    >
      <GhostCursor
        color="#B497CF"
        size={72}
        trailLength={55}
        inertia={0.55}
        turbulence={0.85}
        drift={0.3}
        detail={0.9}
        bloomStrength={0.85}
        bloomRadius={1.2}
        grainIntensity={0.05}
        clickPuff
        intro={false}
        theme="dark"
        targetPixels={420000}
        fadeDelayMs={900}
        fadeDurationMs={1400}
        zIndex={0}
      />
    </div>
  );
}
