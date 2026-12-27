import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import Lily from '../components/Lily.jsx';
import CountUp from '../components/CountUp.jsx';
import StarButton from '../components/StarButton.jsx';
import { useSite } from '../site.js';
import { move, free, drop, BOUNCY, calm } from '../lib/waapi.js';
import { scallop } from '../lib/envelopes.js';
import { daysSince, nice } from '../lib/dates.js';

const L = window.LETTERS;
const slides = L.story || [];
const COLORS = ['#F7B5CD', '#F0A3C0', '#FBD5E1', '#DD82A8', '#F8C0D4', '#F0A3C0', '#FBD5E1', '#DD82A8', '#F7B5CD'];
const SHAPES = ['#FBD5E1', '#F7BDD2', '#F7B5CD', '#E79ABB', '#FBDCE6', '#F7BDD2', '#F7B5CD', '#E79ABB', '#FBD5E1'];

function MeetCard({ photo, place, label, tone }) {
  const [keep, setKeep] = useState(!photo);
  const showPhoto = !keep && photo;
  return (
    <div className={`st-card ${tone}${showPhoto ? ' has-photo' : ' keepsake'}`}>
      <div className="st-window">
        {showPhoto ? (
          <img src={`photos/${photo}`} alt={place || label || ''} onError={() => setKeep(true)} />
        ) : (
          <>
            <svg className="meet-medallion" viewBox="0 0 100 100" aria-hidden="true">
              <path d={scallop} fill="#FFF7F0" />
            </svg>
            <Lily className="meet-lily" autoBloom bloomDelay={520} bloomPace={0.95} swayOnBloom />
          </>
        )}
      </div>
      <div className="meet-foot">
        {place ? <p className="meet-place">{place}</p> : <span className="meet-place" />}
        <span className="meet-stamp" aria-hidden="true">
          <img src="assets/env/stamp.webp" alt="" draggable={false} />
        </span>
      </div>
    </div>
  );
}

const Rise = ({ as: Tag = 'p', className = '', children }) => (
  <Tag className={`${className} rise`.trim()}>{children}</Tag>
);

function CountBody({ s, n }) {
  return (
    <>
      <Rise as="p" className="st-label">
        {s.label}
      </Rise>
      <Rise as="h2" className="st-big">
        {s.title}
      </Rise>
      <div className="st-count">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path d={scallop} fill="#FFF7F0" />
        </svg>
        <b>
          {n == null ? (
            '[?]'
          ) : calm ? (
            n.toLocaleString('en-US')
          ) : (
            <CountUp
              to={n}
              from={0}
              duration={1.5}
              delay={0.42}
              easing="easeOut"
              separator=","
              trigger="load"
            />
          )}
        </b>
        <span>{n === 1 ? 'day ago' : 'days ago'}</span>
      </div>
      <Rise as="p" className="st-date">
        {nice(s.date)}
      </Rise>
      {s.note ? (
        <Rise as="p" className="st-note">
          {s.note}
        </Rise>
      ) : null}
    </>
  );
}

