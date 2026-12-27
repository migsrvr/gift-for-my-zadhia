(() => {
'use strict';
const L = window.LETTERS, $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const wait = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 60) : ms));

/* ---------- Motion: springs described the way iOS does (response + damping) ---------- */
const canLinear = window.CSS && CSS.supports('transition-timing-function', 'linear(0, .5, 1)');
const cache = {};
function spring(response = .55, damping = .825) {
  const key = response + '/' + damping; if (cache[key]) return cache[key];
  const w = 2 * Math.PI / response, z = Math.min(damping, .9999), wd = w * Math.sqrt(1 - z * z);
  const at = t => 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t));
  const T = Math.log(1000) / (z * w), pts = [];
  for (let i = 0; i <= 60; i++) pts.push(i === 60 ? 1 : +at(T * i / 60).toFixed(4));
  return cache[key] = { duration: T * 1000, easing: canLinear ? `linear(${pts.join(',')})` : 'cubic-bezier(.32,.72,0,1)' };
}
const SMOOTH = [.6, 1], SNAPPY = [.42, .85], BOUNCY = [.6, .68], SLOW = [1.05, .92];
function move(node, frames, s = SMOOTH, delay = 0) {
  const o = calm ? { duration: 1, easing: 'linear' } : spring(...s);
  const a = node.animate(frames, { ...o, delay: calm ? 0 : delay, fill: 'both' });
  a.finished.catch(() => {});
  return a;
}
const settle = a => a.finished.then(() => { try { a.commitStyles(); a.cancel(); } catch (e) { /* gone */ } }, () => {});
const free = a => a.finished.then(() => a.cancel(), () => {});   // end state equals the stylesheet

/* ---------- A lily that opens petal by petal ---------- */
const LW = 618, LH = 633, CX = 318, CY = 322;
const PETALS = [ // name, box, direction the petal points (degrees), order it opens
  ['tr', [289, 2, 470, 329], -68, 3], ['l', [1, 242, 325, 395], 182, 4], ['br', [297, 316, 472, 632], 66, 5],
  ['tl', [89, 62, 327, 331], -126, 0], ['r', [310, 217, 617, 434], 2, 1], ['bl', [102, 314, 327, 621], 118, 2],
  ['stamen', [129, 254, 339, 379], 180, 6]];
function makeLily() {
  const lily = el('div', 'lily'), turn = el('div', 'turn'); lily.append(turn);
  for (const [n, [x0, y0, x1, y1], deg, order] of PETALS) {
    const i = new Image(); i.src = `assets/petal-${n}.webp`; i.alt = '';
    Object.assign(i.style, { left: x0 / LW * 100 + '%', top: y0 / LH * 100 + '%', width: (x1 - x0) / LW * 100 + '%', height: (y1 - y0) / LH * 100 + '%',
      transformOrigin: `${(CX - x0) / (x1 - x0) * 100}% ${(CY - y0) / (y1 - y0) * 100}%` });
    const a = deg * Math.PI / 180;
    lily[n] = i; i.axis = `${Math.sin(a).toFixed(3)}, ${(-Math.cos(a)).toFixed(3)}, 0`; i.order = order; turn.append(i);
  }
  lily.turn = turn; close(lily); return lily;
}
const petalPose = (i, tip, size) => `perspective(900px) rotate3d(${i.axis}, ${tip}deg) scale(${size})`;
function close(lily) {
  lily.turn.style.transform = 'rotate(-48deg) scale(.34)'; lily.turn.style.opacity = 0;
  for (const i of lily.turn.children) i.style.transform = i === lily.stamen ? 'scale(.1)' : petalPose(i, 86, .62);
}
function bloom(lily, delay = 0, pace = 1) {
  const all = [];
  all.push(move(lily.turn, [{ opacity: 0 }, { opacity: 1 }], [.35, 1], delay));
  all.push(move(lily.turn, [{ transform: 'rotate(-48deg) scale(.34)' }, { transform: 'none' }], [1.7 * pace, .95], delay));
  for (const i of lily.turn.children) {
    const d = delay + (120 + i.order * 95) * pace;
    all.push(i === lily.stamen
      ? move(i, [{ transform: 'scale(.1)' }, { transform: 'none' }], [1.0 * pace, .72], d)
      : move(i, [{ transform: petalPose(i, 86, .62) }, { transform: petalPose(i, 0, 1) }], [1.5 * pace, .74], d));
  }
  return Promise.all(all.map(a => a.finished)).catch(() => {});
}

