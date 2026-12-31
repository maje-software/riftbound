// Local hit-stop accents, step placement and brief motion echoes. No particle or pose feeds back into the simulation.
import { GAIT } from '../core/constants.js';
import { state, damageNumbers, localSlot, slots } from '../core/state.js';
import { footing } from '../world/footing.js';
import { playSfx } from '../audio/audio.js';
import { ctx as g, zoom } from './canvas.js';
import { drawGore, spill, stepGore } from './gore.js';
const tint = {
  sword: '#ffbd69',
  hammer: '#ffc452',
  axe: '#ff8745',
  bow: '#b1ed89',
  knives: '#ce8aff',
  staff: '#6eefff',
  skull: '#6dffc2',
  chalice: '#ff4867',
};
const cinders = [],
  trail = [],
  marks = [],
  feet = new WeakMap(),
  hits = [];
const TAU = 2 * Math.PI;
// Settle each hit once when the local copy arrives. Re-sorting older numbers every frame makes them jump
// when their neighbours fade. Keep the original hit position for sparks and the centre clear for the hero.
const columns = [0, 1, -1, 2, -2];
function placeNumber(n) {
  const a = localSlot.avatar;
  const x = n.x,
    y = n.y;
  const scale = Math.min(1.32, Math.max(1, 0.87 / zoom));
  const width = scale * Math.max(35, String(n.text).length * (n.crit ? 18 : 12) + 8);
  n.size = scale;
  n.half = width * 0.5;
  const dir = x < a.x ? -1 : 1;
  let best = Infinity;
  for (let j = 0; j < 3; j++) {
    for (const k of columns) {
      const u = x + k * dir * width;
      const v = y - (j * 29 + (Math.abs(k) % 2) * 6) * scale;
      const dy = v - a.y + (a.z || 0);
      let cost = 0;
      if (Math.abs(u - a.x) < n.half + 35 && dy > -94 && dy < 30) cost = 6;
      for (const o of damageNumbers) {
        if (Math.abs(o.x - u) >= (o.half || 21) + n.half || Math.abs(o.y - v) >= (o.crit || n.crit ? 29 : 22) * scale) continue;
        cost += Math.min(1, (o.life / o.max) * 3);
        if (cost >= best) break;
      }
      if (cost >= best) continue;
      n.x = u;
      n.y = v;
      n.drift = Math.sign(k) * dir * 10;
      if (!cost) return;
      best = cost;
    }
  }
}
export function showNumber(n) {
  if (n.weapon) {
    placeNumber(n);
    n.vy = n.crit ? -109 : -78;
    if (n.crit) {
      n.color = '#ffd459';
      n.max = n.life = 0.83;
    }
  }
  if (damageNumbers.length > 88) damageNumbers.shift();
  damageNumbers.push(n);
}
export function hitSparks(n, z) {
  const { x, hitY, angle, weapon, crit, fallen } = n,
    y = hitY - z - 12;
  const sound = spill(n, z);
  if (sound && Math.hypot(x - localSlot.avatar.x, hitY - localSlot.avatar.y) < 640) playSfx(sound);
  if (hits.length > 52) hits.shift();
  hits.push({
    x,
    y,
    angle,
    crit,
    fallen,
    color: tint[weapon] || '#ffc889',
    at: state.time,
    r: fallen ? 38 : crit ? 33 : 21,
    seed: Math.random(),
  });
}
const dust = {
  wood: '#d7ad75',
  stone: '#a8a4b5',
  snow: '#e2f6ff',
  sand: '#efc188',
  grass: '#b1bf6e',
  cobble: '#b1a7a1',
  path: '#c09973',
  water: '#8ed9e4',
  metal: '#9aa5af',
};
function prune(list, life, t) {
  while (list.length && (t - list[0].at > life || t - list[0].at < -0.25)) list.shift();
}
export function stepFX() {
  const t = state.time;
  stepGore();
  prune(cinders, 0.45, t);
  prune(marks, 1.12, t);
  prune(hits, 0.36, t);
  prune(trail, 0.24, t);
  for (const s of slots) {
    const a = s.avatar;
    const phase = Math.floor((a.walkCycle * GAIT) / Math.PI),
      prev = feet.get(a);
    const f = { x: a.x, y: a.y, phase, at: prev?.at ?? 0, tp: a.tp };
    feet.set(a, f);
    if (!prev || s.sim.dead || a.jumpT || a.fallT || a.alt > 0 || f.tp !== prev.tp) continue;
    const dx = a.x - prev.x,
      dy = a.y - prev.y,
      d = Math.hypot(dx, dy);
    if (d < 0.01 || d > 115) continue;
    const c = dx / d,
      b = dy / d,
      y = a.y - a.z,
      x = a.x;
    if (a.dash > 0) {
      if (t - f.at > 0.022) {
        f.at = t;
        trail.push({
          x,
          y,
          at: t,
          c,
          b,
          color:
            tint[a.look?.mainhand?.weapon] ||
            { mage: '#64daff', shadowstalker: '#bf7aff', ranger: '#b8ee77', hemomancer: '#ff4c73', necromancer: '#57f6c4' }[
              a.classId
            ] ||
            '#ffd884',
        });
      }
      continue;
    }
    if (phase === prev.phase || a.walkBlend < 0.3) continue;
    const { ground, cave } = footing(a),
      side = phase % 2 ? 1 : -1;
    marks.push({ x: x - b * side * 8, y: y + 10 + c * side * 6, at: t, c, b, ground, mount: !!a.mount, side });
    if (s === localSlot) playSfx('footstep', { ground, cave, side, mount: !!a.mount, x, y: a.y, z: a.z, pid: s.id });
  }
}
function diamond(x, y, r, h, col) {
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x, y + h);
  g.lineTo(x - r, y);
  g.lineTo(x, y - h);
  g.closePath();
  g.fill();
}
export function drawTracks(inView, stains = true) {
  const t = state.time;
  if (stains) drawGore(inView, true);
  g.save();
  for (const m of marks) {
    if (!inView(m.x, m.y, 50)) continue;
    const f = Math.max(0, (t - m.at) / 1.12),
      color = dust[m.ground];
    if (f >= 1) continue;
    g.save();
    g.translate(m.x, m.y);
    g.rotate(Math.atan2(m.b, m.c));
    g.globalAlpha = 0.38 * (1 - f);
    g.fillStyle = m.ground === 'snow' ? '#425877' : '#231321';
    g.beginPath();
    g.ellipse(0, 0, m.mount ? 6 : 5, 3.2, 0, 0, TAU);
    g.fill();
    const v = Math.min(1, f * 3.2);
    if (v < 1) {
      for (let j = 0; j < 5; j++) {
        const b = (j - 2) * m.side;
        g.globalAlpha = 0.68 * (1 - v) ** 1.4;
        const lift = Math.sin(v * Math.PI) * (j + 3) * 2;
        const x = -v * (14 + j * 5) + b * 3;
        diamond(x, b * v * 6 - lift, 2 + v * 2, 1.3 + v * 1.2, color);
      }
    }
    g.restore();
  }
  for (const m of trail) {
    if (!inView(m.x, m.y, 120)) continue;
    const v = Math.max(0, Math.min(1, (t - m.at) / 0.24));
    g.save();
    g.translate(m.x, m.y - 12);
    g.rotate(Math.atan2(m.b, m.c));
    g.globalAlpha = (1 - v) * 0.5;
    for (let j = -1; j <= 1; j++) {
      const y = j * (17 - v * 5);
      diamond(-16 - v * 10, y, (38 - j * 7) * (1 - v), j ? 2 : 9, m.color);
      diamond(-4, y, 20 * (1 - v), 1, '#fff8d4');
    }
    g.restore();
  }
  g.restore();
}
export function drawImpacts(inView) {
  g.save();
  for (const c of cinders) {
    if (!inView(c.tx, c.ty, 450)) continue;
    for (let j = 0; j < 12; j++) {
      const p = (state.time - c.at - 0.014 * j) / 0.23;
      if (p < 0 || p > 1) continue;
      g.globalAlpha = 1 - j / 12;
      diamond(
        c.x + (c.tx - c.x) * p,
        c.y - c.z - 14 + (c.ty - c.tz - (c.y - c.z)) * p - 24 * Math.sin(Math.PI * p),
        6 - j * 0.33,
        6 - j * 0.44,
        j < 2 ? '#fffad6' : j < 5 ? '#ffbe34' : '#ff4818',
      );
    }
  }
  for (const h of hits) {
    if (!inView(h.x, h.y, 85)) continue;
    const u = Math.max(0, (state.time - h.at) / (h.crit || h.fallen ? 0.35 : 0.24));
    if (u >= 1) continue;
    const f = 1 - (1 - u) ** 3;
    g.save();
    g.translate(h.x, h.y);
    g.rotate(h.angle);
    g.globalAlpha = 0.82 * (1 - u) ** 2;
    g.fillStyle = h.color;
    g.beginPath();
    g.ellipse(0, 0, h.r * (1 - u) * 0.65, h.r * (1 - u) * 0.46, 0, 0, TAU);
    g.fill();
    if (h.crit || h.fallen) {
      g.lineWidth = 1.4 + 2 * (1 - u);
      g.strokeStyle = h.color;
      g.beginPath();
      g.arc(0, 0, 3 + h.r * f, -2.2, 2.4);
      g.stroke();
    }
    for (let j = 0; j < (h.crit ? 13 : 8); j++) {
      g.rotate(2.4 + h.seed * 0.27);
      const reach = h.r * (0.8 + Math.sin(h.seed + j * 7.2) * 0.44);
      g.globalAlpha = 1 - u;
      diamond(reach * f * 1.9, 0, reach * (1 - f) + 6 * (1 - u), 1.9 * (1 - u), j % 3 ? h.color : '#fff1b2');
    }
    g.rotate(0.7);
    diamond(0, 0, h.r * 1.28 * (1 - f), 3.8 * (1 - f), '#fffdeb');
    diamond(0, 0, 3 * (1 - f), h.r * (1 - f), '#fffdeb');
    g.restore();
  }
  g.restore();
  drawGore(inView, false);
}

export function torchTrail(e) {
  cinders.push({ ...e, at: state.time });
}
