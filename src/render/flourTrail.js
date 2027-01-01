// Fig's flour-dusted tracks lead out of Barleycross. The supper or the new oat bed stays after the rescue.
import { state } from '../core/state.js';
import { progress } from '../core/record.js';
import { terrainZ } from '../world/elevation.js';
import { flour, mill, nest, supper } from '../world/flour.js';
import { ctx as g, inView } from './canvas.js';
import { drawFig } from './fig.js';
import { light, linear } from './gradients.js';
import { herald } from './heraldry.js';
import { box, line, oval, shape } from './masonry.js';
import { addLamp } from './sunlight.js';

const { cos, sin, PI } = Math;
const ink = '#241929',
  straw = '#ffc259',
  cream = '#fff8cf',
  red = '#c53c38',
  jade = '#158d84';
const oats = { x: mill.x + 89, y: mill.y + 2 };

function setDown({ x, y }) {
  g.translate(x, y);
  g.lineJoin = g.lineCap = 'round';
}

function spill() {
  herald(g, 'M-20 0Q-12 -8 -4 -4L1 -7L6 -3Q15 -3 19 0L13 1L15 4L1 5L-5 3L-14 6L-12 2Z', '#fff2cfbd');
  herald(g, 'M-13 -1L-6 -4L-3 -3L1 -5L6 -2L1 -1L-1 2L-7 1Z', cream);
  oval(g, 20, 5, 2.3, 1.3, cream);
  oval(g, -18, 3, 1.3, 1, cream);
}

// Keep every print on the terrain, even where the lane drops into the lea.
export function drawFlourTracks() {
  if (flour.stage !== 'trail' || !flour.x) return;
  const dx = flour.x - mill.x,
    dy = flour.y - mill.y;
  if (!inView(mill.x + dx / 2, mill.y + dy / 2, Math.abs(dx) / 2 + 30, Math.abs(dy) / 2 + 450)) return;
  const n = Math.ceil(Math.hypot(dx, dy) / 25);
  for (let i = 0; i < n - 1; i++) {
    const u = i / n,
      side = i % 2 ? 1 : -1;
    const x = mill.x + dx * u,
      y = mill.y + dy * u + side * 6 - sin(u * PI) * 34 + sin(7 * u) * 16;
    if (!inView(x, y, 32, 350)) continue;
    const foot = y - terrainZ(x, y);
    if (!inView(x, foot, 34)) continue;
    const wave = Math.max(0, cos((state.time * 0.34 - u) * PI * 2)) ** 7;
    g.save();
    g.translate(x, foot);
    g.rotate(Math.atan2(dy - 90 * cos(u * PI) + 84 * cos(7 * u), dx) + side * 0.13);
    if (i % 8 === 0) spill();
    g.globalAlpha *= 0.74 + 0.26 * wave;
    light(g, 0, 0, 14 + wave * 8, '#ffe9ab61', 0.7);
    // The curved toe points toward Fig. Two uneven flecks follow each heel.
    herald(g, 'M-5 -4C10 -8 10 8 -5 4L-4 1Q5 4 4 -1Q2 -3 -4 -1Z', cream, '#8a603f', 1.35);
    oval(g, -9, 3 * side, 1.8, 1.2, cream);
    oval(g, -12, -2 * side, 0.9, 0.7, cream);
    if (wave > 0.04) {
      g.globalAlpha *= wave;
      oval(g, -3, -6 - wave * 6, 1.5, 1.9, cream);
      oval(g, 3, -4 - wave * 3, 1, 1.2, '#fff');
    }
    g.restore();
  }
}

function snare(t) {
  oval(g, 39, 2, 15, 5, '#1e112871');
  line(g, ink, 10, 39, 2, 44, -35);
  line(g, '#95452d', 7, 39, 1, 44, -35);
  line(g, '#e4924c', 2, 38, -1, 42, -30);
  oval(g, 44, -35, 4.8, 2.4, '#ffc77c', ink);
  // Torn scarlet sash. The ragged ends lift separately.
  const b = sin(t * 5.1) * 2.7,
    c = sin(t * 4.4) * 3.1;
  shape(g, ink, null, 40, -30, 52, -34, 68, -32 + b, 62, -28 + b, 69, -25 + c, 58, -24 + c, 55, -19, 41, -21);
  shape(g, red, null, 42, -29, 52, -32, 64, -31 + b, 59, -28 + b, 64, -26 + c, 57, -26 + c, 54, -21, 42, -23);
  line(g, '#ff8655', 1.8, 44, -28, 52, -30, 60, -30 + b);
  line(g, ink, 7, 37, -19, 46, -18);
  line(g, '#e2a262', 4, 37, -19, 46, -18);
}