/* ---------- Envelope drawings ---------- */
const FLAP = {
  point: h => `M0 0L145 ${h - 4}Q151.500 ${h + 1} 158 ${h - 4}L303 0Z`,
  square: h => `M0 0L38 ${h - 6}Q42 ${h} 49 ${h}H254Q261 ${h} 265 ${h - 6}L303 0Z`,
  round: h => `M0 0C6 ${h * .62} 74 ${h} 151.500 ${h}S297 ${h * .62} 303 0Z`,
  straight: h => `M0 0V${h - 3}Q0 ${h} 3 ${h}H300Q303 ${h} 303 ${h - 3}V0Z`,
};
const ENV = {
  why: { title: 'Why I love you', shape: 'point', art: 'main', c: '#F7B5CD', in: '#E58BAF', l: '#FDEAF0', seal: 'main', peek: 'My love,' },
  drew: { title: 'What drew me to you', shape: 'square', art: 'side', c: '#FBD5E1', in: '#EFA6C0', l: '#F7B5CD', seal: 'side' },
  feel: { title: 'How you make me feel', shape: 'round', art: 'garden', c: '#DD82A8', in: '#B95C85', l: '#DD82A8', seal: 'garden' },
  shy: { title: 'The parts you\'re shy about', shape: 'straight', c: '#F8C0D4', in: '#E497B4', l: '#FDEAF0', plain: '#FBD5E1' },
  last: { title: 'One last note', shape: 'point', art: 'main', c: '#DD82A8', in: '#B95C85', l: '#F7B5CD', seal: 'main' },
};
ENV.why.peek = L.why.greeting;
let uid = 0;
function flapSvg(e, h, inside) {
  const d = FLAP[e.shape](h), id = 'fc' + ++uid;
  const art = e.art ? `<image href="assets/flap-${e.art}.webp" width="303" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>` : '';
  const tint = inside ? `<path d="${d}" fill="#E497B4" opacity=".34"/>` : e.art === 'side' ? `<path d="${d}" fill="#F7B5CD" opacity=".42"/>` : '';
  // the inside is the same sheet of paper seen from behind, so it is drawn upside down
  return `<svg class="f" viewBox="0 0 303 ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g${inside ? ` transform="translate(0 ${h}) scale(1 -1)"` : ''}><path d="${d}" fill="${e.plain || e.c}"/>${art}${tint}<path d="${d.replace('Z', '')}" fill="none" stroke="#FFF7F0" stroke-width="2.500" stroke-linejoin="round"/></g></svg>`;
}
const scallop = (() => { let d = ''; for (let i = 0; i <= 160; i++) { const a = i / 160 * 2 * Math.PI, r = 44.500 + 5 * Math.abs(Math.sin(a * 7)); d += (i ? 'L' : 'M') + (50 + r * Math.cos(a)).toFixed(1) + ' ' + (50 + r * Math.sin(a)).toFixed(1); } return d + 'Z'; })();
const sealHtml = n => `<span class="seal"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${scallop}" fill="#FFF7F0"/></svg><img src="assets/seal-${n}.webp" alt=""></span>`;
const bowHtml = `<span class="bowrow"><i></i><i></i><svg viewBox="0 0 104 60" aria-hidden="true"><g fill="#FFF7F0" stroke="#E0628F" stroke-width="1.800" stroke-linejoin="round"><path class="tail" d="M48 30L30 56L41 53L46 60L55 32Z"/><path class="tail" d="M56 30L74 56L63 53L58 60L49 32Z"/><path class="loop lp" d="M50 27C36 6 10 4 9 22C8 42 34 42 50 31Z"/><path class="loop rp" d="M54 27C68 6 94 4 95 22C96 42 70 42 54 31Z"/><rect class="knot" x="45" y="20" width="14" height="17" rx="6"/></g></svg></span>`;

