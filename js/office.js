import { PIECES, pieceById } from './config.js';
import { drawPiece } from './yarn.js';
import { weekStart, addWeeks, weekInfo, bookableWeeks, displaced, moveDisplaced, late, setStatus, toCsv } from './queue.js';
import { load, update, reset, today, onChange } from './store.js';
import { h, $, dayLong, plural } from './dom.js';

const TABS = { orders: ['Orders', orders], feedback: ['Feedback', feedback], visitors: ['Visitors', visitors], excel: ['Excel', excel], settings: ['Settings', settings] };
const NEXT = { new: ['making', 'Start making'], making: ['ready', 'Mark ready'], ready: ['done', 'Mark delivered'] };
const SAYS = { new: 'Booked', making: 'Being made', ready: 'Ready', done: 'Delivered' };
let tab = TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'orders', timer;

function toast(text, undo) {
  clearTimeout(timer);
  $('#toast').replaceChildren(text, undo ? h('button', { class: 'linkish', type: 'button', onclick: () => { undo(); $('#toast').replaceChildren(); } }, 'Undo') : '');
  timer = setTimeout(() => $('#toast').replaceChildren(), 7000);
}
const change = (o, status, text) => { const was = o.status; update((s) => setStatus(s, o.code, status)); toast(text, () => update((s) => setStatus(s, o.code, was))); };
const patch = (values) => update((s) => ({ ...s, settings: { ...s.settings, ...values } }));

/** A ready-written message in her own WhatsApp or email. She presses send herself, so it costs nothing. */
function messageLink(o) {
  const url = new URL(`track.html?order=${o.code}`, location.href).href, what = pieceById(o.piece).short.toLowerCase();
  const text = { new: `Hello ${o.name}, your ${what} is booked for the week of ${dayLong(o.week)}. You can follow it here: ${url}`, making: `Hello ${o.name}, I have started making your ${what}. You can follow it here: ${url}`, ready: `Hello ${o.name}, your ${what} is ready.`, done: `Hello ${o.name}, I hope you like your ${what}. You can leave feedback here: ${url}` }[o.status];
  if (o.contact.includes('@')) return `mailto:${encodeURIComponent(o.contact)}?subject=${encodeURIComponent('Your crochet order ' + o.code)}&body=${encodeURIComponent(text)}`;
  const digits = o.contact.replace(/\D/g, '').replace(/^0+/, '');
  return digits.length < 10 ? null : `https://wa.me/${digits.length === 10 ? '91' + digits : digits}?text=${encodeURIComponent(text)}`;
}
function row(o) {
  const p = pieceById(o.piece), art = h('canvas', { 'aria-hidden': 'true', 'data-piece': o.piece, 'data-colour': (p.colours.find((c) => c[0] === o.colour) || p.colours[0])[1] }), next = NEXT[o.status], link = messageLink(o);
  return h('li', { class: 'row ' + o.status }, art,
    h('div', { class: 'what' }, h('strong', {}, `${o.qty} × ${p.short}, ${o.colour.toLowerCase()}`), h('span', {}, `${o.name}, ${o.contact}`), o.note && h('span', { class: 'said-note' }, `“${o.note}”`)),
    h('span', { class: 'state' }, SAYS[o.status]),
    h('div', { class: 'do' }, next && h('button', { class: 'btn small', type: 'button', onclick: () => change(o, next[0], `${o.name}’s order: ${SAYS[next[0]].toLowerCase()}.`) }, next[1]),
      link && h('a', { class: 'linkish', href: link, target: '_blank', rel: 'noopener' }, 'Message'),
      o.status === 'new' && h('button', { class: 'linkish', type: 'button', onclick: () => change(o, 'cancelled', `${o.name}’s order is cancelled and the slot is free again.`) }, 'Cancel')));
}
const list = (items) => h('ul', { class: 'rows' }, ...items.map(row));

