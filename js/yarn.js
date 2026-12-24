// Draws crochet stitch by stitch on a canvas. There are no product photos yet, so every piece on the site is made here.
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = (a) => `rgb(${a})`;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// l = 0 is the deepest gap between stitches, .5 the yarn itself, 1 the lit side
const tone = (c, l) => (l < 0.5 ? mix(mix(c, [34, 8, 44], 0.62), c, l * 2) : mix(c, [255, 252, 240], (l - 0.5) * 0.7));

function leaf(ctx, x, y, len, wid, ang, c, l) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = css(tone(c, l)); ctx.beginPath(); ctx.ellipse(0, 0, wid / 2, len / 2, 0, 0, 7); ctx.fill();
  ctx.fillStyle = css(tone(c, clamp(l + 0.2))); ctx.beginPath(); ctx.ellipse(-wid * 0.1, -len * 0.06, wid * 0.17, len * 0.32, 0, 0, 7); ctx.fill();
  ctx.restore();
}
function vee(ctx, x, y, s, squash, ang, c, l) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(squash, 1);
  leaf(ctx, -s * 0.25, 0, s * 1.12, s * 0.5, -0.5, c, l); leaf(ctx, s * 0.25, 0, s * 1.12, s * 0.5, 0.5, c, l * 0.92);
  ctx.restore();
}
const LIGHT = [-0.5, -0.62, 0.6];
const lightFor = (rot) => { const c = Math.cos(-rot), s = Math.sin(-rot); return [LIGHT[0] * c - LIGHT[1] * s, LIGHT[0] * s + LIGHT[1] * c, LIGHT[2]]; };

export const egg = (R) => (t) => R * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));

/** A stuffed shape worked in the round. r(t) is its radius from top (t=0) to bottom (t=1). colourAt(t) can add stripes. */
function solid(ctx, { x, y, h, r, rot = 0, c, s = 11, colourAt, upTo = Infinity }) {
  const base = rgb(c), L = lightFor(rot), rows = Math.max(3, Math.round(h / (s * 0.84)));
  const around = (t) => Math.max(6, Math.round((2 * Math.PI * r(t)) / (s * 0.98)));
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (upTo < Infinity) { // part-made: nothing shows below the round being worked
    let left = upTo, j = 0; while (j < rows && left >= around((j + 0.5) / rows)) left -= around((j++ + 0.5) / rows);
    ctx.beginPath(); ctx.rect(-h * 2, -h, h * 4, h / 2 + (j / rows) * h); ctx.clip();
  }
  ctx.fillStyle = css(tone(base, 0.1)); ctx.beginPath();
  for (let i = 0; i <= 40; i++) ctx.lineTo(-r(i / 40), (i / 40 - 0.5) * h);
  for (let i = 40; i >= 0; i--) ctx.lineTo(r(i / 40), (i / 40 - 0.5) * h);
  ctx.fill();
  let used = 0;
  for (let j = 0; j < rows; j++) {
    const t = (j + 0.5) / rows, R = r(t), slope = (r(clamp(t + 0.03)) - r(clamp(t - 0.03))) / (0.06 * h);
    const len = Math.hypot(1, slope), n = around(t), col = colourAt ? rgb(colourAt(t) || c) : base;
    used += n; if (used > upTo) break;
    for (let k = 0; k < n; k++) {
      const th = (2 * Math.PI * (k + (j % 2) / 2)) / n, cz = Math.cos(th), sx = Math.sin(th);
      if (cz < 0.1) continue;
      const lit = (sx * L[0] - slope * L[1] + cz * L[2]) / len;
      vee(ctx, sx * R * 0.97, (t - 0.5) * h + R * 0.13 * (cz - 0.6), s, 0.35 + 0.65 * cz, sx * 0.12, col, clamp(0.2 + 0.62 * Math.max(0, lit)));
    }
  }
  ctx.restore();
}

