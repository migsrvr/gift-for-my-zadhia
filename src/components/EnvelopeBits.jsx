import { useMemo } from 'react';
import { FLAP, scallop } from '../lib/envelopes.js';

let uid = 0;
const nextClip = () => 'fc' + ++uid;

/* One side of an envelope flap, with the lily artwork clipped inside it. */
export function FlapSvg({ env, h, inside = false }) {
  const id = useMemo(() => nextClip(), []);
  const d = FLAP[env.shape](h);
  const outline = d.replace('Z', '');
  const tint = inside ? (
    <path d={d} fill="#E497B4" opacity="0.34" />
  ) : env.art === 'side' ? (
    <path d={d} fill="#F7B5CD" opacity="0.42" />
  ) : null;
  return (
    <svg className="f" viewBox={`0 0 303 ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <path d={d} />
        </clipPath>
      </defs>
      <g transform={inside ? `translate(0 ${h}) scale(1 -1)` : undefined}>
        <path d={d} fill={env.plain || env.c} />
        {env.art ? (
          <image
            href={`assets/flap-${env.art}.webp`}
            width="303"
            height={h}
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${id})`}
          />
        ) : null}
        {tint}
        <path d={outline} fill="none" stroke="#FFF7F0" strokeWidth="2.5" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function Seal({ name, className = '' }) {
  return (
    <span className={`seal ${className}`.trim()}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path d={scallop} fill="#FFF7F0" />
      </svg>
      <img src={`assets/seal-${name}.webp`} alt="" draggable={false} />
    </span>
  );
}

export function DollSeal() {
  return (
    <span
      className="seal"
      style={{ position: 'relative', display: 'block', left: 0, translate: 'none', width: '100%', top: 0 }}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path d={scallop} fill="#FFF7F0" />
      </svg>
      <img src="assets/doll.webp" alt="" draggable={false} />
    </span>
  );
}

export function Bow() {
  return (
    <span className="bowrow">
      <i />
      <i />
      <svg viewBox="0 0 104 60" aria-hidden="true">
        <g fill="#FFF7F0" stroke="#E0628F" strokeWidth="1.8" strokeLinejoin="round">
          <path className="tail" d="M48 30L30 56L41 53L46 60L55 32Z" />
          <path className="tail" d="M56 30L74 56L63 53L58 60L49 32Z" />
          <path className="loop lp" d="M50 27C36 6 10 4 9 22C8 42 34 42 50 31Z" />
          <path className="loop rp" d="M54 27C68 6 94 4 95 22C96 42 70 42 54 31Z" />
          <rect className="knot" x="45" y="20" width="14" height="17" rx="6" />
        </g>
      </svg>
    </span>
  );
}
