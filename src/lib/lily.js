import { move, settle } from './waapi.js';

export const LW = 618;
export const LH = 633;
export const CX = 318;
export const CY = 322;

/* name, box [x0,y0,x1,y1], direction the petal points (degrees), order it opens */
export const PETALS = [
  ['tr', [289, 2, 470, 329], -68, 3],
  ['l', [1, 242, 325, 395], 182, 4],
  ['br', [297, 316, 472, 632], 66, 5],
  ['tl', [89, 62, 327, 331], -126, 0],
  ['r', [310, 217, 617, 434], 2, 1],
  ['bl', [102, 314, 327, 621], 118, 2],
  ['stamen', [129, 254, 339, 379], 180, 6],
];

export const petalPose = (axis, tip, size) => `perspective(900px) rotate3d(${axis}, ${tip}deg) scale(${size})`;

export function petalAxis(deg) {
  const a = (deg * Math.PI) / 180;
  return `${Math.sin(a).toFixed(3)}, ${(-Math.cos(a)).toFixed(3)}, 0`;
}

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
    const [name, , deg, order] = p;
    const i = doc.createElement('img');
    i.src = `assets/petal-${name}.webp`;
    i.alt = '';
    i.draggable = false;
    i.dataset.name = name;
    i.dataset.order = order;
    i.dataset.axis = petalAxis(deg);
    Object.assign(i.style, petalStyle(p));
    turn.append(i);
  });
  closeLily(lily);
  return lily;
}

export function closeLily(root) {
  if (!root) return;
  const turn = root.querySelector('.turn');
  if (!turn) return;
  turn.style.transform = 'rotate(-48deg) scale(.34)';
  turn.style.opacity = 0;
  [...turn.children].forEach(el => {
    el.style.transform =
      el.dataset.name === 'stamen' ? 'scale(.1)' : petalPose(el.dataset.axis, 86, 0.62);
  });
}

/* Open petal by petal; final state is committed to inline styles so the lily
   stays open without leaving animations filling forever. */
export function bloomLily(root, delay = 0, pace = 1) {
  const turn = root?.querySelector('.turn');
  if (!turn) return Promise.resolve();
  const all = [];
  all.push(settle(move(turn, [{ opacity: 0 }, { opacity: 1 }], [0.35, 1], delay)));
  all.push(
    settle(
      move(turn, [{ transform: 'rotate(-48deg) scale(.34)' }, { transform: 'none' }], [1.7 * pace, 0.95], delay),
    ),
  );
  [...turn.children].forEach(el => {
    const order = +el.dataset.order || 0;
    const d = delay + (120 + order * 95) * pace;
    if (el.dataset.name === 'stamen') {
      all.push(settle(move(el, [{ transform: 'scale(.1)' }, { transform: 'none' }], [1.0 * pace, 0.72], d)));
    } else {
      const axis = el.dataset.axis;
      all.push(
        settle(
          move(
            el,
            [{ transform: petalPose(axis, 86, 0.62) }, { transform: petalPose(axis, 0, 1) }],
            [1.5 * pace, 0.74],
            d,
          ),
        ),
      );
    }
  });
  return Promise.all(all);
}
