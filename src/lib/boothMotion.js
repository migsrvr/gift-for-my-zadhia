import { gsap } from 'gsap';
import { calm } from './waapi.js';
import { makeFly, wings } from './scene.js';

/* Motion for the photobooth: keepsake paper and butterfly choreography.
   Every timeline is driven imperatively from Booth.jsx right after a screen
   appears, and every timeline is registered against its screen root so it
   can be killed when the screen is left. With reduced motion requested,
   each function only resets the elements and returns. */

let roots = new Map(); // screen root -> running tweens / timelines

const add = (root, anim) => {
  const list = roots.get(root);
  if (list) list.push(anim);
  else roots.set(root, [anim]);
  return anim;
};

function killRoot(root) {
  const list = roots.get(root);
  if (!list) return;
  roots.delete(root);
  list.forEach(a => {
    try {
      a.kill();
    } catch {
      /* noop */
    }
  });
}

function clearAmbient() {
  document.querySelectorAll('.booth .booth-ambient').forEach(box => {
    box.textContent = '';
  });
}

/* Stop every booth timeline (called when switching booth screens or leaving). */
export function killBoothMotion() {
  [...roots.keys()].forEach(killRoot);
  clearAmbient();
}

const unit = () => (document.getElementById('phone')?.clientWidth || 375) / 375;

/* Reset only the properties our motion writes. CSS variables and inline
   sizes (such as the arch's --card) are left alone. */
const WROTE = 'transform,opacity,filter,clipPath,boxShadow,transformOrigin';
function reset(targets) {
  const list = targets.filter(Boolean);
  list.forEach(n => gsap.killTweensOf(n));
  if (list.length) gsap.set(list, { clearProps: WROTE });
}

/* ---------- Ambient butterflies and petals ---------- */
const AMB = {
  booth: {
    flies: [
      [50, 2, 84, false, 34, 22, 6],
      [40, 291, 118, true, -28, 20, -5],
      [34, 10, 286, true, 28, -18, -4],
      [38, 296, 336, false, -30, -16, 5],
      [30, 58, 512, false, 24, -20, 7],
    ],
    petals: [
      [32, 20, 150, 18],
      [24, 302, 196, -22],
      [28, 12, 392, 26],
      [22, 318, 470, -18],
      [26, 66, 450, 14],
      [20, 282, 52, -16],
    ],
  },
  strip: {
    flies: [
      [46, 4, 96, false, 30, 22, 5],
      [38, 288, 132, true, -28, 20, -6],
      [34, 8, 330, true, 26, -18, -4],
      [38, 292, 404, false, -28, -16, 6],
    ],
    petals: [
      [28, 14, 190, 18],
      [22, 300, 232, -20],
      [26, 16, 430, 24],
      [22, 310, 512, -16],
      [24, 62, 520, 14],
      [20, 276, 48, -18],
    ],
  },
  save: {
    flies: [
      [50, 4, 78, false, 32, 22, 6],
      [38, 292, 126, true, -28, 20, -5],
      [34, 10, 300, true, 26, -18, -4],
      [38, 294, 330, false, -28, -16, 6],
      [30, 56, 536, false, 24, -20, 7],
    ],
    petals: [
      [30, 18, 166, 18],
      [24, 304, 212, -22],
      [26, 14, 400, 24],
      [22, 314, 482, -18],
      [26, 62, 462, 14],
      [20, 284, 46, -16],
    ],
  },
};

const CHEER_FLIES = [
  [44, 18, 420, false, -24, -150, -16],
  [40, 304, 400, true, 26, -160, 14],
  [34, 52, 500, true, -30, -120, 12],
  [34, 282, 505, false, 30, -115, -12],
];
const CHEER_PETALS = [
  [30, 34, 500, -26, -140, -30],
  [26, 316, 495, 24, -150, 28],
  [24, 84, 540, -12, -110, 20],
  [24, 268, 545, 14, -105, -22],
  [20, 58, 360, -28, -90, -18],
  [20, 300, 372, 30, -95, 18],
];

function petalEl(w, left, top) {
  const p = document.createElement('img');
  p.className = 'booth-petal';
  p.src = 'assets/petal.webp';
  p.alt = '';
  p.draggable = false;
  p.style.cssText = `width:calc(var(--u) * ${w});left:calc(var(--u) * ${left});top:calc(var(--u) * ${top})`;
  return p;
}

