import { PIECES, money } from './config.js';
import { drawPiece, drawSquare } from './yarn.js';
import { bookableWeeks } from './queue.js';
import { load, today, onChange } from './store.js';
import { openOrder, showFeedback } from './order.js';
import { h, $, dayLong, dayShort, plural, calm, onResize } from './dom.js';

const MIXES = [['#F5B81C', '#FFF6E4', '#D12A63'], ['#FFF6E4', '#2F8FC4', '#F5B81C'], ['#D12A63', '#F5B81C', '#4C9A5B'], ['#2F8FC4', '#FFF6E4', '#EE6A5B'], ['#EE7FA4', '#4C9A5B', '#FFF6E4'], ['#F5B81C', '#9A78D0', '#CFE4F2']];
const INK = '#C9AFD8';
const mixFor = (text) => MIXES[[...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % MIXES.length];

function work(canvas, colours, ms, from = 0) { // crochets a square round by round
  cancelAnimationFrame(canvas.job); if (calm()) return drawSquare(canvas, colours, 3, INK);
  const start = performance.now();
  const step = (now) => { const p = Math.min(1, Math.max(0, now - start) / ms); drawSquare(canvas, colours, from + (3 - from) * p, INK); if (p < 1) canvas.job = requestAnimationFrame(step); };
  canvas.job = requestAnimationFrame(step);
}
const undo = (canvas, colours) => { cancelAnimationFrame(canvas.job); drawSquare(canvas, colours, 0, INK); };

let first = true;
function blanket() {
  const s = load(), weeks = bookableWeeks(s, today()), root = $('#blanket'), booked = [], open = [];
  root.style.setProperty('--weeks', weeks.length); root.style.setProperty('--slots', Math.min(8, s.settings.perWeek)); root.style.setProperty('--across', Math.max(2, Math.ceil(s.settings.perWeek / 3)));
  root.replaceChildren(...weeks.map((w) => {
    const taken = w.orders.map((o) => { const c = h('canvas', { class: 'sq', 'aria-hidden': 'true' }); booked.push([c, mixFor(o.code)]); return c; });
    const rest = Array.from({ length: Math.max(0, w.slots - w.orders.length) }, (_, i) => {
      const colours = mixFor(w.week + i), c = h('canvas', { 'aria-hidden': 'true' }); open.push([c, colours]);
      if (w.closed) return h('div', { class: 'sq' }, c);
      const on = () => work(c, colours, 420), off = () => undo(c, colours);
      return h('button', { class: 'sq', type: 'button', 'aria-label': `Order for the week of ${dayLong(w.week)}`, onclick: () => openOrder({ week: w.week }), onmouseenter: on, onmouseleave: off, onfocus: (e) => e.target.matches(':focus-visible') && on(), onblur: off }, c);
    });
    return h('section', { class: 'week' + (w.closed ? ' shut' : '') }, h('div', { class: 'squares' }, taken, rest), h('div', { class: 'text' }, h('h2', {}, 'Week of ' + dayShort(w.week)), h('p', {}, w.closed ? 'Closed' : w.free ? `${w.free} free` : 'Full')));
  }));
  open.forEach(([c, m]) => drawSquare(c, m, 0, INK));
  booked.forEach(([c, m], i) => { if (first && !calm()) { drawSquare(c, m, 0, INK); setTimeout(() => work(c, m, 500), 250 + i * 70); } else drawSquare(c, m, 3); });
  first = false;
  $('#lead').textContent = s.settings.accepting ? `One person makes everything here, so each week has room for ${plural(s.settings.perWeek, 'order')}. Finished squares are booked. Empty ones are yours to take.` : 'New orders are paused for now. You can still look around and track an order.';
  $('#bigtext').textContent = `Anything over ${s.settings.maxPieces} pieces is planned by email, so you get a date that will really hold.`;
  $('#bigmail').href = `mailto:${encodeURIComponent(s.settings.email)}?subject=${encodeURIComponent('Big order')}`;
  showFeedback($('#feedback'));
}
function pieces() {
  $('#list').replaceChildren(...PIECES.map((p) => h('li', { class: 'piece' }, h('canvas', { role: 'img', 'aria-label': `Drawing of the ${p.short.toLowerCase()}` }), h('h3', {}, p.name), h('p', { class: 'about' }, p.about), h('button', { class: 'btn small', type: 'button', onclick: () => openOrder({ piece: p.id }) }, `Order for ${money(p.price)}`))));
  PIECES.forEach((p, i) => drawPiece($('#list').children[i].firstChild, p.id, p.colours[0][1]));
}
blanket(); pieces(); onChange(blanket); onResize(() => { blanket(); pieces(); });
