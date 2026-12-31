/* Photobooth pictures, filters, frames, strip drawing and face tracking.
   Ported from the original booth.js; nothing leaves the device. */
export const INK = '#560B28';
export const RASP = '#9E1B46';
export const CREAM = '#FFF7F0';
export const PALE = '#FDEAF0';

/* ---------- Pictures ---------- */
export const art = {};
let artReady = null;

export function loadArt() {
  if (artReady) return artReady;
  artReady = new Promise((ok, no) => {
    if (window.BOOTH_ART) return ok();
    const s = document.createElement('script');
    s.src = 'booth-art.js';
    s.onload = ok;
    s.onerror = no;
    document.head.append(s);
  })
    .then(() =>
      Promise.all(
        Object.entries(window.BOOTH_ART).map(([n, src]) => {
          const i = (art[n] = new Image());
          i.src = src;
          return i.decode();
        }),
      ),
    )
    .catch(e => {
      artReady = null;
      throw e;
    });
  return artReady;
}

export function put(c, n, x, y, w, turn = 0, flip = false) {
  const i = art[n];
  if (!i) return;
  const h = (w * i.naturalHeight) / i.naturalWidth;
  c.save();
  c.translate(x, y);
  c.rotate((-turn * Math.PI) / 180);
  if (flip) c.scale(-1, 1);
  c.drawImage(i, -w / 2, -h / 2, w, h);
  c.restore();
}

/* ---------- Filters (view is 375 x 375 units) ---------- */
export const FILTERS = [
  ['none', 'No filter'],
  ['crown', 'Lily crown', 'lily'],
  ['petals', 'Falling petals', 'petal'],
  ['ears', 'Bunny ears', 'bunny'],
  ['glow', 'Rosy glow'],
  ['velvet', 'Red velvet', 'slice'],
  ['skull', 'Red Skullpanda', 'red2'],
];

export const HOME = { x: 187.5, y: 188, s: 0.95, r: 0, nose: 38, smile: 0, wink: 0, mouth: 0 };
const SHIFT = [48, 10, 78, 34];
const TAU = Math.PI * 2;
const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smoothstep = (a, b, v) => {
  const k = clamp((v - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};

/* ---------- Soft finish helpers (all coordinates are 375 x 375) ---------- */
function putA(c, n, x, y, w, turn = 0, flip = false, alpha = 1, blur = 0) {
  if (alpha <= 0) return;
  c.save();
  c.globalAlpha = alpha;
  if (blur) c.filter = `blur(${blur}px)`;
  put(c, n, x, y, w, turn, flip);
  c.restore();
}

function star(c, x, y, r) {
  c.beginPath();
  c.moveTo(x, y - r);
  const q = r * 0.16;
  c.quadraticCurveTo(x + q, y - q, x + r, y);
  c.quadraticCurveTo(x + q, y + q, x, y + r);
  c.quadraticCurveTo(x - q, y + q, x - r, y);
  c.quadraticCurveTo(x - q, y - q, x, y - r);
  c.fill();
}

function glint(c, x, y, r, alpha = 1, color = '255, 248, 242') {
  if (alpha <= 0.01 || r <= 0.2) return;
  c.save();
  const g = c.createRadialGradient(x, y, 0, x, y, r * 2.7);
  g.addColorStop(0, `rgba(${color}, ${alpha * 0.55})`);
  g.addColorStop(0.35, `rgba(${color}, ${alpha * 0.17})`);
  g.addColorStop(1, `rgba(${color}, 0)`);
  c.fillStyle = g;
  c.fillRect(x - r * 2.7, y - r * 2.7, r * 5.4, r * 5.4);
  c.fillStyle = `rgba(${color}, ${Math.min(1, alpha)})`;
  star(c, x, y, r);
  c.restore();
}

function paint(c, color, alpha, mode = 'soft-light') {
  if (alpha <= 0) return;
  c.save();
  c.globalCompositeOperation = mode;
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.fillRect(0, 0, 375, 375);
  c.restore();
}

function glowSpot(c, x, y, r, color, alpha, mode = 'screen') {
  if (alpha <= 0 || r <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color}, ${alpha})`);
  g.addColorStop(0.52, `rgba(${color}, ${alpha * 0.34})`);
  g.addColorStop(1, `rgba(${color}, 0)`);
  c.save();
  c.globalCompositeOperation = mode;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}

function bokeh(c, x, y, r, color, alpha, mode = 'screen') {
  if (alpha <= 0.01 || r <= 0.5) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color}, ${alpha * 0.55})`);
  g.addColorStop(0.64, `rgba(${color}, ${alpha * 0.42})`);
  g.addColorStop(0.88, `rgba(${color}, ${alpha * 0.66})`);
  g.addColorStop(1, `rgba(${color}, 0)`);
  c.save();
  c.globalCompositeOperation = mode;
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.restore();
}

function vignette(c, rgb, alpha, inner = 72, outer = 292, cx = 187.5, cy = 187.5) {
  if (alpha <= 0) return;
  const g = c.createRadialGradient(cx, cy, inner, cx, cy, outer);
  g.addColorStop(0, `rgba(${rgb}, 0)`);
  g.addColorStop(0.58, `rgba(${rgb}, ${alpha * 0.22})`);
  g.addColorStop(1, `rgba(${rgb}, ${alpha})`);
  c.save();
  c.fillStyle = g;
  c.fillRect(0, 0, 375, 375);
  c.restore();
}