function celebrate(root, box, tl, at) {
  const u = unit();
  CHEER_FLIES.forEach(([size, left, top, flip, dx, dy, rot], i) => {
    const f = makeFly(size, left, top, flip);
    f.classList.add('cheer');
    box.append(f);
    gsap.set(f, { opacity: 0, scale: 0.55, x: 0, y: 16 * u });
    const start = at + i * 0.07;
    tl.to(f, { x: dx * u, y: dy * u, rotation: rot, scale: 1, duration: 1.15, ease: 'power2.out' }, start)
      .to(f, { opacity: 0.95, duration: 0.18, ease: 'none' }, start)
      .to(f, { opacity: 0, duration: 0.3, ease: 'none' }, start + 0.85)
      .to(
        wings(f),
        { scaleY: 0.3, duration: 0.09, ease: 'sine.inOut', repeat: 11, yoyo: true },
        start,
      );
  });
  CHEER_PETALS.forEach(([w, left, top, dx, dy, rot], i) => {
    const p = petalEl(w, left, top);
    p.classList.add('cheer');
    box.append(p);
    gsap.set(p, { opacity: 0, x: 0, y: 12 * u, rotation: 0 });
    const start = at + 0.04 + i * 0.06;
    tl.to(p, { x: dx * u, y: dy * u, rotation: rot, duration: 1.25, ease: 'power2.out' }, start)
      .to(p, { opacity: 0.9, duration: 0.16, ease: 'none' }, start)
      .to(p, { opacity: 0, duration: 0.34, ease: 'none' }, start + 0.9);
  });
}

function buildAmbient(root, kind, tl, at) {
  const box = root.querySelector('.booth-ambient');
  if (!box) return;
  box.textContent = '';
  const u = unit();
  const cfg = AMB[kind] || AMB.booth;
  cfg.flies.forEach(([size, left, top, flip, dx, dy, rot], i) => {
    const f = makeFly(size, left, top, flip);
    f.style.opacity = '0.82';
    box.append(f);
    add(
      root,
      gsap.to(wings(f), {
        scaleY: 0.32,
        duration: 0.15 + (i % 3) * 0.02,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        delay: i * 0.08,
      }),
    );
    add(
      root,
      gsap.fromTo(
        f,
        { x: -dx * 0.45 * u, y: -dy * 0.45 * u, rotation: -rot * 0.5 },
        {
          x: dx * 0.55 * u,
          y: dy * 0.55 * u,
          rotation: rot,
          duration: 3.2 + i * 0.55,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          delay: i * 0.2,
        },
      ),
    );
  });
  cfg.petals.forEach(([w, left, top, rot], i) => {
    const p = petalEl(w, left, top);
    box.append(p);
    add(
      root,
      gsap.fromTo(
        p,
        { y: -7 * u, x: -5 * u, rotation: -rot, opacity: 0.3 },
        {
          y: 13 * u,
          x: 7 * u,
          rotation: rot,
          opacity: 0.72,
          duration: 4.2 + (i % 4) * 0.7,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          delay: i * 0.28,
        },
      ),
    );
  });
  if (kind === 'save' && tl) celebrate(root, box, tl, at);
}