const bezier = (p) => (t) => { const u = 1 - t; return [0, 1].map((i) => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]); };
/** A cord along a curve: stems, straps, arms. */
function cord(ctx, pts, rad, c, s = 9) {
  const at = bezier(pts), base = rgb(c), radius = typeof rad === 'function' ? rad : () => rad;
  const samples = Array.from({ length: 201 }, (_, i) => at(i / 200));
  ctx.strokeStyle = css(tone(base, 0.12)); ctx.lineCap = 'round';
  for (let i = 1; i < 201; i++) { ctx.lineWidth = radius(i / 200) * 2; ctx.beginPath(); ctx.moveTo(...samples[i - 1]); ctx.lineTo(...samples[i]); ctx.stroke(); }
  let travelled = 0, next = s * 0.4, row = 0;
  for (let i = 1; i < 201; i++) {
    const [ax, ay] = samples[i - 1], [bx, by] = samples[i];
    travelled += Math.hypot(bx - ax, by - ay);
    if (travelled < next) continue;
    next += s * 0.8; row++;
    const a = Math.atan2(by - ay, bx - ax), R = radius(i / 200), m = Math.max(2, Math.round((Math.PI * R) / s));
    for (let k = 0; k < m; k++) {
      const ph = Math.PI * ((k + 0.5) / m - 0.5) + (row % 2 ? 0.12 : -0.12), off = Math.sin(ph) * R, nx = -Math.sin(a), ny = Math.cos(a);
      const lit = Math.sin(ph) * (nx * LIGHT[0] + ny * LIGHT[1]) + Math.cos(ph) * LIGHT[2];
      vee(ctx, bx + nx * off, by + ny * off, s, 0.45 + 0.55 * Math.cos(ph), a - Math.PI / 2, base, clamp(0.22 + 0.62 * Math.max(0, lit)));
    }
  }
}

