import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import BlurText from '../components/BlurText.jsx';
import Lily from '../components/Lily.jsx';
import StarButton from '../components/StarButton.jsx';
import TextType from '../components/TextType.jsx';
import { useSite } from '../site.js';
import {
  move,
  settle,
  free,
  spring,
  wait,
  SMOOTH,
  SNAPPY,
  calm,
} from '../lib/waapi.js';

const L = window.LETTERS;
const STACK = ['#F7B5CD', '#F0A3C0', '#DD82A8'];

/* ---------- Why I love you ---------- */
export function Why() {
  const site = useSite();
  return (
    <section
      className="screen scroll"
      id="why"
      aria-label="Why I love you"
      hidden
      onScroll={e => site.scrollRead('why', e.currentTarget)}
    >
      <div className="bg" />
      <div className="scroll-in">
        <article className="paper">
          <img className="corner top" src="assets/corner-top.webp" alt="" draggable={false} />
          <div id="whyText">
            <p className="greet">{L.why.greeting}</p>
            {(L.why.paragraphs || []).map((x, i) => (
              <p key={i}>{x}</p>
            ))}
            <p className="sign">
              {L.why.closing}
              <br />
              {L.yourName}
            </p>
          </div>
          <img className="corner bottom" src="assets/corner-bottom.webp" alt="" draggable={false} />
        </article>
        <button className="btn done" onClick={site.done}>
          Back to all envelopes
        </button>
      </div>
    </section>
  );
}

/* ---------- What drew me to you ---------- */
export function Drew() {
  const site = useSite();
  return (
    <section className="screen" id="drew" aria-label="What drew me to you" hidden>
      <div className="bg" />
      {site.visit.drew > 0 && <DrewGame key={site.visit.drew} />}
    </section>
  );
}