/* ---------- Screens ---------- */
let read = {}; try { read = JSON.parse(localStorage.getItem('read') || '{}') || {}; } catch (e) { /* private mode */ }
const mark = k => { read[k] = 1; try { localStorage.setItem('read', JSON.stringify(read)); } catch (e) { /* private mode */ } };
const allRead = () => ['why', 'drew', 'feel', 'shy'].every(k => read[k]);
let now = 'start', run = 0, openKey = null;
const screens = ['start', 'list', 'scene', 'why', 'drew', 'feel', 'shy', 'last', 'booth', 'cam', 'strip', 'save', 'camoff', 'story'];
function clean(node) { node.getAnimations().forEach(a => a.cancel()); node.removeAttribute('style'); }
function show(name, { from = 1.06, keep = false } = {}) {
  const prev = $(now), next = $(name); if (now === name) return;
  screens.forEach(s => { if (s !== now && s !== name) { $(s).hidden = true; clean($(s)); } });
  clean(next); clean(prev); next.hidden = false; next.scrollTop = 0; next.inert = false; prev.inert = true;
  next.style.zIndex = 2; prev.style.zIndex = 1; now = name;
  $('close').hidden = name === 'start' || name === 'list';
  const done = () => { if (now === name) { prev.hidden = true; prev.inert = false; clean(prev); } };
  if (keep) return done;
  free(move(prev, [{ transform: 'none', opacity: 1 }, { transform: `scale(${from > 1 ? .93 : 1.06})`, opacity: 0 }], SMOOTH)).then(done);
  free(move(next, [{ transform: `scale(${from})`, opacity: 0 }, { transform: 'none', opacity: 1 }], SMOOTH));
}

/* Start */
const startLily = makeLily(); $('startLily').append(startLily);
const ready = Promise.race([Promise.all([...startLily.querySelectorAll('img'), document.querySelector('.photo-img')].map(i => i.decode ? i.decode().catch(() => {}) : 0)), wait(2500)]);
ready.then(async () => {
  document.querySelectorAll('.ask > *').forEach((n, i) => free(move(n, [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], SMOOTH, 700 + i * 110)));
  free(move(document.querySelector('.photo-img'), [{ transform: 'scale(1.09)' }, { transform: 'none' }], [2.2, 1]));
  await bloom(startLily, 250, 1.1); startLily.classList.add('sway');
});
let noAt = { x: 0, y: 0 };
$('no').addEventListener('click', () => {
  const no = $('no'), ask = document.querySelector('.ask').getBoundingClientRect(), yes = $('yes').getBoundingClientRect(), w = no.offsetWidth, h = no.offsetHeight;
  const homeX = (ask.width - w) / 2, homeY = no.offsetTop, top = yes.bottom - ask.top + 14, bottom = Math.max(top, ask.height - h - 14);
  let best = null;
  for (let i = 0; i < 40; i++) {
    const p = { x: 14 + Math.random() * (ask.width - w - 28) - homeX, y: top + Math.random() * (bottom - top) - homeY }, far = Math.hypot(p.x - noAt.x, p.y - noAt.y);
    if (!best || far > best.far) best = { ...p, far }; if (far > ask.width * .42) { best = { ...p, far }; break; }
  }
  const tilt = (best.x - noAt.x) / 28;
  move(no, [{ transform: `translate(${noAt.x}px, ${noAt.y}px) rotate(${tilt}deg)` }, { transform: `translate(${best.x}px, ${best.y}px)` }], [.55, .66]);
  noAt = best;
});
$('yes').addEventListener('click', () => { if (!read.story && window.SITE.openStory && window.SITE.openStory()) return; buildList(); show('list'); listIn(); });

/* Choose an envelope */
function buildList() {
  $('herName').textContent = L.herName; const box = $('envs'); box.textContent = '';
  for (const k of ['why', 'drew', 'feel', 'shy']) {
    const e = ENV[k], b = el('button', 'mini', flapSvg(e, 62) + (e.seal ? sealHtml(e.seal) : `<img class="shyl" src="assets/shy-lily.webp" alt="">${bowHtml}`) + `<span class="t">${e.title}</span>`);
    b.style.setProperty('--c', e.c); b.dataset.k = k; b.addEventListener('click', () => openScene(k, b)); box.append(b);
  }
  $('again').hidden = !read.last;
}
function listIn() { [...$('envs').children].forEach((n, i) => free(move(n, [{ opacity: 0, transform: 'translateY(46px) scale(.96)' }, { opacity: 1, transform: 'none' }], [.7, .8], 90 + i * 70))); }
$('again').addEventListener('click', () => openScene('last'));

