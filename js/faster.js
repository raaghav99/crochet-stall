import { drawPiece, drawBall, ballStitches, drawSewing } from './yarn.js';
import { STAGES, oneByOne, inBatches, withHelper, slowest, asTime } from './faster-plan.js';
import { h, $, calm, onResize } from './dom.js';

const COUNT = 6, BLUE = '#2F8FC4', KEY = 'crochet-stall-times-1';
const LABEL = { crochet: 'Crochet', stuff: 'Stuffing', sew: 'Sewing', pack: 'Packing', swap: 'Changing over' };
const EXAMPLE = { crochet: 90, stuff: 10, sew: 25, pack: 10, swap: 5 };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let saved = read();
const store = (v) => { saved = { ...saved, ...v }; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* kept for this visit only */ } };
const minutes = () => ({ ...EXAMPLE, ...saved.minutes });

/** Runs tick(0..1) over ms, once the element is on screen. Returns a function that starts it again. */
function play(el, ms, tick) {
  let frame, started = false;
  const run = () => { cancelAnimationFrame(frame); started = true; if (calm()) return tick(1); let t0; const step = (now) => { t0 ??= now; const p = Math.min(1, (now - t0) / ms); tick(p); if (p < 1) frame = requestAnimationFrame(step); }; frame = requestAnimationFrame(step); };
  tick(0); new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); if (!started) run(); } }, { threshold: 0.35 }).observe(el);
  return run;
}

// The race
const WAYS = [['One at a time', oneByOne], ['In batches', inBatches], ['You crochet, a helper finishes', withHelper]];
let lanes = [], longest = 1;
function build() {
  const m = minutes(); lanes = WAYS.map(([name, plan]) => ({ name, ...plan(m, COUNT) })); longest = Math.max(1, ...lanes.map((l) => l.total));
  $('#race').replaceChildren(...lanes.map((l, i) => {
    const two = l.segments.some((s) => s.who);
    l.track = h('div', { class: 'track' + (two ? ' two' : ''), 'aria-hidden': 'true' }, ...l.segments.map((s) => h('i', { class: `${s.stage === 'swap' ? 'swap' : ''} w${s.who}`, style: `left:${(s.from / longest) * 100}%;width:${((s.to - s.from) / longest) * 100}%;--c:var(--${s.stage})`, title: `${LABEL[s.stage]}, ${asTime(s.to - s.from)}` })));
    l.clock = h('p', { class: 'clock' }); l.doing = h('p', { class: 'doing' }); l.saved = h('p', { class: 'saved' }); l.toys = Array.from({ length: COUNT }, () => h('canvas', {}));
    return h('section', { class: 'lane' }, h('h3', {}, l.name), l.clock, l.doing, l.saved, h('div', { class: 'made', 'aria-hidden': 'true' }, ...l.toys), l.track);
  }));
  drawToys();
  const [a, b, c] = lanes; $('#sum').textContent = `Six pieces: ${asTime(a.total)} one at a time, ${asTime(b.total)} in batches, ${asTime(c.total)} with a helper.`;
}
const drawToys = () => lanes.forEach((l) => l.toys.forEach((c) => drawPiece(c, 'octopus', BLUE)));
function race(p) {
  const now = p * longest;
  lanes.forEach((l, i) => {
    const t = Math.min(now, l.total), made = l.done.filter((d) => d <= t + 1e-6).length, over = t >= l.total;
    l.track.style.clipPath = `inset(0 ${100 - (t / longest) * 100}% 0 0)`; l.clock.textContent = asTime(t);
    l.toys.forEach((c, k) => c.classList.toggle('ok', k < made));
    const jobs = l.segments.filter((s) => s.from <= t && s.to > t).map((s) => LABEL[s.stage]);
    l.doing.textContent = over ? 'All six finished' : `${jobs.map((j, n) => (n ? j.toLowerCase() : j)).join(' and ') || 'Starting'}, ${made} finished`;
    const less = lanes[0].total - l.total; l.saved.textContent = over && i && less > 0 ? `${asTime(less)} sooner` : '';
  });
}
$('#keys').append(...[...STAGES, 'swap'].map((s) => h('li', {}, h('i', { style: `--c:${s === 'swap' ? '#A9B9C5' : `var(--${s})`}` }), LABEL[s])));
build(); let replay = play($('#race'), 14000, race); $('#again').addEventListener('click', () => replay());