let grainTile = null;
function grain(c, alpha) {
  if (alpha <= 0) return;
  if (!grainTile) {
    const n = document.createElement('canvas');
    n.width = n.height = 160;
    const x = n.getContext('2d');
    const id = x.createImageData(160, 160);
    let seed = 20261231;
    for (let i = 0; i < id.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const v = 84 + ((seed >>> 24) % 88);
      id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
      id.data[i + 3] = 255;
    }
    x.putImageData(id, 0, 0);
    grainTile = n;
  }
  const pattern = c.createPattern(grainTile, 'repeat');
  if (!pattern) return;
  c.save();
  c.globalCompositeOperation = 'overlay';
  c.globalAlpha = alpha;
  c.fillStyle = pattern;
  c.fillRect(0, 0, 375, 375);
  c.restore();
}

const drop = (f, top, most) => Math.max(0, Math.min(most, (34 - f.y) / f.s - top));
function onFace(c, f, fn) {
  c.save();
  c.translate(f.x, f.y);
  c.rotate(f.r);
  c.scale(f.s, f.s);
  fn();
  c.restore();
}

function reactions(f) {
  if (still) return { smile: 0, wink: 0, mouth: 0 };
  return {
    smile: smoothstep(0.32, 0.78, f.smile || 0),
    wink: smoothstep(0.26, 0.68, f.wink || 0),
    mouth: smoothstep(0.32, 0.72, f.mouth || 0),
  };
}

function faceWidth(f, fallback = 142) {
  const m = f.marks;
  if (!m) return fallback;
  return Math.hypot(m[454].x - m[234].x, m[454].y - m[234].y);
}

function stickerPut(c, n, x, y, w, turn = 0, flip = false, alpha = 1) {
  if (alpha <= 0) return;
  const k = c.getTransform().a || 1;
  c.save();
  c.globalAlpha = alpha;
  // A soft cream die-cut edge first, then a pink sticker shadow underneath.
  c.shadowColor = 'rgba(255, 247, 240, .96)';
  c.shadowBlur = 7 * k;
  c.shadowOffsetX = 0;
  c.shadowOffsetY = 0;
  put(c, n, x, y, w, turn, flip);
  c.shadowColor = 'rgba(86, 11, 40, .38)';
  c.shadowBlur = 5 * k;
  c.shadowOffsetY = 4 * k;
  put(c, n, x, y, w, turn, flip);
  c.restore();
}

const PETAL_LANES = [
  [34, 0, 40, 40, 17, 0.78, 0.9],
  [340, 46, 34, -55, 15, 0.72, 1.1],
  [60, 106, 56, -28, 23, 1, 0],
  [314, 128, 62, 64, 25, 1, 0],
  [24, 190, 46, 148, 19, 0.9, 0],
  [352, 232, 36, 18, 15, 0.72, 1.1],
  [42, 286, 60, 96, 24, 1, 0],
  [322, 318, 56, -34, 22, 0.98, 0],
  [28, 366, 36, -72, 15, 0.72, 1],
  [336, 404, 44, 44, 18, 0.86, 0],
  [184, -12, 30, 18, 14, 0.62, 1.2],
  [278, 28, 44, -18, 20, 0.9, 0.5],
];

function fallLanes(c, n, lanes, t, swing, sway, span = 462, offset = 42) {
  lanes.forEach(([x, y, w, r, v, alpha, blur], i) => {
    const px = x + (still ? 0 : Math.sin(t * 0.72 + y * 0.03 + i * 1.2) * sway);
    const py = ((y + (still ? 0 : t * v)) % span) - offset;
    const turn = r + (still ? 0 : Math.sin(t * 0.66 + x * 0.04 + i * 1.7) * swing);
    putA(c, n, px, py, w, turn, false, alpha, blur);
  });
}

const VELVET_LANES = [
  [22, 18, 42, -18, 17, 0.78, 0.6],
  [350, 52, 38, 22, 15, 0.72, 0.8],
  [70, 78, 54, 10, 22, 1, 0],
  [302, 128, 58, -14, 24, 1, 0],
  [16, 176, 36, 24, 15, 0.7, 0.7],
  [358, 216, 44, -10, 19, 0.86, 0.4],
  [64, 262, 62, 6, 26, 1, 0],
  [310, 310, 52, -6, 21, 0.97, 0],
  [26, 352, 40, 18, 17, 0.8, 0.5],
  [344, 390, 58, -16, 25, 1, 0],
  [194, 6, 34, 20, 14, 0.65, 0.8],
];

const CRUMB_LANES = [
  [88, 16, 18, 30, 25, 1],
  [292, 66, 16, 50, 23, 0.95],
  [14, 128, 15, 20, 21, 0.85],
  [360, 172, 17, 62, 24, 0.9],
  [84, 236, 20, 110, 26, 1],
  [296, 264, 15, 34, 23, 0.9],
  [12, 330, 18, 70, 25, 1],
  [362, 374, 17, 42, 24, 0.92],
  [190, 40, 12, 16, 20, 0.65],
  [216, 310, 13, 88, 22, 0.7],
  [122, 392, 14, -20, 21, 0.68],
  [272, 432, 15, 54, 23, 0.72],
];