function PageBody({ index }) {
  const site = useSite();
  const s = slides[index];
  switch (s.type) {
    case 'intro':
      return (
        <>
          <div className="st-lily mid">
            <Lily autoBloom bloomDelay={200} bloomPace={1.05} swayOnBloom />
          </div>
          <Rise as="p" className="st-label">
            For {L.herName}
          </Rise>
          <Rise as="h2" className="st-huge">
            {s.title}
          </Rise>
          <Rise as="p" className="st-note">
            {s.note}
          </Rise>
        </>
      );
    case 'chat':
      return (
        <>
          <div className="st-lily peeking">
            <Lily autoBloom bloomDelay={350} bloomPace={0.9} />
          </div>
          <Rise as="p" className="st-label">
            {s.label}
          </Rise>
          <Rise as="h2" className="st-big">
            {s.title}
          </Rise>
          <Rise as="p" className="st-date">
            {nice(s.date)}
          </Rise>
          <div className="st-chat">
            {(s.messages || []).map((m, i) => (
              <p key={i} className={`st-bubble ${m.from === 'her' ? 'her' : 'me'}`}>
                {m.text}
              </p>
            ))}
          </div>
          {s.note ? (
            <Rise as="p" className="st-note">
              {s.note}
            </Rise>
          ) : null}
        </>
      );
    case 'count':
      return <CountBody s={s} n={daysSince(s.date)} />;
    case 'meet': {
      const meetNo = slides.slice(0, index).filter(x => x.type === 'meet').length;
      return (
        <>
          <Rise as="p" className="st-label">
            {s.label}
          </Rise>
          <Rise as="h2" className="st-big">
            {nice(s.date)}
          </Rise>
          <MeetCard
            photo={s.photo}
            place={s.place}
            label={s.label}
            tone={meetNo % 2 === 0 ? 'one' : 'two'}
          />
          {s.note ? (
            <Rise as="p" className="st-note">
              {s.note}
            </Rise>
          ) : null}
        </>
      );
    }
    case 'top':
      return (
        <>
          <Rise as="p" className="st-label">
            {s.label}
          </Rise>
          <Rise as="h2" className="st-big">
            {s.title}
          </Rise>
          <ol className="st-top">
            {(s.items || []).map((t, i) => (
              <li key={i}>
                <b>{i + 1}</b>
                <span>{t}</span>
              </li>
            ))}
          </ol>
        </>
      );
    case 'facts':
      return (
        <>
          <div className="st-lily peeking">
            <Lily autoBloom bloomDelay={300} bloomPace={0.9} />
          </div>
          <Rise as="p" className="st-label">
            {s.label}
          </Rise>
          <Rise as="h2" className="st-big">
            {s.title}
          </Rise>
          <dl className="st-facts">
            {(s.items || []).map(([a, b], i) => (
              <div key={i}>
                <dt>{a}</dt>
                <dd>{b}</dd>
              </div>
            ))}
          </dl>
        </>
      );
    case 'funny':
      return (
        <>
          <div className="st-bunny">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <path d={scallop} fill="#FFF7F0" />
            </svg>
            <img src="assets/bunny.webp" alt="" draggable={false} />
          </div>
          <Rise as="p" className="st-label">
            {s.label}
          </Rise>
          <Rise as="h2" className="st-big">
            {s.title}
          </Rise>
          <div className="st-funny">
            {(s.items || []).map((t, i) => (
              <p key={i}>{t}</p>
            ))}
          </div>
        </>
      );
    case 'recap':
      return (
        <>
          <Rise as="p" className="st-label">
            {s.label}
          </Rise>
          <div className="st-recap">
            <div className="st-recap-lily">
              <Lily autoBloom bloomDelay={520} bloomPace={0.95} swayOnBloom />
            </div>
            <h2 className="st-big">{s.title}</h2>
            <dl>
              {slides
                .filter(x => x.recap)
                .map((x, i) => (
                  <div key={i}>
                    <dt>{x.recap}</dt>
                    <dd>{nice(x.date, 'short')}</dd>
                  </div>
                ))}
            </dl>
          </div>
          <StarButton
            className="btn rise"
            onClick={e => {
              e.stopPropagation();
              site.leave();
            }}
          >
            Open your envelopes
          </StarButton>
        </>
      );
    default:
      return null;
  }
}

