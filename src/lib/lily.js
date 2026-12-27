import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { calm } from './waapi.js';

gsap.registerPlugin(CustomEase);

export const LW = 618;
export const LH = 633;
export const CX = 318;
export const CY = 322;

/* name, box [x0,y0,x1,y1], direction the petal points (degrees), when it starts
   to open (seconds). As on a real lily the three outer petals go first, then the
   three inner ones, and the stamens spread last. Listed back to front. */
export const PETALS = [
  ['tr', [289, 2, 470, 329], -68, 0.1],
  ['l', [1, 242, 325, 395], 182, 0],
  ['br', [297, 316, 472, 632], 66, 0.18],
  ['tl', [89, 62, 327, 331], -126, 0.36],
  ['r', [310, 217, 617, 434], 2, 0.46],
  ['bl', [102, 314, 327, 621], 118, 0.55],
  ['stamen', [129, 254, 339, 379], 180, 0.85],
];

export function petalStyle([, [x0, y0, x1, y1]]) {
  return {
    left: (x0 / LW) * 100 + '%',
    top: (y0 / LH) * 100 + '%',
    width: ((x1 - x0) / LW) * 100 + '%',
    height: ((y1 - y0) / LH) * 100 + '%',
    transformOrigin: `${((CX - x0) / (x1 - x0)) * 100}% ${((CY - y0) / (y1 - y0)) * 100}%`,
  };
}

/* Imperative lily element for the tap-through story pages. */
export function makeLilyEl(doc = document) {
  const lily = doc.createElement('div');
  lily.className = 'lily';
  const turn = doc.createElement('div');
  turn.className = 'turn';
  lily.append(turn);
  PETALS.forEach(p => {
    const [name] = p;
    const i = doc.createElement('img');
    i.src = `assets/petal-${name}.webp`;
    i.alt = '';
    i.draggable = false;
    i.dataset.name = name;
    Object.assign(i.style, petalStyle(p));
    turn.append(i);
  });
  closeLily(lily);
  return lily;
}

/* ---------- The bloom ----------
   While it opens, the lily is drawn on a canvas in thin slices across each petal.
   Every slice has its own tilt, so a petal unrolls from its base and its tip
   curls, which a flat picture cannot do. When it is fully open the canvas matches
   the still pictures exactly, and they take over. */

CustomEase.create('petal', '0.34,0.06,0.14,1');
CustomEase.create('unfurl', '0.22,0.6,0.16,1');

const DEPTH = 1500; // viewing distance, in lily units
const RES = 1.4; // sharpness of the turned petal pictures
const RAD = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

const tinted = (src, color) => {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
};

/* Each petal turned to point right, with its base at (0, 0), plus a shaded copy
   and a pale copy for the outside of the petal. */
function sprite([name, [x0, y0, x1, y1], deg]) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = reject;
    img.onload = () => {
      const cos = Math.cos(deg * RAD);
      const sin = Math.sin(deg * RAD);
      const pts = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => [
        (x - CX) * cos + (y - CY) * sin,
        (y - CY) * cos - (x - CX) * sin,
      ]);
      const s0 = Math.min(...pts.map(q => q[0]));
      const s1 = Math.max(...pts.map(q => q[0]));
      const v0 = Math.min(...pts.map(q => q[1]));
      const v1 = Math.max(...pts.map(q => q[1]));
      const face = document.createElement('canvas');
      face.width = Math.ceil((s1 - s0) * RES);
      face.height = Math.ceil((v1 - v0) * RES);
      const g = face.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.scale(RES, RES);
      g.translate(-s0, -v0);
      g.rotate(-deg * RAD);
      g.drawImage(img, x0 - CX, y0 - CY, x1 - x0, y1 - y0);
      const stamen = name === 'stamen';
      resolve({
        s0, s1, v0, v1, deg, stamen, face,
        shade: tinted(face, 'rgba(128, 22, 72, .8)'),
        back: stamen ? face : tinted(face, 'rgba(249, 205, 222, .74)'),
      });
    };
    img.src = `assets/petal-${name}.webp`;
  });
}

let sprites = null;
const loadSprites = () => (sprites ??= Promise.all(PETALS.map(sprite)).catch(() => (sprites = null)));

