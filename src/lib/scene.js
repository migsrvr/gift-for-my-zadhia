import { FLAP, scallop } from './envelopes.js';
import { makeLilyEl } from './lily.js';
import { move, free, wait, SMOOTH, SNAPPY } from './waapi.js';
import { bloomLily } from './lily.js';

const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
};

const sealHtml = n =>
  `<span class="seal"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${scallop}" fill="#FFF7F0"/></svg><img src="assets/seal-${n}.webp" alt="" draggable="false"></span>`;

const bowHtml = `<span class="bowrow"><i></i><i></i><svg viewBox="0 0 104 60" aria-hidden="true"><g fill="#FFF7F0" stroke="#E0628F" stroke-width="1.8" stroke-linejoin="round"><path class="tail" d="M48 30L30 56L41 53L46 60L55 32Z"/><path class="tail" d="M56 30L74 56L63 53L58 60L49 32Z"/><path class="loop lp" d="M50 27C36 6 10 4 9 22C8 42 34 42 50 31Z"/><path class="loop rp" d="M54 27C68 6 94 4 95 22C96 42 70 42 54 31Z"/><rect class="knot" x="45" y="20" width="14" height="17" rx="6"/></g></svg></span>`;

const PEEK_SEAL =
  '<span class="seal" style="position:relative;display:block;left:0;translate:none;width:100%;top:0"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="' +
  scallop +
  '" fill="#FFF7F0"/></svg><img src="assets/doll.webp" alt="" draggable="false"></span>';

function flapSvg(e, h, inside) {
  const d = FLAP[e.shape](h);
  const id = 'fc' + ++flapSvg.uid;
  const art = e.art
    ? `<image href="assets/flap-${e.art}.webp" width="303" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`
    : '';
  const tint = inside
    ? `<path d="${d}" fill="#E497B4" opacity=".34"/>`
    : e.art === 'side'
      ? `<path d="${d}" fill="#F7B5CD" opacity=".42"/>`
      : '';
  return `<svg class="f" viewBox="0 0 303 ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g${
    inside ? ` transform="translate(0 ${h}) scale(1 -1)"` : ''
  }><path d="${d}" fill="${e.plain || e.c}"/>${art}${tint}<path d="${d.replace('Z', '')}" fill="none" stroke="#FFF7F0" stroke-width="2.5" stroke-linejoin="round"/></g></svg>`;
}
flapSvg.uid = 0;

