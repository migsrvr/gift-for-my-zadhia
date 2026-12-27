/* "Our story so far": the tap-through story before the envelopes.
   The words, dates and photos all come from letters.js. */
(() => {
'use strict';
const S = window.SITE, { show, move, free, el, spring, makeLily, bloom, scallop } = S, { SMOOTH, BOUNCY } = spring;
const L = window.LETTERS, slides = L.story || [], $ = id => document.getElementById(id), stage = $('storyStage'), bars = $('storyBars');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS = ['#F7B5CD', '#F0A3C0', '#FBD5E1', '#DD82A8', '#F8C0D4', '#F0A3C0', '#FBD5E1', '#DD82A8', '#F7B5CD'];
const SHAPES = ['#FBD5E1', '#F7BDD2', '#F7B5CD', '#E79ABB', '#FBDCE6', '#F7BDD2', '#F7B5CD', '#E79ABB', '#FBD5E1'];

/* Dates are written as "2026-03-14" in letters.js */
function day(text) { const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec((text || '').trim()); if (!m) return null; const d = new Date(+m[1], m[2] - 1, +m[3]); return d.getMonth() === m[2] - 1 ? d : null; }
const nice = (text, month = 'long') => { const d = day(text); return d ? d.toLocaleDateString('en-US', { month, day: 'numeric', year: 'numeric' }) : text || '[the date]'; };
function daysSince(text) { const d = day(text); if (!d) return null; const n = new Date(); return Math.max(0, Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5)); }

const add = (box, tag, cls, text) => { const n = el(tag, cls); if (text != null) n.textContent = text; box.append(n); return n; };
const badge = (cls, color) => el('div', cls, `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${scallop}" fill="${color}"/></svg>`);
const lilyAt = (box, cls) => { const w = el('div', 'st-lily ' + cls), l = makeLily(); w.append(l); box.append(w); return l; };

/* One builder for each kind of page. It returns what should happen once the page is on screen. */
const PAGES = {
  intro(p, s) {
    const l = lilyAt(p, 'mid'); add(p, 'p', 'st-label rise', 'For ' + L.herName); add(p, 'h2', 'st-huge rise', s.title); add(p, 'p', 'st-note rise', s.note);
    return () => bloom(l, 200, 1.05).then(() => l.classList.add('sway'));
  },
  chat(p, s) {
    const l = lilyAt(p, 'peeking'); add(p, 'p', 'st-label rise', s.label); add(p, 'h2', 'st-big rise', s.title); add(p, 'p', 'st-date rise', nice(s.date));
    const box = add(p, 'div', 'st-chat'), all = (s.messages || []).map(m => add(box, 'p', 'st-bubble ' + (m.from === 'her' ? 'her' : 'me'), m.text)); if (s.note) add(p, 'p', 'st-note rise', s.note);
    return () => { bloom(l, 350, .9); all.forEach((b, i) => free(move(b, [{ opacity: 0, transform: 'translateY(26px) scale(.7)' }, { opacity: 1, transform: 'none' }], BOUNCY, 620 + i * 480))); };
  },
  count(p, s) {
    const n = daysSince(s.date); add(p, 'p', 'st-label rise', s.label); add(p, 'h2', 'st-big rise', s.title);
    const b = badge('st-count', '#FFF7F0'); const num = add(b, 'b', '', n == null ? '[?]' : n.toLocaleString('en-US')); add(b, 'span', '', n === 1 ? 'day ago' : 'days ago'); p.append(b); add(p, 'p', 'st-date rise', nice(s.date)); if (s.note) add(p, 'p', 'st-note rise', s.note);
    return alive => {
      free(move(b, [{ transform: 'scale(.2) rotate(-60deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], [.95, .66], 260)); if (n == null || calm) return;
      const t0 = performance.now() + 420; (function up(t) { if (!alive()) return; const k = Math.max(0, Math.min(1, (t - t0) / 1500)); num.textContent = Math.round(n * (1 - Math.pow(1 - k, 4))).toLocaleString('en-US'); if (k < 1) requestAnimationFrame(up); })(performance.now());
    };
  },
  meet(p, s) {
    add(p, 'p', 'st-label rise', s.label); add(p, 'h2', 'st-big rise', nice(s.date));
    const f = el('div', 'st-photo'), w = add(f, 'div', 'st-window'); let l = null;
    const flower = () => { w.textContent = ''; l = makeLily(); w.append(l); };
    if (s.photo) { const i = new Image(); i.alt = s.label; i.src = 'photos/' + s.photo; i.onerror = () => { flower(); bloom(l, 0); }; w.append(i); } else flower();
    add(f, 'p', '', s.place); p.append(f); if (s.note) add(p, 'p', 'st-note rise', s.note);
    return () => { free(move(f, [{ transform: 'translateY(90px) rotate(13deg) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], [.9, .64], 260)); if (l) bloom(l, 500, .95); };
  },
  top(p, s) {
    add(p, 'p', 'st-label rise', s.label); add(p, 'h2', 'st-big rise', s.title); const box = add(p, 'ol', 'st-top');
    const rows = (s.items || []).map((t, i) => { const r = add(box, 'li', ''); add(r, 'b', '', i + 1); add(r, 'span', '', t); return r; });
    // like Wrapped, the list counts down to number one
    return () => rows.forEach((r, i) => free(move(r, [{ opacity: 0, transform: 'translateX(70px)' }, { opacity: 1, transform: 'none' }], [.7, .78], 420 + (rows.length - 1 - i) * 230)));
  },
  facts(p, s) {
    const l = lilyAt(p, 'peeking'); add(p, 'p', 'st-label rise', s.label); add(p, 'h2', 'st-big rise', s.title); const box = add(p, 'dl', 'st-facts');
    const rows = (s.items || []).map(([a, b]) => { const r = add(box, 'div', ''); add(r, 'dt', '', a); add(r, 'dd', '', b); return r; });
    return () => { bloom(l, 300, .9); rows.forEach((r, i) => free(move(r, [{ opacity: 0, transform: 'translateY(34px) scale(.92)' }, { opacity: 1, transform: 'none' }], [.7, .74], 380 + i * 130))); };
  },
  funny(p, s) {
    const b = badge('st-bunny', '#FFF7F0'), i = new Image(); i.src = 'assets/bunny.webp'; i.alt = ''; b.append(i); p.append(b); add(p, 'p', 'st-label rise', s.label); add(p, 'h2', 'st-big rise', s.title);
    const box = add(p, 'div', 'st-funny'), cards = (s.items || []).map(t => add(box, 'p', '', t));
    return () => { free(move(b, [{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'none' }], [.8, .55], 200)); cards.forEach((c, k) => free(move(c, [{ opacity: 0, transform: `translateY(60px) rotate(${k % 2 ? 14 : -14}deg) scale(.8)` }, { opacity: 1, transform: 'none' }], [.8, .62], 450 + k * 260))); };
  },
  recap(p, s) {
    add(p, 'p', 'st-label rise', s.label); const c = el('div', 'st-recap'); const w = el('div', 'st-recap-lily'), l = makeLily(); w.append(l); c.append(w); add(c, 'h2', 'st-big', s.title);
    const dl = add(c, 'dl', ''); for (const x of slides) if (x.recap) { const r = add(dl, 'div', ''); add(r, 'dt', '', x.recap); add(r, 'dd', '', nice(x.date, 'short')); }
    p.append(c); const b = add(p, 'button', 'btn rise', 'Open your envelopes'); b.addEventListener('click', e => { e.stopPropagation(); S.leave(); });
    return () => { free(move(c, [{ transform: 'translateY(120px) rotate(-7deg) scale(.86)', opacity: 0 }, { transform: 'none', opacity: 1 }], [.95, .68], 180)); bloom(l, 520, .95).then(() => l.classList.add('sway')); };
  },
};

let at = 0, turn = 0;
function draw(i, x, y, first) {
  at = i; const me = ++turn, s = slides[i], old = [...stage.children], page = el('article', 'st-page'), c = i % COLORS.length;
  page.style.backgroundColor = COLORS[c]; page.append(badge('st-shape a', SHAPES[c]), badge('st-shape b', SHAPES[c])); const inner = add(page, 'div', 'st-in'), go = PAGES[s.type](inner, s);
  stage.append(page); old.forEach(n => { n.inert = true; });
  [...bars.children].forEach((b, k) => b.classList.toggle('on', k <= i));
  if (!first) { // the next page opens out from where she tapped
    const r = Math.hypot(Math.max(x, stage.clientWidth - x), Math.max(y, stage.clientHeight - y)) + 20;
    free(move(page, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], [.85, 1])).then(() => old.forEach(n => n.remove()));
    old.slice(-1).forEach(n => move(n, [{ transform: 'none' }, { transform: 'scale(1.08)' }], [.85, 1]));
  }
  inner.querySelectorAll('.rise').forEach((n, k) => free(move(n, [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], [.75, .9], (first ? 350 : 160) + k * 110)));
  go(() => me === turn);
}
function step(by, x, y) { const n = at + by; if (n < 0 || n >= slides.length) return; draw(n, x, y); }
stage.addEventListener('click', e => {
  if (e.target.closest('button')) return; const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; step(x < r.width * .28 ? -1 : 1, x, y);
});
addEventListener('keydown', e => {
  if (S.now() !== 'story') return; const w = stage.clientWidth, h = stage.clientHeight;
  if (e.key === 'ArrowRight' || (e.key === ' ' && !e.target.closest('button'))) { e.preventDefault(); step(1, w, h / 2); } else if (e.key === 'ArrowLeft') step(-1, 0, h / 2);
});
$('storyNext').addEventListener('click', () => step(1, stage.clientWidth, stage.clientHeight / 2));

S.openStory = () => {
  if (!slides.length) return false; stage.textContent = ''; bars.textContent = ''; slides.forEach(() => bars.append(el('i')));
  if (!(history.state && history.state.deep)) history.pushState({ deep: 1 }, ''); draw(0, 0, 0, true); show('story'); return true;
};
$('storyAgain').hidden = !slides.length; $('storyAgain').addEventListener('click', S.openStory);
})();
