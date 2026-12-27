/* The photobooth: camera, filters, retakes, frames, stickers and saving.
   Photos stay on her device. Nothing is ever uploaded. */
(() => {
'use strict';
const { show, move, free, el, wait, spring } = window.SITE, { SMOOTH, SNAPPY, BOUNCY } = spring;
const $ = id => document.getElementById(id), INK = '#560B28', RASP = '#9E1B46', CREAM = '#FFF7F0', PALE = '#FDEAF0';

/* ---------- Pictures ---------- */
const art = {}; let artReady;
function loadArt() {
  return artReady || (artReady = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'booth-art.js'; s.onload = ok; s.onerror = no; document.head.append(s);
  }).then(() => Promise.all(Object.entries(window.BOOTH_ART).map(([n, src]) => { const i = art[n] = new Image(); i.src = src; return i.decode(); }))).catch(e => { artReady = null; throw e; }));
}
function put(c, n, x, y, w, turn = 0, flip = false) { // turn: degrees, anticlockwise
  const i = art[n], h = w * i.naturalHeight / i.naturalWidth;
  c.save(); c.translate(x, y); c.rotate(-turn * Math.PI / 180); if (flip) c.scale(-1, 1); c.drawImage(i, -w / 2, -h / 2, w, h); c.restore();
}

/* ---------- Filters. The view is 375 x 375 units. ---------- */
const FILTERS = [['none', 'No filter'], ['crown', 'Lily crown', 'lily'], ['petals', 'Falling petals', 'petal'], ['ears', 'Bunny ears', 'bunny'], ['glow', 'Rosy glow'], ['velvet', 'Red velvet', 'slice'], ['skull', 'Red Skullpanda', 'red2']];
const HOME = { x: 187.5, y: 188, s: .95, r: 0, nose: 38 };   // where her face goes until it is found
const SHIFT = [48, 10, 78, 34];                              // each sample shows her photo framed a little differently
function cheeks(c, f, color, alpha) {
  for (const x of [-47, 47]) {
    c.save(); c.translate(x, f.nose + 2); c.scale(1, .68); const g = c.createRadialGradient(0, 0, 0, 0, 0, 24);
    g.addColorStop(0, color); g.addColorStop(.35, color); g.addColorStop(1, color + '00'); c.globalAlpha = alpha; c.fillStyle = g; c.beginPath(); c.arc(0, 0, 24, 0, 7); c.fill(); c.restore();
  }
}
// When she is close to the camera, slide what is on her head down so it stays in view
const drop = (f, top, most) => Math.max(0, Math.min(most, (34 - f.y) / f.s - top));
function onFace(c, f, fn) { c.save(); c.translate(f.x, f.y); c.rotate(f.r); c.scale(f.s, f.s); fn(); c.restore(); }
// Pieces drift down both sides, so they never cross her face
// (all at one speed, so they never catch up with each other)
const LANES = [[34, 0, 58, 40], [338, 40, 50, -60], [66, 92, 38, -35], [318, 131, 56, 70], [26, 182, 48, 150], [346, 222, 40, 20], [58, 274, 56, 100], [314, 313, 60, -20], [32, 364, 40, -70], [340, 404, 46, 35]];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function falling(c, n, t, k = 1, swing = 26) { for (const [x, y, w, r] of LANES) put(c, n, x + Math.sin(t * .8 + y) * 9, (y + t * 20) % 455 - 40, w * k, r + Math.sin(t * .7 + x) * swing); }
function star(c, x, y, r) { c.beginPath(); c.moveTo(x, y - r); const q = r * .16; c.quadraticCurveTo(x + q, y - q, x + r, y); c.quadraticCurveTo(x + q, y + q, x, y + r); c.quadraticCurveTo(x - q, y + q, x - r, y); c.quadraticCurveTo(x - q, y - q, x, y - r); c.fill(); }
const LOOK = {
  none() {},
  crown(c, f) { onFace(c, f, () => { cheeks(c, f, '#F0709C', .28); c.translate(0, drop(f, -148, 52)); put(c, 'garden', -93, -72, 84, 30); put(c, 'side', 96, -72, 88, -20); put(c, 'garden', 55, -128, 86, -14); put(c, 'side', -55, -130, 84, 30, true); put(c, 'lily', 0, -148, 112); }); },
  petals(c, f, t) { onFace(c, f, () => cheeks(c, f, '#F0709C', .28)); falling(c, 'petal', t); },
  ears(c, f) {
    onFace(c, f, () => {
      cheeks(c, f, '#F0709C', .42); const d = drop(f, -190, 92); put(c, 'ear', -60, d - 190, 92, -32); put(c, 'ear', 60, d - 190, 92, 32, true); put(c, 'sakura', 62, d - 118, 66);
      c.translate(0, f.nose); c.fillStyle = '#E0628F'; c.beginPath(); c.moveTo(-11, -6); c.quadraticCurveTo(0, -13, 11, -6); c.quadraticCurveTo(9, 6, 0, 9); c.quadraticCurveTo(-9, 6, -11, -6); c.fill();
    });
  },
  glow(c, f, t) {
    c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = 'rgba(255, 170, 200, .55)'; c.fillRect(0, 0, 375, 375); c.restore();
    const g = c.createRadialGradient(187, 180, 60, 187, 187, 270); g.addColorStop(0, 'rgba(242, 96, 143, .1)'); g.addColorStop(1, 'rgba(242, 96, 143, .42)'); c.fillStyle = g; c.fillRect(0, 0, 375, 375);
    onFace(c, f, () => cheeks(c, f, '#EE4F86', .42)); c.fillStyle = CREAM;
    [[46, 62, 17], [318, 48, 22], [342, 200, 13], [36, 226, 20], [324, 312, 16], [70, 334, 11], [236, 26, 10]].forEach(([x, y, r], i) => star(c, x, y, r * (.78 + .22 * Math.sin(t * 2 + i * 1.7))));
  },
  velvet(c, f, t) {
    onFace(c, f, () => cheeks(c, f, '#D9486F', .32)); falling(c, 'slice', t, .98, 14);
    [[88, 30, 19], [292, 80, 17], [14, 130, 15], [360, 175, 17], [84, 240, 18], [296, 262, 15], [12, 330, 18], [362, 372, 16]].forEach(([x, y, w], i) => put(c, 'crumb', x, (y + t * 26) % 425 - 25, w, i * 50 + t * 24));
  },
  skull(c, f) { onFace(c, f, () => cheeks(c, f, '#E23B66', .3)); put(c, 'red', 38, 112, 58, 10); put(c, 'hood', 337, 112, 56, -8); put(c, 'red2', 55, 302, 94, 5); put(c, 'hood2', 322, 303, 100, -4); },
};