function bunnyNose(c, y, mouth) {
  c.save();
  c.translate(0, y);
  c.scale(1 + mouth * 0.08, 1 + mouth * 0.05);
  const g = c.createLinearGradient(0, -13, 0, 10);
  g.addColorStop(0, '#F692B8');
  g.addColorStop(1, '#D95788');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-11, -6);
  c.quadraticCurveTo(0, -13, 11, -6);
  c.quadraticCurveTo(9, 6, 0, 9);
  c.quadraticCurveTo(-9, 6, -11, -6);
  c.fill();
  c.fillStyle = 'rgba(255, 247, 240, .68)';
  c.beginPath();
  c.ellipse(-4, -4, 3, 1.7, -0.35, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(122, 22, 64, .45)';
  c.lineWidth = 1.2;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 9);
  c.quadraticCurveTo(-2, 14, -6, 15);
  c.moveTo(0, 9);
  c.quadraticCurveTo(2, 14, 6, 15);
  c.stroke();
  c.restore();
}

export const LOOK = {
  none() {},

  crown(c, f, t) {
    const rx = reactions(f);
    const m = f.marks;
    const faceW = faceWidth(f);
    const hw = clamp(faceW * 0.66, 82, 112);
    const cy = m ? m[10].y - 30 : -76 + (drop(f, -148, 52) - 52) * 0.6;
    const sway = still ? 0 : Math.sin(t * 0.75) * 2.4;
    const bloom = 1 + rx.smile * 0.06;

    // Creamy pink film finish with a soft warm corner light.
    paint(c, '#FFD7E4', 0.16, 'soft-light');
    paint(c, '#FFE8DF', 0.05, 'screen');
    glowSpot(c, 294, 54, 214, '255, 224, 198', 0.17, 'screen');
    vignette(c, '110, 22, 64', 0.24);
    grain(c, 0.04);

    onFace(c, f, () => {
      c.translate(0, cy);
      const pieces = [
        ['garden', -0.98 * hw, 54, 84, 28, false],
        ['side', -0.59 * hw, 22, 84, 22, true],
        ['lily', -0.28 * hw, 4, 68, -18, false],
        ['lily', 0, -2, 112, 2, false],
        ['lily', 0.28 * hw, 4, 68, 18, true],
        ['garden', 0.59 * hw, 22, 84, -22, false],
        ['side', 0.99 * hw, 54, 82, -24, true],
      ];
      pieces.forEach(([n, ox, oy, w, r, flip], i) => {
        const bob = still ? 0 : Math.sin(t * 0.95 + i * 1.21) * 1.8;
        const rot = r + sway * (i - 3) * 0.3 + (still ? 0 : Math.sin(t * 0.8 + i) * 2.2) + Math.sign(ox || 1) * rx.smile * 1.8;
        putA(c, n, ox, oy + bob, w * bloom, rot, flip, 1);
      });

      const sparks = [
        [-0.56 * hw, -2, 9, 0.2],
        [0.5 * hw, -14, 7, 1.4],
        [0, -44, 8, 2.4],
        [-0.93 * hw, 36, 6, 3.1],
        [0.88 * hw, 32, 6, 4.2],
      ];
      sparks.forEach(([x, y, r, ph]) => {
        const tw = still ? 0.84 : 0.62 + 0.38 * Math.sin(t * 2.1 + ph);
        glint(c, x, y, r * tw, 0.62 * tw + rx.wink * 0.55 + rx.smile * 0.2);
      });

      if (rx.smile > 0.01) {
        const petals = [
          [-0.72 * hw, 16, 16, -24],
          [0.68 * hw, 8, 15, 26],
          [-0.32 * hw, -30, 14, -10],
          [0.3 * hw, -34, 15, 16],
        ];
        petals.forEach(([x, y, w, r], i) => {
          const lift = still ? 0 : Math.sin(t * 1.5 + i * 1.4) * 5;
          putA(c, 'petal', x, y + lift, w * (0.9 + 0.2 * rx.smile), r / 2, i % 2 === 0, rx.smile * 0.9);
        });
      }
    });
  },

  petals(c, f, t) {
    const rx = reactions(f);
    const faceW = faceWidth(f);
    const faceR = Math.max(90, faceW * 0.72);
    const fx = f.x - (still ? 0 : Math.sin(t * 0.4) * 4);
    const fy = f.y + (still ? 0 : Math.cos(t * 0.35) * 3);

    paint(c, '#FFD7E8', 0.2, 'soft-light');
    glowSpot(c, 68, 58, 232, '255, 236, 226', 0.22, 'screen');
    glowSpot(c, 310, 300, 212, '255, 174, 206', 0.1, 'soft-light');
    vignette(c, '128, 30, 78', 0.2);
    grain(c, 0.035);

    if (rx.smile > 0.01) {
      const halo = c.createRadialGradient(fx, fy, 20, fx, fy, faceR + 70);
      halo.addColorStop(0, `rgba(255, 236, 228, ${0.16 * rx.smile})`);
      halo.addColorStop(1, 'rgba(255, 236, 228, 0)');
      c.save();
      c.globalCompositeOperation = 'screen';
      c.fillStyle = halo;
      c.fillRect(fx - faceR - 70, fy - faceR - 70, (faceR + 70) * 2, (faceR + 70) * 2);
      c.restore();
    }

    fallLanes(c, 'petal', PETAL_LANES, t, 24, 10);

    if (rx.mouth > 0.01) {
      const extra = [
        [120, 12, 46, 20],
        [258, 6, 42, -14],
        [150, 190, 38, 24],
        [230, 198, 44, -26],
        [92, 310, 40, 16],
        [286, 306, 46, -12],
      ];
      extra.forEach(([x, y, w, r], i) => {
        const px = x + (still ? 0 : Math.sin(t * 0.8 + i) * 9);
        const py = ((y + (still ? 0 : t * (24 + i * 2))) % 440) - 34;
        putA(c, 'petal', px, py, w, r + (still ? 0 : Math.sin(t * 0.7 + i) * 20), false, rx.mouth * 0.92);
      });
    }

    if (rx.smile > 0.01) {
      [
        [70, 96, 6, 0.2],
        [304, 120, 7, 1.5],
        [128, 248, 6, 2.7],
        [252, 268, 6, 3.6],
      ].forEach(([x, y, r, ph]) => {
        const tw = still ? 0.8 : 0.7 + 0.3 * Math.sin(t * 2 + ph);
        glint(c, x, y, r * tw, rx.smile * 0.8 * tw);
      });
    }
  },

  ears(c, f, t) {
    const rx = reactions(f);
    const m = f.marks;
    const faceW = faceWidth(f, 132);
    const hw = clamp(faceW * 0.44, 50, 78);
    const d = drop(f, -190, 92);
    const baseY = m ? m[10].y - 24 : -74 + (d - 92) * 0.6;
    const sakuraY = m ? m[10].y - 2 : baseY + 22;
    const noseY = m ? clamp(Math.max(m[1].y, m[4].y), 24, 58) : f.nose;
    const sway = still ? 0 : Math.sin(t * 1.28);
    const hop = -7 * rx.smile;

    paint(c, '#FFE1EA', 0.2, 'soft-light');
    glowSpot(c, 187, 152, 232, '255, 234, 224', 0.17, 'screen');
    vignette(c, '120, 30, 70', 0.22);
    grain(c, 0.035);

    onFace(c, f, () => {
      [-1, 1].forEach(side => {
        const bob = still ? 0 : Math.sin(t * 1.15 + (side > 0 ? 1.1 : 0)) * 1.8;
        const tilt =
          side * (31 + rx.smile * 4.5) +
          (still ? 0 : sway * 2.2 * side) +
          (still ? 0 : Math.sin(t * 0.85 + side) * 1.4);
        putA(c, 'ear', side * hw, baseY + hop + bob, 92 * (1 + rx.smile * 0.04), tilt, side > 0, 1);
      });

      const sakuraRot = -6 + (still ? 0 : Math.sin(t * 1.1 + 0.6) * 4);
      putA(c, 'sakura', hw + 8, sakuraY + hop * 0.4, 64, sakuraRot, false, 1);

      if (rx.smile > 0.01) {
        const tw = still ? 0.85 : 0.7 + 0.3 * Math.sin(t * 2.2);
        glint(c, -hw - 12, baseY - 40, 7 * tw, rx.smile * 0.75 * tw);
        glint(c, hw + 20, baseY - 28, 6 * tw, rx.smile * 0.7 * tw);
      }
      if (rx.wink > 0.01) {
        glint(c, hw + 18, sakuraY - 18, 5 + 8 * rx.wink, rx.wink * 0.85);
      }

      bunnyNose(c, noseY, rx.mouth);
    });
  },

  glow(c, f, t) {
    const rx = reactions(f);
    const m = f.marks;
    const s = f.s || 1;
    const fx = f.x;
    const fy = f.y;

    // Rosy film grade, a creamy halo around her face, and a warm corner leak.
    paint(c, '#FF9FC2', 0.24, 'soft-light');
    paint(c, '#FFD1D6', 0.05, 'screen');
    const haloR = Math.max(140, 168 * s);
    const halo = c.createRadialGradient(fx, fy + 10, 24, fx, fy + 10, haloR);
    halo.addColorStop(0, 'rgba(255, 226, 214, .17)');
    halo.addColorStop(0.48, 'rgba(255, 196, 200, .08)');
    halo.addColorStop(1, 'rgba(255, 196, 200, 0)');
    c.save();
    c.globalCompositeOperation = 'screen';
    c.fillStyle = halo;
    c.fillRect(fx - haloR, fy + 10 - haloR, haloR * 2, haloR * 2);
    c.restore();
    const leakX = 32 + (still ? 0 : Math.sin(t * 0.32) * 14);
    const leakY = 42 + (still ? 0 : Math.cos(t * 0.27) * 10);
    glowSpot(c, leakX, leakY, 225, '255, 205, 170', 0.22, 'screen');
    glowSpot(c, 332, 336, 205, '255, 150, 190', 0.16, 'soft-light');
    vignette(c, '102, 22, 62', 0.25);
    grain(c, 0.045);

    // Soft bokeh floating around the edges.
    const spots = [
      [58, 72, 25, 0.12, 0.2],
      [318, 74, 32, 0.14, 1.7],
      [38, 226, 20, 0.1, 3.1],
      [338, 248, 25, 0.12, 4.2],
      [92, 336, 17, 0.1, 5.3],
      [284, 344, 22, 0.11, 2.4],
      [168, 34, 15, 0.09, 0.9],
      [214, 358, 18, 0.1, 3.9],
    ];
    spots.forEach(([x, y, r, a, ph]) => {
      bokeh(
        c,
        x + (still ? 0 : Math.sin(t * 0.38 + ph) * 9),
        y + (still ? 0 : Math.cos(t * 0.31 + ph) * 7),
        r,
        '255, 214, 222',
        a,
      );
    });

    // Twinkling stars around the frame.
    [
      [46, 62, 17],
      [318, 48, 22],
      [342, 200, 13],
      [36, 226, 20],
      [324, 312, 16],
      [70, 334, 11],
      [236, 26, 10],
      [112, 164, 7],
      [274, 176, 7],
    ].forEach(([x, y, r], i) => {
      const tw = still ? 0.84 : 0.7 + 0.3 * Math.sin(t * 2 + i * 1.7);
      glint(c, x, y, r * tw, 0.68 * tw + rx.wink * 0.18);
    });

    onFace(c, f, () => {
      // Wink sparkle near the outer corners of both eyes.
      const eyes = m
        ? [m[33], m[263]]
        : [
            { x: -31, y: -5 },
            { x: 31, y: -5 },
          ];
      eyes.forEach((e, i) => {
        const side = i === 0 ? -1 : 1;
        const tw = still ? 0.85 : 0.7 + 0.3 * Math.sin(t * 2.6 + i * 1.8);
        glint(c, e.x + side * 11, e.y - 16, (5 + 13 * rx.wink) * tw, 0.18 + rx.wink * 0.78);
      });

      if (rx.smile > 0.01) {
        const floaters = [
          [-78, -74, 18, -18, 0],
          [76, -58, 16, 24, 1],
          [-66, 42, 14, 36, 2],
          [68, 58, 17, -28, 3],
          [4, -98, 14, 8, 4],
        ];
        floaters.forEach(([x, y, w, r, i]) => {
          const drift = still ? 0 : Math.sin(t * 1.25 + i * 1.5) * 5;
          putA(
            c,
            i === 4 ? 'heart' : 'petal',
            x + drift,
            y - (still ? 0 : Math.abs(Math.sin(t * 0.9 + i)) * 6),
            w * (0.85 + 0.35 * rx.smile),
            r * 0.5,
            i % 2 === 0,
            rx.smile * 0.86,
          );
        });
      }
    });
  },

  velvet(c, f, t) {
    const rx = reactions(f);

    // Rich berry grade with a warm caramel light leak.
    paint(c, '#FF9A96', 0.13, 'soft-light');
    paint(c, '#7A1838', 0.14, 'overlay');
    glowSpot(c, 296 + (still ? 0 : Math.sin(t * 0.3) * 12), 48, 224, '255, 194, 138', 0.25, 'screen');
    glowSpot(c, 36, 328, 190, '255, 120, 150', 0.12, 'soft-light');
    vignette(c, '70, 8, 35', 0.36);
    grain(c, 0.04);

    fallLanes(c, 'slice', VELVET_LANES, t, 15, 7, 472, 50);
    CRUMB_LANES.forEach(([x, y, w, r, v], i) => {
      const px = x + (still ? 0 : Math.sin(t * 0.85 + i * 1.3) * 8);
      const py = ((y + (still ? 0 : t * v)) % 458) - 30;
      const turn = r + (still ? 0 : t * 22 + Math.sin(t * 0.9 + i) * 14) + rx.smile * 8 * Math.sin(i * 1.7);
      putA(c, 'crumb', px, py, w, turn, false, 0.94);
    });

    if (rx.smile > 0.01) {
      [
        [74, 138, 5, 0.2],
        [304, 158, 6, 1.6],
        [54, 268, 5, 2.8],
        [322, 286, 6, 3.7],
      ].forEach(([x, y, r, ph]) => {
        const tw = still ? 0.8 : 0.7 + 0.3 * Math.sin(t * 2 + ph);
        glint(c, x, y, r * tw, rx.smile * 0.55 * tw, '255, 238, 216');
      });
    }
  },

  skull(c, f, t) {
    const rx = reactions(f);
    const bob = still ? 0 : Math.sin(t * 0.9);
    const bob2 = still ? 0 : Math.sin(t * 0.9 + 1.8);
    const sway = still ? 0 : Math.sin(t * 0.62);

    // Punchy pink-plum sticker finish.
    paint(c, '#FF7CA8', 0.16, 'soft-light');
    paint(c, '#6B0E3C', 0.13, 'overlay');
    glowSpot(c, 320, 60, 228, '255, 168, 205', 0.18, 'screen');
    vignette(c, '50, 6, 38', 0.37);
    grain(c, 0.032);

    const lift = rx.smile * 4;
    stickerPut(c, 'red', 42 + sway * 2, 116 + bob * 3 - lift, 60, 10 + (still ? 0 : Math.sin(t * 0.8) * 2));
    stickerPut(c, 'hood', 335 - sway * 2, 114 + bob2 * 3 - lift, 58, -8 + (still ? 0 : Math.sin(t * 0.8 + 1.3) * 2));
    stickerPut(c, 'red2', 56 + sway * 2.5, 300 + (still ? 0 : Math.sin(t * 0.75 + 1) * 4) - lift, 100, 5 + (still ? 0 : Math.sin(t * 0.7 + 0.4) * 1.6));
    stickerPut(c, 'hood2', 322 - sway * 2.5, 302 + (still ? 0 : Math.sin(t * 0.75 + 2.4) * 4) - lift, 106, -4 - (still ? 0 : Math.sin(t * 0.7 + 1.9) * 1.6));

    [
      [92, 70, 5, 0.2],
      [288, 82, 6, 1.3],
      [120, 252, 5, 2],
      [262, 246, 6, 2.9],
      [24, 180, 4, 3.4],
      [352, 200, 4, 4.1],
    ].forEach(([x, y, r, ph]) => {
      const tw = still ? 0.82 : 0.66 + 0.34 * Math.sin(t * 2.1 + ph);
      glint(c, x, y, (r + rx.wink * 2) * tw, 0.58 * tw + rx.wink * 0.35 + rx.smile * 0.12);
    });
  },
};