function StoryPage({ index, first, pageRef }) {
  const s = slides[index];
  const c = index % COLORS.length;
  const elRef = useRef(null);

  // Everything a page does when it first opens.
  useLayoutEffect(() => {
    const page = elRef.current;
    if (!page) return;
    const q = sel => [...page.querySelectorAll(sel)];

    q('.rise').forEach((n, k) => {
      free(
        move(
          n,
          [
            { opacity: 0, transform: 'translateY(30px)' },
            { opacity: 1, transform: 'none' },
          ],
          [0.75, 0.9],
          (first ? 350 : 160) + k * 110,
        ),
      );
    });

    switch (s.type) {
      case 'chat':
        q('.st-bubble').forEach((b, i) => {
          free(
            move(
              b,
              [
                { opacity: 0, transform: 'translateY(26px) scale(.7)' },
                { opacity: 1, transform: 'none' },
              ],
              BOUNCY,
              620 + i * 480,
            ),
          );
        });
        break;
      case 'count': {
        const b = page.querySelector('.st-count');
        if (b) {
          free(
            move(
              b,
              [
                { transform: 'scale(.2) rotate(-60deg)', opacity: 0 },
                { transform: 'none', opacity: 1 },
              ],
              [0.95, 0.66],
              260,
            ),
          );
        }
        break;
      }
      case 'meet': {
        const f = page.querySelector('.st-card');
        if (f) {
          free(
            move(
              f,
              [
                { transform: 'translateY(90px) rotate(13deg) scale(.8)', opacity: 0 },
                { transform: 'none', opacity: 1 },
              ],
              [0.9, 0.64],
              260,
            ),
          );
        }
        break;
      }
      case 'top': {
        const rows = q('.st-top li');
        rows.forEach((r, i) => {
          free(
            move(
              r,
              [
                { opacity: 0, transform: 'translateX(70px)' },
                { opacity: 1, transform: 'none' },
              ],
              [0.7, 0.78],
              420 + (rows.length - 1 - i) * 230,
            ),
          );
        });
        break;
      }
      case 'facts':
        q('.st-facts > div').forEach((r, i) => {
          free(
            move(
              r,
              [
                { opacity: 0, transform: 'translateY(34px) scale(.92)' },
                { opacity: 1, transform: 'none' },
              ],
              [0.7, 0.74],
              380 + i * 130,
            ),
          );
        });
        break;
      case 'funny': {
        const b = page.querySelector('.st-bunny');
        if (b) {
          free(
            move(
              b,
              [
                { transform: 'scale(0) rotate(-90deg)' },
                { transform: 'none' },
              ],
              [0.8, 0.55],
              200,
            ),
          );
        }
        q('.st-funny p').forEach((card, k) => {
          free(
            move(
              card,
              [
                { opacity: 0, transform: `translateY(60px) rotate(${k % 2 ? 14 : -14}deg) scale(.8)` },
                { opacity: 1, transform: 'none' },
              ],
              [0.8, 0.62],
              450 + k * 260,
            ),
          );
        });
        break;
      }
      case 'recap': {
        const box = page.querySelector('.st-recap');
        if (box) {
          free(
            move(
              box,
              [
                { transform: 'translateY(120px) rotate(-7deg) scale(.86)', opacity: 0 },
                { transform: 'none', opacity: 1 },
              ],
              [0.95, 0.68],
              180,
            ),
          );
        }
        break;
      }
      default:
        break;
    }
  }, []);

  const refCb = el => {
    elRef.current = el;
    if (pageRef) pageRef(el);
  };

  return (
    <article
      className="st-page"
      style={{ backgroundColor: COLORS[c] }}
      ref={refCb}
      aria-label={s.title || s.label || 'Our story'}
    >
      <div className="st-shape a">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path d={scallop} fill={SHAPES[c]} />
        </svg>
      </div>
      <div className="st-shape b">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path d={scallop} fill={SHAPES[c]} />
        </svg>
      </div>
      <div className="st-in">
        <PageBody index={index} />
      </div>
    </article>
  );
}

