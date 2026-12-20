// The people on the map with the signs over their heads, things to pick up for a task, the mounts under the players.
import { prepareTack } from './outriders.js';
import { trialEnabled } from '../ui/modelTrial.js';
import { H, W, cam, ctx } from './canvas.js';
import { line, oval, paintHorse, shape } from './horses.js';
import { drawPerson } from './people.js';
import { label } from './war.js';
import { curSlot, player, state } from '../core/state.js';
import { FAITHS } from '../player/faith.js';
import { MOUNTS } from '../player/mounts.js';
import { thingsHere } from '../quests/journey.js';
import { people } from '../quests/people.js';
import { markOf } from '../quests/talk.js';
import { terrainZ } from '../world/elevation.js';

const inView = (x, y, pad = 90) => x + pad >= cam.x && x - pad <= cam.x + W && y + pad >= cam.y && y - pad <= cam.y + H;
// Marks are worked out a few times a second, not for every picture.
const marks = new Map();
let nextLook = 0;
// The direct pass puts actors and quest markers above projection and the night tint.
export function drawPeople(projected = false) {
  const direct = projected === true;
  if (state.time > nextLook || state.time < nextLook - 2) {
    nextLook = state.time + 0.4;
    marks.clear();
  }
  for (const p of people) {
    if (!inView(p.x, p.y, direct ? 400 : 120)) continue;
    if (!marks.has(p)) marks.set(p, markOf(p));
    if (direct) {
      ctx.save();
      ctx.translate(0, -terrainZ(p.x, p.y));
    }
    if (p.faith && p.faith !== 'any') drawShrine(p);
    drawPerson(p, marks.get(p));
    if (direct) ctx.restore();
  }
  for (const o of thingsHere()) {
    if (!inView(o.x, o.y, direct ? 400 : 90)) continue;
    if (direct) {
      ctx.save();
      ctx.translate(0, -terrainZ(o.x, o.y));
    }
    drawThing(o);
    if (direct) ctx.restore();
  }
}
// Every priest keeps a small altar.
function drawShrine(p) {
  const f = FAITHS[p.faith],
    x = p.x - 46,
    y = p.y - 8,
    t = state.time;
  oval(x, y + 12, 22, 8, '#0006');
  shape('#8d8778', [x - 16, y + 12], [x - 12, y - 14], [x + 12, y - 14], [x + 16, y + 12]);
  shape('#b9b2a0', [x - 18, y - 12], [x - 15, y - 21], [x + 15, y - 21], [x + 18, y - 12]);
  const g = ctx.createRadialGradient(x, y - 34, 2, x, y - 34, 40);
  g.addColorStop(0, f.color + 'bb');
  g.addColorStop(1, f.color + '00');
  ctx.fillStyle = g;
  ctx.fillRect(x - 42, y - 76, 84, 84);
  ctx.textAlign = 'center';
  ctx.font = '22px Georgia';
  ctx.fillStyle = f.color;
  ctx.fillText(f.sign, x, y - 28 + Math.sin(t * 2) * 2);
}
const THINGS = {
  letter(t) {
    shape('#f4ead0', [-11, -8], [11, -10], [12, 6], [-10, 8]);
    line('#b09a6a', 1.4, [-11, -8], [1, 1], [11, -10]);
    oval(1, 0, 3, 3, '#b83a34');
  },
  cinder() {
    shape('#3a2624', [-10, 6], [-7, -8], [4, -11], [11, 0], [7, 8]);
    shape('#ff9a4c', [-4, 4], [-1, -5], [4, 0], [2, 5]);
  },
  apple() {
    oval(-4, 0, 7, 7, '#a8c84a');
    oval(5, 2, 6, 6, '#c9523a');
    line('#5a3a1c', 2, [-4, -6], [-2, -12]);
  },
  mote(t) {
    for (let i = 0; i < 3; i++) oval(Math.cos(t * 2 + i * 2.1) * 9, Math.sin(t * 2 + i * 2.1) * 6, 3.6, 3.6, '#fff6d0');
    oval(0, 0, 6, 6, '#ffe08a');
  },
  fur() {
    for (let i = 0; i < 8; i++) line(i % 2 ? '#dcecfa' : '#9ab4cc', 2.4, [0, 6], [(i - 3.5) * 3.6, -9 + (i % 3) * 2]);
  },
  clover() {
    for (const [x, y] of [
      [-5, -5],
      [5, -5],
      [0, 2],
    ])
      oval(x, y, 5.4, 5, '#ffd23c');
    line('#8a9a2c', 2, [0, 4], [1, 12]);
  },
  kindling() {
    for (let i = 0; i < 5; i++) line(i % 2 ? '#8a5a32' : '#b07a44', 3.2, [-11, -3 + i * 2], [11, -6 + i * 2]);
    line('#c9a35a', 2, [-3, -8], [-3, 8]);
    line('#c9a35a', 2, [4, -9], [4, 7]);
  },
  shell() {
    shape('#f6d6c4', [-10, 6], [-6, -8], [0, -11], [7, -7], [10, 5]);
    line('#b87a68', 1.4, [-6, 5], [-3, -7]);
    line('#b87a68', 1.4, [0, 6], [0, -9]);
    line('#b87a68', 1.4, [6, 5], [4, -6]);
  },
  herb() {
    line('#3f7a33', 2, [0, 9], [0, -6]);
    for (const s of [-1, 1]) shape('#7fd46a', [0, -2], [s * 10, -8], [s * 4, 2]);
    oval(0, -9, 3.4, 3.4, '#c9f0ff');
  },
  ore() {
    shape('#7d7884', [-11, 6], [-8, -7], [4, -10], [11, -1], [7, 8]);
    line('#ff5a3a', 2, [-6, 2], [0, -4], [5, -2]);
  },
  acorn() {
    oval(0, 2, 7, 8, '#d08a3a');
    shape('#6e4424', [-8, -3], [8, -3], [6, -8], [-6, -8]);
    line('#4a2a14', 2, [0, -8], [2, -12]);
  },
  shoe() {
    ctx.strokeStyle = '#eaf6ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -2, 10, 2.4, 0.74);
    ctx.stroke();
  },
};
function drawThing(o) {
  const t = state.time,
    near = Math.hypot(o.x - player.x, o.y - player.y) < 62;
  ctx.save();
  ctx.translate(o.x, o.y);
  oval(0, 11, 14, 5, '#0006');
  const g = ctx.createRadialGradient(0, -2, 2, 0, -2, 46);
  g.addColorStop(0, '#ffe9a0aa');
  g.addColorStop(1, '#ffe9a000');
  ctx.fillStyle = g;
  ctx.fillRect(-46, -48, 92, 92);
  ctx.fillStyle = '#fff3c03a';
  ctx.fillRect(-3, -120, 6, 118);
  ctx.translate(0, -5 + Math.sin(t * 3 + o.x) * 3);
  ctx.scale(near ? 1.35 : 1.15, near ? 1.35 : 1.15);
  ctx.lineCap = 'round';
  THINGS[o.look]?.(t);
  ctx.restore();
}