export const LOOK_META = {
  none: { soften: 0 },
  crown: { soften: 0.13 },
  petals: { soften: 0.14 },
  ears: { soften: 0.13 },
  glow: { soften: 0.17 },
  velvet: { soften: 0.15 },
  skull: { soften: 0.13 },
};

/* ---------- Frames (strip 160 x 612 with padding) ---------- */
export const PX = 34;
export const PY = 34;
export const SW = 160;
export const SH = 612;
export const FW = SW + PX * 2;
export const FH = SH + PY * 2;
export const slotY = k => 14 + 144 * k;
export const SLOT = 132;

export const FRAMES = [
  {
    id: 'lily',
    card: '#F9C9DA',
    name: 'Lily',
    icon: 'lily',
    base: PALE,
    edge: '#F0A3C0',
    try: ['petals', 'glow', 'none', 'petals'],
    art: [
      ['petal', 20, 152, 26, 30],
      ['petal', 146, 440, 28, -50],
      ['petal', 8, 296, 22, 100],
      ['petal', 152, 152, 20, 0],
      ['garden', 150, 24, 64, 18],
      ['side', 14, 440, 62, 10, 1],
      ['garden', 20, 584, 64, -12],
      ['side', 146, 296, 46, -20],
      ['lily', 134, 584, 80, 0],
      ['lily', 8, 18, 60, 40],
    ],
  },
  {
    id: 'velvet',
    card: '#F3B9CB',
    name: 'Red velvet',
    icon: 'slice',
    base: '#CF5F80',
    edge: '#FBD5E1',
    try: ['velvet', 'none', 'velvet', 'glow'],
    art: [
      ['slice', 8, 22, 46, -16],
      ['slice', 153, 152, 42, 14],
      ['slice', 5, 296, 40, -12],
      ['slice', 156, 440, 44, 18],
      ['slice', 22, 581, 60, -10],
      ['slice', 138, 584, 54, 12],
      ['crumb', 80, 585, 15, 20],
      ['crumb', 150, 36, 12, 60],
      ['crumb', 6, 152, 12, -30],
      ['crumb', 154, 296, 12, 40],
      ['crumb', 6, 440, 13, 120],
      ['crumb', 96, 595, 10, -40],
    ],
  },
  {
    id: 'bunny',
    card: '#FBDCE6',
    name: 'Bunny',
    icon: 'bunny',
    base: '#F8C0D4',
    edge: CREAM,
    try: ['none', 'glow', 'none', 'glow'],
    art: [
      ['heart', 8, 152, 24],
      ['heart', 153, 296, 27],
      ['heart', 6, 440, 24],
      ['heart', 151, 14, 24],
      ['bunny', 28, 579, 72, -5],
      ['bunnylove', 150, 152, 46, 8],
      ['bunnyshy', 8, 296, 48, -8],
      ['bunnylove', 132, 581, 64, 5],
      ['heart', 80, 589, 30],
    ],
  },
  {
    id: 'skull',
    card: '#F6C3D1',
    name: 'Red Skullpanda',
    icon: 'red2',
    base: '#E27A98',
    edge: CREAM,
    scallop: true,
    try: ['skull', 'none', 'skull', 'glow'],
    art: [
      ['hood', 156, 152, 44, 8],
      ['red', 3, 296, 46, -8],
      ['red2', 14, 567, 66, -3],
      ['hood2', 146, 567, 72, 3],
    ],
  },
  {
    id: 'hearts',
    card: '#FBD9E4',
    name: 'Hearts & Ribbons',
    icon: 'heart',
    base: '#F7B5CD',
    edge: CREAM,
    line: true,
    try: ['none', 'glow', 'none', 'petals'],
    art: [
      ['bow', 147, 26, 64, -12],
      ['bow', 6, 296, 46, 12],
      ['bow', 155, 440, 44, -10],
      ['bow', 18, 581, 58, 10],
      ['heart', 8, 14, 36],
      ['heart', 5, 152, 28],
      ['heart', 154, 152, 32],
      ['heart', 5, 440, 31],
      ['heart', 80, 591, 32],
      ['heart', 109, 596, 19],
      ['heart', 144, 587, 38],
    ],
  },
];