function orders(s) {
  const now = weekStart(today()), overdue = late(s, today()), stuck = displaced(s, today()), current = weekInfo(s, now);
  const lastBooked = s.orders.filter((o) => o.status !== 'cancelled').reduce((m, o) => (o.week > m ? o.week : m), now), shown = bookableWeeks(s, today()).map((w) => w.week);
  for (let w = addWeeks(now, 1); w <= lastBooked; w = addWeeks(w, 1)) if (!shown.includes(w)) shown.push(w);
  const left = current.orders.filter((o) => o.status !== 'done').length;
  return [
    stuck.length > 0 && h('div', { class: 'alert' }, h('p', {}, `${plural(stuck.length, 'order')} no longer ${stuck.length === 1 ? 'fits' : 'fit'} in the week it was promised.`), h('button', { class: 'btn small', type: 'button', onclick: () => { const before = load().orders; update((x) => moveDisplaced(x, today())); toast('Moved to the next free slots. Message those customers with the new week.', () => update((x) => ({ ...x, orders: before }))); } }, 'Move to the next free slots')),
    overdue.length > 0 && h('section', {}, h('h2', {}, 'Late'), list(overdue)),
    h('section', {}, h('div', { class: 'head' }, h('h2', {}, 'This week'), h('p', {}, left ? `${left} left to finish` : 'Nothing left to finish')), current.orders.length ? list(current.orders) : h('p', {}, 'No orders this week.')),
    h('section', {}, h('div', { class: 'head' }, h('h2', {}, 'Coming up'), h('a', { href: 'faster.html' }, 'Too many orders?')), ...shown.sort().map((w) => weekInfo(s, w)).map((w) => h('details', { class: 'wk', open: w.week === openWeek, ontoggle: (e) => { if (e.target.open) { openWeek = w.week; art(); } else if (openWeek === w.week) openWeek = null; } },
      h('summary', {}, h('span', {}, `Week of ${dayLong(w.week)}`), h('span', { class: 'pips', 'aria-hidden': 'true' }, ...Array.from({ length: Math.max(w.slots, w.orders.length) }, (_, i) => h('i', { class: i < w.orders.length ? 'on' : '' }))), h('span', { class: 'count' }, w.closed ? 'Closed' : `${w.orders.length} of ${w.slots}`)),
      w.orders.length ? list(w.orders) : h('p', {}, w.closed ? 'You are off this week. Customers cannot book it.' : 'No orders yet.'),
      h('button', { class: 'linkish', type: 'button', onclick: () => patch({ closedWeeks: w.closed ? s.settings.closedWeeks.filter((x) => x !== w.week) : [...s.settings.closedWeeks, w.week] }) }, w.closed ? 'Open this week again' : 'Take this week off')))),
  ];
}
let openWeek = null;

function feedback(s) {
  if (!s.feedback.length) return [h('p', {}, 'No feedback yet. Customers can send it from their order page once an order is delivered.')];
  const set = (id, shown) => update((x) => ({ ...x, feedback: x.feedback.map((f) => (f.id === id ? { ...f, shown } : f)) }));
  return [h('p', {}, 'Only the feedback you choose to show appears on the site.'), h('ul', { class: 'rows' }, ...s.feedback.map((f) => h('li', { class: 'row fb' }, h('div', { class: 'what' }, h('strong', {}, `${f.stars} of 5 stars, ${pieceById(f.piece).short.toLowerCase()}`), h('span', {}, f.text), h('span', {}, f.name)), h('span', { class: 'state' }, f.shown ? 'On the site' : 'Hidden'), h('div', { class: 'do' }, h('button', { class: 'btn small' + (f.shown ? ' quiet' : ''), type: 'button', onclick: () => set(f.id, !f.shown) }, f.shown ? 'Hide' : 'Show on site')))))];
}

