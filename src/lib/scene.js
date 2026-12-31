import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { scallop } from './envelopes.js';
import { bloomLily, makeLilyEl } from './lily.js';
import { calm } from './waapi.js';

gsap.registerPlugin(CustomEase);
CustomEase.create('swing', '0.5,0.02,0.18,1'); // paper: slow to lift, soft to land
CustomEase.create('glide', '0.36,0.04,0.42,0.98'); // the letter, still drifting as it becomes the page

const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
};

/* Where the seal breaks, left to right, on a 100 x 100 square. */
const CRACK = [[0, 51], [15, 47], [27, 55], [41, 48], [54, 57], [68, 49], [81, 55], [100, 50]];
const crackClip = below =>
  `polygon(${(below ? '-10% 110%, 110% 110%, 110% 50%, ' : '-10% -10%, 110% -10%, 110% 50%, ') +
    [...CRACK].reverse().map(([x, y]) => `${x}% ${y}%`).join(', ')}, -10% 51%)`;

const art = n => `assets/env/${n}.webp`;

/* Fetch the envelope pictures early, while she is still on the first screens. */
const ART = [
  ...['why', 'drew', 'feel', 'shy', 'last'].flatMap(k => [`flap-${k}`, `front-${k}`, `lining-${k}`]),
  ...['satin', 'lace'].flatMap(t => ['band', 'lt', 'rt', 'lp', 'rp', 'knot'].map(p => `${t}-${p}`)),
  'heart', 'waxbow', 'butterfly', 'flower',
];
const kept = []; // holding on to them keeps them in memory
export function warmEnvelopes() {
  if (kept.length) return;
  ART.forEach(n => {
    const i = new Image();
    i.src = art(n);
    i.decode().catch(() => {});
    kept.push(i);
  });
}
const pic = (n, cls = '') => `<img class="${cls}" src="${art(n)}" alt="" draggable="false">`;
const sealHtml = n => `<span class="seal ${n}">${pic(n)}</span>`;

/* A band in two halves with a bow over it. The bow is in five pieces so it can untie. */
const tieHtml = n =>
  `<span class="tie ${n}"><i>${pic(n + '-band')}</i><i>${pic(n + '-band')}</i><b>${['lt', 'rt', 'lp', 'rp', 'knot']
    .map(p => pic(`${n}-${p}`, p))
    .join('')}</b></span>`;

/* A butterfly seen from the side. Its wings fold toward the line of its body. */
export function makeFly(size, left, top, flip, cls = '') {
  const f = el('div', 'fly ' + cls, `<div><div>${pic('butterfly')}</div></div>`);
  f.style.cssText = `width:calc(var(--u) * ${size});left:calc(var(--u) * ${left});top:calc(var(--u) * ${top})`;
  gsap.set(f, { scaleX: flip ? -1 : 1 });
  return f;
}
export const wings = f => f.firstChild.firstChild;

/* The paper, flap, lining and clasp of an envelope, without the things that
   live behind it. The opening scene and the stack both build from this, so the
   small envelope on the stack is the same envelope she later opens. */