/* ---------- Frames. A strip is 160 x 612 units with room around it for the decorations. ---------- */
const PX = 34, PY = 34, SW = 160, SH = 612, FW = SW + PX * 2, FH = SH + PY * 2, slotY = k => 14 + 144 * k, SLOT = 132;
const FRAMES = [
  { id: 'lily', card: '#F9C9DA', name: 'Lily', icon: 'lily', base: PALE, edge: '#F0A3C0', try: ['petals', 'glow', 'none', 'petals'],
    art: [['petal', 20, 152, 26, 30], ['petal', 146, 440, 28, -50], ['petal', 8, 296, 22, 100], ['petal', 152, 152, 20, 0], ['garden', 150, 24, 64, 18], ['side', 14, 440, 62, 10, 1], ['garden', 20, 584, 64, -12], ['side', 146, 296, 46, -20], ['lily', 134, 584, 80, 0], ['lily', 8, 18, 60, 40]] },
  { id: 'velvet', card: '#F3B9CB', name: 'Red velvet', icon: 'slice', base: '#CF5F80', edge: '#FBD5E1', try: ['velvet', 'none', 'velvet', 'glow'],
    art: [['slice', 8, 22, 46, -16], ['slice', 153, 152, 42, 14], ['slice', 5, 296, 40, -12], ['slice', 156, 440, 44, 18], ['slice', 22, 581, 60, -10], ['slice', 138, 584, 54, 12], ['crumb', 80, 585, 15, 20], ['crumb', 150, 36, 12, 60], ['crumb', 6, 152, 12, -30], ['crumb', 154, 296, 12, 40], ['crumb', 6, 440, 13, 120], ['crumb', 96, 595, 10, -40]] },
  { id: 'bunny', card: '#FBDCE6', name: 'Bunny', icon: 'bunny', base: '#F8C0D4', edge: CREAM, try: ['none', 'glow', 'none', 'glow'],
    art: [['heart', 8, 152, 24], ['heart', 153, 296, 27], ['heart', 6, 440, 24], ['heart', 151, 14, 24], ['bunny', 28, 579, 72, -5], ['bunnylove', 150, 152, 46, 8], ['bunnyshy', 8, 296, 48, -8], ['bunnylove', 132, 581, 64, 5], ['heart', 80, 589, 30]] },
  { id: 'skull', card: '#F6C3D1', name: 'Red Skullpanda', icon: 'red2', base: '#E27A98', edge: CREAM, scallop: true, try: ['skull', 'none', 'skull', 'glow'],
    art: [['hood', 156, 152, 44, 8], ['red', 3, 296, 46, -8], ['red2', 14, 567, 66, -3], ['hood2', 146, 567, 72, 3]] },
  { id: 'hearts', card: '#FBD9E4', name: 'Hearts & Ribbons', icon: 'heart', base: '#F7B5CD', edge: CREAM, line: true, try: ['none', 'glow', 'none', 'petals'],
    art: [['bow', 147, 26, 64, -12], ['bow', 6, 296, 46, 12], ['bow', 155, 440, 44, -10], ['bow', 18, 581, 58, 10], ['heart', 8, 14, 36], ['heart', 5, 152, 28], ['heart', 154, 152, 32], ['heart', 5, 440, 31], ['heart', 80, 591, 32], ['heart', 109, 596, 19], ['heart', 144, 587, 38]] },
];
function round(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function drawStrip(canvas, frame, photos, scale, back) {
  canvas.width = Math.round(FW * scale); canvas.height = Math.round(FH * scale); const c = canvas.getContext('2d'); c.imageSmoothingQuality = 'high';
  c.scale(scale, scale); if (back) { c.fillStyle = back; c.fillRect(0, 0, FW, FH); } c.translate(PX, PY);
  c.fillStyle = 'rgba(86, 11, 40, .25)'; round(c, 0, 5, SW, SH, 9); c.fill();
  if (frame.scallop) { c.fillStyle = '#EFE6EC'; c.strokeStyle = '#C9B4C2'; c.lineWidth = 1; for (let i = 0; i < 29; i++) for (const x of [0, SW]) { c.beginPath(); c.ellipse(x, 16 + i * 20.7, 7, 10, 0, 0, 7); c.fill(); c.stroke(); } }
  c.fillStyle = frame.base; round(c, 0, 0, SW, SH, 9); c.fill();
  if (frame.line) { c.strokeStyle = CREAM; c.lineWidth = 1.5; round(c, 4, 4, SW - 8, SH - 8, 6); c.stroke(); }
  photos.forEach((p, k) => { c.fillStyle = frame.edge; round(c, 12, slotY(k) - 2, SLOT + 4, SLOT + 4, 6); c.fill(); if (p) { c.save(); round(c, 14, slotY(k), SLOT, SLOT, 4.5); c.clip(); c.drawImage(p, 14, slotY(k), SLOT, SLOT); c.restore(); } });
  for (const [n, x, y, w, r, flip] of frame.art) put(c, n, x, y, w, r, !!flip);
}
const samples = {};
function sample(look, k) {
  const id = look + k; if (samples[id]) return samples[id]; const v = document.createElement('canvas'); v.width = v.height = 396; const c = v.getContext('2d'); c.scale(396 / 375, 396 / 375);
  c.drawImage(art.girl, -SHIFT[k], 0, 476.7, 375); LOOK[look](c, { x: 231 - SHIFT[k], y: 72, s: 1.6, r: .06, nose: 36 }, k * 3); return samples[id] = v;
}

/* ---------- Choose a frame ---------- */
let frame = FRAMES[0], look = 'crown', shots = [], at = 0, only = false, stickers = [];
function picker(box, list, chosen, pick) {
  box.textContent = '';
  for (const it of list) {
    const b = el('button', 'pick'); b.setAttribute('aria-label', it.name); b.dataset.id = it.id;
    if (it.icon) { const i = new Image(); i.src = art[it.icon].src; i.alt = ''; b.append(i); }
    else b.innerHTML = it.id === 'none' ? `<svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="12" fill="none" stroke="${RASP}" stroke-width="3"/><path d="M15 31L31 15" stroke="${RASP}" stroke-width="3"/></svg>` : `<svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="17" fill="#F59BB8"/><path d="M23 10Q25 21 36 23Q25 25 23 36Q21 25 10 23Q21 21 23 10Z" fill="${CREAM}"/></svg>`;
    b.addEventListener('click', () => { mark(it.id); pick(it); }); box.append(b);
  }
  const mark = id => [...box.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); mark(chosen);
}
function drawFrame() { drawStrip($('frameArt'), frame, frame.try.map(sample), 3); $('frameArt').parentNode.style.setProperty('--card', frame.card); $('frameName').textContent = frame.name; }
async function open(button) {
  const label = button.textContent; button.disabled = true;
  try { await loadArt(); } catch (e) { button.textContent = 'Try again'; button.disabled = false; return; }
  button.textContent = label; button.disabled = false;
  if (!(history.state && history.state.deep)) history.pushState({ deep: 1 }, '');
  if (shots.filter(Boolean).length === 4) { result(); return; }   // her last strip is still here
  choose();
}
function choose() {
  picker($('framePick'), FRAMES, frame.id, it => {
    if (it === frame) return; frame = it; drawFrame();
    free(move($('frameArt'), [{ transform: 'scale(.93) rotate(-1.5deg)', opacity: .3 }, { transform: 'none', opacity: 1 }], [.5, .7])); free(move($('frameName'), [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], SMOOTH));
  });
  drawFrame(); show('booth');
}
document.querySelectorAll('.open-booth').forEach(b => { b.hidden = false; b.addEventListener('click', () => open(b)); });
$('startCam').addEventListener('click', () => { shots = []; stickers = []; at = 0; only = false; startCamera($('startCam')); });
$('tryCam').addEventListener('click', () => startCamera($('tryCam')));

/* ---------- Camera ---------- */
const video = $('video'), view = $('view'), vc = view.getContext('2d'); let stream = null, state = 'live', turnId = 0, face = { ...HOME }, asking = false;
const inCam = () => window.SITE.now() === 'cam';
async function startCamera(button) {
  if (asking) return; asking = true; const label = button.textContent, me = ++turnId, from = window.SITE.now(); button.textContent = 'Opening the camera...';
  let s = null, why = null;
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error('no camera here'), { name: 'Insecure' });
    s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } } });
  } catch (e) { why = e.name; }
  button.textContent = label; asking = false;
  if (me !== turnId || window.SITE.now() !== from) { if (s) s.getTracks().forEach(t => t.stop()); return; }   // she left while it was asking
  if (!s) {
    $('offText').textContent = why === 'Insecure' ? 'This page needs its secure https link to use the camera.' : why === 'NotFoundError' || why === 'OverconstrainedError' ? 'No camera was found on this device.' : why === 'NotReadableError' || why === 'AbortError' ? 'Another app may be using the camera. Close it, then try again.' : 'Allow the camera for this site in your browser, then try again.';
    if (from === 'camoff') free(move($('offText'), [{ transform: 'translateX(-9px)' }, { transform: 'none' }], [.3, .25])); else show('camoff'); return;
  }
  stream = s; s.getVideoTracks()[0].addEventListener('ended', () => { if (stream === s && inCam()) { stopCamera(); $('offText').textContent = 'The camera stopped. Try again to keep going.'; show('camoff'); } });
  video.srcObject = s; try { await video.play(); } catch (e) { /* plays once it can */ }
  if (me !== turnId) return; findFaces(); face = { ...HOME }; live(); show('cam'); requestAnimationFrame(loop);
}
function stopCamera() { turnId++; if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && stream) video.play().catch(() => {}); });