/* ---------- Choose a frame (#booth) ---------- */
export function enterChooser(root, { from } = {}) {
  if (!root) return;
  killRoot(root);
  const u = unit();
  const h2 = root.querySelector('h2');
  const arch = root.querySelector('.arch');
  const art = root.querySelector('#frameArt');
  const name = root.querySelector('#frameName');
  const picks = [...root.querySelectorAll('#framePick .pick')];
  const start = root.querySelector('#startCam');
  const glare = root.querySelector('.booth-glare');
  reset([h2, arch, art, name, start, glare, ...picks]);
  if (calm) return;

  buildAmbient(root, 'booth');
  const tl = add(root, gsap.timeline({ defaults: { overwrite: 'auto' } }));
  tl.fromTo(h2, { y: -18 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, 0.05);

  if (from && arch) {
    // Grow the card straight out of the button that was just tapped.
    const ar = arch.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (ar.left + ar.width / 2);
    const dy = from.top + from.height / 2 - (ar.top + ar.height / 2);
    const s = Math.max(0.08, from.width / ar.width);
    tl.fromTo(
      arch,
      { x: dx, y: dy, scale: s, rotation: -3, opacity: 0.65, transformOrigin: '50% 50%' },
      { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.8, ease: 'power4.out' },
      0.02,
    ).fromTo(
      art,
      { opacity: 0, scale: 1.08, filter: 'brightness(2) saturate(.5)' },
      { opacity: 1, scale: 1, filter: 'brightness(1) saturate(1)', duration: 0.6, ease: 'power2.out' },
      0.34,
    );
  } else {
    tl.fromTo(
      arch,
      { y: 30 * u, scale: 0.94, rotation: -1.6, opacity: 0, transformOrigin: '50% 100%' },
      { y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.72, ease: 'back.out(1.35)' },
      0.08,
    ).fromTo(
      art,
      { opacity: 0, scale: 1.06, filter: 'brightness(1.9) saturate(.5)' },
      { opacity: 1, scale: 1, filter: 'brightness(1) saturate(1)', duration: 0.55, ease: 'power2.out' },
      0.24,
    );
  }

  tl.fromTo(name, { opacity: 0, y: 8 * u }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 0.34)
    .fromTo(
      picks,
      { opacity: 0, scale: 0.35, y: 10 * u },
      { opacity: 1, scale: 1, y: 0, duration: 0.5, ease: 'back.out(2.2)', stagger: 0.045 },
      0.4,
    )
    .fromTo(start, { opacity: 0, y: 18 * u }, { opacity: 1, y: 0, duration: 0.55, ease: 'back.out(1.6)' }, 0.52);
}

/* Paper-swap tilt, a soft glare sweep and a pop on the chosen frame. */
export function swapFrame(root, { canvas, name, btn, arch }) {
  if (!root) return;
  const u = unit();
  const glare = root.querySelector('.booth-glare');
  reset([canvas, name, btn, arch]);
  gsap.killTweensOf(glare);
  if (glare) gsap.set(glare, { clearProps: WROTE });
  if (calm) return;

  const tl = add(root, gsap.timeline({ defaults: { overwrite: 'auto' } }));
  if (arch) {
    tl.fromTo(
      arch,
      { rotation: -1.2, scale: 0.985, transformOrigin: '50% 60%' },
      { rotation: 0, scale: 1, duration: 0.55, ease: 'elastic.out(1, 0.55)' },
      0,
    );
  }
  if (canvas) {
    tl.fromTo(
      canvas,
      { scale: 0.94, opacity: 0.25, filter: 'brightness(1.6) saturate(.6)' },
      { scale: 1, opacity: 1, filter: 'brightness(1) saturate(1)', duration: 0.5, ease: 'power2.out' },
      0,
    );
  }
  if (glare) {
    tl.fromTo(
      glare,
      { xPercent: -170, opacity: 0.9, skewX: -12 },
      { xPercent: 330, skewX: -12, duration: 0.7, ease: 'power2.inOut' },
      0.02,
    ).set(glare, { opacity: 0 }, 0.74);
  }
  if (name) {
    tl.fromTo(name, { opacity: 0, y: 8 * u }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }, 0.05);
  }
  if (btn) {
    tl.fromTo(btn, { scale: 0.82 }, { scale: 1.16, duration: 0.16, ease: 'power2.out' }, 0).to(
      btn,
      { scale: 1, duration: 0.42, ease: 'back.out(2.6)' },
      0.16,
    );
  }
}

/* ---------- Camera (#cam) ---------- */
export function enterCam(root) {
  if (!root) return;
  killRoot(root);
  const u = unit();
  const pill = root.querySelector('#pill');
  const view = root.querySelector('.view');
  const canvas = root.querySelector('#view');
  const name = root.querySelector('#lookName');
  const picks = [...root.querySelectorAll('#lookPick .pick')];
  const shutter = root.querySelector('#shutter');
  const ring = root.querySelector('.view-ring');
  const sweep = root.querySelector('.view-sweep');
  reset([pill, view, canvas, name, shutter, ring, sweep, ...picks]);
  if (calm) return;

  const tl = add(root, gsap.timeline({ defaults: { overwrite: 'auto' } }));
  tl.fromTo(pill, { y: -18 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: 'back.out(1.8)' }, 0.02)
    .fromTo(
      view,
      { scale: 0.93, y: 12 * u, opacity: 0, transformOrigin: '50% 55%' },
      { scale: 1, y: 0, opacity: 1, duration: 0.62, ease: 'power3.out' },
      0.06,
    )
    .fromTo(canvas, { filter: 'brightness(1.35)' }, { filter: 'brightness(1)', duration: 0.5, ease: 'power2.out' }, 0.2)
    .fromTo(name, { opacity: 0, y: 8 * u }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }, 0.26)
    .fromTo(
      picks,
      { opacity: 0, scale: 0.35, y: 10 * u },
      { opacity: 1, scale: 1, y: 0, duration: 0.46, ease: 'back.out(2.2)', stagger: 0.04 },
      0.3,
    )
    .fromTo(shutter, { opacity: 0, scale: 0.45 }, { opacity: 1, scale: 1, duration: 0.55, ease: 'back.out(2.4)' }, 0.42);
}

