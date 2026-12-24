import { pieceById } from './config.js';
import { drawPiece } from './yarn.js';
import { ahead, weekStart } from './queue.js';
import { load, update, today, onChange } from './store.js';
import { h, $, dayLong, plural } from './dom.js';

const STEPS = [['new', 'Booked'], ['making', 'Being made'], ['ready', 'Ready'], ['done', 'Delivered']];
const code = (new URLSearchParams(location.search).get('order') || '').trim().toUpperCase();
$('#find').elements.order.value = code;

function news(s, o) {
  const before = ahead(s, o.code);
  if (o.status === 'cancelled') return 'This order was cancelled.';
  if (o.status === 'new') return `It will be made in the week of ${dayLong(o.week)}. ${before ? plural(before, 'order') + (before === 1 ? ' comes' : ' come') + ' before it.' : 'It is next in line.'}`;
  if (o.status === 'making') return o.week < weekStart(today()) ? 'It is being made now, a little later than planned.' : 'It is being made this week.';
  return o.status === 'ready' ? 'It is finished and waiting for you.' : 'It has been delivered. How did it turn out?';
}
function feedbackForm(o) {
  if (load().feedback.some((f) => f.order === o.code)) return h('p', { class: 'note' }, 'Thank you. Your feedback has been sent.');
  return h('form', { class: 'stack', oninput: (e) => { $('.err', e.currentTarget).textContent = ''; }, onsubmit: (e) => {
    e.preventDefault(); const d = new FormData(e.target), text = d.get('text').trim();
    if (!text || !d.get('stars')) { $('.err', e.target).textContent = 'Pick a number of stars and write a few words.'; return; }
    update((s) => ({ ...s, feedback: [{ id: 'f' + Date.now(), order: o.code, piece: o.piece, name: o.name, stars: Number(d.get('stars')), text, shown: false }, ...s.feedback] }));
  } },
  h('fieldset', { class: 'stars' }, h('legend', {}, 'Your rating'), ...[1, 2, 3, 4, 5].map((n) => h('label', {}, h('input', { type: 'radio', name: 'stars', value: String(n) }), h('span', { 'aria-hidden': 'true' }, '★'), h('span', { class: 'sr' }, plural(n, 'star'))))),
  h('label', { class: 'field' }, 'What should other people know?', h('textarea', { name: 'text', rows: '3', maxlength: '600' })),
  h('p', { class: 'err', role: 'alert' }), h('div', {}, h('button', { class: 'btn' }, 'Send feedback')));
}
function show() {
  const s = load(), o = s.orders.find((x) => x.code === code), out = $('#result');
  if (!code) return;
  if (!o) return out.replaceChildren(h('h2', {}, 'No order with that number'), h('p', {}, 'Check it against the number you got when you ordered. It has six letters and digits.'));
  const p = pieceById(o.piece), at = STEPS.findIndex(([k]) => k === o.status), art = h('canvas', { 'aria-hidden': 'true' });
  out.replaceChildren(h('div', { class: 'ticket' }, art, h('div', {}, h('h2', {}, `${o.qty} × ${p.short}, ${o.colour.toLowerCase()}`), h('p', {}, news(s, o)))),
    at < 0 ? '' : h('ol', { class: 'steps' }, ...STEPS.map(([, name], i) => h('li', { class: i < at ? 'past' : i === at ? 'now' : '', 'aria-current': i === at && 'step' }, name))),
    o.status === 'done' ? feedbackForm(o) : '');
  drawPiece(art, o.piece, (p.colours.find((c) => c[0] === o.colour) || p.colours[0])[1]);
}
show(); onChange(show);
