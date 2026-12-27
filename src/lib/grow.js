import { move, free, SMOOTH, BOUNCY } from './waapi.js';
import { bloomLily } from './lily.js';

/* Entry choreography for the letter screens after the envelope opens.
   Runs imperatively against DOM that React has already rendered. */
export function grow(k, r) {
  const scr = document.getElementById(k);
  if (!scr) return Promise.resolve();
  const bg = scr.querySelector('.bg');
  const work = [];
  if (bg) work.push(free(move(bg, [{ opacity: 0 }, { opacity: 1 }], [0.7, 1])));

  const paper = scr.querySelector('.paper');
  if (paper) {
    const p = paper.getBoundingClientRect();
    const s = r.width / p.width;
    const cut = Math.max(0, p.height - r.height / s);
    const paperAnim = move(
      paper,
      [
        {
          transform: `translate(${r.left - p.left}px, ${r.top - p.top}px) scale(${s})`,
          clipPath: `inset(-60px -40px ${cut}px -40px round 3px)`,
        },
        { transform: 'none', clipPath: 'inset(-60px -40px -60px -40px round 3px)' },
      ],
      [0.85, 0.9],
    );
    work.push(free(paperAnim));

    // Paragraphs wait for the paper to finish unfolding, then read in order.
    const texts = paperAnim.finished
      .catch(() => {})
      .then(() => {
        if (scr.hidden) return undefined;
        return Promise.all(
          [...paper.querySelectorAll('p:not(.greet), h3')].slice(0, 12).map((n, i) =>
            free(
              move(
                n,
                [
                  { opacity: 0, transform: 'translateY(16px)' },
                  { opacity: 1, transform: 'none' },
                ],
                SMOOTH,
                i * 60,
              ),
            ),
          ),
        );
      });
    work.push(texts);

    paper.querySelectorAll('.corner').forEach((n, i) => {
      work.push(
        free(
          move(
            n,
            [
              { transform: 'scale(0) rotate(-50deg)' },
              { transform: 'none' },
            ],
            BOUNCY,
            420 + i * 100,
          ),
        ),
      );
    });
    scr.querySelectorAll('h2, .btn').forEach(n => {
      work.push(
        free(
          move(
            n,
            [{ opacity: 0 }, { opacity: 1 }],
            SMOOTH,
            300,
          ),
        ),
      );
    });
  } else if (k === 'drew') {
    const d = document.getElementById('deck');
    if (d) {
      const p = d.getBoundingClientRect();
      const s = r.width / p.width;
      work.push(
        free(
          move(
            d,
            [
              {
                transform: `translate(${r.left + r.width / 2 - p.left - p.width / 2}px, ${
                  r.top + r.height / 2 - p.top - p.height / 2
                }px) scale(${s})`,
              },
              { transform: 'none' },
            ],
            [0.8, 0.8],
          ),
        ),
      );
    }
    scr.querySelectorAll('h2, .hint, .count').forEach((n, i) => {
      work.push(
        free(
          move(
            n,
            [
              { opacity: 0, transform: 'translateY(12px)' },
              { opacity: 1, transform: 'none' },
            ],
            SMOOTH,
            250 + i * 60,
          ),
        ),
      );
    });
  } else if (k === 'feel') {
    scr.querySelectorAll('h2, .petals, .hint, .count').forEach((n, i) => {
      work.push(
        free(
          move(
            n,
            [{ opacity: 0 }, { opacity: 1 }],
            [0.8, 1],
            250 + i * 60,
          ),
        ),
      );
    });
  } else {
    const lily = scr.querySelector('#lastLily .lily');
    if (lily) {
      bloomLily(lily, 150, 1.15).then(() => {
        if (lily.isConnected) lily.classList.add('sway');
      });
    }
    scr.querySelectorAll('.last-msg, .last-sign, .btn').forEach((n, i) => {
      work.push(
        free(
          move(
            n,
            [
              { opacity: 0, transform: 'translateY(24px)' },
              { opacity: 1, transform: 'none' },
            ],
            [0.8, 1],
            900 + i * 220,
          ),
        ),
      );
    });
  }

  return Promise.all(work).then(() => undefined, () => undefined);
}