export function makeShell(k, e, { letterText = '', tapLabel = '', tap = true } = {}) {
  const env = el('div', 'env');
  env.style.setProperty('--in', e.in);
  env.style.setProperty('--l', e.l);
  const back = el('div', 'back');
  const letter = el('div', 'letter');
  if (letterText) letter.textContent = letterText;
  const shape = `style="--shape:url(${new URL(art('flap-' + k), document.baseURI)})"`;
  env.append(back, letter);
  env.insertAdjacentHTML('beforeend', `${pic('front-' + k, 'front')}<div class="cast" ${shape}></div><div class="t">${e.title}</div>`);
  const tied = e.clasp === 'lace' || e.clasp === 'satin';
  const flap = el(
    'div',
    'flap',
    `<div class="outside">${pic('flap-' + k, 'paper-art')}<div class="shade" ${shape}></div>${tied ? '' : sealHtml(e.clasp)}</div><div class="inside">${pic('lining-' + k, 'paper-art')}<div class="shade" ${shape}></div></div>`,
  );
  env.append(flap);
  let tie = null;
  if (tied) {
    env.insertAdjacentHTML('beforeend', tieHtml(e.clasp));
    tie = env.lastElementChild;
  }
  let chip = null;
  if (e.clasp === 'heart' || e.clasp === 'waxbow') {
    env.insertAdjacentHTML('beforeend', sealHtml(e.clasp));
    chip = env.lastElementChild;
    chip.classList.add('chip');
    chip.style.clipPath = crackClip(true);
    flap
      .querySelector('.seal')
      .insertAdjacentHTML(
        'beforeend',
        `<svg class="crack" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="M${CRACK.map(q => q.join(' ')).join('L')}"/></svg>`,
      );
  }
  let tapEl = null;
  if (tap) {
    tapEl = el('button', 'tap');
    tapEl.type = 'button';
    if (tapLabel) tapEl.setAttribute('aria-label', tapLabel);
    env.append(tapEl);
  }
  return {
    env,
    back,
    letter,
    flap,
    tie,
    chip,
    seal: flap.querySelector('.seal'),
    tap: tapEl,
    cast: env.querySelector('.cast'),
    outShade: flap.querySelector('.outside .shade'),
    inShade: flap.querySelector('.inside .shade'),
  };
}

const PEEK_SEAL =
  '<span class="seal" style="position:relative;display:block;left:0;translate:none;width:100%;top:0"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="' +
  scallop +
  '" fill="#FFF7F0"/></svg><img src="assets/doll.webp" alt="" draggable="false"></span>';

let resting = null; // butterflies slowly moving their wings