function donkey(p) {
  setDown(p);
  const t = state.time;
  const held = flour.stage === 'cornered' || flour.stage === 'trail';
  const escort = flour.stage === 'return';
  if (held) {
    g.save();
    g.translate(-15, 2);
    g.scale(0.78, 0.68);
    spill();
    g.restore();
    snare(t);
  }
  drawFig(g, t, {
    dx: escort ? flour.dx : -1,
    dy: escort ? flour.dy : held ? 0.55 : 0.67 + 0.32 * sin(t * 0.79),
    walking: escort && flour.walking,
    load: held || escort || flour.stage === 'home',
    scared: held,
    seed: 1.7,
  });
  if (held) {
    for (const [col, w] of [
      [ink, 4.5],
      ['#ffcf82', 2],
    ]) {
      g.beginPath();
      g.moveTo(15, -5);
      g.quadraticCurveTo(31, -4, 40, -18);
      g.strokeStyle = col;
      g.lineWidth = w;
      g.stroke();
    }
    line(g, ink, 6, 13, -6, 20, -5);
    line(g, '#dda75b', 3, 13, -6, 20, -5);
  }
}

function loaf(x, y, a, r) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(r, 1);
  herald(g, 'M-13 1Q-12 -7 -4 -7Q10 -9 13 1L12 4Q3 8 -11 5Z', linear(0, -7, 0, 6, '#ffe985', '#f08c2e', '#a54320'), ink, 1.7);
  for (const k of [-7, 0, 6]) line(g, cream, 2.3, k - 1, -4, k + 2, -1);
  g.restore();
}

function oven(t) {
  herald(
    g,
    'M-25 0L-27 -26Q-27 -56 -2 -58Q26 -58 27 -26L24 0Z',
    linear(-20, -45, 12, -6, '#bf7554', '#7a4340', '#422831'),
    ink,
    2,
  );
  herald(g, 'M-20 -39L-12 -48L1 -52L11 -50L16 -46L6 -47L-10 -43Z', '#dc945b');
  for (const c of [-1, 1]) {
    line(g, ink, 2, c * 20, -11, c * 23, -25);
    line(g, '#e0a973', 2, c * 23, -28, c * 18, -38, c * 12, -42);
  }
  herald(g, 'M-19 -10L-20 -23Q-19 -43 0 -43Q19 -42 20 -23L19 -10Z', '#e89b61', ink, 2);
  herald(g, 'M-15 -11L-15 -23Q-15 -36 0 -37Q15 -36 15 -23L15 -11Z', '#461928', ink);
  g.save();
  g.translate(0, -11);
  g.scale(1, 0.91 + 0.09 * sin(t * 9) + 0.06 * cos(t * 5));
  herald(g, 'M-13 0Q-15 -4 -9 -14L-6 -7Q-1 -13 -4 -24Q4 -22 6 -9L11 -16Q16 -8 13 0Z', '#ff6d2a');
  herald(g, 'M-9 0L-6 -8L-3 -5L1 -15L6 -4L10 -8L8 0Z', '#fff091');
  g.restore();
  box(g, -28, -11, 56, 7, '#804b34', ink);
  line(g, straw, 2, -24, -10, 24, -10);
  light(g, 0, -20, 45 + 2 * sin(t * 7), '#ff8e285c');
}