/* Returning from a check or countdown panel to the live controls. */
export function liveIn(root) {
  if (!root) return;
  const u = unit();
  const name = root.querySelector('#lookName');
  const picks = [...root.querySelectorAll('#lookPick .pick')];
  const shutter = root.querySelector('#shutter');
  reset([name, shutter, ...picks]);
  if (calm) return;

  const tl = add(root, gsap.timeline({ defaults: { overwrite: 'auto' } }));
  tl.fromTo(name, { opacity: 0, y: 6 * u }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0)
    .fromTo(picks, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.36, ease: 'back.out(2)', stagger: 0.03 }, 0.02)
    .fromTo(shutter, { scale: 0.7, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 0.42, ease: 'back.out(2.4)' }, 0.06);
}

/* Switching a look: the chosen filter pops and light sweeps the view. */
export function swapLook(root, { btn, name, canvas }) {
  if (!root) return;
  const u = unit();
  const sweep = root.querySelector('.view-sweep');
  reset([btn, name, canvas]);
  gsap.killTweensOf(sweep);
  if (sweep) gsap.set(sweep, { clearProps: WROTE });
  if (calm) return;

  const tl = add(root, gsap.timeline({ defaults: { overwrite: 'auto' } }));
  tl.fromTo(name, { opacity: 0, y: 8 * u }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }, 0);
  if (btn) {
    tl.fromTo(btn, { scale: 0.84 }, { scale: 1.18, duration: 0.16, ease: 'power2.out' }, 0).to(
      btn,
      { scale: 1, duration: 0.42, ease: 'back.out(2.6)' },
      0.16,
    );
  }
  if (canvas) {
    tl.fromTo(canvas, { filter: 'brightness(1.18)' }, { filter: 'brightness(1)', duration: 0.4, ease: 'power2.out' }, 0);
  }
  if (sweep) {
    tl.fromTo(sweep, { xPercent: -130, opacity: 0.7 }, { xPercent: 320, opacity: 0, duration: 0.55, ease: 'power2.inOut' }, 0.02);
  }
}

/* Countdown panel appears; each number pops with a ring. */
export function enterCount(root) {
  if (!root) return;
  const u = unit();
  const label = root.querySelector('.only-count .pick-name');
  const no = root.querySelector('#countNo');
  reset([label, no]);
  if (calm) return;
  const tl = add(root, gsap.timeline({ defaults: { overwrite: 'auto' } }));
  tl.fromTo(label, { opacity: 0, y: 10 * u }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 0.08);
}

export function countPop(root, node, n) {
  if (!node) return;
  const u = unit();
  gsap.killTweensOf(node);
  gsap.set(node, { clearProps: 'transform,opacity,boxShadow' });
  node.textContent = String(n);
  if (calm || !root) return;

  const tl = add(root, gsap.timeline({ defaults: { overwrite: 'auto' } }));
  tl.fromTo(node, { scale: 0.42, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.42, ease: 'back.out(2.4)' }, 0).fromTo(
    node,
    { boxShadow: '0 0 0 0px rgba(240,163,192,0.9)' },
    { boxShadow: `0 0 0 ${Math.round(26 * u)}px rgba(240,163,192,0)`, duration: 0.72, ease: 'power2.out' },
    0.04,
  );
  const ring = root.querySelector('.view-ring');
  if (ring) {
    gsap.killTweensOf(ring);
    gsap.set(ring, { clearProps: 'transform,opacity' });
    tl.fromTo(ring, { opacity: 0.75, scale: 0.982 }, { opacity: 0, scale: 1.03, duration: 0.62, ease: 'power2.out' }, 0.04);
  }
}