/* Build the envelope scene under #stage for the chosen letter. */
export function buildScene(stage, k, e) {
  resting?.kill();
  resting = null;
  stage.textContent = '';
  document.fonts?.load('1em "Lora Variable"').catch(() => {}); // ready before the letter shows
  const env = el('div', 'env');
  env.style.setProperty('--in', e.in);
  env.style.setProperty('--l', e.l);
  const lilies = [];
  const buds = [];

  const flies = [];
  const flowers = [];
  if (e.show === 'lilies') {
    [
      [-5, 104, -11, 132, 8, 1],
      [66, 104, 9, 132, 10, -1],
      [34, 122, 0, 196, 25, 1],
    ].forEach(([, , tilt, size, , dir], i) => {
      const b = el('div', 'behind bud', '<img src="assets/bud.webp" alt="" draggable="false">');
      b.style.cssText = `left:${[14, 72, 42.5][i]}%;width:calc(var(--u) * ${[43, 43, 48][i]})`;
      gsap.set(b, { rotation: tilt, scaleX: dir });
      env.append(b);
      buds.push(b);

      const w = el('div', 'behind');
      w.style.cssText = `width:calc(var(--u) * ${size});left:calc(${[8, 92, 50][i]}% - var(--u) * ${size / 2});bottom:calc(100% + var(--u) * ${[-2, 0, 62][i]});transform:rotate(${[-24, 150, 0][i]}deg)`;
      const l = makeLilyEl();
      w.append(l);
      env.append(w);
      lilies.push(l);
    });
  }
  if (e.show === 'hearts') {
    // velvet flowers tucked behind the paper
    [
      [104, 24, -28],
      [104, 279, 30],
      [128, 151.5, 0],
    ].forEach(([size, x, tilt]) => {
      const f = el('div', 'behind velvet', pic('flower'));
      f.style.cssText = `width:calc(var(--u) * ${size});left:calc(var(--u) * ${x - size / 2});bottom:calc(100% - var(--u) * ${size * 0.42})`;
      gsap.set(f, { rotation: tilt, scale: 0.72 });
      env.append(f);
      flowers.push(f);
    });
  }
  if (e.show === 'butterflies') {
    flies.late = [makeFly(48, 70, 40, false, 'late'), makeFly(40, 190, 50, true, 'late'), makeFly(34, 130, 30, false, 'late')];
    env.append(...flies.late);
  }
  if (k === 'last') {
    const p = el('div', 'peek', PEEK_SEAL);
    env.append(p);
    buds.peek = p;
  }

  const back = el('div', 'back');
  const letter = el('div', 'letter');
  if (e.peek) {
    letter.textContent = k === 'why' ? window.LETTERS?.why?.greeting || e.peek : e.peek;
  }
  const shape = `style="--shape:url(${new URL(art('flap-' + k), document.baseURI)})"`;
  env.append(back, letter);
  env.insertAdjacentHTML(
    'beforeend',
    `${pic('front-' + k, 'front')}<div class="cast" ${shape}></div><div class="t">${e.title}</div>`,
  );
  const tied = e.clasp === 'lace' || e.clasp === 'satin';
  const flap = el(
    'div',
    'flap',
    `<div class="outside">${pic('flap-' + k, 'paper-art')}<div class="shade" ${shape}></div>${tied ? '' : sealHtml(e.clasp)}</div><div class="inside">${pic('lining-' + k, 'paper-art')}<div class="shade" ${shape}></div></div>`,
  );
  env.append(flap);
  if (tied) env.insertAdjacentHTML('beforeend', tieHtml(e.clasp));
  let chip = null;
  if (e.clasp === 'heart' || e.clasp === 'waxbow') {
    // the lower half of the wax, which breaks off and falls
    env.insertAdjacentHTML('beforeend', sealHtml(e.clasp));
    chip = env.lastElementChild;
    chip.classList.add('chip');
    chip.style.clipPath = crackClip(true);
    flap
      .querySelector('.seal')
      .insertAdjacentHTML(
        'beforeend',
        `<svg class="crack" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="M${CRACK.map(q => q.join(' ')).join('L')}"/></svg>`,
      );
  }
  if (e.show === 'butterflies') {
    flies.push(makeFly(74, 243, -44, false), makeFly(50, 6, -27, true));
    env.append(...flies);
  }
  const hearts = [];
  if (e.show === 'hearts') {
    [[30, 150], [22, 96], [26, 214], [18, 128], [20, 182], [24, 60], [16, 244]].forEach(([size, x]) => {
      const h = el('div', 'floater', pic('heart'));
      h.style.cssText = `width:calc(var(--u) * ${size});left:calc(var(--u) * ${x - size / 2})`;
      env.append(h);
      hearts.push(h);
    });
  }
  const tap = el('button', 'tap');
  tap.type = 'button';
  tap.setAttribute('aria-label', 'Open the envelope: ' + e.title);
  env.append(tap);

  const hint = el('p', 'scene-hint', tied ? 'Tap the ribbon to untie it' : e.clasp === 'flower' ? 'Tap the flower to open' : 'Tap the seal to open');
  stage.append(env, hint);
  let title;
  if (k === 'last') {
    title = el('h1', 'scene-title', "There's one more");
    stage.append(title);
  }

  return { env, letter, flap, tap, hint, title, lilies, buds, back, chip, flies, flowers, hearts, clasp: e.clasp };
}

