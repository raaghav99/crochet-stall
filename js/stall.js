import { PIECES, money } from './config.js';
import { drawPiece } from './yarn.js';
import { bookableWeeks, nextSlot } from './queue.js';
import { load, today, onChange } from './store.js';
import { openOrder, showFeedback } from './order.js';
import { h, $, dayLong, plural, onResize } from './dom.js';

function board() {
  const s = load(), next = nextSlot(s, today()), w = next && bookableWeeks(s, today()).find((x) => x.week === next);
  $('#board').replaceChildren(...(w ? ['Next free week', h('strong', {}, dayLong(next)), `${plural(w.free, 'slot')} left`] : ['New orders', h('strong', {}, s.settings.accepting ? 'All booked' : 'Paused'), 'Ask by email']));
  $('#bigtext').textContent = `Orders over ${s.settings.maxPieces} pieces are planned by email, so the date is one that will hold.`;
  $('#bigmail').href = `mailto:${encodeURIComponent(s.settings.email)}?subject=${encodeURIComponent('Big order')}`;
  showFeedback($('#feedback'));
}
$('#shelves').append(...PIECES.map((p) => h('li', {}, h('button', { class: 'item', type: 'button', onclick: () => openOrder({ piece: p.id }), 'aria-label': `Order ${p.name}, ${money(p.price)}` }, h('canvas', {}), h('span', { class: 'plank' }), h('span', { class: 'tag' }, p.short, h('b', {}, money(p.price)))))));
const draw = () => document.querySelectorAll('.item canvas').forEach((c, i) => drawPiece(c, PIECES[i].id, PIECES[i].colours[0][1]));
board(); draw(); onChange(board); onResize(draw);