/* Captured photo lands and the keep/retake panel rises. */
export function enterCheck(root) {
  if (!root) return;
  const u = unit();
  const view = root.querySelector('#view');
  const box = root.querySelector('#checkBox');
  const label = box?.querySelector('.pick-name');
  const keep = root.querySelector('#keep');
  const retake = root.querySelector('#retake');
  reset([view, box, label, keep, retake]);
  if (calm) return;

  const tl = add(root, gsap.timeline({ defaults: { overwrite: 'auto' } }));
  tl.fromTo(
    view,
    { scale: 1.045, filter: 'brightness(1.16)' },
    { scale: 1, filter: 'brightness(1)', duration: 0.52, ease: 'back.out(1.8)' },
    0,
  )
    .fromTo(box, { opacity: 0, y: 22 * u }, { opacity: 1, y: 0, duration: 0.46, ease: 'power3.out' }, 0.12)
    .fromTo(label, { opacity: 0, y: 8 * u }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }, 0.2)
    .fromTo(
      keep,
      { opacity: 0, y: 20 * u, scale: 0.94 },
      { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(1.8)' },
      0.22,
    )
    .fromTo(retake, { opacity: 0, y: 20 * u }, { opacity: 1, y: 0, duration: 0.45, ease: 'back.out(1.6)' }, 0.32);
}

