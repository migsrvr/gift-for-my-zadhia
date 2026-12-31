import { gsap } from 'gsap';
import { ENV } from './envelopes.js';
import { makeShell, makeFly, wings } from './scene.js';

/* The envelope stack on the choose screen: closing an envelope after its
   letter is finished, the butterflies carrying it away, and the last
   envelope arriving the same way. */

const el = (tag, cls) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  return n;
};

/* size, left, top, flip, then where the butterfly comes from / goes to. */
const CARRY = [
  [56, -24, -28, true, -170, -150, -24],
  [46, 250, -26, false, 160, -150, 20],
  [42, -22, 180, true, -160, 110, 12],
  [40, 254, 184, false, 160, 120, -10],
  [36, 110, -48, false, -20, -190, 8],
  [32, 178, -46, true, 40, -200, -12],
];

const BITS = {
  why: 'assets/heart.webp',
  drew: null,
  feel: 'assets/heart.webp',
  shy: 'assets/petal.webp',
  last: 'assets/heart.webp',
};

function addCarriers(env, u) {
  return CARRY.map(([size, left, top, flip, dx, dy, rot]) => {
    const f = makeFly(size, left, top, flip);
    env.append(f);
    gsap.set(f, { x: dx * u, y: dy * u, rotation: rot, opacity: 0 });
    return { f, dx, dy, rot };
  });
}

function addBits(stage, k, u) {
  const src = BITS[k];
  if (!src) return [];
  const spots = [
    [34, 74, 54],
    [18, 126, 86],
    [30, 200, 62],
    [20, 232, 132],
    [16, 58, 148],
  ];
  return spots.map(([size, x, y]) => {
    const b = el('img', 'ghost-bit');
    b.src = src;
    b.alt = '';
    b.draggable = false;
    b.style.cssText = `width:calc(var(--u) * ${size});left:calc(var(--u) * ${x - size / 2});top:calc(var(--u) * ${y})`;
    gsap.set(b, { opacity: 0 });
    stage.append(b);
    return b;
  });
}

/* Show the finished envelope open at the top of the stack, close it, then
   let the butterflies lift it away. Calls onDone once it is out of sight. */
export function ghostOut(stage, k, e, { stack, onDone }) {
  const ghost = el('div', 'ghost');
  stage.append(ghost);

  const letterText = k === 'why' ? window.LETTERS?.why?.greeting || e.peek || '' : e.peek || '';
  const parts = makeShell(k, e, { letterText, tap: false });
  ghost.append(parts.env);
  const env = parts.env;
  const u = env.offsetWidth / 303 || 1;
  const H = stage.closest('.screen')?.clientHeight || window.innerHeight;

  // The envelope starts where the opened scene left it: flap turned back with
  // its lining showing, letter still out, clasp undone.
  gsap.set(parts.letter, { y: -96 * u, rotation: -1.2 });
  if (parts.tie) gsap.set(parts.tie, { opacity: 0 });
  if (parts.seal) gsap.set(parts.seal, { opacity: 0 });
  if (parts.chip) gsap.set(parts.chip, { visibility: 'hidden' });

  const paper = { a: 180 };
  const turn = () => {
    const up = Math.sin((paper.a * Math.PI) / 180);
    const flat = Math.cos((paper.a * Math.PI) / 180);
    gsap.set(parts.flap, { transformPerspective: 1100 * u, rotationX: paper.a, zIndex: paper.a < 90 ? 5 : 1 });
    gsap.set(parts.cast, { opacity: flat > 0 ? 0.3 * flat * (1 - 0.35 * up) : 0, scaleY: 1 + 0.42 * up, y: 7 * u * up });
    gsap.set(parts.outShade, { opacity: 0.3 * up });
    gsap.set(parts.inShade, { opacity: 0.34 * up });
  };
  turn();

  const flies = addCarriers(env, u);
  const bits = addBits(stage, k, u);
  const hasStack = !!(stack && stack.children.length);
  if (hasStack) gsap.set(stack, { y: 18 * u, scale: 0.965, transformOrigin: '50% 0' });

  const tl = gsap.timeline({
    defaults: { overwrite: 'auto' },
    onComplete: () => {
      ghost.remove();
      bits.forEach(b => b.remove());
      onDone?.();
    },
  });

  // The letter slips back into the pocket and the flap folds over it.
  const closeAt = 0.1;
  const closeDur = 0.82;
  const flatAt = closeAt + closeDur;
  tl.to(parts.letter, { y: 0, rotation: 0, duration: 0.52, ease: 'power2.in' }, 0.03)
    .to(paper, { a: 0, duration: closeDur, ease: 'power2.inOut', onUpdate: turn }, closeAt)
    .to(paper, { a: -4, duration: 0.14, ease: 'sine.out', onUpdate: turn }, flatAt)
    .to(paper, { a: 0, duration: 0.3, ease: 'sine.inOut', onUpdate: turn }, flatAt + 0.14)
    .to(env, { scale: 0.987, duration: 0.12, ease: 'power2.out' }, flatAt - 0.02)
    .to(env, { scale: 1, duration: 0.46, ease: 'back.out(2.2)' }, flatAt + 0.1);

  // The clasp presses back on as the paper settles.
  if (parts.tie) {
    const bands = [...parts.tie.querySelectorAll('i')];
    const bow = parts.tie.querySelector('b');
    tl.set(parts.tie, { opacity: 1 }, 0.8)
      .fromTo(
        bands,
        { xPercent: i => (i ? 118 : -118), opacity: 0 },
        { xPercent: 0, opacity: 1, duration: 0.55, ease: 'power3.out', stagger: 0.04 },
        0.8,
      )
      .fromTo(bow, { scale: 0.2, rotation: -18 }, { scale: 1.1, rotation: 0, duration: 0.5, ease: 'back.out(2.2)' }, 1.0)
      .to(bow, { scale: 1, duration: 0.25, ease: 'power2.out' }, 1.42);
  } else if (parts.seal) {
    tl.set(parts.seal, { opacity: 1, scale: 1.28, rotation: k === 'last' ? -14 : -9 }, 0.84)
      .call(() => navigator.vibrate?.(10), null, 0.9)
      .to(parts.seal, { scale: 0.93, rotation: 0, duration: 0.16, ease: 'power2.out' }, 0.84)
      .to(parts.seal, { scale: 1, duration: 0.5, ease: 'back.out(2.8)' }, 1.0);
  }

  // Butterflies flutter in and take hold while the paper is closing.
  const liftAt = 1.56;
  const launchAt = liftAt + 0.28;
  const awayAt = launchAt + 1.32;
  flies.forEach(({ f, dx, dy, rot }, i) => {
    const at = 0.64 + i * 0.055;
    const dur = 0.6;
    tl.to(f, { opacity: 1, duration: 0.14, ease: 'none' }, at)
      .to(f, { x: 0, y: 0, rotation: 0, duration: dur, ease: 'power2.out' }, at)
      .to(
        wings(f),
        { scaleY: 0.3, duration: 0.085, ease: 'sine.inOut', repeat: Math.max(4, Math.round((awayAt - at) / 0.085) - 1), yoyo: true },
        at,
      );
  });

  // A small lift first, then up and away with the butterflies.
  tl.to(ghost, { y: -16 * u, scale: 1.02, rotation: -1.4, duration: 0.28, ease: 'power2.out' }, liftAt)
    .to(
      ghost,
      { y: -(H + 320 * u), x: 54 * u, rotation: 9, scale: 1.04, duration: 1.32, ease: 'power1.in' },
      launchAt,
    );

  if (hasStack) {
    tl.to(stack, { y: 0, scale: 1, duration: 0.78, ease: 'back.out(1.15)' }, launchAt + 0.07);
  }

  bits.forEach((b, i) => {
    const at = liftAt + 0.04 + i * 0.05;
    const side = i % 2 ? 1 : -1;
    tl.fromTo(b, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.28, ease: 'back.out(2)' }, at)
      .to(b, { y: (120 + (i % 3) * 22) * u, x: side * 18 * u, rotation: side * 26, duration: 1.0, ease: 'power1.out' }, at)
      .to(b, { opacity: 0, duration: 0.34, ease: 'none' }, at + 0.55);
  });

  return tl;
}

