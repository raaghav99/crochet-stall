import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oneByOne, inBatches, withHelper, slowest, asTime } from '../js/faster-plan.js';
const m = { crochet: 90, stuff: 10, sew: 25, pack: 10, swap: 5 };

test('one by one pays for every change of work', () => { const p = oneByOne(m, 6); assert.equal(p.total, 6 * (135 + 20)); assert.equal(p.done[0], 155); });
test('batches pay for four changes in all, and finish everything at the end', () => { const p = inBatches(m, 6); assert.equal(p.total, 6 * 135 + 20); assert.equal(p.done[0], p.total - 50); assert.equal(p.segments.length, 8); });
test('a helper finishes pieces while she crochets the next', () => { const p = withHelper(m, 6); assert.equal(p.total, 5 + 6 * 90 + 60); assert.equal(p.done.length, 6); });
test('a helper slower than the hook becomes the queue', () => { const p = withHelper({ ...m, crochet: 20 }, 3); assert.equal(p.total, 25 + 3 * 60); });
test('nobody does two things at once', () => { for (const f of [oneByOne, inBatches, withHelper]) for (const who of [0, 1]) { const s = f(m, 5).segments.filter((x) => x.who === who); s.slice(1).forEach((x, i) => assert.ok(x.from >= s[i].to)); } });
test('slowest stage and times in words', () => { const s = slowest(m); assert.equal(s.stage, 'crochet'); assert.ok(Math.abs(s.share - 90 / 135) < 1e-9); assert.equal(asTime(930), '15 h 30 min'); assert.equal(asTime(120), '2 h'); assert.equal(asTime(0), '0 min'); });