/* The little entrance once the scene screen is on top. */
export function introScene(built, r0) {
  const { env, hint, title, buds, flies, flowers } = built;
  // a moment for the closed envelope's pictures, so she never sees it half drawn
  const tl = (built.intro = gsap.timeline({ paused: true }));
  const stage = env.parentElement;
  stage.style.opacity = 0;
  const seen = [...env.querySelectorAll('.front, .outside img, .tie img, .bud img, .velvet img')];
  Promise.race([Promise.all(seen.map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 450))]).then(() => {
    stage.style.opacity = '';
    if (calm) tl.progress(1);
    else tl.play();
  });
  if (r0) {
    const r = env.getBoundingClientRect();
    tl.from(env, { y: r0.top - r.top, scale: 0.98, duration: 0.8, ease: 'back.out(1.1)' }, 0);
  } else {
    tl.from(env, { y: 120, scale: 0.9, duration: 0.95, ease: 'back.out(1.25)' }, 0).from(env, { opacity: 0, duration: 0.3, ease: 'none' }, 0);
  }
  if (title) tl.from(title, { opacity: 0, y: 20, duration: 0.7, ease: 'power3.out' }, 0.25);
  tl.from(buds, { yPercent: 100, duration: 1.15, ease: 'back.out(1.3)', stagger: 0.09 }, 0.18);
  if (flowers.length) tl.from(flowers, { y: '+=70', scale: 0.4, duration: 1.15, ease: 'back.out(1.4)', stagger: 0.09 }, 0.18);
  if (flies.length) {
    // two butterflies come in to land
    tl.from(flies, { x: i => (i ? -90 : 80), y: -150, rotation: i => (i ? -24 : 24), duration: 1.25, ease: 'power2.out', stagger: 0.14 }, 0.1)
      .fromTo(flies.map(wings), { scaleY: 1 }, { scaleY: 0.35, duration: 0.11, ease: 'sine.inOut', repeat: 9, yoyo: true }, 0.1);
    if (!calm) {
      const still = () => env.offsetParent || resting?.kill();
      resting = gsap
        .timeline({ delay: 1.6, repeat: -1, repeatDelay: 1.1, onRepeat: still })
        .to(flies.map(wings), { scaleY: 0.62, duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: 1, stagger: 0.35 });
    }
  }
  if (buds.peek) tl.from(buds.peek, { yPercent: 75, duration: 1, ease: 'back.out(1.7)' }, 0.5);
  tl.from(hint, { opacity: 0, duration: 0.6, ease: 'none' }, 0.45);
}

/* The ribbon: the loops are drawn through the knot, the tails run out, and the
   band slips off both sides. Returns when the flap is free. */
function untie(tl, env, u) {
  const q = n => env.querySelectorAll('.tie ' + n);
  tl.to(q('.lp'), { scaleX: 0.12, scaleY: 0.5, rotation: -24, duration: 0.62, ease: 'power2.inOut' }, 0)
    .to(q('.rp'), { scaleX: 0.12, scaleY: 0.5, rotation: 24, duration: 0.62, ease: 'power2.inOut' }, 0.09)
    .to(q('.lt'), { scaleY: 1.22, rotation: 9, duration: 0.7, ease: 'power2.inOut' }, 0.05)
    .to(q('.rt'), { scaleY: 1.22, rotation: -9, duration: 0.7, ease: 'power2.inOut' }, 0.05)
    .to(q('.knot'), { scale: 0.6, duration: 0.3, ease: 'power2.in' }, 0.42)
    .to(q('b'), { y: 150 * u, rotation: 16, duration: 0.85, ease: 'power2.in' }, 0.62)
    .to(q('b'), { opacity: 0, duration: 0.35, ease: 'none' }, 1.05)
    .to(q('i'), { xPercent: i => (i ? 118 : -118), duration: 0.85, ease: 'power3.inOut' }, 0.56)
    .to(q('i'), { opacity: 0, duration: 0.25, ease: 'none' }, 1.12);
  return 0.86;
}

/* The velvet flower has nothing to break: a press, a little turn, and it lifts with the flap. */
function pressFlower(tl, flap) {
  const f = flap.querySelector('.seal');
  tl.to(f, { scale: 0.88, duration: 0.16, ease: 'power2.out' }, 0)
    .call(() => navigator.vibrate?.(12), null, 0.16)
    .to(f, { scale: 1.06, rotation: 14, duration: 0.6, ease: 'back.out(2.4)' }, 0.16);
  return 0.42;
}