// ---- Mounts (called with the origin at the player) ----------------------------------------------------------------------------------
// drawRider reads this immediately after drawMount, before painting another party member.
export let RIDER_UP = 24;
const arrivals = new WeakMap();
export function drawMount() {
  RIDER_UP = 24;
  const m = MOUNTS[player.mount];
  if (!m) return;
  ctx.save();
  ctx.translate(player.x, player.y);
  if (!trialEnabled) oval(0, 19, 30, 8, '#0007');
  if (m.look === 'saint') {
    const g = ctx.createRadialGradient(0, -8, 6, 0, -8, 92);
    g.addColorStop(0, '#fff0a866');
    g.addColorStop(1, '#fff0a800');
    ctx.fillStyle = g;
    ctx.fillRect(-92, -100, 184, 184);
  }
  ctx.lineCap = ctx.lineJoin = 'round';
  const large = m.look === 'saint' || m.look === 'bear';
  const s = trialEnabled ? (large ? 1.26 : 1.18) : large ? 1.18 : 1.05;
  ctx.scale(Math.cos(player.face) < 0 ? -s : s, s);
  const gait = Math.min(1, player.walkBlend || 0),
    phase = (player.walkCycle || 0) * (m.look === 'bear' || m.look === 'cow' ? 0.38 : 0.5),
    arrival = arrivals.get(player),
    settle = arrival === undefined ? 1 : Math.min(1, Math.max(0, (state.time - arrival) / 0.28)),
    hop = Math.sin(settle * Math.PI);
  ctx.translate(-11 * (1 - settle) ** 2, -hop * 2);
  ctx.globalAlpha *= 0.42 + 0.58 * Math.min(1, settle * 3);
  const rise = paintHorse(m.look, state.time, gait, false, phase, Math.sin(player.face) * gait);
  if (trialEnabled) {
    // The lit model's origin is at its boot soles. Pitch over the saddle, tucking legs around the blanket.
    const robe = player.classId === 'necromancer' ? 4 : 0;
    RIDER_UP = (large ? 14 : 12) + robe + s * rise + 8 * hop - 11 * (1 - settle) ** 2;
  } else RIDER_UP += s * rise * 0.8 + 7 * hop - 16 * (1 - settle) ** 2;
  ctx.restore();
}
export function drawMounting() {
  if (!(player.mounting > 0)) return;
  const look = MOUNTS[curSlot?.progress?.stable?.use]?.look;
  if (look) prepareTack(look);
  arrivals.set(player, state.time + player.mounting);
  const p = Math.max(0, 1 - player.mounting / 1.1),
    arc = p * Math.PI * 2;
  ctx.save();
  ctx.translate(player.x, player.y + 9);
  ctx.lineCap = 'round';
  for (const [color, width, k] of [
    ['#231829bb', 6, Math.PI * 2],
    ['#f9c565', 3.5, arc],
    ['#fff7c1', 1.4, arc],
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 15, 0, -Math.PI / 2, k - Math.PI / 2);
    ctx.stroke();
  }
  oval(Math.sin(arc) * 34, -Math.cos(arc) * 15, 3, 3, '#fff9d5');
  for (let i = 0; i < 8; i++) {
    const u = (p * 1.6 + i * 0.375) % 1,
      a = i * 2.4 - arc * 0.32;
    ctx.globalAlpha = Math.sin(u * Math.PI);
    oval(Math.cos(a) * (33 - 12 * u), Math.sin(a) * 12 - 42 * u, 1.45, 3, '#ffde87', a * 0.08);
  }
  ctx.restore();
  label('WHISTLING…', player.x, player.y - 58, '#ffe9a0', 11);
}