const Story = forwardRef(function Story(_, ref) {
  const site = useSite();
  const [pages, setPages] = useState([]); // [{ id, index, first }]
  const [at, setAt] = useState(0);
  const [anim, setAnim] = useState(null);
  const pageRefs = useRef({});
  const idRef = useRef(0);
  const atRef = useRef(0);
  const stageRef = useRef(null);

  const draw = (i, x, y, first) => {
    if (i < 0 || i >= slides.length) return;
    atRef.current = i;
    const id = ++idRef.current;
    setAt(i);
    setPages(ps => [...ps, { id, index: i, first }]);
    setAnim({ id, x, y, first });
    if (i === slides.length - 1) site.mark('story');
  };

  // Circle reveal from the tap point, and let the previous page slip back.
  useLayoutEffect(() => {
    if (!anim) return;
    const fresh = pageRefs.current[anim.id];
    const old = pages.filter(p => p.id !== anim.id);
    if (anim.first || !fresh) {
      old.forEach(p => {
        const el = pageRefs.current[p.id];
        if (el) drop(el);
      });
      return;
    }
    const stage = stageRef.current;
    const w = stage?.clientWidth || window.innerWidth;
    const h = stage?.clientHeight || window.innerHeight;
    const r = Math.hypot(Math.max(anim.x, w - anim.x), Math.max(anim.y, h - anim.y)) + 20;
    const clipAnim = move(
      fresh,
      [
        { clipPath: `circle(0px at ${anim.x}px ${anim.y}px)` },
        { clipPath: `circle(${r}px at ${anim.x}px ${anim.y}px)` },
      ],
      [0.85, 1],
    );
    const lastOld = old.length ? pageRefs.current[old[old.length - 1].id] : null;
    if (lastOld) {
      drop(lastOld);
      free(
        move(
          lastOld,
          [{ transform: 'none' }, { transform: 'scale(1.08)' }],
          [0.85, 1],
        ),
      );
    }
    const oldIds = old.map(p => p.id);
    clipAnim.finished
      .catch(() => {})
      .then(() => {
        if (!oldIds.length) return;
        setPages(ps => ps.filter(p => !oldIds.includes(p.id)));
      });
  }, [anim]);

  const open = useCallback(() => {
    if (!slides.length) return false;
    if (!(history.state && history.state.deep)) history.pushState({ deep: 1 }, '');
    pageRefs.current = {};
    setPages([]);
    setAnim(null);
    setAt(0);
    draw(0, 0, 0, true);
    site.show('story');
    return true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useImperativeHandle(ref, () => ({ open }), [open]);

  const step = (by, x, y) => {
    const n = atRef.current + by;
    if (n < 0 || n >= slides.length) return;
    draw(n, x, y, false);
  };

  useEffect(() => {
    const onKey = e => {
      if (site.activeName() !== 'story') return;
      const stage = stageRef.current;
      const w = stage?.clientWidth || window.innerWidth;
      const h = stage?.clientHeight || window.innerHeight;
      if (e.key === 'ArrowRight' || (e.key === ' ' && !e.target.closest?.('button'))) {
        e.preventDefault();
        step(1, w, h / 2);
      } else if (e.key === 'ArrowLeft') {
        step(-1, 0, h / 2);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const onStageClick = e => {
    if (e.target.closest('button')) return;
    const r = stageRef.current.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    step(x < r.width * 0.28 ? -1 : 1, x, y);
  };

  return (
    <section className="screen" id="story" aria-label="Our story so far" hidden>
      <div className="bg" />
      <div id="storyStage" aria-live="polite" ref={stageRef} onClick={onStageClick}>
        {pages.map(p => (
          <StoryPage
            key={p.id}
            index={p.index}
            first={p.first}
            pageRef={el => {
              if (el) pageRefs.current[p.id] = el;
              else delete pageRefs.current[p.id];
            }}
          />
        ))}
      </div>
      <div className="st-bars" id="storyBars" aria-hidden="true">
        {slides.map((_, k) => (
          <i key={k} className={k <= at ? 'on' : undefined} />
        ))}
      </div>
      <button
        className="sr"
        id="storyNext"
        onClick={() => {
          const stage = stageRef.current;
          step(1, stage?.clientWidth || window.innerWidth, (stage?.clientHeight || window.innerHeight) / 2);
        }}
      >
        Next page
      </button>
    </section>
  );
});

export default Story;