/* Butterflies: quick wings, and a path that wanders as it climbs. */
function flyOff(tl, list, at, u, far) {
  list.forEach((f, i) => {
    const way = far[i];
    const t = at + i * 0.13;
    const time = 1.7 + (i % 2) * 0.25;
    tl.to(wings(f), { scaleY: 0.28, duration: 0.1, ease: 'sine.inOut', repeat: Math.round(time / 0.1), yoyo: true }, t)
      .to(f, { y: `-=${way[1] * u}`, duration: time, ease: 'power1.in' }, t)
      .to(f, { x: `+=${way[0] * 0.4 * u}`, duration: time * 0.4, ease: 'sine.inOut' }, t)
      .to(f, { x: `+=${way[0] * 0.6 * u}`, duration: time * 0.6, ease: 'sine.in' }, t + time * 0.4)
      .to(f, { rotation: way[0] > 0 ? 22 : -22, duration: time * 0.5, ease: 'sine.inOut', yoyo: true, repeat: 1 }, t);
  });
}

/* The seal: a press, a crack running across it, then the lower half drops. */
function breakSeal(tl, flap, chip, u) {
  const seal = flap.querySelector('.seal');
  const crack = seal.querySelector('.crack');
  tl.to(seal, { scale: 0.9, duration: 0.16, ease: 'power2.out' }, 0)
    .set(crack, { opacity: 1 }, 0.14)
    .to(crack.firstChild, { strokeDashoffset: 0, duration: 0.24, ease: 'power1.in' }, 0.14)
    .call(() => navigator.vibrate?.(12), null, 0.36)
    .set(seal, { clipPath: crackClip(false) }, 0.38)
    .set(chip, { visibility: 'visible', scale: 0.9 }, 0.38)
    .to(seal, { scale: 1, duration: 0.5, ease: 'back.out(3)' }, 0.38)
    .to(chip, { y: 5 * u, rotation: 5, scale: 1, duration: 0.16, ease: 'power2.out' }, 0.38)
    .to(chip, { y: 210 * u, rotation: 38, duration: 0.75, ease: 'power2.in' }, 0.54)
    .to(chip, { x: 16 * u, duration: 0.75, ease: 'none' }, 0.54)
    .to(chip, { opacity: 0, duration: 0.25, ease: 'none' }, 1.02);
  return 0.5;
}

/* Unseal the envelope, then hand the letter rectangle to the caller so the
   corresponding page can grow out of it. One timeline, so every part overlaps. */
