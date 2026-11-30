import { useEffect, useRef, useSyncExternalStore } from 'react';
import { watchGoldenCursor } from './goldenCursor';

const query =
  '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

function subscribe(onChange: () => void) {
  const preference = window.matchMedia(query);
  preference.addEventListener('change', onChange);
  return () => preference.removeEventListener('change', onChange);
}

function supported() {
  return window.matchMedia(query).matches;
}

export function GoldenCursorTrail() {
  const enabled = useSyncExternalStore(subscribe, supported);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (enabled && canvas.current) return watchGoldenCursor(canvas.current);
  }, [enabled]);

  return enabled ? (
    <canvas
      ref={canvas}
      className="golden-cursor-canvas"
      aria-hidden="true"
      hidden
    />
  ) : null;
}
