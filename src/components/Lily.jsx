import { forwardRef, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react';
import { PETALS, petalStyle, closeLily, bloomLily } from '../lib/lily.js';

const Lily = forwardRef(function Lily(
  { autoBloom = false, bloomDelay = 250, bloomPace = 1.1, swayOnBloom = false, className = '', style },
  ref,
) {
  const rootRef = useRef(null);
  const petals = useMemo(
    () =>
      PETALS.map((p, i) => ({
        name: p[0],
        style: petalStyle(p),
        src: `assets/petal-${p[0]}.webp`,
        key: i,
      })),
    [],
  );

  const apiRef = useRef(null);
  apiRef.current = {
    bloom: (d = 0, p = 1) => bloomLily(rootRef.current, d, p),
    close: () => closeLily(rootRef.current),
    root: () => rootRef.current,
  };
  useImperativeHandle(ref, () => apiRef.current, []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    closeLily(root);
    let alive = true;
    if (autoBloom) {
      bloomLily(rootRef.current, bloomDelay, bloomPace).then(() => {
        if (alive && swayOnBloom && rootRef.current) rootRef.current.classList.add('sway');
      });
    }
    return () => {
      alive = false;
      closeLily(root);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={rootRef} className={`lily ${className}`.trim()} style={style}>
      <div className="turn">
        {petals.map(p => (
          <img
            key={p.key}
            data-name={p.name}
            src={p.src}
            alt=""
            draggable={false}
            style={p.style}
          />
        ))}
      </div>
    </div>
  );
});

export default Lily;