function bakery(p) {
  setDown(p);
  const t = state.time;
  oval(g, 0, 1, 67, 13, '#150e2260');
  g.save();
  g.translate(-39, -4);
  oven(t);
  g.restore();
  addLamp(p.x - 39, p.y);
  g.translate(12, 2);
  for (const x of [-31, 31]) box(g, x - 4, -20, 8, 22, '#75412b', ink);
  shape(g, '#b86838', ink, -41, -22, -33, -35, 35, -35, 42, -22, 42, -16, -41, -16);
  box(g, -40, -22, 81, 5, '#80452a', ink);
  herald(g, 'M-28 -33L27 -33L31 -21L31 -11L17 -9L5 -12L-10 -8L-32 -11L-32 -21Z', '#a6343c', ink, 1.8);
  for (let i = -29; i <= 27; i += 8) box(g, i, -21, 4, 10, '#fff1c464');
  box(g, -31, -18, 61, 4, '#fff1c481');
  line(g, straw, 1.5, -30, -12, -10, -10, 5, -13, 17, -11, 30, -12);
  loaf(6, -38, 0.08, 1.1);
  loaf(-20, -33, -0.35, 1.23);
  loaf(22, -29, 0.18, 1.1);
  loaf(-4, -27, -0.04, 0.95);
  for (let i = 0; i < 3; i++) {
    const age = (t * 0.58 + i * 0.35) % 1;
    g.save();
    g.translate(i * 17 - 15 + 5 * sin(age * 3 + i), -41 - 25 * age);
    g.globalAlpha *= 0.8 * sin(PI * age);
    herald(g, 'M0 3C-11 -4 9 -7 1 -15Q8 -11 2 -5 1 -4Q-2 -1 0 3Z', '#fffbe6');
    g.restore();
  }
}

function finch(t, flap, peck = false) {
  g.rotate(peck ? 0.13 + 0.6 * Math.max(0, cos(t * 4)) ** 8 : -0.13);
  herald(g, 'M-6 0L-17 -5L-15 0L-18 2L-5 4Z', '#54404a', ink, 1.3);
  herald(
    g,
    'M-9 0Q-7 -7 0 -6Q3 -13 8 -10Q13 -9 10 -3Q8 8 -2 6Q-9 5 -9 0Z',
    linear(0, -7, 0, 6, '#ffc444', '#e88823', '#fff2ae'),
    ink,
    1.5,
  );
  herald(g, 'M-1 2L7 1L5 4L-1 5L-6 3Z', cream);
  shape(g, '#efa63c', ink, 10, -7, 15, -5, 10, -4);
  herald(g, 'M1 -7Q5 -13 10 -8L7 -6L4 -8Z', ink);
  oval(g, 7, -5.4, 1.4, 1.55, ink);
  oval(g, 7, -6, 0.64, 0.7, cream);
  g.save();
  g.translate(-1, 0);
  g.rotate(flap ? 0.47 + 0.99 * sin(t * 21) : 0.08);
  herald(g, 'M2 -1Q-3 -8 -15 -5L-11 -1L-14 1L-7 2Q0 5 2 -1Z', '#433544', ink, 1.25);
  line(g, straw, 2, -9, -2, -3, -3);
  line(g, cream, 1.3, -9, 0.4, -5, 0.8);
  g.restore();
}

function oatBed(p) {
  setDown(p);
  const t = state.time;
  oval(g, 0, 2, 67, 13, '#160c233d');
  shape(g, '#6c402e', ink, -58, -4, -48, -28, 47, -28, 58, -4, 57, 5, -57, 5);
  for (let i = 0; i < 16; i++) {
    const x = -42 + 12 * (i % 8),
      y = i < 8 ? -16 : -3;
    g.save();
    g.translate(x + 3 * cos(i), y);
    g.rotate(0.09 + 0.09 * sin(t * 2.4 - i * 0.86) + 0.08 * cos(t * 1.3 + i));
    g.scale(i % 3 ? -1 : 1, 0.8 + 0.21 * cos(i * 3.7));
    herald(g, 'M-1 1Q-5 -14 -11 -20Q-3 -18 0 -10L2 -30L4 -29L2 -10Q5 -19 12 -22Q6 -14 4 0Z', '#819438', '#41412b', 1.4);
    herald(g, 'M-1 -1L-6 -14L0 -7L3 -22L2 0Z', '#d9c43f');
    herald(g, 'M2 -24L-5 -29L-3 -30L-5 -37L-2 -35L-1 -43L2 -40L5 -47L7 -40L10 -41L8 -34L10 -32Z', straw, '#613723', 1.35);
    herald(g, 'M2 -26L-2 -31L2 -29L-1 -35L4 -31L3 -38L5 -43L5 -35L8 -37L4 -29Z', '#fff7a0');
    g.restore();
  }
  box(g, -57, -4, 114, 8, '#9c6237', ink);
  line(g, '#dc9653', 2, -55, -2, 55, -2);
  for (const x of [-48, -11, 43]) {
    box(g, x - 3, -12, 7, 18, '#804327', ink);
    oval(g, x, -10, 2.8, 1.4, '#efab63');
    oval(g, x, -2, 1.3, 1.3, ink);
  }
  // A tame bird pecks on the rail, then looks east as the flock flies out.
  g.translate(27, -9);
  finch(t, false, true);
}