/* ---------- Sticker strip (#strip) ---------- */
export function enterStrip(root) {
  if (!root) return;
  killRoot(root);
  const u = unit();
  const h2 = root.querySelector('h2');
  const box = root.querySelector('.strip-box');
  const tray = [...root.querySelectorAll('#tray .tray-pick')];
  const hint = root.querySelector('#stripHint');
  const done = root.querySelector('#stripDone');
  reset([h2, box, hint, done, ...tray]);
  if (calm) return;

  buildAmbient(root, 'strip');
  const tl = add(root, gsap.timeline({ defaults: { overwrite: 'auto' } }));
  tl.fromTo(h2, { y: -16 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, 0.02)
    // The strip prints down out of the booth: revealed from the top.
    .fromTo(
      box,
      { clipPath: 'inset(0% 0% 100% 0%)', y: -10 * u, opacity: 0.55 },
      {
        clipPath: 'inset(0% 0% -4% 0%)',
        y: 0,
        opacity: 1,
        duration: 0.78,
        ease: 'power3.out',
        onComplete: () => gsap.set(box, { clearProps: 'clipPath' }),
      },
      0.1,
    )
    .fromTo(
      tray,
      { y: 14 * u, scale: 0.45, opacity: 0 },
      { y: 0, scale: 1, opacity: 1, duration: 0.46, ease: 'back.out(2.2)', stagger: 0.035 },
      0.42,
    )
    .fromTo(hint, { y: 10 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.5)
    .fromTo(done, { y: 18 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.7)' }, 0.56);
}

/* ---------- Save (#save) ---------- */
export function enterSave(root, { from } = {}) {
  if (!root) return;
  killRoot(root);
  const u = unit();
  const h2 = root.querySelector('h2');
  const img = root.querySelector('#finalStrip');
  const space = root.querySelector('.strip-space');
  const shine = root.querySelector('.strip-shine');
  const note = root.querySelector('#saveNote');
  const saveWrap = root.querySelector('#saveIt')?.closest('.star-wrap') || root.querySelector('#saveIt');
  const again = root.querySelector('#again4');
  const edit = root.querySelector('#editStrip');
  reset([h2, img, shine, note, saveWrap, again, edit]);
  if (shine) gsap.set(shine, { left: 0, top: 0, width: 0, height: 0, clearProps: 'backgroundPosition' });
  if (calm) return;

  // Measure where the strip will rest before any transforms move it.
  const ir = img?.getBoundingClientRect();
  const sp = space?.getBoundingClientRect();
  if (shine && ir && sp) {
    gsap.set(shine, {
      left: ir.left - sp.left,
      top: ir.top - sp.top,
      width: ir.width,
      height: ir.height,
      opacity: 0,
    });
  }

  const landAt = 0.12;
  const landDur = from ? 0.7 : 0.75;
  buildAmbient(root, 'save', null, 0);
  const tl = add(root, gsap.timeline({ defaults: { overwrite: 'auto' } }));
  tl.fromTo(h2, { y: -16 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, 0.02);

  if (img) {
    if (from && ir) {
      // Carry the strip from the sticker screen into its resting place.
      const dx = from.left + from.width / 2 - (ir.left + ir.width / 2);
      const dy = from.top + from.height / 2 - (ir.top + ir.height / 2);
      const sx = from.width / ir.width;
      const sy = from.height / ir.height;
      tl.fromTo(
        img,
        { x: dx, y: dy, scaleX: sx, scaleY: sy, transformOrigin: '50% 50%', opacity: 0.9 },
        { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1, duration: landDur, ease: 'power3.out' },
        landAt,
      );
    } else {
      tl.fromTo(
        img,
        { y: -44 * u, rotation: -3, scale: 0.92, opacity: 0, transformOrigin: '50% 100%' },
        { y: 0, rotation: 0, scale: 1, opacity: 1, duration: landDur, ease: 'back.out(1.25)' },
        landAt,
      );
    }
    // A gentle swing as the paper settles.
    const swingAt = landAt + landDur + 0.02;
    tl.to(img, { rotation: -1.5, duration: 0.2, ease: 'sine.inOut' }, swingAt)
      .to(img, { rotation: 1.1, duration: 0.22, ease: 'sine.inOut' }, swingAt + 0.2)
      .to(img, { rotation: 0, duration: 0.42, ease: 'sine.out' }, swingAt + 0.42);
  }

  if (shine) {
    const shineAt = landAt + landDur + 0.26;
    tl.fromTo(
      shine,
      { backgroundPosition: '115% 0%', opacity: 1 },
      { backgroundPosition: '-15% 0%', duration: 0.85, ease: 'power2.inOut' },
      shineAt,
    ).set(shine, { opacity: 0 }, shineAt + 0.86);
  }

  // Butterflies and petals celebrate around the strip once it has landed.
  const cheerAt = landAt + landDur + 0.12;
  const cheerBox = root.querySelector('.booth-ambient');
  if (cheerBox) celebrate(root, cheerBox, tl, cheerAt);

  const riseAt = landAt + landDur + 0.35;
  tl.fromTo(saveWrap, { y: 22 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.7)' }, riseAt)
    .fromTo(again, { y: 22 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.7)' }, riseAt + 0.08)
    .fromTo(edit, { y: 14 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'back.out(1.6)' }, riseAt + 0.16);
}

/* The "Saved to your downloads" note gives a small pop. */
export function popNote(node) {
  if (!node) return;
  gsap.killTweensOf(node);
  gsap.set(node, { clearProps: 'transform,opacity' });
  if (calm) return;
  gsap.fromTo(
    node,
    { opacity: 0, y: 8 * unit(), scale: 0.86 },
    { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(2.2)' },
  );
}

/* ---------- Camera off (#camoff) ---------- */
export function enterCamOff(root) {
  if (!root) return;
  killRoot(root);
  const u = unit();
  const bunny = root.querySelector('.off-bunny');
  const h2 = root.querySelector('h2');
  const text = root.querySelector('#offText');
  const tryBtn = root.querySelector('#tryCam');
  const done = root.querySelector('.done');
  reset([bunny, h2, text, tryBtn, done]);
  if (calm) return;

  const tl = add(root, gsap.timeline({ defaults: { overwrite: 'auto' } }));
  // A little squash-and-stretch hop in.
  tl.fromTo(
    bunny,
    { y: 42 * u, scaleX: 1.12, scaleY: 0.74, opacity: 0, transformOrigin: '50% 100%' },
    { y: -12 * u, scaleX: 0.95, scaleY: 1.06, opacity: 1, duration: 0.32, ease: 'power2.out' },
    0.04,
  )
    .to(bunny, { y: 0, scaleX: 1.04, scaleY: 0.95, duration: 0.16, ease: 'power2.in' }, 0.36)
    .to(bunny, { y: -7 * u, scaleX: 0.99, scaleY: 1.02, duration: 0.18, ease: 'power2.out' }, 0.52)
    .to(bunny, { y: 0, scaleX: 1, scaleY: 1, duration: 0.38, ease: 'back.out(2.2)' }, 0.7)
    .fromTo(h2, { y: 16 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, 0.3)
    .fromTo(text, { y: 12 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power2.out' }, 0.38)
    .fromTo(tryBtn, { y: 20 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.8)' }, 0.46)
    .fromTo(done, { y: 20 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.8)' }, 0.54);
}