/* Build the envelope scene under #stage for the chosen letter. */
export function buildScene(stage, k, e) {
  stage.textContent = '';
  const env = el('div', 'env');
  env.style.setProperty('--in', e.in);
  env.style.setProperty('--l', e.l);
  const lilies = [];
  const buds = [];

  if (k !== 'last' && k !== 'shy') {
    [
      [-5, 104, -11, 132, 8, 1],
      [66, 104, 9, 132, 10, -1],
      [34, 122, 0, 196, 25, 1],
    ].forEach(([, , tilt, size, , dir], i) => {
      const b = el('div', 'behind bud', '<img src="assets/bud.webp" alt="" draggable="false">');
      b.style.cssText = `left:${[14, 72, 42.5][i]}%;width:calc(var(--u) * ${[43, 43, 48][i]});transform:rotate(${tilt}deg) scaleX(${dir})`;
      env.append(b);
      buds.push([b, `rotate(${tilt}deg) scaleX(${dir})`]);

      const w = el('div', 'behind');
      w.style.cssText = `width:calc(var(--u) * ${size});left:calc(${[8, 92, 50][i]}% - var(--u) * ${size / 2});bottom:calc(100% + var(--u) * ${[-2, 0, 62][i]});transform:rotate(${[-24, 150, 0][i]}deg)`;
      const l = makeLilyEl();
      w.append(l);
      env.append(w);
      lilies.push(l);
    });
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
  const front = `<svg class="front" viewBox="0 0 303 212" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L151.5 116L303 0V209Q303 212 300 212H3Q0 212 0 209Z" fill="${e.c}"/><path d="M1 211L138 104M302 211L165 104" stroke="#560B28" stroke-opacity=".1" stroke-width="1.5"/><path d="M0 0L151.5 116L303 0" fill="none" stroke="#FFF7F0" stroke-width="2" stroke-opacity=".9"/></svg>`;
  env.append(back, letter);
  env.insertAdjacentHTML(
    'beforeend',
    front +
      `<svg class="cast" viewBox="0 0 303 125" preserveAspectRatio="none" aria-hidden="true"><path d="${FLAP[e.shape](125)}" transform="translate(0 5)" fill="#560B28"/></svg><div class="t">${e.title}</div>`,
  );
  const flap = el(
    'div',
    'flap',
    `<div class="outside">${flapSvg(e, 125)}${e.seal ? sealHtml(e.seal) : '<img class="shyl" src="assets/shy-lily.webp" alt="" draggable="false">'}</div><div class="inside">${flapSvg(e, 125, true)}</div>`,
  );
  env.append(flap);
  if (k === 'shy') env.insertAdjacentHTML('beforeend', bowHtml);
  const tap = el('button', 'tap');
  tap.type = 'button';
  tap.setAttribute('aria-label', 'Open the envelope: ' + e.title);
  env.append(tap);

  const hint = el('p', 'scene-hint', k === 'shy' ? 'Tap the ribbon to untie it' : 'Tap the seal to open');
  stage.append(env, hint);
  let title;
  if (k === 'last') {
    title = el('h1', 'scene-title', "There's one more");
    stage.append(title);
  }

  return { env, letter, flap, tap, hint, title, lilies, buds, back };
}

/* The little entrance once the scene screen is on top. */
export function introScene(built, r0) {
  const { env, hint, title, buds } = built;
  if (r0) {
    const r = env.getBoundingClientRect();
    move(env, [{ transform: `translateY(${r0.top - r.top}px) scale(.98)` }, { transform: 'none' }], [0.62, 0.82]);
  } else {
    move(env, [{ transform: 'translateY(120px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], [0.75, 0.78]);
  }
  if (title) move(title, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], SMOOTH, 250);
  buds.forEach(([b, t], i) =>
    move(b, [{ transform: `translateY(100%) ${t}` }, { transform: `translateY(0) ${t}` }], [0.95, 0.78], 180 + i * 90),
  );
  if (buds.peek) move(buds.peek, [{ transform: 'translateY(75%)' }, { transform: 'none' }], [0.9, 0.7], 500);
  move(hint, [{ opacity: 0 }, { opacity: 1 }], SMOOTH, 450);
}

/* Unseal the envelope, then hand the letter rectangle to the caller so the
   corresponding page can grow out of it. */
export async function unsealScene(k, built, gone, onReady) {
  const { env, flap, letter, hint, title, lilies, buds, back } = built;
  const u = env.offsetWidth / 303;

  [hint, title].forEach(n => n && move(n, [{ opacity: 1 }, { opacity: 0 }], SNAPPY));
  const cast = env.querySelector('.cast');

  if (k === 'shy') {
    // the ribbon loosens, then slides away
    const q = s => env.querySelector('.bowrow ' + s);
    const o = { transformBox: 'view-box', transformOrigin: '52px 29px' };
    env.querySelectorAll('.loop, .tail, .knot').forEach(n => Object.assign(n.style, o));
    move(q('.lp'), [{ transform: 'none' }, { transform: 'scale(.12, .5) rotate(-24deg)' }], [0.55, 0.95]);
    move(
      q('.rp'),
      [{ transform: 'none' }, { transform: 'scale(.12, .5) rotate(24deg)' }],
      [0.55, 0.95],
      60,
    );
    env.querySelectorAll('.tail').forEach((n, i) =>
      move(
        n,
        [{ transform: 'none' }, { transform: `translateY(9px) rotate(${i ? -16 : 16}deg) scaleY(1.25)` }],
        [0.6, 0.8],
        60,
      ),
    );
    await wait(430);
    if (gone()) return;
    move(q('svg'), [{ transform: 'none', opacity: 1 }, { transform: `translateY(${120 * u}px) rotate(14deg)`, opacity: 0 }], [0.8, 1]);
    move(q('i'), [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-115%)', opacity: 0 }], [0.7, 1], 60);
    move(
      q('i:nth-child(2)'),
      [{ transform: 'none', opacity: 1 }, { transform: 'translateX(115%)', opacity: 0 }],
      [0.7, 1],
      60,
    );
    await wait(260);
  } else {
    // press the seal, feel it give
    const seal = flap.querySelector('.seal');
    move(seal, [{ transform: 'scale(1)' }, { transform: 'scale(.86)' }], [0.22, 0.9]);
    await wait(150);
    if (gone()) return;
    move(seal, [{ transform: 'scale(.86)' }, { transform: 'scale(1)' }], [0.4, 0.5]);
    if (navigator.vibrate) navigator.vibrate(12);
    await wait(130);
  }
  if (gone()) return;

  // paper lifts a little first, then swings right over the top
  const turn = d => `perspective(${1100 * u}px) rotateX(${d}deg)`;
  move(flap, [{ transform: turn(0) }, { transform: turn(16) }], [0.3, 1]);
  move(
    cast,
    [{ opacity: 0.3, transform: 'none' }, { opacity: 0.16, transform: 'scaleY(1.12)' }],
    [0.3, 1],
  );
  await wait(190);
  if (gone()) return;
  move(cast, [{ opacity: 0.16 }, { opacity: 0 }], [0.45, 1]);
  move(
    flap,
    [
      { transform: turn(16), zIndex: 5 },
      { zIndex: 5, offset: 0.449 },
      { zIndex: 1, offset: 0.45 },
      { transform: turn(180), zIndex: 1 },
    ],
    [1.0, 0.86],
  );
  if (buds.peek) {
    move(buds.peek, [{ transform: 'none' }, { transform: `translateY(${-96 * u}px) rotate(-5deg)` }], [0.9, 0.68], 260);
  }
  await wait(420);
  if (gone()) return;

  // the buds open into lilies behind it
  buds.forEach(([b, t], i) =>
    move(
      b,
      [
        { transform: t, opacity: 1 },
        { transform: `translateY(${-16 * u}px) ${t} scale(1.1)`, opacity: 0 },
      ],
      [0.6, 1],
      60 + i * 90,
    ),
  );
  const flowers = lilies.length
    ? Promise.all([bloomLily(lilies[2], 60, 0.85), bloomLily(lilies[0], 260, 0.8), bloomLily(lilies[1], 380, 0.8)])
    : null;
  await wait(200);
  if (gone()) return;

  // the letter slides up out of the pocket
  const up = -92 * u;
  move(letter, [{ transform: 'none' }, { transform: `translateY(${up}px)` }], [0.95, 0.84]);
  await wait(flowers ? 1500 : 850);
  if (gone()) return;

  // and becomes the page, while the envelope drops away
  const r = letter.getBoundingClientRect();
  onReady(r);
  move(letter, [{ opacity: 1 }, { opacity: 0 }], [0.25, 1], 40);
  move(env, [{ transform: 'none' }, { transform: `translateY(${innerHeight * 0.8}px) scale(.94)` }], [0.85, 1]);
}