function visitors(s) {
  const rows = PIECES.map((p) => ({ p, seen: s.views[p.id] || 0, bought: s.orders.filter((o) => o.piece === p.id && o.status !== 'cancelled').length })).sort((a, b) => b.seen - a.seen);
  const top = Math.max(1, ...rows.map((r) => r.seen)), gap = rows.filter((r) => r.seen >= top / 2).sort((a, b) => a.bought / a.seen - b.bought / b.seen)[0];
  return [h('h2', {}, 'What people look at'), gap && h('p', {}, `The ${gap.p.short.toLowerCase()} gets a lot of looks and few orders. A clearer photo, a size or a lower price may help.`),
    h('table', { class: 'bars' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Piece'), h('th', { scope: 'col' }, 'Times opened'), h('th', { scope: 'col', class: 'num' }, 'Orders'))),
      h('tbody', {}, ...rows.map((r) => h('tr', { title: `${r.p.name}: opened ${r.seen} times, ordered ${plural(r.bought, 'time')}` }, h('th', { scope: 'row' }, r.p.short), h('td', {}, h('span', { class: 'bar', style: `width:${(r.seen / top) * 82}%` }), h('span', { class: 'v' }, String(r.seen))), h('td', { class: 'num' }, String(r.bought)))))),
    h('p', { class: 'note' }, 'Sample numbers, plus what you open in this browser.')];
}

function excel(s) {
  const cutoff = addWeeks(weekStart(today()), -13), old = s.orders.filter((o) => (o.status === 'done' || o.status === 'cancelled') && o.week < cutoff);
  const download = (items, name) => { const url = URL.createObjectURL(new Blob([toCsv(items, (id) => pieceById(id).name)], { type: 'text/csv;charset=utf-8' })); h('a', { href: url, download: `${name}-${today()}.csv` }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000); };
  const byDate = (a, b) => a.createdAt - b.createdAt;
  return [h('section', {}, h('h2', {}, 'All orders'), h('p', {}, `${plural(s.orders.length, 'order')} in one file that opens in Excel.`), h('button', { class: 'btn', type: 'button', onclick: () => download([...s.orders].sort(byDate), 'all-orders') }, 'Download for Excel')),
    h('section', {}, h('h2', {}, 'Clear out old orders'), h('p', {}, old.length ? `${plural(old.length, 'finished order')} from more than three months ago. They go into an Excel file first, then leave this list.` : 'No finished orders older than three months.'),
      old.length > 0 && h('button', { class: 'btn', type: 'button', onclick: () => { const before = s.orders, codes = new Set(old.map((o) => o.code)); download(old.sort(byDate), 'old-orders'); update((x) => ({ ...x, orders: x.orders.filter((o) => !codes.has(o.code)) })); toast(`${plural(codes.size, 'order')} saved to Excel and removed here.`, () => update((x) => ({ ...x, orders: before }))); } }, 'Download and remove'))];
}

function settings(s) {
  const v = s.settings;
  const number = (key, label, help, min, max) => h('label', { class: 'field' }, label, h('input', { type: 'number', value: String(v[key]), min, max, inputmode: 'numeric', onchange: (e) => { const n = Math.round(Number(e.target.value)); if (!e.target.value || n < min || n > max) { e.target.value = v[key]; return toast(`Choose a number from ${min} to ${max}.`); } patch({ [key]: n }); toast('Saved.'); } }), h('small', {}, help));
  return [h('form', { class: 'stack settings', onsubmit: (e) => e.preventDefault() },
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: v.accepting, onchange: (e) => { patch({ accepting: e.target.checked }); toast(e.target.checked ? 'New orders are open.' : 'New orders are paused.'); } }), 'Take new orders'),
    h('label', { class: 'field' }, 'Your email', h('input', { type: 'email', value: v.email, onchange: (e) => { if (!e.target.value.trim() || !e.target.checkValidity()) { e.target.value = v.email; return toast('That is not a full email address.'); } patch({ email: e.target.value.trim() }); toast('Saved.'); } }), h('small', {}, 'Big orders are sent here.')),
    number('perWeek', 'Orders you can make in a week', 'When a week is full, the next order goes to the week after.', 1, 24),
    number('maxPieces', 'Most pieces in one order', 'Anything larger is sent to your email instead.', 1, 100),
    number('weeksAhead', 'Weeks open for booking', 'How far ahead customers can book.', 1, 8),
    number('notice', 'Weeks of notice', '1 means the soonest slot is next week.', 0, 8))];
}

function art() { document.querySelectorAll('canvas[data-piece]').forEach((c) => { if (c.clientWidth) drawPiece(c, c.dataset.piece, c.dataset.colour); }); }
function draw() {
  const s = load(), waiting = s.feedback.filter((f) => !f.shown).length;
  $('#tabs').replaceChildren(...Object.entries(TABS).map(([id, [name]]) => h('button', { role: 'tab', type: 'button', id: 'tab-' + id, 'aria-selected': String(id === tab), 'aria-controls': 'panel', tabindex: id === tab ? '0' : '-1', onclick: () => go(id), onkeydown: (e) => { const ids = Object.keys(TABS), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { go(ids[(ids.indexOf(id) + d + ids.length) % ids.length]); $('#tab-' + tab).focus(); } } }, name + (id === 'feedback' && waiting ? ` (${waiting})` : ''))));
  $('#panel').setAttribute('aria-labelledby', 'tab-' + tab);
  $('#panel').replaceChildren(...TABS[tab][1](s).filter(Boolean)); art();
}
function go(id) { tab = id; history.replaceState(null, '', '#' + id); draw(); }
$('#reset').addEventListener('click', () => { reset(); toast('The sample is back to the start.'); });
draw(); onChange(draw);
