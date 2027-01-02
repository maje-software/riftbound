// The people on the map with the signs over their heads, things to pick up for a task.
import { drawPostWork } from './postWork.js';
import { drawCallings } from './callings.js';
import { ctx, inView } from './canvas.js';
import { light } from './gradients.js';
import { line, oval, shape } from './horses.js';
import { drawPerson } from './people.js';
import { player, state } from '../core/state.js';
import { FAITHS } from '../player/faith.js';
import { thingsHere } from '../quests/journey.js';
import { people } from '../quests/people.js';
import { markOf } from '../quests/talk.js';
import { terrainZ } from '../world/elevation.js';

// Marks are worked out a few times a second, not for every picture.
const marks = new Map();
let nextLook = 0;
// The direct pass puts actors and quest markers above projection and the night tint.
export function drawPeople(projected = false, labels) {
  if (projected === true) {
    drawPostWork();
    drawCallings();
  }
  const direct = projected === true;
  if (state.time > nextLook || state.time < nextLook - 2) {
    nextLook = state.time + 0.4;
    marks.clear();
  }
  for (const p of people) {
    if (p.provinceId) continue; // drawn among the sentries by render/watch.js
    const z = direct ? terrainZ(p.x, p.y) : 0;
    if (!inView(p.x, p.y - z, 120)) continue;
    if (!marks.has(p)) marks.set(p, markOf(p));
    if (direct) {
      ctx.save();
      ctx.translate(0, -z);
    }
    if (p.faith && p.faith !== 'any') drawShrine(p);
    drawPerson(p, marks.get(p), labels, z);
    if (direct) ctx.restore();
  }
  for (const o of thingsHere()) {
    const z = direct ? terrainZ(o.x, o.y) : 0;
    if (!inView(o.x, o.y - z, 140)) continue;
    if (direct) {
      ctx.save();
      ctx.translate(0, -z);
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
  ctx.save();
  oval(x, y + 12, 22, 8, '#0006');
  shape('#8d8778', [x - 16, y + 12], [x - 12, y - 14], [x + 12, y - 14], [x + 16, y + 12]);
  shape('#b9b2a0', [x - 18, y - 12], [x - 15, y - 21], [x + 15, y - 21], [x + 18, y - 12]);
  light(ctx, x, y - 34, 40, f.color + 'bb', 1, 2 / 40);
  ctx.textAlign = 'center';
  ctx.font = '22px Georgia';
  ctx.fillStyle = f.color;
  ctx.fillText(f.sign, x, y - 28 + Math.sin(t * 2) * 2);
  ctx.restore();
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
  apple(t) {
    // A single windfall with a split crown, turned leaf and a moving glint.
    line('#422330', 3, [0, -3], [-1, -11], [2, -16]);
    shape('#293128', [0, -11], [6, -17], [14, -16], [9, -10], [3, -9]);
    shape('#c8e454', [2, -11], [6, -16], [12, -15]);
    for (const side of [-1, 1]) {
      oval(side * 4, 0, 8, 10, '#401f30', side * 0.34);
      oval(side * 4, -1, 6.5, 8.5, '#b72d3a', side * 0.34);
      oval(side * 4, -3, 6, 5.5, '#f4553d');
    }
    oval(0, 0, 4, 7, '#e73a32');
    oval(-6, -5, 3, 1.6, '#fff5ad', -0.64);
    const glint = Math.max(0, Math.sin(t * 3));
    if (glint > 0) {
      oval(-7, -6, 6 * glint, 0.8, '#fffadd');
      oval(-7, -6, 0.8, 7 * glint, '#fffadd');
    }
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
  light(ctx, 0, -2, 46, '#ffe9a0aa', 1, 2 / 46);
  ctx.fillStyle = '#fff3c03a';
  ctx.fillRect(-3, -120, 6, 118);
  ctx.translate(0, -5 + Math.sin(t * 3 + o.x) * 3);
  ctx.scale(near ? 1.35 : 1.15, near ? 1.35 : 1.15);
  ctx.lineCap = 'round';
  THINGS[o.look]?.(t);
  ctx.restore();
}