// Her own times
const ADVICE = {
  crochet: 'Thicker yarn saves the most here, and so does a helper who takes over everything else.',
  stuff: 'Stuff a whole batch in one sitting, or give this job to a helper first.',
  sew: 'Look for patterns worked in one piece, and pin every part before sewing.',
  pack: 'Prepare bags and labels once a week, or give this job to a helper first.',
};
function verdict() {
  const s = slowest(minutes()); $('#verdict').textContent = `${LABEL[s.stage]} is ${Math.round(s.share * 100)}% of the work${saved.minutes ? '' : ' in this example'}. ${ADVICE[s.stage]}`;
}
function fields() {
  const m = minutes();
  $('#times').replaceChildren(...[...STAGES, 'swap'].map((s) => h('label', { class: 'field' }, h('span', {}, h('i', { style: `--c:${s === 'swap' ? '#A9B9C5' : `var(--${s})`}` }), LABEL[s]), h('input', { type: 'number', name: s, min: '0', max: '1440', value: String(m[s]), inputmode: 'numeric', onchange: (e) => {
    const n = Math.round(Number(e.target.value)), next = { ...minutes(), [s]: n };
    if (e.target.value === '' || !(n >= 0 && n <= 1440) || STAGES.every((x) => !next[x])) { e.target.value = minutes()[s]; return; }
    store({ minutes: next }); changed();
  } }), h('small', {}, s === 'swap' ? 'minutes each time' : 'minutes a piece'))));
}
function changed() { build(); race(1); verdict(); }
$('#times').addEventListener('submit', (e) => e.preventDefault());

// Stopwatch. It keeps only start times, so locking the phone or closing the page does not stop it.
const ms = (t) => t.done.at(-1) + (t.since ? Date.now() - t.since : 0);
const clock = (v) => { const s = Math.floor(v / 1000), two = (n) => String(n).padStart(2, '0'); return `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };
function timer() {
  const t = saved.timer, box = $('#timer'), btn = (text, fn, quiet) => h('button', { class: 'btn' + (quiet ? ' quiet' : ''), type: 'button', onclick: fn }, text);
  if (!t) return box.replaceChildren(h('p', {}, 'Press start when you pick up the hook, then one button after each step.'), h('div', { class: 'controls' }, btn('Start timing a piece', () => { store({ timer: { done: [0], since: Date.now() } }); timer(); })));
  const at = t.done.length - 1, last = at === STAGES.length - 1;
  const next = () => {
    const done = [...t.done.slice(0, -1), ms(t)];
    if (!last) { store({ timer: { done: [...done, 0], since: Date.now() } }); return timer(); }
    store({ timer: null, minutes: { ...minutes(), ...Object.fromEntries(STAGES.map((s, i) => [s, Math.max(1, Math.round(done[i] / 60000))])) } });
    timer(); fields(); changed(); $('#verdict').scrollIntoView({ block: 'center' });
  };
  box.replaceChildren(h('div', {}, h('p', {}, LABEL[STAGES[at]] + (t.since ? '' : ', on a break')), h('p', { class: 'big', id: 'big' }, clock(ms(t)))),
    h('div', { class: 'controls' }, btn(last ? 'Finish' : `Done, start ${LABEL[STAGES[at + 1]].toLowerCase()}`, next), btn(t.since ? 'Take a break' : 'Carry on', () => { store({ timer: { done: [...t.done.slice(0, -1), ms(t)], since: t.since ? null : Date.now() } }); timer(); }, true), h('button', { class: 'linkish', type: 'button', onclick: () => { store({ timer: null }); timer(); } }, 'Stop without saving')));
}
setInterval(() => { if (saved.timer?.since && $('#big')) $('#big').textContent = clock(ms(saved.timer)); }, 500);
fields(); verdict(); timer();

// Thicker yarn
const S = 10.5; let ball = 0;
function yarn(p) {
  ball = p; const k = Number($('#size').value), a = ballStitches(S), b = ballStitches(S * k), n = Math.round(p * a), say = (made, all) => (made >= all ? `Finished in ${all.toLocaleString('en-IN')} stitches` : `${made.toLocaleString('en-IN')} stitches so far`);
  drawBall($('#thin'), '#D12A63', S, n); drawBall($('#thick'), '#D12A63', S * k, Math.min(n, b));
  $('#thinText').textContent = say(n, a); $('#thickText').textContent = say(Math.min(n, b), b);
  $('#sizeText').textContent = `${k} times bigger, ${Math.round((1 - b / a) * 100)}% fewer stitches`;
}
const roll = play($('#thin'), 9000, yarn); $('#size').addEventListener('input', () => roll());

// Sewing on the arms
let sewn = 0;
function sewing(p) { sewn = p * 6; const at = Math.floor(sewn), x = Math.min(1, (sewn - at) * 1.8); drawSewing($('#parts'), BLUE, at + x * x * (3 - 2 * x)); $('#partsText').textContent = p < 1 ? `${at} of 6 arms sewn` : 'Six arms to sew, every time'; }
play($('#parts'), 7500, sewing); drawSewing($('#whole'), BLUE, 6);
onResize(() => { drawToys(); yarn(ball); sewing(sewn / 6); drawSewing($('#whole'), BLUE, 6); });
