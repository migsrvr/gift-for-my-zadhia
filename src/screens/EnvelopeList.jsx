import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useSite } from '../site.js';
import { ENV, LETTER_KEYS } from '../lib/envelopes.js';
import { makeShell } from '../lib/scene.js';
import { ghostOut, heroIn } from '../lib/stack.js';
import GradientText from '../components/GradientText.jsx';
import StarButton from '../components/StarButton.jsx';
import { move, free, calm } from '../lib/waapi.js';

const L = window.LETTERS;

/* One envelope in the stack. The top one is a real button; the ones tucked
   underneath are hidden from the keyboard and only wiggle when tapped. */
function StackEnv({ k, e, pos, top, openable, locked, onOpen, onNudge }) {
  const hostRef = useRef(null);
  const cb = useRef(null);
  cb.current = { openable, locked, onOpen, onNudge };

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    host.textContent = '';
    const shell = makeShell(k, e, {
      tap: true,
      tapLabel: openable ? `Open the envelope: ${e.title}` : '',
    });
    host.append(shell.env);
    if (!openable) shell.tap.tabIndex = -1;
    const onClick = () => {
      const c = cb.current;
      if (c.locked) return;
      if (c.openable) c.onOpen(k, shell.env);
      else c.onNudge(host);
    };
    const tap = shell.tap;
    tap.addEventListener('click', onClick);
    return () => tap.removeEventListener('click', onClick);
  }, [k, e, openable]);

  return (
    <div
      className={`layer${top ? ' is-top' : ''}${openable ? ' is-openable' : ''}${top && locked ? ' is-locked' : ''}`}
      data-k={k}
      style={{ '--p': pos, zIndex: 30 - pos }}
      aria-hidden={openable ? undefined : 'true'}
    >
      <div className="layer-in" ref={hostRef} />
    </div>
  );
}

