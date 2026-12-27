/* Spring curves described the way iOS does (response + damping), ported from the
   original app.js. Used where precise multi-step choreography (envelope opening,
   lily bloom, paper morph) is easier to drive imperatively. */
export const calm = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const cache = {};
export function spring(response = 0.55, damping = 0.825) {
  const key = response + '/' + damping;
  if (cache[key]) return cache[key];
  const w = (2 * Math.PI) / response;
  const z = Math.min(damping, 0.9999);
  const wd = w * Math.sqrt(1 - z * z);
  const at = t => 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
  const T = Math.log(1000) / (z * w);
  const pts = [];
  for (let i = 0; i <= 60; i++) pts.push(i === 60 ? 1 : +at((T * i) / 60).toFixed(4));
  const linear = typeof CSS !== 'undefined' && CSS.supports('transition-timing-function', 'linear(0, .5, 1)');
  return (cache[key] = {
    duration: T * 1000,
    easing: linear ? `linear(${pts.join(',')})` : 'cubic-bezier(.32,.72,0,1)',
  });
}

export const SMOOTH = [0.6, 1];
export const SNAPPY = [0.42, 0.85];
export const BOUNCY = [0.6, 0.68];
export const SLOW = [1.05, 0.92];

export function move(node, frames, s = SMOOTH, delay = 0) {
  if (!node) {
    const ghost = { finished: Promise.resolve(), cancel() {}, commitStyles() {}, finish() {} };
    return ghost;
  }
  const o = calm ? { duration: 1, easing: 'linear' } : spring(...s);
  const a = node.animate(frames, { ...o, delay: calm ? 0 : delay, fill: 'both', id: 'mv' });
  a.finished.catch(() => {});
  return a;
}

export const settle = a =>
  a.finished.then(
    () => {
      try {
        a.commitStyles();
        a.cancel();
      } catch {
        /* element gone or not rendered */
      }
    },
    () => {},
  );

export const free = a =>
  a.finished.then(
    () => {
      try {
        a.cancel();
      } catch {
        /* gone */
      }
    },
    () => {},
  );

export const wait = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 60) : ms));

export const drop = n => {
  if (!n) return;
  n.getAnimations().forEach(a => {
    try {
      a.cancel();
    } catch {
      /* noop */
    }
  });
};

/* Finish every animation our helpers created inside a subtree (for skip-to-end). */
export function finishMine(node, subtree = true) {
  if (!node) return;
  const anims = subtree ? node.getAnimations({ subtree: true }) : node.getAnimations();
  anims.forEach(a => {
    if (a.id !== 'mv') return;
    try {
      a.finish();
    } catch {
      /* noop */
    }
  });
}

/* Freeze the current visual state of our animations, then cancel them. Keeps a
   half-played bloom from snapping closed when a screen leaves. */
export function cleanScreen(node) {
  if (!node) return;
  const anims = node.getAnimations({ subtree: true });
  anims.forEach(a => {
    if (a.id !== 'mv') return;
    try {
      a.commitStyles();
    } catch {
      /* not rendered */
    }
    try {
      a.cancel();
    } catch {
      /* noop */
    }
  });
  node.removeAttribute('style');
}