/* The envelope scene */
function openScene(k, source) {
  if (now === 'scene') return;
  const e = ENV[k], me = ++run, stage = $('stage'); openKey = k; stage.textContent = '';
  const env = el('div', 'env'); env.style.setProperty('--in', e.in); env.style.setProperty('--l', e.l);
  const lilies = [], buds = [];
  if (k !== 'last' && k !== 'shy') [[-5, 104, -11, 132, 8, 1], [66, 104, 9, 132, 10, -1], [34, 122, 0, 196, 25, 1]].forEach(([left, , tilt, size, up, dir], i) => {
    const b = el('div', 'behind bud', '<img src="assets/bud.webp" alt="">'); b.style.cssText = `left:${[14, 72, 42.5][i]}%;width:calc(var(--u) * ${[43, 43, 48][i]});transform:rotate(${tilt}deg) scaleX(${dir})`; env.append(b); buds.push([b, `rotate(${tilt}deg) scaleX(${dir})`]);
    const w = el('div', 'behind'); w.style.cssText = `width:calc(var(--u) * ${size});left:calc(${[8, 92, 50][i]}% - var(--u) * ${size / 2});bottom:calc(100% + var(--u) * ${[-2, 0, 62][i]});transform:rotate(${[-24, 150, 0][i]}deg)`;
    const l = makeLily(); w.append(l); env.append(w); lilies.push(l);
  });
  if (k === 'last') { const p = el('div', 'peek', `<span class="seal" style="position:relative;display:block;left:0;translate:none;width:100%;top:0"><svg viewBox="0 0 100 100"><path d="${scallop}" fill="#FFF7F0"/></svg><img src="assets/doll.webp" alt=""></span>`); env.append(p); buds.peek = p; }
  const back = el('div', 'back'), letter = el('div', 'letter'); if (e.peek) letter.textContent = e.peek;
  const front = `<svg class="front" viewBox="0 0 303 212" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L151.500 116L303 0V209Q303 212 300 212H3Q0 212 0 209Z" fill="${e.c}"/><path d="M1 211L138 104M302 211L165 104" stroke="#560B28" stroke-opacity=".1" stroke-width="1.500"/><path d="M0 0L151.500 116L303 0" fill="none" stroke="#FFF7F0" stroke-width="2" stroke-opacity=".9"/></svg>`;
  env.append(back, letter); env.insertAdjacentHTML('beforeend', front + `<svg class="cast" viewBox="0 0 303 125" preserveAspectRatio="none" aria-hidden="true"><path d="${FLAP[e.shape](125)}" transform="translate(0 5)" fill="#560B28"/></svg><div class="t">${e.title}</div>`);
  const flap = el('div', 'flap', `<div class="outside">${flapSvg(e, 125)}${e.seal ? sealHtml(e.seal) : '<img class="shyl" src="assets/shy-lily.webp" alt="">'}</div><div class="inside">${flapSvg(e, 125, true)}</div>`); env.append(flap);
  if (k === 'shy') env.insertAdjacentHTML('beforeend', bowHtml);
  const tap = el('button', 'tap'); tap.setAttribute('aria-label', 'Open the envelope: ' + e.title); env.append(tap);
  const hint = el('p', 'scene-hint', k === 'shy' ? 'Tap the ribbon to untie it' : 'Tap the seal to open'); stage.append(env, hint);
  let title; if (k === 'last') { title = el('h1', 'scene-title', 'There\'s one more'); stage.append(title); }
  const r0 = source && source.getBoundingClientRect();
  show('scene', { from: 1 }); history.pushState({ deep: 1 }, ''); $('close').focus({ preventScroll: true }); $('close').blur();
  // the chosen envelope travels from its place in the list
  if (r0) { const r = env.getBoundingClientRect(); move(env, [{ transform: `translateY(${r0.top - r.top}px) scale(.98)` }, { transform: 'none' }], [.62, .82]); }
  else move(env, [{ transform: 'translateY(120px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], [.75, .78]);
  if (title) move(title, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], SMOOTH, 250);
  buds.forEach(([b, t], i) => move(b, [{ transform: `translateY(100%) ${t}` }, { transform: `translateY(0) ${t}` }], [.95, .78], 180 + i * 90));
  if (buds.peek) move(buds.peek, [{ transform: 'translateY(75%)' }, { transform: 'none' }], [.9, .7], 500);
  move(hint, [{ opacity: 0 }, { opacity: 1 }], SMOOTH, 450);
  tap.addEventListener('click', () => { tap.remove(); unseal(k, me, { env, flap, letter, hint, title, lilies, buds, back }); }, { once: true });
}

async function unseal(k, me, { env, flap, letter, hint, title, lilies, buds }) {
  const gone = () => me !== run, u = env.offsetWidth / 303;
  [hint, title].forEach(n => n && move(n, [{ opacity: 1 }, { opacity: 0 }], SNAPPY));
  const cast = env.querySelector('.cast');
  if (k === 'shy') { // the ribbon loosens, then slides away
    const q = s => env.querySelector('.bowrow ' + s), o = { transformBox: 'view-box', transformOrigin: '52px 29px' };
    env.querySelectorAll('.loop, .tail, .knot').forEach(n => Object.assign(n.style, o));
    move(q('.lp'), [{ transform: 'none' }, { transform: 'scale(.12, .5) rotate(-24deg)' }], [.55, .95]); move(q('.rp'), [{ transform: 'none' }, { transform: 'scale(.12, .5) rotate(24deg)' }], [.55, .95], 60);
    env.querySelectorAll('.tail').forEach((n, i) => move(n, [{ transform: 'none' }, { transform: `translateY(9px) rotate(${i ? -16 : 16}deg) scaleY(1.25)` }], [.6, .8], 60));
    await wait(430); if (gone()) return;
    move(q('svg'), [{ transform: 'none', opacity: 1 }, { transform: `translateY(${120 * u}px) rotate(14deg)`, opacity: 0 }], [.8, 1]);
    move(q('i'), [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-115%)', opacity: 0 }], [.7, 1], 60); move(q('i:nth-child(2)'), [{ transform: 'none', opacity: 1 }, { transform: 'translateX(115%)', opacity: 0 }], [.7, 1], 60);
    await wait(260);
  } else { // press the seal, feel it give
    const seal = flap.querySelector('.seal');
    move(seal, [{ transform: 'scale(1)' }, { transform: 'scale(.86)' }], [.22, .9]); await wait(150); if (gone()) return;
    move(seal, [{ transform: 'scale(.86)' }, { transform: 'scale(1)' }], [.4, .5]);
    if (navigator.vibrate) navigator.vibrate(12);
    await wait(130);
  }
  if (gone()) return;
  // paper lifts a little first, then swings right over the top
  const turn = d => `perspective(${1100 * u}px) rotateX(${d}deg)`;
  move(flap, [{ transform: turn(0) }, { transform: turn(16) }], [.3, 1]); move(cast, [{ opacity: .3, transform: 'none' }, { opacity: .16, transform: 'scaleY(1.12)' }], [.3, 1]);
  await wait(190); if (gone()) return;
  move(cast, [{ opacity: .16 }, { opacity: 0 }], [.45, 1]);
  move(flap, [{ transform: turn(16), zIndex: 5 }, { zIndex: 5, offset: .449 }, { zIndex: 1, offset: .45 }, { transform: turn(180), zIndex: 1 }], [1.0, .86]);
  if (buds.peek) move(buds.peek, [{ transform: 'none' }, { transform: `translateY(${-96 * u}px) rotate(-5deg)` }], [.9, .68], 260);
  await wait(420); if (gone()) return;
  // the buds open into lilies behind it
  buds.forEach(([b, t], i) => move(b, [{ transform: t, opacity: 1 }, { transform: `translateY(${-16 * u}px) ${t} scale(1.1)`, opacity: 0 }], [.6, 1], 60 + i * 90));
  const flowers = lilies.length ? Promise.all([bloom(lilies[2], 60, .85), bloom(lilies[0], 260, .8), bloom(lilies[1], 380, .8)]) : null;
  await wait(200); if (gone()) return;
  // the letter slides up out of the pocket
  const up = -92 * u; move(letter, [{ transform: 'none' }, { transform: `translateY(${up}px)` }], [.95, .84]);
  await wait(flowers ? 1500 : 850); if (gone()) return;
  if (k === 'last') mark('last');
  // and becomes the page, while the envelope drops away
  const r = letter.getBoundingClientRect(); prepare(k); const done = show(k, { keep: true }); grow(k, r, letter).then(() => { if (!gone()) { done(); } });
  move(letter, [{ opacity: 1 }, { opacity: 0 }], [.25, 1], 40);
  move(env, [{ transform: 'none' }, { transform: `translateY(${innerHeight * .8}px) scale(.94)` }], [.85, 1]);
}

function grow(k, r, letter) {
  const scr = $(k), bg = scr.querySelector('.bg'), wait = [];
  wait.push(free(move(bg, [{ opacity: 0 }, { opacity: 1 }], [.7, 1])));
  const paper = scr.querySelector('.paper');
  if (paper) {
    const p = paper.getBoundingClientRect(), s = r.width / p.width, cut = Math.max(0, p.height - r.height / s);
    wait.push(free(move(paper, [{ transform: `translate(${r.left - p.left}px, ${r.top - p.top}px) scale(${s})`, clipPath: `inset(-60px -40px ${cut}px -40px round 3px)` }, { transform: 'none', clipPath: 'inset(-60px -40px -60px -40px round 3px)' }], [.85, .9])));
    [...paper.querySelectorAll('p:not(.greet), h3')].slice(0, 12).forEach((n, i) => free(move(n, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], SMOOTH, 260 + i * 60)));
    paper.querySelectorAll('.corner').forEach((n, i) => free(move(n, [{ transform: 'scale(0) rotate(-50deg)' }, { transform: 'none' }], BOUNCY, 420 + i * 100)));
    scr.querySelectorAll('h2, .btn').forEach(n => free(move(n, [{ opacity: 0 }, { opacity: 1 }], SMOOTH, 300)));
  } else if (k === 'drew') {
    const d = $('deck'), p = d.getBoundingClientRect();
    wait.push(free(move(d, [{ transform: `translate(${r.left + r.width / 2 - p.left - p.width / 2}px, ${r.top + r.height / 2 - p.top - p.height / 2}px) scale(${r.width / p.width}, ${r.height / p.height})` }, { transform: 'none' }], [.8, .8])));
    scr.querySelectorAll('h2, .hint, .count').forEach((n, i) => free(move(n, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], SMOOTH, 250 + i * 60)));
  } else if (k === 'feel') {
    scr.querySelectorAll('h2, .petals, .hint, .count').forEach((n, i) => free(move(n, [{ opacity: 0 }, { opacity: 1 }], [.8, 1], 250 + i * 60)));
  } else {
    const l = scr.querySelector('.lily'); bloom(l, 150, 1.15).then(() => l.classList.add('sway'));
    scr.querySelectorAll('.last-msg, .last-sign, .btn').forEach((n, i) => free(move(n, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], [.8, 1], 900 + i * 220)));
  }
  return Promise.all(wait);
}

