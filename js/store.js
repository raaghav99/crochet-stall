// Preview storage: everything lives in this browser only. The real site swaps this file for calls to the server and database.
import { weekStart, addWeeks } from './queue.js';
import { PIECES } from './config.js';

const KEY = 'crochet-stall-preview-1';
let memory = null; // used when the browser blocks storage
export const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => 'ACDEFGHJKMNPQRTUVWXY34679'[n % 25]).join('');

function sample() {
  const week = weekStart(today()), names = ['Asha', 'Kabir', 'Meera', 'Dev', 'Nisha', 'Rohan', 'Tara', 'Imran', 'Leela', 'Joy', 'Farah', 'Arjun', 'Pia', 'Neel', 'Zoya', 'Om', 'Ria', 'Sam', 'Uma', 'Yash', 'Isha'];
  const orders = [], t0 = Date.parse(week) - 14 * 86400000;
  const add = (offset, piece, qty, status, note = '') => {
    const i = orders.length, p = PIECES.find((x) => x.id === piece), name = names[i % names.length];
    orders.push({ code: 'TRY' + String(i + 1).padStart(3, '0'), piece, colour: p.colours[i % 3][0], qty, name, contact: name.toLowerCase() + '@example.com', note, week: addWeeks(week, offset), status, createdAt: (offset < 0 ? Date.parse(addWeeks(week, offset)) : t0) + i * 5400000, sample: true });
  };
  add(0, 'octopus', 1, 'done'); add(0, 'tulip', 5, 'ready', 'Tie them together with a ribbon'); add(0, 'strawberry', 2, 'making'); add(0, 'bunny', 1, 'making', 'Name on the scarf: Anu'); add(0, 'coasters', 1, 'new');
  add(1, 'tote', 1, 'new'); add(1, 'tulip', 3, 'new'); add(1, 'strawberry', 4, 'new'); add(1, 'octopus', 2, 'new', 'Two different colours if possible'); add(1, 'tulip', 1, 'new'); add(1, 'coasters', 2, 'new');
  add(2, 'bunny', 1, 'new'); add(2, 'tulip', 10, 'new'); add(2, 'strawberry', 1, 'new'); add(2, 'octopus', 1, 'new'); add(3, 'tote', 1, 'new');
  add(-15, 'tulip', 2, 'done'); add(-15, 'octopus', 1, 'done'); add(-16, 'strawberry', 6, 'done'); add(-4, 'tulip', 4, 'done'); add(-3, 'coasters', 1, 'done');
  return {
    madeIn: week, orders,
    settings: { email: 'orders@example.com', perWeek: 6, maxPieces: 10, weeksAhead: 5, notice: 1, accepting: true, closedWeeks: [] },
    feedback: [{ id: 'f1', piece: 'octopus', name: 'Sample customer', stars: 5, text: 'This is a sample message. Real ones arrive here first, and appear on the site only after you press Show.', shown: false }],
    views: { tulip: 312, octopus: 188, strawberry: 241, bunny: 296, coasters: 74, tote: 133 },
  };
}
export function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.settings && s.madeIn === weekStart(today())) return s; } catch { if (memory) return memory; }
  const s = memory ?? sample(); keep(s); return s;
}
function keep(s) { memory = s; try { localStorage.setItem(KEY, JSON.stringify(s)); memory = null; } catch { /* stays in memory */ } }
export function update(change) { const s = change(load()); keep(s); dispatchEvent(new Event('stall-change')); return s; }
export const reset = () => update(sample);
export const onChange = (fn) => { addEventListener('stall-change', fn); addEventListener('storage', (e) => e.key === KEY && fn()); };
export const countView = (piece) => update((s) => ({ ...s, views: { ...s.views, [piece]: (s.views[piece] || 0) + 1 } }));