function drawPetal(g, p, t, slices) {
  if (t <= 0 && p.stamen) return;
  const { s0, s1, v0, v1 } = p;
  if (t > 0.997) {
    // fully open: one picture will do
    g.save();
    g.rotate(p.deg * RAD);
    g.drawImage(p.face, s0, v0, s1 - s0, v1 - v0);
    g.restore();
    return;
  }
  const ds = (s1 - s0) / slices;
  const cup = p.stamen ? 0.7 + 0.3 * t : 0.52 + 0.48 * Math.sin((clamp(t) * Math.PI) / 2);
  const flick = Math.sin(Math.PI * clamp(t)) * clamp(t) * 34;
  let r = null;
  let z = 0;
  g.save();
  g.rotate(p.deg * RAD);
  if (p.stamen) g.globalAlpha *= clamp(t * 5);
  const alpha = g.globalAlpha;
  for (let i = 0; i < slices; i++) {
    const s = s0 + ds * i;
    const u = Math.max(0, s + ds / 2) / s1;
    // the base opens first and the tip follows: that lag is the curl
    const open = clamp(t * 1.32 - 0.32 * u);
    const tilt = (70 * (1 - open) + 17 * u * (1 - t) - flick * u * u) * RAD;
    const c = Math.cos(tilt);
    const n = Math.sin(tilt);
    if (r === null) r = s0 * Math.max(0.2, c);
    const r1 = r + ds * c;
    const z1 = s < 0 ? 0 : z + ds * n;
    const a = r * (DEPTH / (DEPTH - z));
    const k = DEPTH / (DEPTH - z1);
    const b = r1 * k;
    const w = k * cup;
    const rect = [
      i * ds * RES, 0, ds * RES, p.face.height,
      Math.min(a, b) - 0.5, v0 * w, Math.abs(b - a) + 1, (v1 - v0) * w,
    ];
    g.drawImage(c < 0 ? p.back : p.face, ...rect);
    const dark = clamp(Math.abs(n) * 0.5 + (1 - t) * 0.12 * (1 - u), 0, 0.6);
    if (dark > 0.02) {
      g.globalAlpha = alpha * dark;
      g.drawImage(p.shade, ...rect);
      g.globalAlpha = alpha;
    }
    r = r1;
    z = z1;
  }
  g.restore();
}

const running = new WeakMap();

function stop(root) {
  const now = running.get(root);
  if (!now) return;
  running.delete(root);
  now.tl?.kill();
  now.canvas?.remove();
  now.resolve();
}

function still(root, open) {
  const turn = root.querySelector('.turn');
  if (turn) turn.style.opacity = open ? 1 : 0;
}

export function closeLily(root) {
  if (!root) return;
  stop(root);
  still(root, false);
}

/* Opens the lily. Resolves when it is fully open, or when it was closed or
   removed first. Asking again while it is opening just joins the same bloom. */
export function bloomLily(root, delay = 0, pace = 1) {
  if (!root?.querySelector('.turn')) return Promise.resolve();
  const busy = running.get(root);
  if (busy) return busy.promise;
  if (calm) {
    still(root, true);
    return Promise.resolve();
  }
  const me = {};
  me.promise = new Promise(res => (me.resolve = res));
  running.set(root, me);
  const asked = performance.now();

  loadSprites().then(all => {
    if (running.get(root) !== me) return;
    const width = root.offsetWidth;
    if (!all || !width) {
      still(root, true);
      stop(root);
      return;
    }
    const pad = 0.12;
    const small = width < 220;
    const slices = small ? 12 : 24; // small flowers don't need as many
    const unit = (width / LW) * Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    const canvas = (me.canvas = document.createElement('canvas'));
    canvas.className = 'bloom';
    canvas.width = Math.round(LW * (1 + pad * 2) * unit);
    canvas.height = Math.round(LH * (1 + pad * 2) * unit);
    Object.assign(canvas.style, {
      left: -pad * 100 + '%',
      top: -pad * 100 + '%',
      width: (1 + pad * 2) * 100 + '%',
      height: (1 + pad * 2) * 100 + '%',
    });
    root.append(canvas);
    const g = canvas.getContext('2d');
    const flower = { turn: -58, size: 0.16, show: 0 };
    const petals = all.map(() => ({ t: 0 }));

    let last = 0;
    const draw = force => {
      // 60 pictures a second is plenty, even on a faster screen
      const now = performance.now();
      if (force !== true && now - last < 14) return;
      last = now;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      if (flower.show <= 0) return;
      g.globalAlpha = flower.show;
      g.translate((CX + LW * pad) * unit, (CY + LH * pad) * unit);
      g.scale(unit * flower.size, unit * flower.size);
      g.rotate(flower.turn * RAD);
      all.forEach((p, i) => drawPetal(g, p, petals[i].t, slices));
    };

    const late = (performance.now() - asked) / 1000;
    const tl = (me.tl = gsap.timeline({ delay: Math.max(0, delay / 1000 - late), onUpdate: () => draw() }));
    tl.to(flower, { show: 1, duration: 0.22, ease: 'none' }, 0)
      .to(flower, { turn: 0, size: 1, duration: 2.35, ease: 'unfurl' }, 0);
    PETALS.forEach(([name, , , at], i) => {
      tl.to(petals[i], { t: 1, duration: name === 'stamen' ? 1.4 : 1.8, ease: 'petal' }, 0.06 + at);
    });
    tl.timeScale(1 / pace);
    // the still pictures sit underneath, then the canvas melts away
    tl.call(() => {
      draw(true);
      still(root, true);
    }).to(canvas, { opacity: 0, duration: 0.2, ease: 'none' }).call(() => stop(root));
  });
  return me.promise;
}

if (typeof window !== 'undefined' && !calm) loadSprites();
