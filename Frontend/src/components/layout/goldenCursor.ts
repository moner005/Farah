const maxParticles = 32;
const maxSilkPoints = 24;
const silkLifetime = 760;
const silkDelay = 55;
const minParticleLifetime = 1200;
const maxParticleLifetime = 1600;
const particleInterval = Math.ceil(maxParticleLifetime / maxParticles);
const textInputs =
  'textarea, input:not([type]), input:is([type=text], [type=search], [type=email], [type=url], [type=tel], [type=password], [type=number])';

type Point = { x: number; y: number; time: number };
type Particle = Point & {
  lifetime: number;
  driftX: number;
  driftY: number;
  size: number;
  diamond: boolean;
};

function isEditing(target: EventTarget | null) {
  return (
    target instanceof Element &&
    (target.closest(textInputs) !== null ||
      (target instanceof HTMLElement && target.isContentEditable))
  );
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function mix(from: number, to: number, progress: number) {
  return from + (to - from) * progress;
}

function fade(age: number) {
  return (1 - age) * (1 - age * age);
}

function createParticle(point: Point): Particle {
  const diamond = Math.random() < 0.13;
  return {
    time: point.time,
    x: point.x + (Math.random() - 0.5) * 3,
    y: point.y + (Math.random() - 0.5) * 3,
    driftX: (Math.random() - 0.5) * 9,
    driftY: -1.5 - Math.random() * 4.5,
    lifetime: mix(minParticleLifetime, maxParticleLifetime, Math.random()),
    size: diamond ? 1.8 + Math.random() * 0.7 : 0.75 + Math.random() * 0.65,
    diamond,
  };
}

export function watchGoldenCursor(
  canvas: HTMLCanvasElement,
): (() => void) | undefined {
  const context = canvas.getContext('2d');
  if (!context) return;
  const palette = getComputedStyle(canvas);
  const gold = palette.getPropertyValue('--color-gold').trim();
  const royalGold = palette.getPropertyValue('--color-gold-royal').trim();
  const highlight = palette.getPropertyValue('--color-gold-champagne').trim();
  if (!gold || !highlight) return;

  const silk: Point[] = [];
  const particles: Particle[] = [];
  let lastPointer: Point | undefined;
  let lastEmission: Point | undefined;
  let frame: number | null = null;
  let width = 0;
  let height = 0;

  const draw = (now: number) => {
    frame = null;
    context.clearRect(0, 0, width, height);
    const silkTime = now - silkDelay;
    while (silk[0] && silkTime - silk[0].time >= silkLifetime) silk.shift();

    for (let index = 1; index < silk.length; index++) {
      const previous = silk[index - 2] ?? silk[index - 1]!;
      const middle = silk[index - 1]!;
      const next = silk[index]!;
      if (middle.time >= silkTime) break;

      const last = index === silk.length - 1;
      const progress = Math.min(
        1,
        (silkTime - middle.time) / (next.time - middle.time),
      );
      const strength = fade((silkTime - middle.time) / silkLifetime);
      const startX = (previous.x + middle.x) / 2;
      const startY = (previous.y + middle.y) / 2;
      const endX = last ? next.x : (middle.x + next.x) / 2;
      const endY = last ? next.y : (middle.y + next.y) / 2;
      // Shorten the leading curve so its tip advances between mouse samples.
      const controlX = mix(startX, middle.x, progress);
      const controlY = mix(startY, middle.y, progress);
      context.beginPath();
      context.moveTo(startX, startY);
      context.quadraticCurveTo(
        controlX,
        controlY,
        mix(controlX, mix(middle.x, endX, progress), progress),
        mix(controlY, mix(middle.y, endY, progress), progress),
      );
      context.strokeStyle = gold;
      context.globalAlpha = strength * 0.24;
      context.lineWidth = 2.1;
      context.stroke();
      context.strokeStyle = royalGold || highlight;
      context.globalAlpha = strength * 0.62;
      context.lineWidth = 0.85;
      context.stroke();
    }

    for (let index = particles.length - 1; index >= 0; index--) {
      const particle = particles[index]!;
      const age = Math.max(0, (now - particle.time) / particle.lifetime);
      if (age >= 1) {
        particles.splice(index, 1);
        continue;
      }
      const x = particle.x + particle.driftX * age;
      const y = particle.y + particle.driftY * age;
      const size = particle.size * (1 - age * 0.32);

      context.fillStyle = particle.diamond ? highlight : gold;
      context.globalAlpha = fade(age) * (particle.diamond ? 0.78 : 0.66);
      context.beginPath();
      if (particle.diamond) {
        context.moveTo(x, y - size);
        context.lineTo(x + size * 0.75, y);
        context.lineTo(x, y + size);
        context.lineTo(x - size * 0.75, y);
        context.closePath();
      } else {
        context.arc(x, y, size, 0, Math.PI * 2);
      }
      context.fill();
    }

    if (particles.length || silk.length > 1) {
      frame = window.requestAnimationFrame(draw);
    } else {
      silk.length = 0;
      lastEmission = undefined;
      canvas.hidden = true;
    }
  };

  const clear = () => {
    if (frame !== null) window.cancelAnimationFrame(frame);
    frame = null;
    silk.length = 0;
    particles.length = 0;
    lastPointer = undefined;
    lastEmission = undefined;
    if (!canvas.hidden) context.clearRect(0, 0, width, height);
    canvas.hidden = true;
  };

  function invalidateSize() {
    clear();
    width = 0;
    height = 0;
  }

  const sizeCanvas = () => {
    width = document.documentElement.clientWidth;
    height = document.documentElement.clientHeight;
    if (!width || !height) return false;
    const scale = Math.min(
      window.devicePixelRatio || 1,
      1.5,
      Math.sqrt(3_000_000 / (width * height)),
    );
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.lineCap = 'round';
    return true;
  };

  function move(event: PointerEvent) {
    if (event.pointerType !== 'mouse' || isEditing(event.target)) {
      clear();
      return;
    }
    if ((!width || !height) && !sizeCanvas()) return;

    const point = {
      x: event.clientX,
      y: event.clientY,
      time: performance.now(),
    };
    if (lastPointer && distance(lastPointer, point) === 0) return;
    if (
      lastPointer &&
      (point.time - lastPointer.time > 125 ||
        distance(lastPointer, point) > 110)
    ) {
      silk.length = 0;
    }
    lastPointer = point;

    const last = silk.at(-1);
    if (!last || distance(last, point) >= 3) {
      if (silk.length === maxSilkPoints) silk.shift();
      silk.push(point);
    }
    if (
      particles.length < maxParticles &&
      (!lastEmission ||
        (point.time - lastEmission.time >= particleInterval &&
          distance(lastEmission, point) >= 8))
    ) {
      particles.push(createParticle(point));
      lastEmission = point;
    }

    if (frame === null) {
      canvas.hidden = false;
      frame = window.requestAnimationFrame(draw);
    }
  }

  function leave(event: PointerEvent) {
    if (event.relatedTarget === null) clear();
  }

  function enter(event: PointerEvent) {
    if (event.pointerType !== 'mouse' || isEditing(event.target)) clear();
  }

  function hide() {
    if (document.hidden) clear();
  }

  const listeners = new AbortController();
  const options = { passive: true, signal: listeners.signal };
  window.addEventListener('pointermove', move, options);
  window.addEventListener('pointerover', enter, options);
  window.addEventListener('pointerout', leave, options);
  window.addEventListener('pointercancel', clear, options);
  window.addEventListener('blur', clear, options);
  window.addEventListener('resize', invalidateSize, options);
  document.addEventListener('visibilitychange', hide, options);

  return () => {
    listeners.abort();
    clear();
  };
}