function round(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export function drawStrip(canvas, frame, photos, scale, back) {
  canvas.width = Math.round(FW * scale);
  canvas.height = Math.round(FH * scale);
  const c = canvas.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.scale(scale, scale);
  if (back) {
    c.fillStyle = back;
    c.fillRect(0, 0, FW, FH);
  }
  c.translate(PX, PY);
  c.fillStyle = 'rgba(86, 11, 40, .25)';
  round(c, 0, 5, SW, SH, 9);
  c.fill();
  if (frame.scallop) {
    c.fillStyle = '#EFE6EC';
    c.strokeStyle = '#C9B4C2';
    c.lineWidth = 1;
    for (let i = 0; i < 29; i++)
      for (const x of [0, SW]) {
        c.beginPath();
        c.ellipse(x, 16 + i * 20.7, 7, 10, 0, 0, 7);
        c.fill();
        c.stroke();
      }
  }
  c.fillStyle = frame.base;
  round(c, 0, 0, SW, SH, 9);
  c.fill();
  if (frame.line) {
    c.strokeStyle = CREAM;
    c.lineWidth = 1.5;
    round(c, 4, 4, SW - 8, SH - 8, 6);
    c.stroke();
  }
  photos.forEach((p, k) => {
    c.fillStyle = frame.edge;
    round(c, 12, slotY(k) - 2, SLOT + 4, SLOT + 4, 6);
    c.fill();
    if (p) {
      c.save();
      round(c, 14, slotY(k), SLOT, SLOT, 4.5);
      c.clip();
      c.drawImage(p, 14, slotY(k), SLOT, SLOT);
      c.restore();
    }
  });
  for (const [n, x, y, w, r, flip] of frame.art) put(c, n, x, y, w, r, !!flip);
}

const samples = {};
export function sample(look, k) {
  const id = look + k;
  if (samples[id]) return samples[id];
  const v = document.createElement('canvas');
  v.width = v.height = 396;
  const c = v.getContext('2d');
  c.scale(396 / 375, 396 / 375);
  c.drawImage(art.girl, -SHIFT[k], 0, 476.7, 375);
  LOOK[look](c, { x: 231 - SHIFT[k], y: 72, s: 1.6, r: 0.06, nose: 36, smile: 0, wink: 0, mouth: 0 }, k * 3);
  return (samples[id] = v);
}

export function renderFinalStrip(shots, frame, stickers) {
  const c = document.createElement('canvas');
  const k = 5;
  drawStrip(c, frame, shots, k, '#FBD5E1');
  const x = c.getContext('2d');
  x.setTransform(k, 0, 0, k, 0, 0);
  stickers.forEach(s => put(x, s.n, s.x, s.y, s.w, -s.r));
  return c;
}

/* ---------- Camera & face tracking ---------- */
export function cropOf(video) {
  const w = video.videoWidth;
  const h = video.videoHeight;
  const side = Math.min(w, h);
  return { w, h, side, x: (w - side) / 2, y: (h - side) * 0.42 };
}

/* BlazeFace fallback pose (normalized keypoints). */
export function poseFrom(points, k) {
  const q = points.map(p => ({
    x: 375 - ((p.x * k.w - k.x) / k.side) * 375,
    y: ((p.y * k.h - k.y) / k.side) * 375,
  }));
  const eyes = [q[0], q[1]].sort((a, b) => a.x - b.x);
  const dx = eyes[1].x - eyes[0].x;
  const dy = eyes[1].y - eyes[0].y;
  const r = Math.atan2(dy, dx);
  const s = Math.max(
    Math.hypot(dx, dy) / 65,
    Math.hypot(q[4].x - q[5].x, q[4].y - q[5].y) / 142,
  );
  const x = (eyes[0].x + eyes[1].x) / 2;
  const y = (eyes[0].y + eyes[1].y) / 2;
  return {
    x,
    y,
    s,
    r,
    nose: Math.max(18, Math.min(60, (-(q[2].x - x) * Math.sin(r) + (q[2].y - y) * Math.cos(r)) / s)),
    smile: 0,
    wink: 0,
    mouth: 0,
  };
}

/* MediaPipe Face Landmarker rings (478 points), clockwise from the top. */
const FACE_OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377,
  152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
];
const EYE_L = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
const EYE_R = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466];
const LIPS = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];

