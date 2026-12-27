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

export const HOME = { x: 187.5, y: 188, s: 0.95, r: 0, nose: 38 };
const SHIFT = [48, 10, 78, 34];

function cheeks(c, f, color, alpha) {
  for (const x of [-47, 47]) {
    c.save();
    c.translate(x, f.nose + 2);
    c.scale(1, 0.68);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 24);
    g.addColorStop(0, color);
    g.addColorStop(0.35, color);
    g.addColorStop(1, color + '00');
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 24, 0, 7);
    c.fill();
    c.restore();
  }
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

const LANES = [
  [34, 0, 58, 40],
  [338, 40, 50, -60],
  [66, 92, 38, -35],
  [318, 131, 56, 70],
  [26, 182, 48, 150],
  [346, 222, 40, 20],
  [58, 274, 56, 100],
  [314, 313, 60, -20],
  [32, 364, 40, -70],
  [340, 404, 46, 35],
];
const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function falling(c, n, t, k = 1, swing = 26) {
  for (const [x, y, w, r] of LANES) {
    put(c, n, x + Math.sin(t * 0.8 + y) * 9, ((y + t * 20) % 455) - 40, w * k, r + Math.sin(t * 0.7 + x) * swing);
  }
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

export const LOOK = {
  none() {},
  crown(c, f) {
    onFace(c, f, () => {
      cheeks(c, f, '#F0709C', 0.28);
      c.translate(0, drop(f, -148, 52));
      put(c, 'garden', -93, -72, 84, 30);
      put(c, 'side', 96, -72, 88, -20);
      put(c, 'garden', 55, -128, 86, -14);
      put(c, 'side', -55, -130, 84, 30, true);
      put(c, 'lily', 0, -148, 112);
    });
  },
  petals(c, f, t) {
    onFace(c, f, () => cheeks(c, f, '#F0709C', 0.28));
    falling(c, 'petal', t);
  },
  ears(c, f) {
    onFace(c, f, () => {
      cheeks(c, f, '#F0709C', 0.42);
      const d = drop(f, -190, 92);
      put(c, 'ear', -60, d - 190, 92, -32);
      put(c, 'ear', 60, d - 190, 92, 32, true);
      put(c, 'sakura', 62, d - 118, 66);
      c.translate(0, f.nose);
      c.fillStyle = '#E0628F';
      c.beginPath();
      c.moveTo(-11, -6);
      c.quadraticCurveTo(0, -13, 11, -6);
      c.quadraticCurveTo(9, 6, 0, 9);
      c.quadraticCurveTo(-9, 6, -11, -6);
      c.fill();
    });
  },
  glow(c, f, t) {
    c.save();
    c.globalCompositeOperation = 'soft-light';
    c.fillStyle = 'rgba(255, 170, 200, .55)';
    c.fillRect(0, 0, 375, 375);
    c.restore();
    const g = c.createRadialGradient(187, 180, 60, 187, 187, 270);
    g.addColorStop(0, 'rgba(242, 96, 143, .1)');
    g.addColorStop(1, 'rgba(242, 96, 143, .42)');
    c.fillStyle = g;
    c.fillRect(0, 0, 375, 375);
    onFace(c, f, () => cheeks(c, f, '#EE4F86', 0.42));
    c.fillStyle = CREAM;
    [
      [46, 62, 17],
      [318, 48, 22],
      [342, 200, 13],
      [36, 226, 20],
      [324, 312, 16],
      [70, 334, 11],
      [236, 26, 10],
    ].forEach(([x, y, r], i) => star(c, x, y, r * (0.78 + 0.22 * Math.sin(t * 2 + i * 1.7))));
  },
  velvet(c, f, t) {
    onFace(c, f, () => cheeks(c, f, '#D9486F', 0.32));
    falling(c, 'slice', t, 0.98, 14);
    [
      [88, 30, 19],
      [292, 80, 17],
      [14, 130, 15],
      [360, 175, 17],
      [84, 240, 18],
      [296, 262, 15],
      [12, 330, 18],
      [362, 372, 16],
    ].forEach(([x, y, w], i) => put(c, 'crumb', x, ((y + t * 26) % 425) - 25, w, i * 50 + t * 24));
  },
  skull(c, f) {
    onFace(c, f, () => cheeks(c, f, '#E23B66', 0.3));
    put(c, 'red', 38, 112, 58, 10);
    put(c, 'hood', 337, 112, 56, -8);
    put(c, 'red2', 55, 302, 94, 5);
    put(c, 'hood2', 322, 303, 100, -4);
  },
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
  LOOK[look](c, { x: 231 - SHIFT[k], y: 72, s: 1.6, r: 0.06, nose: 36 }, k * 3);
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
  };
}

export function paintFrame(ctx, size, t, video, look, face) {
  const k = cropOf(video);
  ctx.save();
  ctx.setTransform(size / 375, 0, 0, size / 375, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  if (k.side) {
    ctx.save();
    ctx.translate(375, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, k.x, k.y, k.side, k.side, 0, 0, 375, 375);
    ctx.restore();
  } else {
    ctx.fillStyle = '#FBD5E1';
    ctx.fillRect(0, 0, 375, 375);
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

/* MediaPipe FaceDetector loaded lazily from the CDN and run in the browser. */
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
let detectorPromise = null;

export function loadFaceDetector() {
  if (detectorPromise) return detectorPromise;
  detectorPromise = (async () => {
    const { FaceDetector, FilesetResolver } = await import(/* @vite-ignore */ MP + '/vision_bundle.mjs');
    const files = await FilesetResolver.forVisionTasks(MP + '/wasm');
    const make = delegate =>
      FaceDetector.createFromOptions(files, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
          delegate,
        },
        runningMode: 'VIDEO',
      });
    try {
      return await make('GPU');
    } catch {
      return await make('CPU');
    }
  })().catch(() => {
    detectorPromise = null;
    return null;
  });
  return detectorPromise;
}

export { still };
