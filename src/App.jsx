import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { SiteContext } from './site.js';
import Start from './screens/Start.jsx';
import Story from './screens/Story.jsx';
import EnvelopeList from './screens/EnvelopeList.jsx';
import { Why, Drew, Feel, Shy, Last } from './screens/Letters.jsx';
import Booth from './screens/Booth.jsx';
import { ENV, LETTER_KEYS } from './lib/envelopes.js';
import { move, free, cleanScreen, SMOOTH } from './lib/waapi.js';
import { bloomLily } from './lib/lily.js';
import { grow } from './lib/grow.js';
import { buildScene, introScene, unsealScene, warmEnvelopes } from './lib/scene.js';

const SCREENS = ['start', 'list', 'scene', 'why', 'drew', 'feel', 'shy', 'last', 'booth', 'cam', 'strip', 'save', 'camoff', 'story'];
const slides = window.LETTERS?.story || [];

function loadRead() {
  try {
    return JSON.parse(localStorage.getItem('read') || '{}') || {};
  } catch {
    return {};
  }
}

export default function App() {
  const [read, setRead] = useState(loadRead);
  const readRef = useRef(read);
  readRef.current = read;

  const [visit, setVisit] = useState({ why: 0, drew: 0, feel: 0, shy: 0, last: 0 });
  const [listCue, setListCue] = useState({ id: 0, retire: null, autoLast: false, enter: false });

  const nowRef = useRef('start');
  const finishedRef = useRef(null); // the letter just finished, waiting to be carried away
  const runRef = useRef(0);
  const storyRef = useRef(null);
  const boothRef = useRef(null);
  const closeRef = useRef(null);
  const stageRef = useRef(null);

  const leaveRef = useRef(null);
  const homeRef = useRef(null);

  // A reload on a deep history entry shouldn't leave a fake entry to go back to.
  const firstRef = useRef(false);
  if (!firstRef.current) {
    firstRef.current = true;
    try {
      if (history.state && history.state.deep) history.replaceState(null, '');
    } catch {
      /* noop */
    }
  }

  const storyDoneNow = () => !!readRef.current.story || slides.length === 0;
  const lettersReadNow = () => LETTER_KEYS.every(k => readRef.current[k]);
  const boothReadyNow = () => storyDoneNow() && lettersReadNow() && !!readRef.current.last;

  function mark(k) {
    if (!k || readRef.current[k]) return;
    const next = { ...readRef.current, [k]: 1 };
    readRef.current = next;
    try {
      localStorage.setItem('read', JSON.stringify(next));
    } catch {
      /* private mode */
    }
    if (ENV[k]) finishedRef.current = k;
    setRead(next);
  }

  /* ---------- Navigator ---------- */
  function show(name, { from = 1.06, keep = false } = {}) {
    const prevName = nowRef.current;
    if (prevName === name) return undefined;
    const prev = document.getElementById(prevName);
    const next = document.getElementById(name);
    if (!prev || !next) return undefined;

    SCREENS.forEach(s => {
      if (s === prevName || s === name) return;
      const n = document.getElementById(s);
      if (!n) return;
      n.hidden = true;
      cleanScreen(n);
    });
    cleanScreen(next);
    cleanScreen(prev);

    next.hidden = false;
    next.scrollTop = 0;
    next.inert = false;
    prev.inert = true;
    next.style.zIndex = 2;
    prev.style.zIndex = 1;
    nowRef.current = name;
    if (closeRef.current) closeRef.current.hidden = name === 'start' || name === 'list';

    // Coming back to the start screen: if the lily was frozen mid-bloom, finish it.
    if (name === 'start') {
      const lily = document.querySelector('#startLily .lily');
      if (lily && !lily.classList.contains('sway')) {
        bloomLily(lily, 120, 1.1).then(() => {
          if (lily.isConnected) lily.classList.add('sway');
        });
      }
    }

    // With keep, the caller decides when the old screen may disappear (the
    // letter page needs it as the backdrop while it grows out of the envelope).
    const done = () => {
      if (nowRef.current === name) {
        prev.hidden = true;
        prev.inert = false;
        cleanScreen(prev);
      }
    };
    if (keep) return done;

    free(
      move(
        prev,
        [
          { transform: 'none', opacity: 1 },
          { transform: `scale(${from > 1 ? 0.93 : 1.06})`, opacity: 0 },
        ],
        SMOOTH,
      ),
    ).then(done);
    free(move(next, [{ transform: `scale(${from})`, opacity: 0 }, { transform: 'none', opacity: 1 }], SMOOTH));
    return done;
  }

  function enterLetter(k, r) {
    flushSync(() => setVisit(v => ({ ...v, [k]: v[k] + 1 })));
    const done = show(k, { keep: true });
    grow(k, r).then(() => {
      if (nowRef.current === k && done) done();
    });
  }

  function openScene(k, source) {
    if (nowRef.current === 'scene') return;
    const e = ENV[k];
    if (!e) return;
    const me = ++runRef.current;
    const built = buildScene(stageRef.current, k, e);
    const r0 = source && typeof source.getBoundingClientRect === 'function' ? source.getBoundingClientRect() : null;
    show('scene', { from: 1 });
    if (!(history.state && history.state.deep)) history.pushState({ deep: 1 }, '');
    const close = closeRef.current;
    if (close) {
      try {
        close.focus({ preventScroll: true });
        close.blur();
      } catch {
        /* noop */
      }
    }
    introScene(built, r0);
    built.tap.addEventListener(
      'click',
      () => {
        built.tap.remove();
        unsealScene(k, built, () => me !== runRef.current, r => {
          if (me !== runRef.current) return;
          if (k === 'last') mark('last');
          enterLetter(k, r);
        }).catch(() => {});
      },
      { once: true },
    );
  }

  function openStory() {
    return storyRef.current?.open?.() || false;
  }

  function openBooth(button) {
    boothRef.current?.open?.(button);
  }

  function listIn({ retire = null, autoLast = false, enter = false } = {}) {
    flushSync(() => setListCue(c => ({ id: c.id + 1, retire, autoLast, enter })));
  }

  /* Yes on the start screen: the story comes first, unless it's already done. */
  function yes() {
    if (nowRef.current !== 'start') return;
    if (!storyDoneNow() && openStory()) return;
    show('list');
    listIn({ enter: true });
  }

  function leave() {
    if (boothRef.current?.onLeave?.()) return;
    const now = nowRef.current;
    if (now === 'why' || now === 'shy') {
      const s = document.getElementById(now);
      if (s && s.scrollTop + s.clientHeight > s.scrollHeight - 90) mark(now);
    }
    if (history.state && history.state.deep) history.back();
    else home();
  }

  function done() {
    const now = nowRef.current;
    if (ENV[now]) mark(now);
    leave();
  }

  function scrollRead(k, node) {
    if (nowRef.current !== k || !node) return;
    if (node.scrollTop + node.clientHeight > node.scrollHeight - 90) mark(k);
  }

  /* Back button / popstate: figure out where she should land. */
  function home() {
    boothRef.current?.onHome?.();
    const now = nowRef.current;
    if (now === 'start' || now === 'list') return;
    runRef.current++;
    const fin = finishedRef.current && ENV[finishedRef.current] ? finishedRef.current : null;
    finishedRef.current = null;
    const story = now === 'story';
    if (story && !storyDoneNow()) {
      show('start', { from: 0.94 });
      return;
    }
    show('list', { from: 0.94 });
    if (story) {
      listIn({ enter: true });
      return;
    }
    if (fin) {
      const autoLast = fin !== 'last' && lettersReadNow() && !readRef.current.last;
      listIn({ retire: fin, autoLast });
      return;
    }
    listIn();
  }

  leaveRef.current = leave;
  homeRef.current = home;

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape' && closeRef.current && !closeRef.current.hidden) leaveRef.current?.();
    };
    const onPop = () => homeRef.current?.();
    window.addEventListener('keydown', onKey);
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  // Warm the artwork that arrives later in the flow.
  useLayoutEffect(() => {
    [
      'bud',
      'petal',
      'bunny',
      'corner-top',
      'corner-bottom',
      'doll',
    ].forEach(n => {
      const i = new Image();
      i.src = `assets/${n}.webp`;
    });
    warmEnvelopes();
  }, []);

  const lettersRead = LETTER_KEYS.every(k => read[k]);
  const storyDone = !!read.story || slides.length === 0;
  const site = {
    read,
    visit,
    storyDone,
    lettersRead,
    boothReady: storyDone && lettersRead && !!read.last,
    listCue,
    mark,
    yes,
    leave,
    done,
    show,
    openStory,
    openScene,
    openBooth,
    scrollRead,
    getRun: () => runRef.current,
    activeName: () => nowRef.current,
  };

  return (
    <SiteContext.Provider value={site}>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <clipPath id="startClip" clipPathUnits="objectBoundingBox">
          <path
            transform="scale(.0026666667 .0021008403)"
            d="M0 0H375V392C300 424 236 474 187.5 474S75 424 0 392Z"
          />
        </clipPath>
      </svg>
      <main className="phone" id="phone">
        <Start />
        <Story ref={storyRef} />
        <EnvelopeList />
        <section className="screen" id="scene" aria-label="Envelope" hidden>
          <div className="bg" />
          <div id="stage" ref={stageRef} />
        </section>
        <Why />
        <Drew />
        <Feel />
        <Shy />
        <Last />
        <Booth ref={boothRef} />
        <button
          className="close"
          id="close"
          ref={closeRef}
          aria-label="Back to all envelopes"
          hidden
          onClick={leave}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>
      </main>
    </SiteContext.Provider>
  );
}
