import { useLayoutEffect, useRef } from 'react';
import Lily from '../components/Lily.jsx';
import SplitText from '../components/SplitText.jsx';
import StarButton from '../components/StarButton.jsx';
import { useSite } from '../site.js';
import { move, free, SMOOTH } from '../lib/waapi.js';
import { bloomLily } from '../lib/lily.js';

export default function Start() {
  const site = useSite();
  const sectionRef = useRef(null);
  const photoRef = useRef(null);
  const imgRef = useRef(null);
  const lilyRef = useRef(null);
  const noRef = useRef(null);
  const noAt = useRef({ x: 0, y: 0, tilt: 0 });

  useLayoutEffect(() => {
    const section = sectionRef.current;
    // The heading is revealed by SplitText; the two answers rise right away.
    [...section.querySelectorAll('.ask > .star-wrap, .ask > .no')].forEach((n, i) => {
      free(
        move(
          n,
          [
            { opacity: 0, transform: 'translateY(26px)' },
            { opacity: 1, transform: 'none' },
          ],
          SMOOTH,
          420 + i * 110,
        ),
      );
    });

    let alive = true;
    let timer = 0;
    const photo = imgRef.current;
    const ready = Promise.race([
      Promise.all([
        photo && photo.decode ? photo.decode().catch(() => {}) : 0,
        ...[...section.querySelectorAll('#startLily img')].map(i =>
          i.decode ? i.decode().catch(() => {}) : 0,
        ),
      ]),
      new Promise(resolve => {
        timer = setTimeout(resolve, 2500);
      }),
    ]);
    ready.then(() => {
      if (!alive || !photo) return;
      free(
        move(
          photo,
          [{ transform: 'scale(1.09)' }, { transform: 'none' }],
          [2.2, 1],
        ),
      );
      bloomLily(lilyRef.current?.root?.() || section.querySelector('#startLily .lily'), 250, 1.1).then(() => {
        const root = lilyRef.current?.root?.();
        if (alive && root) root.classList.add('sway');
      });
    });

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);

  const handleNo = () => {
    const no = noRef.current;
    const ask = sectionRef.current.querySelector('.ask').getBoundingClientRect();
    const yes = document.getElementById('yes').getBoundingClientRect();
    const w = no.offsetWidth;
    const h = no.offsetHeight;
    const homeX = (ask.width - w) / 2;
    const homeY = no.offsetTop;
    const top = yes.bottom - ask.top + 14;
    const bottom = Math.max(top, ask.height - h - 14);
    const prev = noAt.current;

    // Cancel any move still in flight so the button never holds two offsets.
    no.getAnimations().forEach(a => {
      try {
        a.cancel();
      } catch {
        /* noop */
      }
    });

    let best = null;
    for (let i = 0; i < 40; i++) {
      const p = {
        x: 14 + Math.random() * (ask.width - w - 28) - homeX,
        y: top + Math.random() * (bottom - top) - homeY,
      };
      const far = Math.hypot(p.x - prev.x, p.y - prev.y);
      if (!best || far > best.far) best = { ...p, far };
      if (far > ask.width * 0.42) {
        best = { ...p, far };
        break;
      }
    }
    const tilt = Math.max(-16, Math.min(16, (best.x - prev.x) / 28));
    move(
      no,
      [
        { transform: `translate(${prev.x}px, ${prev.y}px) rotate(${prev.tilt}deg)` },
        { transform: `translate(${best.x}px, ${best.y}px) rotate(${tilt}deg)` },
      ],
      [0.55, 0.66],
    );
    noAt.current = { x: best.x, y: best.y, tilt };
    if (navigator.vibrate) navigator.vibrate(8);
  };

  return (
    <section className="screen" id="start" aria-label="Start" ref={sectionRef}>
      <div className="bg" />
      <div className="photo-shadow" />
      <div className="photo" ref={photoRef}>
        <img
          className="photo-img"
          ref={imgRef}
          src="assets/start-photo.webp"
          alt=""
          draggable={false}
        />
        <div className="photo-lily" id="startLily">
          <Lily ref={lilyRef} />
        </div>
      </div>
      <svg className="photo-edge" viewBox="0 0 375 476" aria-hidden="true">
        <path
          d="M375 392C300 424 236 474 187.500 474S75 424 0 392"
          fill="none"
          stroke="#FFF7F0"
          strokeWidth="4"
        />
      </svg>
      <div className="ask">
        <SplitText
          tag="h1"
          text="Are u happy with me?"
          className="block w-full"
          textAlign="center"
          splitType="chars"
          delay={24}
          duration={0.9}
          ease="power3.out"
          from={{ opacity: 0, y: 24 }}
          to={{ opacity: 1, y: 0 }}
          effect="rise"
          trigger="load"
          staggerFrom="start"
        />
        <StarButton className="btn" id="yes" onClick={() => site.yes()}>
          Yes
        </StarButton>
        <button className="no" id="no" ref={noRef} onClick={handleNo}>
          No
        </button>
      </div>
    </section>
  );
}
