// The people on the map with the signs over their heads, things to pick up for a task, the mounts under the players.
import { H, W, cam, ctx } from './canvas.js';
import { line, oval, paintHorse, shape } from './horses.js';
import { drawPerson } from './people.js';
import { label } from './war.js';
import { player, state } from '../core/state.js';
import { FAITHS } from '../player/faith.js';
import { MOUNTS } from '../player/mounts.js';
import { thingsHere } from '../quests/journey.js';
import { people } from '../quests/people.js';
import { markOf } from '../quests/talk.js';

const inView = (x, y, pad = 90) => x + pad >= cam.x && x - pad <= cam.x + W && y + pad >= cam.y && y - pad <= cam.y + H;
// Marks are worked out a few times a second, not for every picture.
const marks = new Map();
let nextLook = 0;
export function drawPeople() {
  if (state.time > nextLook || state.time < nextLook - 2) {
    nextLook = state.time + 0.4;
    marks.clear();
  }
  for (const p of people) {
    if (!inView(p.x, p.y, 120)) continue;
    if (!marks.has(p)) marks.set(p, markOf(p));
    if (p.faith && p.faith !== 'any') drawShrine(p);
    drawPerson(p, marks.get(p));
  }
  for (const o of thingsHere()) if (inView(o.x, o.y)) drawThing(o);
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
export const RIDER_UP = 24;
export function drawMount() {
  const m = MOUNTS[player.mount];
  if (!m) return;
  ctx.save();
  ctx.translate(player.x, player.y);
  oval(0, 19, 30, 8, '#0007');
  if (m.look === 'saint') {
    const g = ctx.createRadialGradient(0, -8, 6, 0, -8, 92);
    g.addColorStop(0, '#fff0a866');
    g.addColorStop(1, '#fff0a800');
    ctx.fillStyle = g;
    ctx.fillRect(-92, -100, 184, 184);
  }
  ctx.lineCap = ctx.lineJoin = 'round';
  const s = m.look === 'saint' || m.look === 'bear' ? 1.18 : 1.05;
  ctx.scale(Math.cos(player.face) < 0 ? -s : s, s);
  paintHorse(m.look, state.time, Math.min(1, player.walkBlend || 0), false);
  ctx.restore();
}
export function drawMounting() {
  if (!(player.mounting > 0)) return;
  ctx.strokeStyle = '#ffe9a0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 34, -1.57, -1.57 + (1 - player.mounting / 1.1) * 6.283);
  ctx.stroke();
  label('WHISTLING…', player.x, player.y - 58, '#ffe9a0', 11);
}