/** A flat round. ring(i) gives the colour of each round; flat < 1 lays it on a table. */
function round(ctx, x, y, R, ring, { s = 11, flat = 1, thick = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, flat);
  const rounds = Math.round(R / (s * 0.95));
  if (thick) { ctx.fillStyle = css(tone(rgb(ring(rounds - 1)), 0.08)); ctx.beginPath(); ctx.ellipse(0, thick / flat, R * 1.02, R * 1.02, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = css(tone(rgb(ring(rounds - 1)), 0.12)); ctx.beginPath(); ctx.arc(0, 0, R * 1.01, 0, 7); ctx.fill();
  for (let i = 0; i < rounds; i++) {
    const rr = (i + 0.5) * s * 0.95, n = Math.max(6, Math.round((2 * Math.PI * rr) / s)), c = rgb(ring(i));
    for (let k = 0; k < n; k++) { const a = (2 * Math.PI * (k + (i % 2) / 2)) / n; vee(ctx, Math.sin(a) * rr, -Math.cos(a) * rr, s, 1, a, c, 0.55 + 0.16 * Math.sin(a - 2.2)); }
  }
  ctx.restore();
}

/** A granny square centred on x,y. `done` rounds are worked (fractions allowed); the rest is left off. */
function granny(ctx, x, y, size, colours, done = colours.length) {
  const n = colours.length, step = size / 2 / (n + 0.25);
  ctx.save(); ctx.translate(x, y);
  for (let k = 1; k <= Math.ceil(done); k++) {
    const c = rgb(colours[k - 1]), d = k * step, part = clamp(done - k + 1);
    const total = 4 * (k + 1); let made = 0;
    for (let side = 0; side < 4; side++) {
      ctx.save(); ctx.rotate((side * Math.PI) / 2);
      for (let i = 0; i <= k; i++) {
        if (made++ / total >= part) continue;
        const u = (i / k) * 2 - 1, along = u * (d - step * 0.42), lean = Math.abs(u) === 1 ? u * 0.42 : 0;
        for (let f = -1; f <= 1; f++) leaf(ctx, along + f * step * 0.44, -d + step * 0.42 + Math.abs(f) * step * 0.05, step * 1.12, step * 0.5, lean + f * 0.14, c, 0.52 + 0.1 * Math.cos((side * Math.PI) / 2 + 0.6));
      }
      ctx.restore();
    }
  }
  if (done > 0) round(ctx, 0, 0, step * 0.42, () => colours[0], { s: step * 0.36 });
  ctx.restore();
}

/** The same square as a pattern chart: how crocheters write down a piece that is not made yet. */
function chart(ctx, x, y, size, rounds, colour) {
  const step = size / 2 / (rounds + 0.25);
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = colour; ctx.lineWidth = Math.max(1, step * 0.075); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, step * 0.3, 0, 7); ctx.stroke();
  for (let k = 1; k <= rounds; k++) for (let side = 0; side < 4; side++) {
    ctx.save(); ctx.rotate((side * Math.PI) / 2);
    for (let i = 0; i <= k; i++) {
      const u = (i / k) * 2 - 1;
      for (let f = -1; f <= 1; f++) {
        ctx.save(); ctx.translate(u * (k * step - step * 0.42) + f * step * 0.42, -k * step + step * 0.42); ctx.rotate((Math.abs(u) === 1 ? u * 0.42 : 0) + f * 0.16);
        const h = step * 0.34; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, -h); ctx.moveTo(-step * 0.1, -h); ctx.lineTo(step * 0.1, -h); ctx.moveTo(-step * 0.09, step * 0.05); ctx.lineTo(step * 0.09, -step * 0.06); ctx.stroke(); ctx.restore();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

const eye = (ctx, x, y, r) => { ctx.fillStyle = '#1d1020'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.32, 0, 7); ctx.fill(); };
const blush = (ctx, x, y, r) => { ctx.fillStyle = 'rgba(240,90,110,.38)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, 0, 7); ctx.fill(); };
const smile = (ctx, x, y, r) => { ctx.strokeStyle = '#1d1020'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, r, 0.25, Math.PI - 0.25); ctx.stroke(); };
const shadow = (ctx, x, y, rx, a = 0.2) => { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(20,6,30,${a * 1.7})`); g.addColorStop(1, 'rgba(20,6,30,0)'); ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.13); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill(); ctx.restore(); };
const GREEN = '#3E8B4F';

// Every piece is drawn in a 400 x 400 box and stands on y = 384.
const DRAW = {
  tulip(ctx, c) {
    shadow(ctx, 200, 384, 80);
    cord(ctx, [[204, 170], [198, 240], [212, 310], [200, 380]], 8.5, GREEN, 9);
    const blade = (R) => (t) => R * Math.sin(Math.PI * clamp(t * 0.97 + 0.01)) ** 0.8;
    solid(ctx, { x: 158, y: 292, h: 172, r: blade(19), rot: -0.42, c: GREEN, s: 9.5 });
    solid(ctx, { x: 246, y: 304, h: 146, r: blade(17), rot: 0.46, c: '#347A45', s: 9.5 });
    const petal = (R) => (t) => R * Math.sin(Math.PI * clamp(t * 0.985 + 0.01)) ** 0.62 * (0.74 + 0.36 * t);
    const back = css(tone(rgb(c), 0.32)).match(/\d+/g).map((v) => (+v).toString(16).padStart(2, '0')).join('');
    solid(ctx, { x: 200, y: 96, h: 142, r: petal(38), c: '#' + back, s: 10 });
    solid(ctx, { x: 164, y: 112, h: 152, r: petal(38), rot: -0.17, c, s: 10 });
    solid(ctx, { x: 238, y: 112, h: 152, r: petal(38), rot: 0.17, c, s: 10 });
    solid(ctx, { x: 201, y: 126, h: 136, r: petal(43), c, s: 10 });
  },
  octopus(ctx, c, off = () => [0, 0]) { // off(i) moves arm i away from the body, for the sewing animation
    shadow(ctx, 200, 380, 165);
    const arm = (p, i) => { ctx.save(); ctx.translate(...off(i)); cord(ctx, p, thin, c, 10); ctx.restore(); };
    const thin = (t) => 21 - 11 * t;
    [[[150, 262], [92, 270], [40, 300], [44, 350]], [[250, 262], [308, 270], [360, 300], [356, 350]], [[172, 270], [140, 320], [96, 330], [100, 372]], [[228, 270], [260, 320], [304, 330], [300, 372]]].forEach((p, i) => arm(p, i));
    [[[186, 272], [176, 330], [150, 340], [164, 374]], [[214, 272], [224, 330], [250, 340], [236, 374]]].forEach((p, i) => arm(p, i + 4));
    solid(ctx, { x: 200, y: 168, h: 238, r: (t) => 112 * Math.sqrt(Math.max(0, 1 - (2 * clamp(t * 0.93) - 1) ** 2)) * (1 - 0.14 * t), c, s: 12 });
    eye(ctx, 162, 196, 11.5); eye(ctx, 238, 196, 11.5); blush(ctx, 138, 220, 15); blush(ctx, 262, 220, 15); smile(ctx, 200, 204, 13);
  },
  strawberry(ctx, c) {
    shadow(ctx, 200, 386, 92);
    ctx.lineWidth = 8; ctx.strokeStyle = '#A77A1C'; ctx.beginPath(); ctx.arc(200, 48, 34, 0, 7); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#F7DD8C'; ctx.beginPath(); ctx.arc(199, 47, 34, 2.6, 5); ctx.stroke();
    cord(ctx, [[200, 80], [205, 95], [195, 108], [200, 128]], 6, GREEN, 7);
    const berry = (t) => 118 * Math.sin(Math.PI * Math.min(1, 0.03 + 0.97 * t)) ** 0.6 * (1.03 - 0.52 * t);
    solid(ctx, { x: 200, y: 250, h: 266, r: berry, c, s: 12 });
    for (let j = 0; j < 6; j++) for (let i = -3; i <= 3; i++) {
      const t = 0.26 + j * 0.115, R = berry(t), a = (i + (j % 2) / 2) * 0.62; if (Math.abs(a) > 1.25) continue;
      leaf(ctx, 200 + Math.sin(a) * R, 250 + (t - 0.5) * 266 + 6, 14, 7 * Math.cos(a) + 1.5, a * 0.2, rgb('#FFE9A8'), 0.62);
    }
    const sepal = (t) => 17 * Math.sin(Math.PI * clamp(0.12 + t * 0.88)) ** 0.8;
    [-1.32, 1.32, -0.86, 0.86, -0.3, 0.3].forEach((a) => solid(ctx, { x: 200 - Math.sin(a) * 50, y: 126 + Math.cos(a) * 40, h: 92, r: sepal, rot: a, c: GREEN, s: 9 }));
    round(ctx, 200, 126, 21, () => GREEN, { s: 9, flat: 0.6 });
  },
  bunny(ctx, c) {
    shadow(ctx, 200, 384, 130);
    const ear = (R) => (t) => R * Math.sin(Math.PI * clamp(0.08 + t * 0.86)) ** 0.6;
    solid(ctx, { x: 164, y: 76, h: 126, r: ear(20), rot: -0.13, c, s: 10 }); solid(ctx, { x: 239, y: 77, h: 124, r: ear(20), rot: 0.2, c, s: 10 });
    solid(ctx, { x: 200, y: 308, h: 142, r: (t) => 76 * Math.sin(Math.PI * clamp(0.16 + t * 0.78)) ** 0.55, c, s: 11 });
    cord(ctx, [[142, 268], [116, 286], [112, 312], [128, 330]], 15, c, 10); cord(ctx, [[258, 268], [284, 286], [288, 312], [272, 330]], 15, c, 10);
    solid(ctx, { x: 156, y: 362, h: 46, r: egg(34), c, s: 10 }); solid(ctx, { x: 244, y: 362, h: 46, r: egg(34), c, s: 10 });
    solid(ctx, { x: 200, y: 180, h: 136, r: egg(80), c, s: 11 });
    solid(ctx, { x: 200, y: 208, h: 48, r: egg(33), c: '#FBF4E8', s: 9 });
    eye(ctx, 160, 180, 9.5); eye(ctx, 240, 180, 9.5); blush(ctx, 142, 206, 13); blush(ctx, 258, 206, 13);
    ctx.fillStyle = '#C8456B'; ctx.beginPath(); ctx.ellipse(200, 198, 8, 6, 0, 0, 7); ctx.fill(); smile(ctx, 200, 205, 8);
    cord(ctx, [[222, 258], [240, 290], [238, 308], [246, 330]], 13, '#C8255E', 9);
    cord(ctx, [[138, 244], [168, 266], [232, 266], [262, 244]], 14, '#C8255E', 9);
  },
  coasters(ctx, c) {
    shadow(ctx, 200, 366, 190);
    const alt = ['#FFF6E4', c, '#FFF6E4'], ring = (a, b) => (i) => (i < 2 ? '#F5B81C' : i < 5 ? a : i < 7 ? b : a);
    round(ctx, 206, 316, 142, ring(alt[1], alt[0]), { s: 12.5, flat: 0.42, thick: 15 });
    round(ctx, 192, 288, 142, ring(alt[0], alt[1]), { s: 12.5, flat: 0.42, thick: 15 });
    round(ctx, 204, 260, 142, ring(alt[1], alt[0]), { s: 12.5, flat: 0.42, thick: 15 });
    ctx.save(); ctx.translate(206, 150); ctx.rotate(-0.12); round(ctx, 0, 0, 128, ring(alt[0], alt[1]), { s: 12.5 }); ctx.restore();
  },
  tote(ctx, c) {
    shadow(ctx, 200, 386, 160);
    cord(ctx, [[118, 150], [120, -28], [280, -28], [282, 150]], 11, c, 10);
    solid(ctx, { x: 200, y: 256, h: 256, r: (t) => 134 + 6 * Math.sin(Math.PI * t), c, s: 11 });
    const set = [['#F5B81C', '#FFF6E4', '#D12A63'], ['#FFF6E4', '#2F8FC4', '#F5B81C'], ['#D12A63', '#F5B81C', '#4C9A5B']];
    for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) granny(ctx, 200 + (q - 1) * 85, 258 + (r - 1) * 81, 80, set[(r + q * 2) % 3]);
  },
};

function prepare(canvas, box) {
  const w = canvas.clientWidth || 300, dpr = Math.min(2, window.devicePixelRatio || 1), px = Math.round(w * dpr);
  if (canvas.width !== px || canvas.height !== px) { canvas.width = px; canvas.height = px; }
  const ctx = canvas.getContext('2d'); ctx.setTransform(px / box, 0, 0, px / box, 0, 0); ctx.clearRect(0, 0, box, box);
  return ctx;
}
/** Draws a piece into a square canvas at the size it is shown. */
export function drawPiece(canvas, id, colour) { DRAW[id](prepare(canvas, 400), colour); }
/** Draws one slot of the blanket: worked up to `done` rounds, with the pattern chart under what is missing. */
export function drawSquare(canvas, colours, done, ink) {
  const ctx = prepare(canvas, 100);
  if (done < colours.length && ink) chart(ctx, 50, 50, 96, colours.length, ink);
  if (done > 0) granny(ctx, 50, 50, 98, colours, done);
}

/** How many stitches a ball of this drawing size takes when each stitch is s wide. */
export function ballStitches(s) { const h = 300, rows = Math.max(3, Math.round(h / (s * 0.84))); let n = 0; for (let j = 0; j < rows; j++) n += Math.max(6, Math.round((2 * Math.PI * egg(150)((j + 0.5) / rows)) / (s * 0.98))); return n; }
/** A ball with only its first stitches worked, from the top round down. */
export function drawBall(canvas, colour, s, stitches) {
  const ctx = prepare(canvas, 340);
  ctx.strokeStyle = '#8FA6B6'; ctx.lineWidth = 2; ctx.setLineDash([3, 8]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(170, 170, 150, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  solid(ctx, { x: 170, y: 170, h: 300, r: egg(150), c: colour, s, upTo: stitches });
}
/** An octopus with its first arms sewn on and the rest waiting around it. sewn runs from 0 to 6. */
export function drawSewing(canvas, colour, sewn) {
  const ctx = prepare(canvas, 500), away = [[-52, -30], [52, -30], [-46, 34], [46, 34], [-14, 44], [14, 44]];
  ctx.translate(50, 36); DRAW.octopus(ctx, colour, (i) => away[i].map((v) => v * (1 - clamp(sewn - i))));
}