/* ---------- Letters ---------- */
const p = (text, cls) => { const n = el('p', cls); n.textContent = text; return n; };
function prepare(k) { ({ why: buildWhy, drew: buildDrew, feel: buildFeel, shy: buildShy, last: buildLast })[k](); }
function buildWhy() {
  const t = $('whyText'); t.textContent = ''; t.append(p(L.why.greeting, 'greet'), ...L.why.paragraphs.map(x => p(x)));
  const s = p(L.why.closing, 'sign'); s.append(document.createElement('br'), L.yourName); t.append(s);
}
function buildShy() {
  const t = $('shyText'); t.textContent = '';
  for (const x of L.shy) { const d = el('div', 'pair'); d.append(el('h3', '', 'You worry about...'), p(x.worry), el('h3', '', 'Here\'s what I see...'), p(x.see)); t.append(d); }
}
function buildLast() {
  $('lastMsg').textContent = L.last.message; const s = $('lastSign'); s.textContent = L.last.closing; s.append(document.createElement('br'), L.yourName);
  $('lastLily').textContent = ''; $('lastLily').append(makeLily());
}

/* Cards */
let cards = [], at = 0, flipped = false, busy = false;
const STACK = ['#F7B5CD', '#F0A3C0', '#DD82A8'];
const place = d => { const u = $('phone').offsetWidth / 375; d = Math.min(d, 2); return `translate(${d * 10 * u}px, ${d * 12 * u}px)`; };
function buildDrew() {
  const deck = $('deck'); deck.textContent = ''; at = 0; flipped = busy = false;
  cards = L.drew.map((c, i) => {
    const b = el('button', 'card'), spin = el('span', 'spin'), f1 = el('span', 'face f1'), f2 = el('span', 'face f2'), img = new Image();
    img.src = 'assets/bunny.webp'; img.alt = ''; const t = el('span'); t.textContent = c.front; f1.append(img, t, el('span', 'glint')); const t2 = el('span'); t2.textContent = c.back; f2.append(t2, el('span', 'glint'));
    spin.append(f1, f2); b.append(spin); b.spin = spin; b.style.zIndex = 50 - i; b.style.transform = place(i); b.style.opacity = i > 2 ? 0 : 1; f1.style.setProperty('--c', STACK[Math.min(i, 2)]);
    b.addEventListener('click', () => flip(b)); return b;
  });
  deck.append(...cards); cardUi();
}
function cardUi() {
  cards.forEach((c, i) => { c.inert = i !== at; }); const end = at === cards.length - 1;
  $('cardHint').textContent = flipped ? '' : 'Tap the card to flip it'; $('cardHint').style.minHeight = '1.3em';
  $('cardCount').textContent = `Card ${at + 1} of ${cards.length}`;
  const n = $('nextCard'); n.textContent = end ? 'Back to all envelopes' : 'Next card'; n.style.visibility = flipped || cards[at].seen ? 'visible' : 'hidden';
}
let angle = 0;
function flip(c) {
  if (busy || c !== cards[at]) return;
  const from = angle; angle += 180; flipped = !flipped; const first = !c.seen; c.seen = true; if (at === cards.length - 1) mark('drew');
  const deg = d => `perspective(1300px) rotateY(${d}deg)`;
  // reading the live angle keeps the turn smooth even if she taps again halfway
  const live = c.spin.getAnimations().length ? getComputedStyle(c.spin).transform : deg(from);
  const start = c.spin.getAnimations().length && c.live != null ? c.live() : from;
  c.spin.getAnimations().forEach(a => a.cancel()); void live;
  const a = move(c.spin, [{ transform: deg(start) }, { transform: deg(angle) }], [.78, .78]);
  const target = angle; c.live = () => { const t = a.effect.getComputedTiming().progress; return t == null ? target : start + (target - start) * t; };
  c.spin.style.transform = deg(angle);
  c.animate([{ scale: 1 }, { scale: 1.07, offset: .35, easing: 'ease-in-out' }, { scale: 1 }], { duration: calm ? 1 : 720, easing: 'ease-out' });
  c.querySelectorAll('.glint').forEach(g => g.animate([{ opacity: 0, transform: 'translateX(-90%)' }, { opacity: .8, offset: .5 }, { opacity: 0, transform: 'translateX(90%)' }], { duration: calm ? 1 : 850, easing: 'ease-in-out' }));
  cardUi(); if (first) free(move($('nextCard'), [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], SMOOTH, 350));
}
$('nextCard').addEventListener('click', async () => {
  if (busy) return; if (at === cards.length - 1) return leave();
  busy = true; const c = cards[at], w = $('phone').offsetWidth;
  move(c, [{ transform: place(0), opacity: 1 }, { transform: `translate(${-w * 1.15}px, ${w * .05}px) rotate(-17deg)`, opacity: 1 }], [.75, 1]).finished.then(() => { c.style.display = 'none'; }, () => {});
  at++; flipped = false; angle = 0;
  cards.slice(at, at + 3).forEach((n, d) => {
    settle(move(n, [{ transform: place(d + 1), opacity: d === 2 ? 0 : 1 }, { transform: place(d), opacity: 1 }], [.6, .74], 70 + d * 45));
    const f = n.querySelector('.f1'); f.style.transition = 'background-color .5s'; f.style.setProperty('--c', STACK[d]);
  });
  cardUi(); await wait(320); busy = false;
});

