/* Namų observatorija – Swipe-to-dismiss for the phone sheet, the notifications drawer and toasts. */

const SLOP = 8;          // px a finger moves before it counts as a swipe
const FLICK = 0.4;       // px/ms: a flick this fast dismisses even over a short distance
const STIFF = 0.02;      // 1/ms, critically damped spring that finishes the motion after release

/**
 * Let a finger drag `el` away. While the finger is down the element follows it 1:1; on release a spring
 * takes over at the finger's speed and either finishes the dismissal or brings the element back.
 * It can be caught again at any moment, also while a CSS open/close transition is running.
 *
 * axis: 'y' dismisses downwards, 'x' to the right (`both`: to either side).
 * area: where the finger may start (default: the element itself). Its CSS needs a matching touch-action.
 * distance: share of the element's size that dismisses without a flick.
 * enabled: whether swiping applies right now (default: always).
 * isOpen: false while the element is on its way out, so that a plain tap does not bring it back.
 * onProgress(p): 0 = in place, 1 = gone; undefined = drop the inline styles set for it.
 * onGrab / onStay / onClose: finger down / back in place / gone.
 * Returns reset(), to be called before opening or closing the element in any other way.
 */
export function swipeAway(el, { axis = 'y', both = false, area = el, distance = 0.4, enabled = () => true, isOpen = () => true, onProgress = () => {}, onGrab = () => {}, onStay = () => {}, onClose }) {
  const Y = axis === 'y';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let id = null, dragging = false, leaving = false, pos = 0, base = 0, x0 = 0, y0 = 0, c0 = 0, samples = [], raf = 0, noClickUntil = 0;

  const size = () => (Y ? el.offsetHeight : el.offsetWidth) || 1;
  const read = () => { const m = new DOMMatrixReadOnly(getComputedStyle(el).transform); return Y ? m.m42 : m.m41; };
  const put = (p) => {
    pos = p;
    el.style.transition = 'none';
    el.style.transform = Y ? `translateY(${p}px)` : `translateX(${p}px)`;
    onProgress(Math.min(1, (both ? Math.abs(p) : Math.max(0, p)) / size()));
  };
  const reset = () => {
    cancelAnimationFrame(raf); raf = 0; id = null; dragging = false; leaving = false; pos = 0;
    el.style.transition = ''; el.style.transform = '';
    onProgress(undefined);
  };
  const settle = (close, v) => {
    const target = close ? (both && pos < 0 ? -1 : 1) * (size() + 24) : 0;
    const from = pos - target, k = (reduced.matches ? 0 : v) + STIFF * from, t0 = performance.now();
    leaving = close;
    const step = (now) => {
      const t = Math.max(0, now - t0), x = (from + k * t) * Math.exp(-STIFF * t);
      if (Math.abs(x) < 0.5 || x * from <= 0) { put(target); if (close) onClose(); else onStay(); reset(); return; }
      put(target + x);
      raf = requestAnimationFrame(step);
    };
    step(t0);
  };

  area.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || id !== null || !enabled()) return;
    // HA listens for swipes on the document to open its own side menu
    e.stopPropagation();
    if (raf) { cancelAnimationFrame(raf); raf = 0; } else leaving = !isOpen();
    id = e.pointerId; dragging = false; samples = []; x0 = e.clientX; y0 = e.clientY;
    pos = read();
    if (pos) put(pos);
    onGrab();
  });
  area.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const c = Y ? e.clientY : e.clientX;
    if (!dragging) {
      const along = Math.abs(Y ? e.clientY - y0 : e.clientX - x0), across = Math.abs(Y ? e.clientX - x0 : e.clientY - y0);
      if (Math.max(along, across) < SLOP) return;
      if (across > along) { id = null; settle(leaving, 0); return; }
      // count from here, so the element does not jump by the slop
      dragging = true; base = pos; c0 = c;
      area.setPointerCapture(e.pointerId);
    }
    samples.push([e.timeStamp, c]);
    if (samples.length > 20) samples.shift();
    const p = base + c - c0;
    // past its resting place the element resists instead of stopping dead (at most 24 px)
    put(both || p >= 0 ? p : -24 * (1 - 1 / (1 - p / 60)));
  });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    if (!dragging) { settle(leaving, 0); return; }
    dragging = false;
    noClickUntil = performance.now() + 80;
    if (e.type === 'pointercancel') { settle(false, 0); return; }
    // speed over the last 100 ms of movement (at least two samples, a busy phone may send few); 0 if the finger rested before lifting
    const b = samples[samples.length - 1], prev = samples.slice(0, -1), a = prev.find(([t]) => b[0] - t < 100) || prev[prev.length - 1];
    const v = a && b[0] > a[0] && e.timeStamp - b[0] < 100 ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
    const dir = both && pos < 0 ? -1 : 1, out = pos * dir, speed = v * dir;
    settle(out > 0 && (speed > FLICK || (speed > -FLICK && out > size() * distance)), v);
  };
  area.addEventListener('pointerup', end);
  area.addEventListener('pointercancel', end);
  // letting go over a button after a swipe must not press it
  area.addEventListener('click', (e) => { if (performance.now() < noClickUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
  return reset;
}