/* Face tracking runs inside her browser. If it cannot load, the crown and ears wait at the middle of the view. */
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'; let finder = null, finding = null, lastTime = -1, tick = 0;
function findFaces() {
  if (!finding) finding = (async () => {
    const { FaceDetector, FilesetResolver } = await import(MP + '/vision_bundle.mjs'), files = await FilesetResolver.forVisionTasks(MP + '/wasm');
    const make = delegate => FaceDetector.createFromOptions(files, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite', delegate }, runningMode: 'VIDEO' });
    try { finder = await make('GPU'); } catch (e) { finder = await make('CPU'); }
  })().catch(() => { finding = null; });
}
function crop() { const w = video.videoWidth, h = video.videoHeight, side = Math.min(w, h); return { w, h, side, x: (w - side) / 2, y: (h - side) * .42 }; }
function poseFrom(points, k) { // the six points: two eyes, nose, mouth, two ears
  const q = points.map(p => ({ x: 375 - (p.x * k.w - k.x) / k.side * 375, y: (p.y * k.h - k.y) / k.side * 375 })), eyes = [q[0], q[1]].sort((a, b) => a.x - b.x), dx = eyes[1].x - eyes[0].x, dy = eyes[1].y - eyes[0].y, r = Math.atan2(dy, dx);
  const s = Math.max(Math.hypot(dx, dy) / 65, Math.hypot(q[4].x - q[5].x, q[4].y - q[5].y) / 142), x = (eyes[0].x + eyes[1].x) / 2, y = (eyes[0].y + eyes[1].y) / 2;
  return { x, y, s, r, nose: Math.max(18, Math.min(60, (-(q[2].x - x) * Math.sin(r) + (q[2].y - y) * Math.cos(r)) / s)) };
}
let goal = { ...HOME }, lost = 0;
function track(k) {
  if (finder && ++tick % 2 === 0 && video.currentTime !== lastTime) {
    lastTime = video.currentTime;
    try {
      const d = finder.detectForVideo(video, performance.now()).detections.sort((a, b) => b.boundingBox.width - a.boundingBox.width)[0];
      if (d) { goal = poseFrom(d.keypoints, k); lost = 0; } else if (++lost > 25) goal = { ...HOME };
    } catch (e) { finder = null; goal = { ...HOME }; }
  }
  for (const i in face) face[i] += (goal[i] - face[i]) * .38;
}
function paint(c, size, t) {
  const k = crop(); c.save(); c.setTransform(size / 375, 0, 0, size / 375, 0, 0); c.imageSmoothingQuality = 'high';
  if (k.side) { c.save(); c.translate(375, 0); c.scale(-1, 1); c.drawImage(video, k.x, k.y, k.side, k.side, 0, 0, 375, 375); c.restore(); } else { c.fillStyle = '#FBD5E1'; c.fillRect(0, 0, 375, 375); }
  LOOK[look](c, face, t); c.restore();
}
function loop(ms) {
  if (!stream || !(inCam())) return; requestAnimationFrame(loop); if (state === 'check' || video.readyState < 2) return;
  const size = Math.round(Math.min(view.clientWidth * Math.min(devicePixelRatio || 1, 2), 900)); if (!size) return;
  if (view.width !== size) view.width = view.height = size;
  track(crop()); paint(vc, size, still ? 0 : ms / 1000);
}
function setState(s) { state = s; $('cam').dataset.state = s; }
function live() {
  setState('live'); $('shotNo').textContent = at + 1;
  picker($('lookPick'), FILTERS.map(([id, name, icon]) => ({ id, name, icon })), look, it => { look = it.id; $('lookName').textContent = it.name; free(move($('lookName'), [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], SMOOTH)); });
  $('lookName').textContent = FILTERS.find(f => f[0] === look)[1];
}
$('shutter').addEventListener('click', async () => {
  if (state !== 'live' || video.readyState < 2) return; const me = turnId; setState('count');
  for (const n of [3, 2, 1]) { $('countNo').textContent = n; free(move($('countNo'), [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], BOUNCY)); await new Promise(r => setTimeout(r, 1000)); if (me !== turnId || !inCam()) return; }
  const p = document.createElement('canvas'); p.width = p.height = 792; paint(p.getContext('2d'), 792, still ? 0 : performance.now() / 1000); vc.drawImage(p, 0, 0, view.width, view.height); shots.pending = p;
  move($('flash'), [{ opacity: 1 }, { opacity: 0 }], [.9, 1]); setState('check');
  free(move($('checkBox'), [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], SMOOTH, 160));
});
$('keep').addEventListener('click', () => {
  if (state !== 'check') return; shots[at] = shots.pending;
  if (only || at === 3) { only = false; stopCamera(); decorate(); return; }
  at++; live(); free(move($('pill'), [{ transform: 'scale(1.18)' }, { transform: 'none' }], BOUNCY));
});
$('retake').addEventListener('click', () => { if (state === 'check') live(); });

/* ---------- Stickers ---------- */
let chosen = null; const layer = $('stickers');
const SPOTS = [[34, 90], [196, 230], [34, 370], [196, 512], [114, 176], [114, 458]];
function decorate() {
  drawStrip($('stripArt'), frame, shots, 3); layer.textContent = ''; chosen = null; stickers.forEach(addSticker);
  const tray = $('tray'); tray.textContent = '';
  for (const [n, name] of frame.id === 'skull' ? [['lily', 'Lily'], ['red2', 'Red Skullpanda, front'], ['hood2', 'Red Skullpanda in hood, front'], ['red', 'Red Skullpanda'], ['hood', 'Red Skullpanda in hood'], ['heart', 'Heart']] : [['lily', 'Lily'], ['bunny', 'Happy bunny'], ['slice', 'Cake'], ['bunnylove', 'Heart eyes bunny'], ['petal', 'Petal'], ['heart', 'Heart']]) {
    const b = el('button', 'tray-pick'), i = new Image(); i.src = art[n].src; i.alt = ''; b.append(i); b.setAttribute('aria-label', 'Add sticker: ' + name);
    b.addEventListener('click', () => { const [x, y] = SPOTS[stickers.length % SPOTS.length], s = { n, name, x, y, w: 56, r: 0 }; stickers.push(s); select(addSticker(s)); }); tray.append(b);
  }
  show('strip');
}
function select(node) { if (chosen) chosen.classList.remove('on'); chosen = node; if (node) { node.classList.add('on'); layer.append(node); const i = stickers.indexOf(node.s); stickers.push(...stickers.splice(i, 1)); } $('stripHint').textContent = node ? 'Drag to move it, pull the corner to resize' : 'Tap a photo to retake it'; }
function addSticker(s) {
  const d = el('div', 'stk'), i = new Image(); i.src = art[s.n].src; i.alt = s.name + ' sticker'; i.draggable = false; const x = el('button', 'stk-x', '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'), g = el('span', 'stk-g', '<svg viewBox="0 0 24 24"><path d="M8 16L16 8M10 8h6v6M14 16H8v-6" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></svg>');
  x.setAttribute('aria-label', 'Remove this sticker'); d.append(i, x, g); d.s = s; d.tabIndex = 0;
  const set = () => { s.x = Math.max(8, Math.min(FW - 8, s.x)); s.y = Math.max(8, Math.min(FH - 8, s.y)); s.w = Math.max(24, Math.min(150, s.w)); d.style.left = s.x / FW * 100 + '%'; d.style.top = s.y / FH * 100 + '%'; d.style.width = s.w / FW * 100 + '%'; d.style.rotate = s.r + 'deg'; };
  set(); const fingers = new Map(); let grip = false, start = null;
  const unit = () => layer.getBoundingClientRect().width / FW, middle = () => { const b = layer.getBoundingClientRect(); return { x: b.left + s.x * unit(), y: b.top + s.y * unit() }; };
  const begin = () => { const p = [...fingers.values()], m = middle(); if (grip && p[0]) { start = { d: Math.hypot(p[0].x - m.x, p[0].y - m.y), a: Math.atan2(p[0].y - m.y, p[0].x - m.x), w: s.w, r: s.r }; } else if (p[1]) start = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), a: Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x), w: s.w, r: s.r }; else if (p[0]) start = { x: p[0].x, y: p[0].y, sx: s.x, sy: s.y }; };
  d.addEventListener('pointerdown', e => { if (e.target.closest('.stk-x')) return; e.preventDefault(); e.stopPropagation(); if (chosen !== d) select(d); grip = !!e.target.closest('.stk-g'); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); d.setPointerCapture(e.pointerId); begin(); });
  d.addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); const p = [...fingers.values()];
    if (grip) { const m = middle(); s.w = start.w * Math.hypot(p[0].x - m.x, p[0].y - m.y) / Math.max(start.d, 8); s.r = start.r + (Math.atan2(p[0].y - m.y, p[0].x - m.x) - start.a) * 180 / Math.PI; }
    else if (p[1]) { s.w = start.w * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) / Math.max(start.d, 8); s.r = start.r + (Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x) - start.a) * 180 / Math.PI; }
    else { s.x = start.sx + (p[0].x - start.x) / unit(); s.y = start.sy + (p[0].y - start.y) / unit(); }
    set();
  });
  const end = e => { fingers.delete(e.pointerId); if (!fingers.size) grip = false; begin(); }; d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
  const remove = () => { stickers.splice(stickers.indexOf(s), 1); if (chosen === d) select(null); move(d, [{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(.3)', opacity: 0 }], SNAPPY).finished.then(() => d.remove(), () => d.remove()); };
  x.addEventListener('click', remove);
  d.addEventListener('keydown', e => { const k = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key]; if (k) { e.preventDefault(); s.x += k[0]; s.y += k[1]; set(); } else if (e.key === 'Delete' || e.key === 'Backspace') remove(); });
  layer.append(d); free(move(d, [{ transform: 'translate(-50%, -50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%, -50%)', opacity: 1 }], BOUNCY)); return d;
}
for (let k = 0; k < 4; k++) { // the four photos on the strip can be tapped to retake them
  const b = el('button', 'slot'); b.setAttribute('aria-label', `Retake photo ${k + 1}`); Object.assign(b.style, { left: (PX + 14) / FW * 100 + '%', top: (PY + slotY(k)) / FH * 100 + '%', width: SLOT / FW * 100 + '%', height: SLOT / FH * 100 + '%' });
  b.addEventListener('click', () => { if (chosen) { select(null); return; } at = k; only = true; startCamera($('stripHint')); }); $('slots').append(b);
}
$('strip').addEventListener('pointerdown', e => { if (chosen && !e.target.closest('.stk, button')) select(null); });
$('stripDone').addEventListener('click', () => result());

/* ---------- Save ---------- */
let file = null, link = null;
const touch = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function result() {
  file = null; const c = document.createElement('canvas'), k = 5; drawStrip(c, frame, shots, k, '#FBD5E1'); const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); stickers.forEach(s => put(x, s.n, s.x, s.y, s.w, -s.r));
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .93)); if (link) URL.revokeObjectURL(link); link = URL.createObjectURL(blob); $('finalStrip').src = link; file = new File([blob], 'our-photo-strip.jpg', { type: 'image/jpeg' });
  try { await $('finalStrip').decode(); } catch (e) { /* shows when ready */ }
  $('saveNote').textContent = ''; show('save'); free(move($('finalStrip'), [{ transform: 'translateY(-60px) rotate(-3deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], [.9, .72], 80));
}
$('saveIt').addEventListener('click', async () => {
  if (!file) return;
  if (touch && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') $('saveNote').textContent = 'Press and hold the picture to save it'; } return; }
  const a = el('a'); a.href = link; a.download = file.name; document.body.append(a); a.click(); a.remove(); $('saveNote').textContent = 'Saved to your downloads';
});
$('again4').addEventListener('click', () => { shots = []; stickers = []; at = 0; only = false; choose(); });
$('editStrip').addEventListener('click', decorate);

/* The X while retaking one photo goes back to the strip, not all the way out */
window.SITE.onLeave = () => { if (only && (inCam() || window.SITE.now() === 'camoff')) { only = false; stopCamera(); decorate(); return true; } return false; };
window.SITE.onHome = () => { only = false; stopCamera(); };
addEventListener('pagehide', stopCamera);
})();
