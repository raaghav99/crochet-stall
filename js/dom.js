// Small page helpers. Text always goes in as text, never as HTML, because customers type some of it.
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'class') el.className = v; else if (k in el && typeof v !== 'string') el[k] = v; else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false)); return el;
}
export const $ = (s, root = document) => root.querySelector(s);
const fmt = (o) => new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', ...o });
export const dayLong = (w) => fmt({ day: 'numeric', month: 'long' }).format(new Date(w + 'T00:00:00Z'));
export const dayShort = (w) => fmt({ day: 'numeric', month: 'short' }).format(new Date(w + 'T00:00:00Z'));
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Runs fn again when the window width changes, so canvases stay sharp. */
export function onResize(fn) { let w = innerWidth, t; addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(t); t = setTimeout(fn, 150); }); }