function DrewGame() {
  const site = useSite();
  const cards = L.drew || [];
  const [, force] = useReducer(x => x + 1, 0);
  const stateRef = useRef({
    at: 0,
    angle: 0,
    flipped: false,
    busy: false,
    seen: cards.map(() => false),
  });
  const cardsRef = useRef([]);
  const spinsRef = useRef([]);
  const spinAnim = useRef(null);
  const nextRef = useRef(null);
  const hintRef = useRef(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const phoneWidth = () => document.getElementById('phone')?.offsetWidth || 375;
  const unit = () => phoneWidth() / 375;
  const place = d => {
    const u = unit();
    d = Math.min(d, 2);
    return `translate(${d * 10 * u}px, ${d * 12 * u}px)`;
  };

  const st = stateRef.current;
  const end = st.at === cards.length - 1;
  const showNext = st.flipped || !!st.seen[st.at];

  const flip = i => {
    const s = stateRef.current;
    if (s.busy || i !== s.at) return;
    const c = cardsRef.current[i];
    const spin = spinsRef.current[i];
    if (!c || !spin) return;

    const from = s.angle;
    s.angle += 180;
    s.flipped = !s.flipped;
    const first = !s.seen[i];
    s.seen[i] = true;
    if (s.at === cards.length - 1) site.mark('drew');

    const deg = d => `perspective(1300px) rotateY(${d}deg)`;
    // Reading the live angle keeps the turn smooth even if she taps again halfway.
    let start = from;
    const prev = spinAnim.current;
    if (prev) {
      try {
        const t = prev.anim.effect.getComputedTiming().progress;
        if (t != null) start = prev.start + (prev.target - prev.start) * t;
      } catch {
        /* animation gone */
      }
    }
    spin.getAnimations().forEach(a => {
      if (a.id === 'mv') {
        try {
          a.cancel();
        } catch {
          /* noop */
        }
      }
    });
    const target = s.angle;
    const anim = move(
      spin,
      [{ transform: deg(start) }, { transform: deg(target) }],
      [0.78, 0.78],
    );
    spinAnim.current = { anim, start, target };
    spin.style.transform = deg(target);

    // Pulse, shadow lift and glint all share the spring's own duration.
    const dur = calm ? 1 : spring(0.78, 0.78).duration;
    c.getAnimations()
      .filter(a => a.id !== 'mv')
      .forEach(a => {
        try {
          a.cancel();
        } catch {
          /* noop */
        }
      });
    c.animate(
      [
        { scale: '1' },
        { scale: '1.07', offset: 0.35, easing: 'ease-in-out' },
        { scale: '1' },
      ],
      { duration: dur, easing: 'ease-out' },
    );
    c.querySelectorAll('.face').forEach(f => {
      f.getAnimations().forEach(a => a.cancel());
      f.animate(
        [
          { boxShadow: '0 1px 10px rgba(86, 11, 40, .13)' },
          { boxShadow: '0 14px 28px rgba(86, 11, 40, .24)', offset: 0.35 },
          { boxShadow: '0 1px 10px rgba(86, 11, 40, .13)' },
        ],
        { duration: dur, easing: 'ease-out' },
      );
    });
    c.querySelectorAll('.glint').forEach(g => {
      g.getAnimations().forEach(a => a.cancel());
      g.animate(
        [
          { opacity: 0, transform: 'translateX(-90%)' },
          { opacity: 0.8, offset: 0.5 },
          { opacity: 0, transform: 'translateX(90%)' },
        ],
        { duration: dur, easing: 'ease-in-out' },
      );
    });
    if (s.flipped) {
      [...c.querySelectorAll('.f2 .bw')].forEach((w, idx) => {
        w.getAnimations().forEach(a => {
          try {
            a.cancel();
          } catch {
            /* noop */
          }
        });
        free(
          move(
            w,
            [
              { opacity: 0, transform: 'translateY(8px)' },
              { opacity: 1, transform: 'none' },
            ],
            SMOOTH,
            Math.round(dur * 0.45) + idx * 28,
          ),
        );
      });
    }

    flushSync(force);
    free(
      move(
        hintRef.current,
        [{ opacity: 0 }, { opacity: 1 }],
        SNAPPY,
      ),
    );
    if (first) {
      free(
        move(
          nextRef.current,
          [
            { opacity: 0, transform: 'translateY(18px)' },
            { opacity: 1, transform: 'none' },
          ],
          SMOOTH,
          350,
        ),
      );
    }
  };

  const nextCard = async () => {
    const s = stateRef.current;
    if (s.busy) return;
    if (s.at === cards.length - 1) return site.leave();
    s.busy = true;
    const c = cardsRef.current[s.at];
    const w = phoneWidth();
    move(
      c,
      [
        { transform: place(0), opacity: 1 },
        { transform: `translate(${-w * 1.15}px, ${w * 0.05}px) rotate(-17deg)`, opacity: 1 },
      ],
      [0.75, 1],
    ).finished.then(
      () => {
        c.style.display = 'none';
      },
      () => {
        c.style.display = 'none';
      },
    );
    s.at++;
    s.flipped = false;
    s.angle = 0;
    spinAnim.current = null;
    cardsRef.current.slice(s.at, s.at + 3).forEach((n, d) => {
      if (!n) return;
      settle(
        move(
          n,
          [
            { transform: place(d + 1), opacity: d === 2 ? 0 : 1 },
            { transform: place(d), opacity: 1 },
          ],
          [0.6, 0.74],
          70 + d * 45,
        ),
      );
      const f = n.querySelector('.f1');
      f.style.transition = 'background-color .5s';
      f.style.setProperty('--c', STACK[d]);
    });
    flushSync(force);
    free(move(hintRef.current, [{ opacity: 0 }, { opacity: 1 }], SNAPPY));
    await wait(320);
    s.busy = false;
    if (alive.current) force();
  };

  return (
    <>
      <h2>What drew me to you</h2>
      <div className="deck" id="deck">
        {cards.map((c, i) => (
          <button
            key={i}
            className="card"
            ref={el => {
              cardsRef.current[i] = el;
            }}
            style={{
              zIndex: 50 - i,
              transform: place(i),
              opacity: i > 2 ? 0 : 1,
            }}
            inert={i !== st.at}
            onClick={() => flip(i)}
            aria-label={c.front}
          >
            <span
              className="spin"
              ref={el => {
                spinsRef.current[i] = el;
              }}
            >
              <span className="face f1" style={{ '--c': STACK[Math.min(i, 2)] }}>
                <img src="assets/bunny.webp" alt="" draggable={false} />
                <span>{c.front}</span>
                <span className="glint" />
              </span>
              <span className="face f2">
                <span className="back-wrap">
                  {c.back.split(' ').map((word, k, arr) => (
                    <Fragment key={k}>
                      <span className="bw">{word}</span>
                      {k < arr.length - 1 ? ' ' : ''}
                    </Fragment>
                  ))}
                </span>
                <span className="glint" />
              </span>
            </span>
          </button>
        ))}
      </div>
      <p className="hint" id="cardHint" ref={hintRef} aria-live="polite" style={{ minHeight: '1.3em' }}>
        {st.flipped ? '' : 'Tap the card to flip it'}
      </p>
      <p className="count" id="cardCount">
        Card {st.at + 1} of {cards.length}
      </p>
      <button
        className="btn rose"
        id="nextCard"
        ref={nextRef}
        onClick={nextCard}
        style={{ visibility: showNext ? 'visible' : 'hidden' }}
      >
        {end ? 'Back to all envelopes' : 'Next card'}
      </button>
    </>
  );
}

/* ---------- How you make me feel ---------- */
export function Feel() {
  const site = useSite();
  return (
    <section className="screen" id="feel" aria-label="How you make me feel" hidden>
      <div className="bg" />
      {site.visit.feel > 0 && <FeelGame key={site.visit.feel} />}
    </section>
  );
}

function FeelGame() {
  const site = useSite();
  const lines = L.feel || [];
  const [line, setLine] = useState(0);
  const [revealLine, setRevealLine] = useState(-1);
  const end = line >= lines.length - 1;
  const turning = useRef(false);
  const lineRef = useRef(null);
  const doneRef = useRef(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // The first line waits while the screen settles, then words blur in.
  useEffect(() => {
    if (revealLine !== -1) return undefined;
    const t = setTimeout(
      () => {
        if (alive.current) setRevealLine(0);
      },
      calm ? 60 : 450,
    );
    return () => clearTimeout(t);
  }, [revealLine]);

  // Petals drift down the sides.
  const petals = useRef(
    Array.from({ length: 11 }, (_, i) => {
      const d = 9 + Math.random() * 8;
      return {
        key: i,
        style: {
          '--x': `${(i * 37 + Math.random() * 14) % 92}%`,
          '--w': `${34 + Math.random() * 42}px`,
          '--d': `${d}s`,
          '--o': `${-Math.random() * d}s`,
          '--s': Math.random() * 90 - 45,
          '--r': `${Math.random() * 360}deg`,
          '--rest': `${(i * 29) % 90}%`,
        },
      };
    }),
  ).current;

  // Reaching the last line marks the letter as read.
  useLayoutEffect(() => {
    if (!lines.length || line !== lines.length - 1) return;
    site.mark('feel');
    if (doneRef.current) {
      free(
        move(
          doneRef.current,
          [
            { opacity: 0, transform: 'translateY(20px)' },
            { opacity: 1, transform: 'none' },
          ],
          SMOOTH,
          700,
        ),
      );
    }
  }, [line, lines.length, site]);

  const advance = async () => {
    if (turning.current || line >= lines.length - 1) return;
    turning.current = true;
    const me = site.getRun();
    const words = lineRef.current
      ? [...lineRef.current.querySelectorAll('.blur-text > span.inline-flex > span')]
      : [];
    words.forEach((s, i) => {
      move(
        s,
        [
          { opacity: 1, transform: 'none', filter: 'blur(0px)' },
          { opacity: 0, transform: 'translateY(-20px)', filter: 'blur(8px)' },
        ],
        [0.38, 1],
        i * 22,
      );
    });
    await wait(330);
    turning.current = false;
    if (!alive.current || me !== site.getRun()) return;
    const n = line + 1;
    setLine(n);
    setRevealLine(n);
  };

  return (
    <>
      <div className="petals" id="petals" aria-hidden="true">
        {petals.map(p => (
          <i key={p.key} style={p.style}>
            <img src="assets/petal.webp" alt="" draggable={false} />
          </i>
        ))}
      </div>
      <h2>How you make me feel</h2>
      <button
        className="feel-tap"
        id="feelTap"
        onClick={advance}
        aria-label="Next line"
      >
        <span className="feel-line" id="feelLine" ref={lineRef} aria-live="polite">
          {revealLine === line && lines[line] != null && (
            <BlurText
              key={line}
              text={lines[line]}
              animateBy="words"
              delay={65}
              stepDuration={0.5}
              blur={9}
              distance={22}
              effect="blur"
              direction="top"
              trigger="view"
              className="justify-center"
            />
          )}
        </span>
      </button>
      <p className="count" id="feelCount">
        {line + 1} of {lines.length}
      </p>
      <p className="hint" id="feelHint" hidden={lines.length < 2 || end}>
        Tap for the next line
      </p>
      {end && (
        <button className="btn rose done" id="feelDone" ref={doneRef} onClick={site.done}>
          Back to all envelopes
        </button>
      )}
    </>
  );
}

/* ---------- The parts you're shy about ---------- */
export function Shy() {
  const site = useSite();
  return (
    <section
      className="screen scroll"
      id="shy"
      aria-label="The parts you're shy about"
      hidden
      onScroll={e => site.scrollRead('shy', e.currentTarget)}
    >
      <div className="bg" />
      <div className="scroll-in">
        <h2>The parts you're shy about</h2>
        <article className="paper" id="shyText">
          {(L.shy || []).map((x, i) => (
            <div className="pair" key={i}>
              <h3>You worry about...</h3>
              <p>{x.worry}</p>
              <h3>Here's what I see...</h3>
              <p>{x.see}</p>
            </div>
          ))}
        </article>
        <button className="btn rose done" onClick={site.done}>
          Back to all envelopes
        </button>
      </div>
    </section>
  );
}

/* ---------- One last note ---------- */
function LastNote({ site }) {
  const [typed, setTyped] = useState(false);
  const restRef = useRef(null);

  // Typing finished: the sign-off and buttons rise in, in order.
  useLayoutEffect(() => {
    if (!typed || !restRef.current) return;
    [...restRef.current.children].forEach((n, i) => {
      free(
        move(
          n,
          [
            { opacity: 0, transform: 'translateY(20px)' },
            { opacity: 1, transform: 'none' },
          ],
          [0.8, 1],
          i * 110,
        ),
      );
    });
  }, [typed]);

  return (
    <>
      <div className="last-msg-box">
        <p className="last-msg last-msg-ghost" aria-hidden="true">
          {L.last.message}
        </p>
        <TextType
          as="p"
          text={L.last.message}
          className="last-msg last-msg-type"
          variableSpeed={{ min: 22, max: 42 }}
          initialDelay={900}
          loop={false}
          showCursor
          hideCursorOnComplete
          cursorCharacter="|"
          cursorClassName="last-caret"
          onComplete={() => setTyped(true)}
        />
      </div>
      <div
        className={`last-rest${typed ? ' is-in' : ''}`}
        ref={restRef}
        aria-hidden={typed ? undefined : true}
        inert={!typed}
      >
        <p className="last-sign" id="lastSign">
          {L.last.closing}
          <br />
          {L.yourName}
        </p>
        {site.boothReady && (
          <StarButton
            className="btn"
            wrapClassName="open-booth"
            onClick={ev => site.openBooth(ev.currentTarget)}
          >
            Open the photobooth
          </StarButton>
        )}
        <button className="btn line done" onClick={site.done}>
          Back to all envelopes
        </button>
      </div>
    </>
  );
}

export function Last() {
  const site = useSite();
  return (
    <section className="screen scroll" id="last" aria-label="One last note" hidden>
      <div className="bg" />
      <div className="last-in">
        <div id="lastLily" key={site.visit.last}>
          <Lily />
        </div>
        {site.visit.last > 0 && <LastNote key={site.visit.last} site={site} />}
      </div>
    </section>
  );
}
