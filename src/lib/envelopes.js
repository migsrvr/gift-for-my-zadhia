/* The envelopes. Their paper and linings are in public/assets/env
   (flap-, front- and lining-<name>.webp), with the seals and bows beside them.
   clasp: what holds it shut. show: what appears behind it as it opens. */
export const ENV = {
  why: {
    title: 'Why I love you',
    in: '#D9789F',
    l: '#FDEAF0',
    clasp: 'heart',
    show: 'lilies',
    peek: window.LETTERS?.why?.greeting || 'My love,',
  },
  drew: {
    title: 'What drew me to you',
    in: '#EFA6C0',
    l: '#F7B5CD',
    clasp: 'waxbow',
    show: 'butterflies',
  },
  feel: {
    title: 'How you make me feel',
    in: '#B95C85',
    l: '#DD82A8',
    clasp: 'lace',
    show: 'hearts',
  },
  shy: {
    title: "The parts you're shy about",
    in: '#E9A9C0',
    l: '#FDEAF0',
    clasp: 'satin',
  },
  last: {
    title: 'One last note',
    in: '#A94E78',
    l: '#F7B5CD',
    clasp: 'flower',
  },
};

export const LETTER_KEYS = ['why', 'drew', 'feel', 'shy'];

export const scallop = (() => {
  let d = '';
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160) * 2 * Math.PI;
    const r = 44.5 + 5 * Math.abs(Math.sin(a * 7));
    d += (i ? 'L' : 'M') + (50 + r * Math.cos(a)).toFixed(1) + ' ' + (50 + r * Math.sin(a)).toFixed(1);
  }
  return d + 'Z';
})();
