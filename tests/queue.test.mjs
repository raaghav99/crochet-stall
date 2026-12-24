import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as q from '../js/queue.js';

const today = '2026-12-24'; // a Thursday
const base = (s = {}) => ({ settings: { perWeek: 2, maxPieces: 10, weeksAhead: 3, notice: 1, accepting: true, closedWeeks: [], ...s }, orders: [] });
let n = 0;
const add = (state, extra = {}) => q.placeOrder(state, { piece: 'tulip', qty: 1, name: 'A', contact: 'a@example.com', ...extra }, today, { code: 'C' + ++n, now: n });
const fill = (state, count) => { for (let i = 0; i < count; i++) state = add(state).state; return state; };

test('weeks start on Monday, across a year end', () => {
  assert.equal(q.weekStart('2026-12-24'), '2026-12-21');
  assert.equal(q.weekStart('2026-12-21'), '2026-12-21');
  assert.equal(q.weekStart('2026-12-27'), '2026-12-21');
  assert.equal(q.addWeeks('2026-12-28', 1), '2027-01-04');
});
test('orders fill the soonest week, then the next one', () => {
  const s = fill(base(), 3);
  assert.deepEqual(s.orders.map((o) => o.week), ['2026-12-28', '2026-12-28', '2027-01-04']);
});
test('a full calendar refuses, and a cancelled order frees its slot', () => {
  let s = fill(base(), 6);
  assert.equal(add(s).error, 'full');
  s = q.setStatus(s, s.orders[0].code, 'cancelled');
  assert.equal(add(s).order.week, '2026-12-28');
});
test('a finished order still counts against its week', () => {
  let s = fill(base(), 2);
  s = q.setStatus(s, s.orders[0].code, 'done');
  assert.equal(add(s).order.week, '2027-01-04');
});
test('a customer can pick a later week, but not a full, closed or unlisted one', () => {
  const s = fill(base({ closedWeeks: ['2027-01-04'] }), 2);
  assert.equal(add(s, { week: '2027-01-11' }).order.week, '2027-01-11');
  for (const week of ['2026-12-28', '2027-01-04', '2027-03-01', '2026-12-21']) assert.equal(add(s, { week }).error, 'taken');
});
test('big, incomplete and paused orders are refused', () => {
  assert.equal(add(base(), { qty: 11 }).error, 'big');
  assert.equal(add(base(), { qty: 10 }).error, undefined);
  for (const bad of [{ qty: 0 }, { qty: 1.5 }, { name: '  ' }, { contact: '' }]) assert.equal(add(base(), bad).error, 'missing');
  assert.equal(add(base({ accepting: false })).error, 'paused');
});
test('closing a week moves its orders to the next free slots and nothing else', () => {
  let s = fill(base(), 3);
  s = { ...s, settings: { ...s.settings, closedWeeks: ['2026-12-28'] } };
  assert.equal(q.displaced(s, today).length, 2);
  s = q.moveDisplaced(s, today);
  assert.deepEqual(s.orders.map((o) => o.week), ['2027-01-04', '2027-01-11', '2027-01-04']);
  assert.equal(q.displaced(s, today).length, 0);
});
test('lowering capacity displaces the newest order', () => {
  let s = fill(base(), 2);
  s = { ...s, settings: { ...s.settings, perWeek: 1 } };
  assert.deepEqual(q.displaced(s, today).map((o) => o.code), [s.orders[1].code]);
});
test('late orders and place in the queue', () => {
  let s = fill(base(), 3);
  assert.equal(q.ahead(s, s.orders[2].code), 2);
  s = q.setStatus(s, s.orders[0].code, 'done');
  assert.equal(q.ahead(s, s.orders[2].code), 1);
  assert.equal(q.late(s, today).length, 0);
  assert.deepEqual(q.late(s, '2027-01-05').map((o) => o.code), [s.orders[1].code]);
});
test('the Excel file quotes text and defuses formulas', () => {
  const s = add(base(), { name: '=HYPERLINK("x")', note: 'red, please' }).state;
  const csv = q.toCsv(s.orders);
  assert.ok(csv.startsWith('\ufeffOrder,'));
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`) && csv.includes('"red, please"'));
});
