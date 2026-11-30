const duration = 2050;
const samples = 16;

type Point = { x: number; y: number };
type Thread = {
  start: Point;
  first: Point;
  second: Point;
  end: Point;
  length: number;
  delay: number;
  travel: number;
  opacity: number;
  width: number;
};

function between(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function createThreads(
  width: number,
  height: number,
  compact: boolean,
): Thread[] {
  const count = compact ? 6 : 10;
  return Array.from({ length: count }, (_, index) => {
    const angle = between(-0.94, 0.94) + (Math.random() < 0.5 ? 0 : Math.PI);
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    const span = between(0.62, 1.12) * Math.hypot(width, height);
    const bend = between(0.13, 0.34) * Math.min(width, height);
    const centerX = width * between(0.26, 0.74);
    const centerY = (height * (index + between(0.15, 0.85))) / count;
    const point = (distance: number, offset = 0): Point => ({
      x: centerX + span * distance * x - offset * y,
      y: centerY + span * distance * y + offset * x,
    });
    return {
      start: point(-0.5),
      first: point(-0.2, -bend),
      second: point(0.22, bend * between(0.7, 1.55)),
      end: point(0.5),
      length: between(0.13, 0.29),
      delay: between(0, 235),
      travel: between(1610, 1910),
      opacity: between(0.55, 0.9),
      width: between(0.65, 1.25),
    };
  });
}

function pointOnThread(
  { start, first, second, end }: Thread,
  t: number,
): Point {
  const u = 1 - t;
  const a = u ** 3;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t ** 3;
  return {
    x: a * start.x + b * first.x + c * second.x + d * end.x,
    y: a * start.y + b * first.y + c * second.y + d * end.y,
  };
}

function smoothStep(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

export function playGoldenThreads(
  host: HTMLElement,
  motion: MediaQueryList,
): (() => void) | undefined {
  const { width, height } = host.getBoundingClientRect();
  if (width <= 0 || height <= 0) return;

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return;

  const scale = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.className = 'golden-thread-canvas';
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const palette = getComputedStyle(host);
  const gold = palette.getPropertyValue('--color-gold').trim();
  const royalGold = palette.getPropertyValue('--color-gold-royal').trim();
  const highlight = palette.getPropertyValue('--color-gold-champagne').trim();
  if (!gold || !highlight) return;
  host.append(canvas);

  context.scale(scale, scale);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  const threads = createThreads(width, height, width < 640);
  const started = performance.now();
  let frame = 0;
  const timeout = window.setTimeout(stop, duration + 50);

  function stop() {
    window.cancelAnimationFrame(frame);
    window.clearTimeout(timeout);
    motion.removeEventListener('change', onMotionChange);
    canvas.remove();
  }

  function onMotionChange(event: MediaQueryListEvent) {
    if (event.matches) stop();
  }

  const draw = (now: number) => {
    const elapsed = now - started;
    if (elapsed >= duration) {
      stop();
      return;
    }
    context.clearRect(0, 0, width, height);
    const fade =
      smoothStep(elapsed / 250) * smoothStep((duration - elapsed) / 560);

    for (const thread of threads) {
      const lead =
        ((elapsed - thread.delay) / thread.travel) * (1 + thread.length);
      const tail = Math.max(0, lead - thread.length);
      const tip = Math.min(1, lead);
      if (tip <= tail) continue;

      const first = pointOnThread(thread, tail);
      const last = pointOnThread(thread, tip);
      const gradient = context.createLinearGradient(
        first.x,
        first.y,
        last.x,
        last.y,
      );
      gradient.addColorStop(0, 'transparent');
      gradient.addColorStop(0.27, gold);
      gradient.addColorStop(0.52, royalGold || gold);
      gradient.addColorStop(0.75, highlight);
      gradient.addColorStop(0.9, gold);
      gradient.addColorStop(1, 'transparent');

      context.beginPath();
      context.moveTo(first.x, first.y);
      for (let step = 1; step <= samples; step++) {
        const point = pointOnThread(
          thread,
          tail + ((tip - tail) * step) / samples,
        );
        context.lineTo(point.x, point.y);
      }

      const opacity = thread.opacity * fade;
      context.strokeStyle = gradient;
      context.globalAlpha = opacity * 0.16;
      context.lineWidth = thread.width + 2.5;
      context.stroke();
      context.globalAlpha = opacity;
      context.lineWidth = thread.width;
      context.stroke();
    }
    frame = window.requestAnimationFrame(draw);
  };

  motion.addEventListener('change', onMotionChange);
  frame = window.requestAnimationFrame(draw);
  return stop;
}