/* One line at a time */
let line = 0;
function buildFeel() {
  line = 0; const box = $('petals'); box.textContent = '';
  for (let i = 0; i < 11; i++) {
    const n = el('i', '', '<img src="assets/petal.webp" alt="">'), d = 9 + Math.random() * 8;
    n.style.cssText = `--x:${(i * 37 + Math.random() * 14) % 92}%;--w:${34 + Math.random() * 42}px;--d:${d}s;--o:${-Math.random() * d}s;--s:${Math.random() * 90 - 45};--r:${Math.random() * 360}deg;--rest:${(i * 29) % 90}%`; box.append(n);
  }
  $('feelDone').hidden = true; $('feelHint').hidden = L.feel.length < 2; setLine();
}
function setLine() {
  const box = $('feelLine'); box.textContent = '';
  const words = L.feel[line].split(' ').map(w => { const s = el('span'); s.textContent = w; return s; });
  words.forEach((s, i) => { if (i) box.append(' '); box.append(s); free(move(s, [{ opacity: 0, transform: 'translateY(22px) scale(.96)', filter: 'blur(9px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }], [.8, 1], 60 + i * 65)); });
  $('feelCount').textContent = `${line + 1} of ${L.feel.length}`;
  if (line === L.feel.length - 1) { mark('feel'); $('feelHint').hidden = true; $('feelDone').hidden = false; free(move($('feelDone'), [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], SMOOTH, 700)); }
}
let turning = false;
$('feelTap').addEventListener('click', async () => {
  if (turning || line >= L.feel.length - 1) return; turning = true; const me = run;
  [...$('feelLine').children].forEach((s, i) => { s.getAnimations().forEach(a => a.finish()); move(s, [{ opacity: 1, transform: 'none', filter: 'blur(0px)' }, { opacity: 0, transform: 'translateY(-20px)', filter: 'blur(8px)' }], [.38, 1], i * 22); });
  await wait(330); turning = false; if (me !== run) return; line++; setLine();
});

/* Leaving a letter */
for (const k of ['why', 'shy']) $(k).addEventListener('scroll', () => { const s = $(k); if (now === k && s.scrollTop + s.clientHeight > s.scrollHeight - 90) mark(k); }, { passive: true });
function leave() { if (window.SITE.onLeave()) return; if (['why', 'shy'].includes(now)) { const s = $(now); if (s.scrollTop + s.clientHeight > s.scrollHeight - 90) mark(now); } if (history.state && history.state.deep) history.back(); else home(); }
document.querySelectorAll('.done').forEach(b => b.addEventListener('click', () => { if (ENV[now]) mark(now); leave(); }));
$('close').addEventListener('click', leave);
addEventListener('popstate', home);
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('close').hidden) leave(); });
function home() {
  window.SITE.onHome(); if (now === 'start' || now === 'list') return; run++; turning = busy = false;
  if (allRead() && !read.last && now !== 'story') { if (now === 'scene') { buildList(); show('list', { from: .94 }); return; } return openScene('last'); }
  const story = now === 'story'; if (story) mark('story');
  buildList(); show('list', { from: .94 }); if (story) listIn();
}
window.SITE = { show, move, free, el, wait, now: () => now, spring: { SMOOTH, SNAPPY, BOUNCY }, onLeave: () => false, onHome: () => {}, leave, makeLily, bloom, scallop };
if (history.state && history.state.deep) history.replaceState(null, '');
['flap-main', 'flap-side', 'flap-garden', 'seal-main', 'seal-side', 'seal-garden', 'shy-lily', 'bud', 'petal', 'bunny', 'corner-top', 'corner-bottom', 'doll'].forEach(n => { new Image().src = `assets/${n}.webp`; });
})();
