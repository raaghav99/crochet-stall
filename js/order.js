// The order window, shared by all three looks. Each look restyles it through the colours and fonts in its own CSS.
import { PIECES, pieceById, money } from './config.js';
import { drawPiece } from './yarn.js';
import { bookableWeeks, nextSlot, placeOrder } from './queue.js';
import { load, update, today, newCode, countView } from './store.js';
import { h, $, dayLong } from './dom.js';

let box, chosen, week;
const ERRORS = {
  missing: 'Add your name and an email or phone number, so the order can reach you.',
  taken: 'Someone has just taken that slot. Pick another week.',
};
const colourHex = (name) => (pieceById(chosen).colours.find((c) => c[0] === name) || pieceById(chosen).colours[0])[1];
const val = (n) => box.querySelector(`[name="${n}"]:checked, input[type="number"][name="${n}"], select[name="${n}"], textarea[name="${n}"], input:not([type="radio"])[name="${n}"]`)?.value ?? '';

function mailLink() {
  const p = pieceById(chosen), body = `Hello,\n\nI would like to order:\n${val('qty')} x ${p.name}, ${val('colour')}\n\nI need it by:\n${val('note') ? 'Note: ' + val('note') + '\n' : ''}\nMy name: ${val('name')}\nMy phone or email: ${val('contact')}\n`;
  return `mailto:${encodeURIComponent(load().settings.email)}?subject=${encodeURIComponent(`Big order: ${val('qty')} x ${p.short}`)}&body=${encodeURIComponent(body)}`;
}
function refresh() {
  const s = load(), qty = Number(val('qty')), p = pieceById(chosen), big = qty > s.settings.maxPieces, soonest = nextSlot(s, today());
  drawPiece($('.order-art', box), chosen, colourHex(val('colour')));
  $('.order-total', box).textContent = qty > 0 ? money(p.price * qty) : '';
  const byMail = big || !soonest, slot = $('.order-slot', box);
  $('.order-week', box).hidden = byMail;
  slot.textContent = big ? `More than ${s.settings.maxPieces} pieces needs its own plan. Send an email and you will get a date and a price back.`
    : !s.settings.accepting ? 'New orders are paused right now. Send an email to ask about the next opening.'
      : !soonest ? 'Every slot is booked for now. Send an email to ask about the next opening.' : '';
  slot.hidden = !slot.textContent;
  $('.order-send', box).hidden = byMail; const mail = $('.order-mail', box); mail.hidden = !byMail; if (byMail) mail.href = mailLink();
}
function send(e) {
  e.preventDefault();
  let result;
  update((s) => { result = placeOrder(s, { piece: chosen, colour: val('colour'), qty: val('qty'), name: val('name'), contact: val('contact'), note: val('note'), week: val('week') }, today(), { code: newCode(), now: Date.now() }); return result.state || s; });
  if (result.error) { $('.order-error', box).textContent = ERRORS[result.error] || ''; if (result.error === 'taken') weeks(); return refresh(); }
  const o = result.order;
  box.replaceChildren(h('div', { class: 'order-done' },
    h('canvas', { class: 'order-art', 'aria-hidden': 'true' }),
    h('h2', { id: 'order-title', tabindex: '-1' }, 'Your slot is booked'),
    h('p', {}, `Your ${pieceById(o.piece).short.toLowerCase()} will be made in the week of ${dayLong(o.week)}.`),
    h('p', { class: 'order-code' }, 'Order number ', h('strong', {}, o.code)),
    h('p', { class: 'order-small' }, 'This is a preview, so the order is saved only in this browser.'),
    h('div', { class: 'order-actions' }, h('a', { class: 'btn', href: `track.html?order=${o.code}` }, 'See this order'), h('button', { class: 'btn quiet', type: 'button', onclick: () => box.close() }, 'Close'))));
  drawPiece($('.order-art', box), o.piece, colourHex(o.colour)); $('#order-title', box).focus();
}
function weeks() {
  const s = load(), sel = $('select[name="week"]', box), open = bookableWeeks(s, today()).filter((w) => w.free > 0);
  sel.replaceChildren(...open.map((w, i) => h('option', { value: w.week }, `${dayLong(w.week)}${i ? '' : ' (soonest)'}`)));
  if (open.some((w) => w.week === week)) sel.value = week;
}
function colours() {
  $('.order-colours', box).replaceChildren(h('legend', {}, 'Colour'), ...pieceById(chosen).colours.map(([name, hex], i) => h('label', { class: 'swatch' }, h('input', { type: 'radio', name: 'colour', value: name, checked: i === 0 }), h('span', { style: `--c:${hex}` }), name)));
}
/** Opens the order window. Without a piece, the customer picks one inside it. */
export function openOrder({ piece, colour, week: wanted } = {}) {
  chosen = piece || PIECES[0].id; week = wanted;
  if (!box) { box = h('dialog', { class: 'order', 'aria-labelledby': 'order-title' }); box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); document.body.append(box); }
  box.replaceChildren(h('form', { oninput: () => { $('.order-error', box).textContent = ''; refresh(); }, onsubmit: send, novalidate: true },
    h('div', { class: 'order-side' }, h('canvas', { class: 'order-art', 'aria-hidden': 'true' }), h('p', { class: 'order-total', 'aria-live': 'polite' })),
    h('div', { class: 'order-main' },
      h('h2', { id: 'order-title' }, 'Place an order'),
      h('label', { class: 'field' }, 'Piece', h('select', { name: 'piece', onchange: (e) => { chosen = e.target.value; colours(); countView(chosen); refresh(); } }, ...PIECES.map((p) => h('option', { value: p.id, selected: p.id === chosen }, `${p.name}, ${money(p.price)}`)))),
      h('fieldset', { class: 'order-colours' }),
      h('div', { class: 'pair' }, h('label', { class: 'field' }, 'How many', h('input', { type: 'number', name: 'qty', min: '1', value: '1', inputmode: 'numeric' })), h('label', { class: 'field order-week' }, 'Made in the week of', h('select', { name: 'week' }))),
      h('p', { class: 'order-slot', 'aria-live': 'polite' }),
      h('label', { class: 'field' }, 'Your name', h('input', { name: 'name', autocomplete: 'name' })),
      h('label', { class: 'field' }, 'Email or phone', h('input', { name: 'contact', autocomplete: 'email' })),
      h('label', { class: 'field' }, 'Anything to add? (optional)', h('textarea', { name: 'note', rows: '2', maxlength: '400' })),
      h('p', { class: 'order-error', role: 'alert' }),
      h('div', { class: 'order-actions' }, h('button', { class: 'btn order-send' }, 'Place order'), h('a', { class: 'btn order-mail', hidden: true }, 'Email this order'), h('button', { class: 'btn quiet', type: 'button', onclick: () => box.close() }, 'Cancel')))));
  colours(); weeks();
  if (colour) { const r = [...box.querySelectorAll('[name="colour"]')].find((x) => x.value === colour); if (r) r.checked = true; }
  box.showModal(); refresh(); countView(chosen);
}
/** Feedback the owner chose to show. The section stays hidden until there is some. */
export function showFeedback(section) {
  const list = load().feedback.filter((f) => f.shown); section.hidden = !list.length;
  $('.said', section).replaceChildren(...list.map((f) => h('blockquote', {}, h('p', {}, f.text), h('footer', {}, `${f.name}, ${pieceById(f.piece).short.toLowerCase()}`))));
}