export async function unsealScene(k, built, gone, onReady) {
  const { env, flap, letter, hint, title, lilies, buds, chip, intro, flies, flowers, hearts, clasp } = built;
  const u = env.offsetWidth / 303;
  const cast = env.querySelector('.cast');
  const [outShade, inShade] = flap.querySelectorAll('.shade');

  // she tapped during the entrance: let it land first
  if (intro && intro.progress() < 1) await gsap.to(intro, { progress: 1, duration: 0.18, ease: 'power1.out' });
  if (gone()) return;

  const tl = gsap.timeline({
    onUpdate: () => {
      if (gone()) tl.kill();
    },
  });
  tl.to([hint, title].filter(Boolean), { opacity: 0, duration: 0.3, ease: 'none' }, 0)
    .to(env, { scale: 0.985, y: 3 * u, duration: 0.2, ease: 'power2.out' }, 0)
    .to(env, { scale: 1, y: 0, duration: 0.7, ease: 'back.out(2)' }, 0.34);

  resting?.kill();
  const free = chip ? breakSeal(tl, flap, chip, u) : clasp === 'flower' ? pressFlower(tl, flap) : untie(tl, env, u);

  // The flap swings over the top. Its shadow slides down the envelope and fades
  // as it lifts, and each side of the paper dims as it turns from the light.
  const paper = { a: 0 };
  const turn = () => {
    const up = Math.sin((paper.a * Math.PI) / 180);
    const flat = Math.cos((paper.a * Math.PI) / 180);
    gsap.set(flap, { transformPerspective: 1100 * u, rotationX: paper.a, zIndex: paper.a < 90 ? 5 : 1 });
    gsap.set(cast, { opacity: flat > 0 ? 0.3 * flat * (1 - 0.35 * up) : 0, scaleY: 1 + 0.42 * up, y: 7 * u * up });
    gsap.set(outShade, { opacity: 0.3 * up });
    gsap.set(inShade, { opacity: 0.34 * up });
  };
  tl.to(paper, { a: 180, duration: 1.25, ease: 'swing', onUpdate: turn }, free)
    .to(paper, { a: 173, duration: 0.2, ease: 'sine.out', onUpdate: turn }, free + 1.12)
    .to(paper, { a: 180, duration: 0.42, ease: 'sine.inOut', onUpdate: turn }, free + 1.32);
  if (buds.peek) tl.to(buds.peek, { y: -96 * u, rotation: -5, duration: 1.1, ease: 'back.out(1.5)' }, free + 0.42);

  // the buds open into lilies behind it
  const bloom = free + 0.62;
  if (buds.length) {
    tl.to(buds, { y: -18 * u, scaleY: 1.12, duration: 0.55, ease: 'power2.out', stagger: 0.12 }, bloom - 0.1)
      .to(buds, { opacity: 0, duration: 0.35, ease: 'none', stagger: 0.12 }, bloom + 0.1)
      .call(() => {
        bloomLily(lilies[2], 0, 0.9);
        bloomLily(lilies[0], 180, 0.86);
        bloomLily(lilies[1], 320, 0.86);
      }, null, bloom);
  }

  // each flower climbs out from behind the paper as it opens
  lilies.forEach((l, i) => {
    tl.from(
      l.parentElement,
      { x: [34, -34, 0][i] * u, y: [30, 30, 84][i] * u, duration: 1.5, ease: 'power3.out' },
      bloom + [0.18, 0.32, 0][i],
    );
  });

  if (flies.length) {
    flyOff(tl, flies, free - 0.06, u, [[70, 420], [-60, 400]]);
    tl.set(flies.late, { visibility: 'visible' }, bloom - 0.1);
    flyOff(tl, flies.late, bloom - 0.1, u, [[-110, 430], [120, 440], [30, 470]]);
  }
  if (flowers.length) {
    tl.to(flowers, { y: i => [-52, -52, -106][i] * u, x: i => [-14, 14, 0][i] * u, scale: 1, rotation: i => [-52, 54, 18][i], duration: 1.5, ease: 'back.out(1.2)', stagger: 0.12 }, bloom - 0.15);
    hearts.forEach((h, i) => {
      const t = bloom + 0.1 + i * 0.13;
      const side = i % 2 ? -1 : 1;
      tl.fromTo(h, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(2)' }, t)
        .to(h, { y: -(250 + (i % 3) * 40) * u, duration: 2, ease: 'power1.out' }, t)
        .to(h, { x: side * 13 * u, rotation: side * 13, duration: 0.65, ease: 'sine.inOut', yoyo: true, repeat: 2 }, t)
        .to(h, { opacity: 0, duration: 0.6, ease: 'none' }, t + 1.2);
    });
  }

  // the letter slides out of the pocket in one long move
  const rise = free + 0.72;
  const out = lilies.length || flies.length || flowers.length ? 1.6 : 1.1;
  tl.to(letter, { y: -96 * u, duration: out, ease: 'glide' }, rise)
    .to(letter, { rotation: -1.1, duration: out * 0.4, ease: 'sine.inOut' }, rise)
    .to(letter, { rotation: 0, duration: out * 0.5, ease: 'sine.inOut' }, rise + out * 0.4);

  // and becomes the page, while the envelope drops away
  const page = rise + out - 0.04;
  tl.call(() => {
    if (!gone()) onReady(letter.getBoundingClientRect());
  }, null, page)
    .to(letter, { opacity: 0, duration: 0.22, ease: 'none' }, page + 0.04)
    .to(env, { y: innerHeight * 0.8, scale: 0.94, duration: 0.8, ease: 'power2.inOut' }, page);

  if (calm) tl.progress(1);
}
