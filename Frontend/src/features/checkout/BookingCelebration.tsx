import { useEffect, useState, type CSSProperties } from 'react';
import './bookingCelebration.css';

const lifetime = 2400;
const motionQuery = '(prefers-reduced-motion: reduce)';

// Inline positions are percentages of the banner. Drift and rotation vary by piece.
const pieces = [
  [8, 32, 34, -24, 130, 130],
  [15, 54, -27, 32, -120, 210],
  [24, 26, 21, -20, 135, 310],
  [31, 53, -18, 44, -95, 190],
  [39, 12, 31, 26, 140, 350],
  [48, 38, -28, 35, 175, 250],
  [55, 23, 32, -15, -115, 280],
  [63, 49, 21, 36, 170, 470],
  [70, 17, -16, 28, 160, 400],
  [78, 58, 23, 28, -160, 380],
  [86, 23, -22, 36, 110, 340],
  [92, 45, 16, 27, 150, 280],
] as const;

export function BookingCelebration() {
  const [visible, setVisible] = useState(
    () => !window.matchMedia(motionQuery).matches,
  );

  useEffect(() => {
    if (!visible) return;
    const preference = window.matchMedia(motionQuery);
    const stop = () => setVisible(false);
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) stop();
    };
    const timeout = window.setTimeout(stop, lifetime);
    preference.addEventListener('change', onChange);
    return () => {
      window.clearTimeout(timeout);
      preference.removeEventListener('change', onChange);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="booking-celebration"
      style={{ animationDuration: `${lifetime}ms` }}
    >
      <svg viewBox="0 0 680 175" preserveAspectRatio="none" focusable="false">
        <path
          pathLength="1"
          d="M-20 140C74 168 152 53 221 52s58 70 9 63c-37-5-6-65 55-78 49-10 84-8 131-47"
        />
        <path
          pathLength="1"
          d="M700 52c-94-12-120 112-210 96-40-7-37-48-11-55 42-12 42 47-8 68-33 13-67 12-97 15"
        />
      </svg>
      {pieces.map(([inline, top, x, y, spin, delay]) => (
        <span
          key={inline}
          className="booking-celebration-piece"
          style={
            {
              insetInlineStart: `${inline}%`,
              insetBlockStart: `${top}%`,
              animationDelay: `${delay}ms`,
              '--piece-x': `${x}px`,
              '--piece-y': `${y}px`,
              '--piece-spin': `${spin}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
