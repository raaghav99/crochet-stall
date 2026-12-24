import { PIECES, money } from './config.js';
import { drawPiece } from './yarn.js';
import { nextSlot } from './queue.js';
import { load, today, onChange } from './store.js';
import { openOrder, showFeedback } from './order.js';
import { h, $, dayLong, onResize } from './dom.js';

const FIELD = { tulip: ['#F9C3D6', '#3A0E2A'], octopus: ['#FFCB3D', '#1F2A44'], strawberry: ['#BFE5CC', '#123524'], bunny: ['#B3174F', '#FFE9EF'], coasters: ['#1E5B41', '#FFF1C9'], tote: ['#A9D3EE', '#2B1236'] };
const picked = Object.fromEntries(PIECES.map((p) => [p.id, p.colours[0]]));
$('#pages').append(...PIECES.map((p) => {
  const art = h('canvas', { class: 'art', role: 'img', 'aria-label': `Drawing of the ${p.short.toLowerCase()}` });
  return h('section', { class: 'one', style: `--field:${FIELD[p.id][0]};--ink:${FIELD[p.id][1]}` },
    h('div', {}, h('h2', {}, p.name), h('p', { class: 'about' }, p.about),
      h('fieldset', { class: 'dots' }, h('legend', {}, 'Colour'), ...p.colours.map((c, i) => h('label', { class: 'swatch' }, h('input', { type: 'radio', name: 'c-' + p.id, checked: i === 0, onchange: () => { picked[p.id] = c; drawPiece(art, p.id, c[1]); } }), h('span', { style: `--c:${c[1]}` }), c[0]))),
      h('button', { class: 'btn', type: 'button', onclick: () => openOrder({ piece: p.id, colour: picked[p.id][0] }) }, `Order for ${money(p.price)}`)), art);
}));
const draw = () => document.querySelectorAll('.art').forEach((c, i) => drawPiece(c, PIECES[i].id, picked[PIECES[i].id][1]));
function text() {
  const s = load(), next = nextSlot(s, today());
  $('#next').textContent = next ? `Made to order by one person. Next free week: ${dayLong(next)}.` : s.settings.accepting ? 'Every slot is booked for now.' : 'New orders are paused for now.';
  $('#bigtext').textContent = `More than ${s.settings.maxPieces} pieces? Send an email and you will get a date and a price back.`;
  $('#bigmail').href = `mailto:${encodeURIComponent(s.settings.email)}?subject=${encodeURIComponent('Big order')}`; showFeedback($('#feedback'));
}
text(); draw(); onChange(text); onResize(draw);
