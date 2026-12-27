/* Envelope definitions and shared geometry. */
export const FLAP = {
  point: h => `M0 0L145 ${h - 4}Q151.500 ${h + 1} 158 ${h - 4}L303 0Z`,
  square: h => `M0 0L38 ${h - 6}Q42 ${h} 49 ${h}H254Q261 ${h} 265 ${h - 6}L303 0Z`,
  round: h => `M0 0C6 ${h * 0.62} 74 ${h} 151.500 ${h}S297 ${h * 0.62} 303 0Z`,
  straight: h => `M0 0V${h - 3}Q0 ${h} 3 ${h}H300Q303 ${h} 303 ${h - 3}V0Z`,
};

export const ENV = {
  why: {
    title: 'Why I love you',
    shape: 'point',
    art: 'main',
    c: '#F7B5CD',
    in: '#E58BAF',
    l: '#FDEAF0',
    seal: 'main',
    peek: window.LETTERS?.why?.greeting || 'My love,',
  },
  drew: {
    title: 'What drew me to you',
    shape: 'square',
    art: 'side',
    c: '#FBD5E1',
    in: '#EFA6C0',
    l: '#F7B5CD',
    seal: 'side',
  },
  feel: {
    title: 'How you make me feel',
    shape: 'round',
    art: 'garden',
    c: '#DD82A8',
    in: '#B95C85',
    l: '#DD82A8',
    seal: 'garden',
  },
  shy: {
    title: "The parts you're shy about",
    shape: 'straight',
    c: '#F8C0D4',
    in: '#E497B4',
    l: '#FDEAF0',
    plain: '#FBD5E1',
  },
  last: {
    title: 'One last note',
    shape: 'point',
    art: 'main',
    c: '#DD82A8',
    in: '#B95C85',
    l: '#F7B5CD',
    seal: 'main',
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