export function poseFromLandmarks(points, k) {
  const q = points.map(p => ({
    x: 375 - ((p.x * k.w - k.x) / k.side) * 375,
    y: ((p.y * k.h - k.y) / k.side) * 375,
  }));
  const left = q[468] || { x: (q[33].x + q[133].x) / 2, y: (q[33].y + q[133].y) / 2 };
  const right = q[473] || { x: (q[362].x + q[263].x) / 2, y: (q[362].y + q[263].y) / 2 };
  const [e0, e1] = [left, right].sort((a, b) => a.x - b.x);
  const dx = e1.x - e0.x;
  const dy = e1.y - e0.y;
  const r = Math.atan2(dy, dx);
  const faceW = Math.hypot(q[454].x - q[234].x, q[454].y - q[234].y);
  const s = clamp(Math.max(Math.hypot(dx, dy) / 65, faceW / 142), 0.45, 3);
  const x = (left.x + right.x) / 2;
  const y = (left.y + right.y) / 2;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  const marks = q.map(p => {
    const ux = (p.x - x) / s;
    const uy = (p.y - y) / s;
    return { x: ux * cos + uy * sin, y: -ux * sin + uy * cos };
  });
  return {
    x,
    y,
    s,
    r,
    nose: clamp(Math.max(marks[1].y, marks[4].y), 22, 58),
    smile: 0,
    wink: 0,
    mouth: 0,
    marks,
    outline: FACE_OVAL.map(i => q[i]),
    holes: [EYE_L.map(i => q[i]), EYE_R.map(i => q[i]), LIPS.map(i => q[i])],
  };
}

