export function day(text) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec((text || '').trim());
  if (!m) return null;
  const d = new Date(+m[1], m[2] - 1, +m[3]);
  return d.getMonth() === m[2] - 1 ? d : null;
}

export const nice = (text, month = 'long') => {
  const d = day(text);
  return d ? d.toLocaleDateString('en-US', { month, day: 'numeric', year: 'numeric' }) : text || '[the date]';
};

export function daysSince(text) {
  const d = day(text);
  if (!d) return null;
  const n = new Date();
  return Math.max(
    0,
    Math.round(
      (Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) -
        Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) /
        864e5,
    ),
  );
}
