/* Namų observatorija – Small pure helpers: escaping, number/date formatting (Lithuanian), periods and buckets, config merge. */
// Same ?v= as this file, so a new version never mixes with cached modules.
const Q = `?v=${new URL(import.meta.url).searchParams.get('v') || 'dev'}`;
const { DEFAULTS, LT_MON, LT_MONTH, LT_WD } = await import(`./const.js${Q}`);

/* ---------------------------------------------------------------- helpers */
export const ents = (x) => (Array.isArray(x) ? x : x ? [x] : []);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const clone = (o) => JSON.parse(JSON.stringify(o));
export const nf = (n, d) => (Math.abs(n) < 0.5 * Math.pow(10, -d) ? 0 : n).toLocaleString('lt-LT', { minimumFractionDigits: d, maximumFractionDigits: d });
/** Lithuanian plural: pl(5, 'šviesa', 'šviesos', 'šviesų') → 'šviesos'. */
export const pl = (n, one, few, many) => { const a = Math.abs(Math.round(n)) % 100, b = a % 10; return b === 1 && a !== 11 ? one : b >= 2 && (a < 10 || a > 20) ? few : many; };
export function periodRange(k, now = new Date()) {
  const Y = now.getFullYear(), M = now.getMonth(), D = now.getDate(), h = now.getHours(), mi = now.getMinutes(), se = now.getSeconds();
  const at = (y, m, d, hh = 0, mm = 0, ss = 0) => new Date(y, m, d, hh, mm, ss);
  let s, e, ps, pe, bucket;
  if (k === 'yesterday') { s = at(Y, M, D - 1); e = at(Y, M, D); ps = at(Y, M, D - 2); pe = s; bucket = 'hour'; }
  else if (k === 'week') { s = at(Y, M, D - 6); e = now; ps = at(Y, M, D - 13); pe = at(Y, M, D - 7, h, mi, se); bucket = 'day'; }
  else if (k === 'month') { s = at(Y, M, 1); e = now; ps = at(Y, M - 1, 1); pe = new Date(Math.min(+at(Y, M - 1, D, h, mi, se), +s)); bucket = 'day'; }
  else if (k === 'last_month') { s = at(Y, M - 1, 1); e = at(Y, M, 1); ps = at(Y, M - 2, 1); pe = s; bucket = 'day'; }
  else if (k === 'year') { s = at(Y, 0, 1); e = now; ps = at(Y - 1, 0, 1); pe = at(Y - 1, M, D, h, mi, se); bucket = 'month'; }
  else { k = 'today'; s = at(Y, M, D); e = now; ps = at(Y, M, D - 1); pe = at(Y, M, D - 1, h, mi, se); bucket = 'hour'; }
  return { k, s: +s, e: +e, ps: +ps, pe: +pe, bucket };
}
export function bucketStart(t, b) {
  const d = new Date(t);
  if (b === 'hour') return +new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours());
  if (b === 'day') return +new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return +new Date(d.getFullYear(), d.getMonth(), 1);
}
export function bucketNext(t, b) {
  const d = new Date(t);
  if (b === 'hour') return +new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1);
  if (b === 'day') return +new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  return +new Date(d.getFullYear(), d.getMonth() + 1, 1);
}
export function bucketList(s, e, b) { const out = []; for (let t = bucketStart(s, b); t < e; t = bucketNext(t, b)) out.push(t); return out; }
/** Statistics granularity for a window: 5-minute rows are kept ~10 days, hourly forever. */
export const granOf = (s, e) => (e - s <= 2.1 * 864e5 && s > Date.now() - 9.5 * 864e5 ? '5minute' : e - s <= 40 * 864e5 ? 'hour' : 'day');
export function relT(t) {
  const d = (Date.now() - t) / 1000, a = Math.abs(d);
  if (a < 90) return 'ką tik';
  const f = a < 3600 ? `${Math.round(a / 60)} min.` : a < 172800 ? `${Math.round(a / 3600)} val.` : `${Math.round(a / 86400)} d.`;
  return (d >= 0 ? 'prieš ' : 'po ') + f;
}
export function durT(ms) { const m = Math.max(0, Math.round(ms / 60000)); const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60; return d ? `${d} d. ${h} val.` : h ? `${h} val. ${mm} min.` : `${mm} min.`; }
export const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
/** Compact Lithuanian dates: 'day' → "gruod. 2", 'wday' → "tr, gruod. 2", 'time' → "tr 14:05", 'dt' → "gruod. 2 14:05", 'month' → "gruodis 2026". */
export function ltD(t, f = 'day') {
  const d = new Date(t);
  if (f === 'time') return `${LT_WD[d.getDay()]} ${hhmm(d)}`;
  if (f === 'wday') return `${LT_WD[d.getDay()]}, ${LT_MON[d.getMonth()]} ${d.getDate()}`;
  if (f === 'dt') return `${LT_MON[d.getMonth()]} ${d.getDate()} ${hhmm(d)}`;
  if (f === 'month') return `${LT_MONTH[d.getMonth()]} ${d.getFullYear()}`;
  return `${LT_MON[d.getMonth()]} ${d.getDate()}`;
}
export const fmtS = (v, u) => { const f = fmtVal(v, u); return f.n + (f.u ? ' ' + f.u : ''); };

export function getPath(o, p) { return p.split('.').reduce((a, k) => (a == null ? a : a[k]), o); }
export function setPath(o, p, v) { const ks = p.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => a[k], o); t[last] = v; }
export function fmtVal(v, unit) {
  if (unit === 'm3/h') unit = 'm³/h';
  if (unit === 'm3') unit = 'm³';
  if (!Number.isFinite(v)) return { n: '—', u: unit || '' };
  if (unit === 'W' && Math.abs(v) >= 1000) return { n: nf(v / 1000, 2), u: 'kW' };
  if (unit === 'W') return { n: nf(v, 0), u: 'W' };
  if (unit === 'kWh') return { n: nf(v, Math.abs(v) < 100 ? 1 : 0), u: 'kWh' };
  if (unit === '%' || unit === 'RPM' || unit === 'dBm') return { n: nf(v, 0), u: unit };
  const d = Number.isInteger(v) ? 0 : Math.abs(v) < 100 ? 1 : 0;
  return { n: nf(v, d), u: unit || '' };
}
/**
 * Unsaved edits on top of a newer layout: only what differs between `base` (the layout the edits started from) and
 * `draft` is taken from the draft, the rest stays as in `latest`. Slots, security and health merge key by key.
 */
export function mergeDraft(latest, base, draft) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const over = (l, b, d, deep) => {
    const out = { ...l };
    for (const k of new Set([...Object.keys(b), ...Object.keys(d)])) {
      if (same(b[k], d[k])) continue;
      if (!(k in d)) delete out[k];
      else out[k] = deep.includes(k) ? over(l[k] || {}, b[k] || {}, d[k] || {}, []) : d[k];
    }
    return out;
  };
  return clone(over(latest, base, draft, ['slots', 'security', 'health']));
}
export function mergeDefaults(stored) {
  const c = clone(DEFAULTS);
  if (!stored || !Object.keys(stored).length) return c;
  const m = { ...c, ...stored, slots: { ...c.slots, ...(stored.slots || {}) }, security: { ...c.security, ...(stored.security || {}) }, health: { ...c.health, ...(stored.health || {}) } };
  m.rooms = (m.rooms || []).map((r) => ({ group: '', switches: [], ...r }));
  return m;
}