export function expressionFrom(blendshapes) {
  const cats = blendshapes?.categories || blendshapes || [];
  const v = {};
  for (const c of cats) v[c.categoryName] = c.score || 0;
  const smile = clamp(((v.mouthSmileLeft || 0) + (v.mouthSmileRight || 0)) / 2, 0, 1);
  const l = v.eyeBlinkLeft || 0;
  const r = v.eyeBlinkRight || 0;
  const wink = clamp(Math.max(l - r * 1.5, r - l * 1.5), 0, 1);
  const mouth = clamp(Math.max(v.jawOpen || 0, (v.mouthFunnel || 0) * 0.8), 0, 1);
  return { smile, wink, mouth };
}

function addSmoothLoop(c, pts) {
  if (!pts || pts.length < 3) return;
  const last = pts[pts.length - 1];
  const first = pts[0];
  c.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const n = pts[(i + 1) % pts.length];
    c.quadraticCurveTo(p.x, p.y, (p.x + n.x) / 2, (p.y + n.y) / 2);
  }
  c.closePath();
}

function skinPath(c, face) {
  c.beginPath();
  addSmoothLoop(c, face.outline);
  (face.holes || []).forEach(h => addSmoothLoop(c, h));
}

export function paintFrame(ctx, size, t, video, look, face) {
  const k = cropOf(video);
  ctx.save();
  ctx.setTransform(size / 375, 0, 0, size / 375, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  const drawVideo = () => {
    ctx.save();
    ctx.translate(375, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, k.x, k.y, k.side, k.side, 0, 0, 375, 375);
    ctx.restore();
  };
  if (k.side) drawVideo();
  else {
    ctx.fillStyle = '#FBD5E1';
    ctx.fillRect(0, 0, 375, 375);
  }
  const meta = LOOK_META[look];
  if (meta?.soften && k.side && face?.outline?.length) {
    // Gentle skin softener: a lightly blurred copy of the camera, clipped to
    // the skin only so eyes and lips stay crisp. No reshaping and no blush.
    ctx.save();
    skinPath(ctx, face);
    ctx.clip('evenodd');
    ctx.globalAlpha = meta.soften;
    ctx.filter = `blur(${(1.6 * size) / 375}px)`;
    drawVideo();
    ctx.restore();
  }
  (LOOK[look] || LOOK.none)(ctx, face, t);
  ctx.restore();
}

export function capturePhoto(video, look, face) {
  const p = document.createElement('canvas');
  p.width = p.height = 792;
  const c = p.getContext('2d');
  paintFrame(c, 792, still ? 0 : performance.now() / 1000, video, look, face);
  return p;
}

/* MediaPipe Face Landmarker loaded lazily from the CDN and run in the browser.
   If the landmark model cannot load, fall back to the lighter BlazeFace detector. */
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const LANDMARK_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const DETECTOR_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
let trackerPromise = null;

async function withDelegate(make) {
  try {
    return await make('GPU');
  } catch {
    return await make('CPU');
  }
}

export function loadFaceTracker() {
  if (trackerPromise) return trackerPromise;
  trackerPromise = (async () => {
    const { FaceLandmarker, FaceDetector, FilesetResolver } = await import(/* @vite-ignore */ MP + '/vision_bundle.mjs');
    const files = await FilesetResolver.forVisionTasks(MP + '/wasm');

    let landmarker = null;
    try {
      landmarker = await withDelegate(delegate =>
        FaceLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: LANDMARK_MODEL, delegate },
          runningMode: 'VIDEO',
          numFaces: 1,
          outputFaceBlendshapes: true,
        }),
      );
    } catch {
      landmarker = null;
    }

    if (landmarker) {
      return {
        kind: 'landmark',
        detect(video, now) {
          const result = landmarker.detectForVideo(video, now);
          const points = result?.faceLandmarks?.[0];
          if (!points?.length) return null;
          const pose = poseFromLandmarks(points, cropOf(video));
          return { ...pose, ...expressionFrom(result.faceBlendshapes?.[0]) };
        },
      };
    }

    const detector = await withDelegate(delegate =>
      FaceDetector.createFromOptions(files, {
        baseOptions: { modelAssetPath: DETECTOR_MODEL, delegate },
        runningMode: 'VIDEO',
      }),
    );
    return {
      kind: 'detector',
      detect(video) {
        const detections = detector
          .detectForVideo(video, performance.now())
          .detections.sort((a, b) => b.boundingBox.width - a.boundingBox.width);
        const d = detections[0];
        return d ? poseFrom(d.keypoints, cropOf(video)) : null;
      },
    };
  })().catch(() => {
    trackerPromise = null;
    return null;
  });
  return trackerPromise;
}

export { still };