export default function EnvelopeList() {
  const site = useSite();
  const stageRef = useRef(null);
  const stackRef = useRef(null);
  const tlRef = useRef(null);
  const cueRef = useRef(null);
  const [endedId, setEndedId] = useState(0);
  const { storyDone, boothReady, read, listCue: cue } = site;
  cueRef.current = cue;

  const openLayer = useCallback(
    (k, env) => {
      site.openScene(k, env);
    },
    [site],
  );

  const nudge = useCallback(host => {
    if (calm || !host) return;
    gsap.killTweensOf(host, 'rotation');
    gsap
      .timeline({ defaults: { overwrite: 'auto' } })
      .set(host, { transformOrigin: '50% 85%' })
      .to(host, { rotation: -1.5, duration: 0.1, ease: 'sine.out' })
      .to(host, { rotation: 1.25, duration: 0.12, ease: 'sine.inOut' })
      .to(host, { rotation: -0.7, duration: 0.1, ease: 'sine.inOut' })
      .to(host, { rotation: 0, duration: 0.14, ease: 'sine.inOut' });
  }, []);

  const allLetters = LETTER_KEYS.every(k => read[k]);
  const allRead = allLetters && !!read.last;
  // Once everything is read, bring the whole stack back so every envelope
  // (including the last note) can be opened again.
  const keys = storyDone
    ? allRead
      ? [...LETTER_KEYS, 'last']
      : [
          ...LETTER_KEYS.filter(k => !read[k]),
          ...(allLetters && !read.last && !cue.autoLast ? ['last'] : []),
        ]
    : [];

  // A just-finished envelope is shown open above the stack while it closes
  // and flies away; the next envelope waits underneath until it has gone.
  const flight = !!cue.retire && endedId !== cue.id;
  const holdFoot = flight && cue.retire === 'last';

  useLayoutEffect(() => {
    if (!cue.id) return undefined;
    const stage = stageRef.current;
    const stack = stackRef.current;
    if (!stage || !stack) return undefined;

    tlRef.current?.kill();
    tlRef.current = null;
    stage.querySelectorAll('.ghost, .hero, .hero-halo, .ghost-bit').forEach(n => n.remove());
    stack.querySelectorAll('.layer-in').forEach(n => {
      gsap.killTweensOf(n, 'rotation');
      gsap.killTweensOf(n, 'y');
      gsap.set(n, { clearProps: 'transform,opacity,scale,rotate,rotation,transformOrigin' });
    });
    gsap.set(stack, { clearProps: 'transform' });

    if (!storyDone) return undefined;

    if (cue.retire) {
      const k = cue.retire;
      const e = ENV[k];
      if (!e) return undefined;
      if (calm) {
        setEndedId(cue.id);
        if (cue.autoLast) {
          queueMicrotask(() => {
            if (site.activeName() === 'list' && cueRef.current.id === cue.id) site.openScene('last');
          });
        }
        return undefined;
      }
      tlRef.current = ghostOut(stage, k, e, {
        stack,
        onDone: () => {
          setEndedId(cue.id);
          if (cue.autoLast && site.activeName() === 'list' && cueRef.current.id === cue.id) {
            const res = heroIn(stage, {
              canOpen: () => site.activeName() === 'list' && cueRef.current.id === cue.id,
              onDone: env => {
                if (site.activeName() === 'list' && cueRef.current.id === cue.id) site.openScene('last', env);
              },
            });
            tlRef.current = res.tl;
          }
        },
      });
      return undefined;
    }

    if (cue.enter && stack.children.length) {
      tlRef.current = gsap.fromTo(
        stack.querySelectorAll('.layer-in'),
        { y: 46, opacity: 0, scale: 0.96, transformOrigin: '50% 0' },
        { y: 0, opacity: 1, scale: 1, duration: 0.75, ease: 'power3.out', stagger: 0.07 },
      );
    }
    return undefined;
  }, [cue, storyDone]);

  useLayoutEffect(() => () => tlRef.current?.kill(), []);

  // After the last envelope has flown off, the booth button and the
  // "read again" link rise in together.
  useLayoutEffect(() => {
    if (cue.retire !== 'last' || endedId !== cue.id) return;
    const foot = document.getElementById('listFoot');
    if (!foot) return;
    [...foot.querySelectorAll('.open-booth, #again')].forEach((n, i) => {
      free(
        move(
          n,
          [
            { opacity: 0, transform: 'translateY(20px)' },
            { opacity: 1, transform: 'none' },
          ],
          [0.75, 1],
          i * 110,
        ),
      );
    });
  }, [endedId, cue.id, cue.retire, boothReady, read.last]);

  return (
    <section className="screen scroll" id="list" aria-label="Choose an envelope" hidden>
      <div className="bg" />
      <div className="list-in">
        <h1 className="list-title">
          <GradientText
            colors={['#560B28', '#9E1B46', '#7A1437', '#B63A67', '#560B28']}
            animationSpeed={6}
            variant="linear"
            angle={90}
            scale={2.4}
            yoyo
            className="list-name"
          >
            For <span id="herName">{L.herName}</span>
          </GradientText>
        </h1>
        <div
          className={`stack-stage${allRead ? ' is-all' : ''}`}
          id="stack"
          ref={stageRef}
          role="group"
          aria-label="Envelopes"
        >
          <div className="stack" ref={stackRef}>
            {keys.map((k, i) => (
              <StackEnv
                key={k}
                k={k}
                e={ENV[k]}
                pos={i}
                top={i === 0}
                openable={allRead || i === 0}
                locked={flight}
                onOpen={openLayer}
                onNudge={nudge}
              />
            ))}
          </div>
        </div>
        <div className="list-foot" id="listFoot">
          {storyDone && boothReady && !holdFoot && (
            <StarButton
              className="btn"
              wrapClassName="open-booth"
              onClick={ev => site.openBooth(ev.currentTarget)}
            >
              Open the photobooth
            </StarButton>
          )}
          {storyDone && (L.story || []).length > 0 && (
            <button className="link" id="storyAgain" onClick={() => site.openStory()}>
              Watch our story again
            </button>
          )}
          {storyDone && read.last && !holdFoot && (
            <button className="link" id="again" onClick={() => site.openScene('last')}>
              Read the last note again
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
