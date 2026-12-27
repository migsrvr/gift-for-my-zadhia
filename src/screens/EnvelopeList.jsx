import { useLayoutEffect, useRef } from 'react';
import { useSite } from '../site.js';
import { ENV, LETTER_KEYS } from '../lib/envelopes.js';
import SpotlightCard from '../components/SpotlightCard.jsx';
import GradientText from '../components/GradientText.jsx';
import StarButton from '../components/StarButton.jsx';
import { move, free } from '../lib/waapi.js';

const L = window.LETTERS;

export default function EnvelopeList() {
  const site = useSite();
  const boxRef = useRef(null);
  const { storyDone, boothReady, read } = site;
  const listToken = site.listToken;

  useLayoutEffect(() => {
    if (!listToken || !storyDone) return;
    const box = boxRef.current;
    if (!box) return;
    [...box.children].forEach((n, i) => {
      free(
        move(
          n,
          [
            { opacity: 0, transform: 'translateY(46px) scale(.96)' },
            { opacity: 1, transform: 'none' },
          ],
          [0.7, 0.8],
          90 + i * 70,
        ),
      );
    });
  }, [listToken, storyDone]);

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
        <div id="envs" ref={boxRef}>
          {storyDone &&
            LETTER_KEYS.map(k => {
              const e = ENV[k];
              return (
                <button
                  key={k}
                  className="mini"
                  data-k={k}
                  onClick={ev => site.openScene(k, ev.currentTarget)}
                >
                  <img className="mini-art" src={`assets/env/mini-${k}.webp`} alt="" draggable={false} />
                  <SpotlightCard
                    className="mini-glow"
                    theme="light"
                    spotlightColor="#FFF7F0"
                    intensity={0.4}
                    spotlightSize={190}
                    softness={0.85}
                    borderGlow={0}
                    flare={false}
                  />
                  <span className="t">{e.title}</span>
                </button>
              );
            })}
        </div>
        {storyDone && boothReady && (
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
        {storyDone && read.last && (
          <button className="link" id="again" onClick={() => site.openScene('last')}>
            Read the last note again
          </button>
        )}
      </div>
    </section>
  );
}