function cache(p) {
  setDown(p);
  const t = state.time,
    empty = progress().claimed.includes('barley-nest');
  oval(g, 0, 2, 37, 8, '#19102269');
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    herald(g, 'M9 -3Q31 -4 28 -33Q17 -26 15 -14L19 -33L11 -26L5 -7Z', '#3b7e46', '#182d2d', 1.6);
    herald(g, 'M13 -5L25 -26L21 -15L33 -21L25 -8Z', '#8fb043');
    g.restore();
  }
  oval(g, 0, -10, 24, 10, '#804022', ink);
  oval(g, 0, -11, 19, 6, '#421c24', ink);
  for (const side of [-1, 1]) {
    oval(g, side * 13, -13, 5.7, 8.4, '#89e5d1', ink);
    oval(g, side * 13 - 1, -16, 2.5, 3.6, cream);
    oval(g, side * 13 + 2, -13, 1.1, 1, jade);
  }
  if (!empty) {
    light(g, 0, -14, 30, '#ffcb4569');
    g.save();
    g.translate(0, -16);
    g.rotate(-0.28);
    box(g, -8, -7, 16, 15, '#884131', ink);
    box(g, -9, -8, 18, 6, straw, ink);
    box(g, -3, -4, 6, 7, jade, ink);
    oval(g, 0, 0, 1.7, 1.7, cream);
    g.restore();
  }
  herald(g, 'M-24 -13Q-13 -4 -4 -9L8 -7L24 -12L17 0L-5 4L-18 1Z', '#ad6a3e', ink);
  herald(g, 'M-20 -9L12 0L-1 0L-17 -5L-7 1L-18 -3ZM0 -4L21 -9L13 -4L17 -3L3 1Z', straw);
  line(g, '#703426', 2, -12, -1, 8, -7, 13, -5);
  if (empty) {
    g.translate(-3, -17);
    g.scale(-1, 1);
    finch(t, false, true);
  }
}

// Birds skim above the canopy, travelling only east. One keeps visiting the nest after the discovery.
function goldfinches() {
  if (!inView((oats.x + nest.x) / 2, oats.y, 365, 420)) return;
  const t = state.time;
  const flock = progress().claimed.includes('barley-nest') ? 1 : 3;
  for (let i = 0; i < flock; i++) {
    const u = (t / 5.6 + 1 - 0.27 * i) % 1,
      arc = sin(PI * u);
    const x = oats.x + (nest.x - oats.x) * u,
      y = oats.y + (nest.y - oats.y) * u - arc * (38 + 30 * cos(i * 4));
    if (!inView(x, y, 36, 420)) continue;
    const h = terrainZ(x, y);
    g.save();
    g.translate(x, y - h);
    g.globalAlpha *= Math.min(1, 15 * u, 12 * (1 - u));
    oval(g, 0, 1, 10, 3, '#1a112452');
    const beat = t + i * 1.7;
    g.translate(0, -27 - arc * (87 + 14 * i) + 7 * sin(beat * 5));
    g.rotate(-0.24 * cos(PI * u) + 0.13 * sin(beat * 4.5));
    g.scale(1.12, 1.12);
    finch(beat, true);
    g.restore();
  }
}

function schedule(add, p, paint, pad) {
  if (!inView(p.x, p.y, pad, pad + 350)) return;
  const z = terrainZ(p.x, p.y);
  if (!inView(p.x, p.y - z, pad)) return;
  if (add) add(p.y, paint, p, z);
  else {
    g.save();
    g.translate(0, -z);
    paint(p);
    g.restore();
  }
}
export function flourObjects(add) {
  if (flour.stage === 'bread') schedule(add, supper, bakery, 142);
  if (flour.stage === 'seed') schedule(add, oats, oatBed, 90);
}

// Like other quest actors and chests, Fig and the nest must remain visible through tall meadow ferns.
export function drawFlourActors() {
  const stage = flour.stage;
  if (stage === 'quiet') return;
  if (stage === 'seed') {
    schedule(null, nest, cache, 68);
    goldfinches();
  }
  const p = stage === 'home' || stage === 'bread' || stage === 'seed' ? mill : flour;
  if (p.x) schedule(null, p, donkey, 105);
}
