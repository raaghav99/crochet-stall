// The queue. Pure functions with no browser or storage in them, so the same file can run on the server later.
// One order takes one slot. A week has settings.perWeek slots. A customer's week never moves unless the owner moves it.
const DAY = 86400000;
const iso = (d) => d.toISOString().slice(0, 10);
export const STATUSES = ['new', 'making', 'ready', 'done'];

/** Monday of the week that holds this calendar day ("2026-12-24" -> "2026-12-21"). */
export function weekStart(day) {
  const d = new Date(day + 'T00:00:00Z');
  return iso(new Date(d - ((d.getUTCDay() + 6) % 7) * DAY));
}
export const addWeeks = (week, n) => iso(new Date(Date.parse(week + 'T00:00:00Z') + n * 7 * DAY));

const holdsSlot = (o) => o.status !== 'cancelled';
const isOpen = (o) => holdsSlot(o) && o.status !== 'done';
const byAge = (a, b) => a.createdAt - b.createdAt;

export function weekInfo(state, week) {
  const { perWeek, closedWeeks } = state.settings;
  const orders = state.orders.filter((o) => o.week === week && holdsSlot(o)).sort(byAge);
  const closed = closedWeeks.includes(week);
  return { week, closed, orders, slots: perWeek, free: closed ? 0 : Math.max(0, perWeek - orders.length) };
}

/** The weeks a customer can book, soonest first. */
export function bookableWeeks(state, today) {
  const { notice, weeksAhead } = state.settings;
  const first = addWeeks(weekStart(today), notice);
  return Array.from({ length: weeksAhead }, (_, i) => weekInfo(state, addWeeks(first, i)));
}
export function nextSlot(state, today) {
  if (!state.settings.accepting) return null;
  return bookableWeeks(state, today).find((w) => w.free > 0)?.week ?? null;
}

/** Books an order. Returns { state, order } or { error }: missing | big | paused | full | taken. */
export function placeOrder(state, input, today, { code, now }) {
  const qty = Number(input.qty);
  if (!input.piece || !input.name?.trim() || !input.contact?.trim() || !Number.isInteger(qty) || qty < 1) return { error: 'missing' };
  if (qty > state.settings.maxPieces) return { error: 'big' };
  if (!state.settings.accepting) return { error: 'paused' };
  const soonest = nextSlot(state, today);
  if (!soonest) return { error: 'full' };
  if (input.week && !bookableWeeks(state, today).some((w) => w.week === input.week && w.free > 0)) return { error: 'taken' };
  const order = {
    code, piece: input.piece, colour: input.colour || '', qty, name: input.name.trim(), contact: input.contact.trim(),
    note: (input.note || '').trim(), week: input.week || soonest, status: 'new', createdAt: now,
  };
  return { state: { ...state, orders: [...state.orders, order] }, order };
}

export function setStatus(state, code, status) {
  return { ...state, orders: state.orders.map((o) => (o.code === code ? { ...o, status } : o)) };
}

/** Orders that no longer fit: unfinished work in a closed week, or beyond the week's slots (newest first out). */
export function displaced(state, today) {
  const from = weekStart(today);
  const weeks = [...new Set(state.orders.filter((o) => isOpen(o) && o.week >= from).map((o) => o.week))].sort();
  return weeks.flatMap((week) => {
    const w = weekInfo(state, week);
    if (w.closed) return w.orders.filter(isOpen);
    const over = w.orders.length - w.slots;
    return over > 0 ? w.orders.filter(isOpen).slice(-over) : [];
  });
}
/** Gives each displaced order the first free slot after its old week, oldest order first. Searches up to a year ahead. */
export function moveDisplaced(state, today) {
  let next = state;
  for (const o of displaced(state, today).sort(byAge)) {
    for (let i = 1; i <= 52; i++) {
      const week = addWeeks(o.week, i);
      if (weekInfo(next, week).free > 0) {
        next = { ...next, orders: next.orders.map((x) => (x.code === o.code ? { ...x, week } : x)) };
        break;
      }
    }
  }
  return next;
}

/** Unfinished orders whose week has passed. */
export const late = (state, today) => state.orders.filter((o) => isOpen(o) && o.week < weekStart(today)).sort((a, b) => a.week.localeCompare(b.week) || byAge(a, b));

/** How many unfinished orders are made before this one. */
export function ahead(state, code) {
  const me = state.orders.find((o) => o.code === code);
  if (!me) return 0;
  return state.orders.filter((o) => o.code !== code && (o.status === 'new' || o.status === 'making') && (o.week < me.week || (o.week === me.week && o.createdAt < me.createdAt))).length;
}

/** A file Excel opens directly. Cells that start like a formula are made plain text, since customers type into them. */
export function toCsv(orders, pieceName = (id) => id) {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const rows = orders.map((o) => [o.code, iso(new Date(o.createdAt)), o.week, o.status, pieceName(o.piece), o.colour, o.qty, o.name, o.contact, o.note]);
  return '\ufeff' + [['Order', 'Ordered on', 'Week of', 'Status', 'Piece', 'Colour', 'How many', 'Name', 'Contact', 'Note'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}