/* The last envelope flies in with the butterflies, lands with a soft swell,
   and then opens the last-note scene from where it sits. */
export function heroIn(stage, { canOpen, onDone }) {
  const halo = el('div', 'hero-halo');
  const hero = el('div', 'hero');
  stage.append(halo, hero);

  const parts = makeShell('last', ENV.last, { tap: false });
  hero.append(parts.env);
  const env = parts.env;
  const u = env.offsetWidth / 303 || 1;
  const H = stage.closest('.screen')?.clientHeight || window.innerHeight;
  // Settle in the middle of the stack area, where the last scene will open.
  const landY = Math.max(20 * u, (stage.clientHeight - env.offsetHeight) / 2);

  const flies = CARRY.map(([size, left, top, flip, dx, dy, rot]) => {
    const f = makeFly(size, left, top, flip);
    env.append(f);
    gsap.set(f, { x: dx * u, y: dy * u, rotation: rot, opacity: 0.96 });
    return { f, dx, dy, rot };
  });

  gsap.set(hero, { x: 170 * u, y: -H * 0.72, rotation: 12, scale: 0.93, opacity: 0 });
  gsap.set(halo, { xPercent: -50, yPercent: -50, opacity: 0, scale: 0.7 });

  const tl = gsap.timeline({
    defaults: { overwrite: 'auto' },
    onComplete: () => {
      if (canOpen?.()) onDone?.(env);
    },
  });

  tl.to(hero, { opacity: 1, duration: 0.18, ease: 'none' }, 0)
    .to(hero, { x: 0, y: landY, rotation: 0, scale: 1, duration: 1.05, ease: 'power3.out' }, 0)
    .to(halo, { opacity: 0.72, scale: 1.02, duration: 0.5, ease: 'power2.out' }, 0.96)
    .to(hero, { scale: 1.045, duration: 0.42, ease: 'power2.out' }, 1.0)
    .to(hero, { scale: 1, duration: 0.55, ease: 'back.out(2.2)' }, 1.42)
    .to(halo, { opacity: 0, scale: 1.2, duration: 0.6, ease: 'power2.in' }, 1.5);

  const leaveEnd = 2.3;
  flies.forEach(({ f, dx, dy, rot }, i) => {
    const flapAt = i * 0.02;
    tl.to(
      wings(f),
      { scaleY: 0.3, duration: 0.085, ease: 'sine.inOut', repeat: Math.max(4, Math.round((leaveEnd - flapAt) / 0.085) - 1), yoyo: true },
      flapAt,
    );
    const at = 1.3 + i * 0.045;
    tl.to(f, { x: dx * 1.18 * u, y: dy * u - 115 * u, rotation: rot * 1.6, duration: 0.72, ease: 'power2.in' }, at)
      .to(f, { opacity: 0, duration: 0.2, ease: 'none' }, at + 0.52);
  });

  return { tl, hero, halo };
}
