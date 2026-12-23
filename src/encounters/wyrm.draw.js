// The three bell caves and the last furnace. Warnings use exactly the simulation origins, arcs and delays.
import { throatMark, vorrakai } from '../render/throats.js';
import { descent } from '../render/kiln.js';
import { coal, meteor } from '../render/ashfall.js';
import { acrossFloor, beam, front } from '../render/spellfront.js';
import { ctx as g, inView } from '../render/canvas.js';
import { state, player } from '../core/state.js';
import { COLLAPSE, QUENCH, TIDE, TOPPLE, aerie as w, denAt, rune, shelter } from '../world/bellCaves.js';
import { drawParty, drawCombat } from '../render/actors.js';
import { openView } from '../render/effects.js';
import { glow, plaque } from '../render/landscape.js';
import { projectLandscape } from '../render/hills.js';
import { cavePlate, bellGate } from '../render/bellCaves.js';
import { vaelrath } from '../render/furnace.js';
import { withKeys } from '../ui/bindings.js';
export { drawDens } from '../render/bellCaves.js';
const { sin, cos, PI, hypot, min, max, abs } = Math,
  tau = PI * 2;
const mint = '#60ffcd',
  crimson = '#ff5a46',
  ivory = '#fff4bb',
  fire = '#ff8b26';
function circle(x, y, r, w, c, f = null) {
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  if (f) {
    g.fillStyle = f;
    g.fill();
  }
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
function ray(a, r1, r2, c, w) {
  g.beginPath();
  g.moveTo(r1 * cos(a), r1 * sin(a));
  g.lineTo(r2 * cos(a), r2 * sin(a));
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
function arc(r, a, b, c, w) {
  g.beginPath();
  g.arc(0, 0, r, a, b);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
// The burst of a breath: 93 tongues of flame. Filled as two shapes, one per colour, instead of one stroke for each.
function flames(from, width, age) {
  const at = (i) => {
    const k = (i * 0.214 + age * 1.9) % 1;
    return { a: from + width * ((0.381966 * i) % 1), k, far: (18 + k * 640) * min(1, age * 14) };
  };
  for (const pale of [true, false]) {
    g.beginPath();
    for (let i = 0; i < 93; i++) {
      if ((i % 3 === 0) !== pale) continue;
      const { a, k, far } = at(i),
        x = cos(a),
        y = sin(a),
        w = 2 + k * 11,
        near = far * 0.53;
      g.moveTo(x * near - y * w, y * near + x * w);
      g.lineTo(x * far - y * w, y * far + x * w);
      g.lineTo(x * far + y * w, y * far - x * w);
      g.lineTo(x * near + y * w, y * near - x * w);
      g.closePath();
    }
    g.fillStyle = pale ? ivory + 'aa' : fire + 'bf';
    g.fill();
  }
  for (let i = 0; i < 93; i++) {
    const { a, k, far } = at(i);
    glow(cos(a) * far, sin(a) * far, 12 + 28 * k, i % 2 ? fire : crimson, 0.8);
  }
}
const stoneOf = (d) => ['thorn', 'winter', 'kiln'][d.index];
function attack(h, d, edge) {
  if (h.head != null) return throatMark(h, d, edge);
  const age = h.age - h.wait,
    f = min(1, h.age / h.wait),
    burst = age >= 0,
    c = burst ? ivory : crimson,
    base = burst ? '#ffaf397d' : '#ff372436',
    r = h.r,
    a = h.a,
    tip = h.wide;
  g.save();
  g.translate(h.x, h.y);
  if (edge) g.globalAlpha = 0.83;
  if (burst && h.type !== 'wave') g.globalAlpha *= max(0, 1 - age / h.life);
  if (h.type === 'meteor') {
    meteor(h, edge);
    g.restore();
    return;
  }
  if (h.type === 'wave') {
    const v = r + max(0, age) * TIDE.speed;
    if (v - TIDE.half > d.r + hypot(h.x - d.x, h.y - d.y)) {
      g.restore(); // it has left the floor
      return;
    }
    if (!tip) {
      // The ring of his landing: closed all round.
      if (!edge) front(stoneOf(d), v, a, a + tau, TIDE.half, burst, f);
      else if (burst) circle(0, 0, v + 18, 2, ivory);
      g.restore();
      return;
    }
    for (let i = 0; i < 2; i++) {
      const u = a + i * PI;
      if (!edge) {
        for (const s of [-1, 1]) ray(u + s * tip, r, 1100, mint + '85', 2);
        front(stoneOf(d), v, u + tip, u + PI - tip, TIDE.half, burst, f, u);
        if (!burst) {
          g.beginPath();
          g.moveTo(0, 0);
          g.arc(0, 0, 1100, u - tip, u + tip);
          g.closePath();
          g.fillStyle = '#3adcad3d';
          g.fill();
        }
      }
      if (edge) arc(v + 18, u + tip, u + PI - tip, ivory, 2);
      arc(v, u - tip, u + tip, mint, 3);
      if (!burst) arc(r + 100 * (1 - f), u + tip, u + PI - tip, crimson, 2.5);
    }
  } else if (h.type === 'fan') {
    const ar = a - tip,
      br = a + tip;
    if (!edge) {
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, r, ar, br);
      g.closePath();
      g.fillStyle = base;
      g.fill();
      for (let i = 0; i < 2; i++) arc(min(r, 65 + ((state.time * 215 + i * 98) % 196)), ar, br, fire + '8f', 3);
      if (burst) flames(ar, tip * 2, age);
    }
    for (const s of [-1, 1]) {
      ray(a + s * tip, 0, r, c, 3.7);
      if (!edge) ray(a + s * f * tip, 0, r, ivory, 1.3);
    }
  } else if (h.type === 'wheel' || h.type === 'cross') {
    const count = h.type === 'wheel' ? 3 : 2;
    g.rotate(a);
    for (let i = 0; i < count; i++) {
      const [start, length] = acrossFloor(h.x, h.y, a + (i * PI) / count, r, d);
      if (!edge) beam(stoneOf(d), start, length, r, f, burst);
      else {
        g.fillStyle = burst ? ivory : fire;
        for (const s of [-1, 1]) g.fillRect(start, s * r - 1.1, length, 2.2);
      }
      g.rotate(PI / count);
    }
  } else if (h.type === 'tail') {
    if (!edge) {
      circle(0, 0, (r + tip) / 2, r - tip, base);
      arc((r + tip) / 2, a + tau * f, a + tau * f + 1.44, fire + '77', r - tip);
    }
    circle(0, 0, r, 3, c);
    circle(0, 0, tip, 3, mint, edge ? null : '#0af6d82e');
  } else if (h.type === 'sanctum') {
    if (!edge) {
      circle(0, 0, d.r, 9, c, base);
      circle(0, 0, d.r * (1 - f), 3, ivory);
    }
    for (let i = 0; i < 3; i++) {
      const p = shelter(h, a, i),
        x = p.x - h.x,
        y = p.y - h.y;
      circle(x, y, r, 5, mint, edge ? null : '#104d4cce');
      circle(x, y, r * 0.86, 1.3, ivory);
      if (!edge) plaque('SHELTER', x, y - 14, mint);
    }
  } else {
    circle(0, 0, r, 3, c, edge ? null : base);
    if (!edge) {
      circle(0, 0, r * (1 - f), 2, ivory);
    }
  }
  if (burst && !edge && h.type !== 'wave' && h.type !== 'fan') {
    const k = age / h.life;
    for (let i = 0; i < 23; i++) {
      const u = i * 2.39,
        l = (58 + 76 * abs(sin(i * 13))) * k;
      ray(u, l * 0.61, l, i % 2 ? ivory : fire, 5 * (1 - k) + 0.4);
    }
    glow(0, 0, 144, fire, 0.8);
  }
  g.restore();
}
function marks(d, edge = false) {
  if (!w.marks.length) return;
  g.save();
  g.beginPath();
  g.arc(d.x, d.y, d.r, 0, tau);
  g.clip();
  for (const h of w.marks) attack(h, d, edge);
  g.restore();
  // Coals fall from above: the rim of the floor does not cut them off.
  if (edge) for (const h of w.marks) if (h.type === 'meteor' && h.age < h.wait) coal(h);
}
function bell(d, j) {
  const p = rune(d, j),
    done = w.step > j,
    live = w.step === j,
    t = state.time,
    bright = live ? mint : done ? ivory : '#9c6685';
  circle(p.x, p.y, 44, live ? 3 : 1.6, bright, live ? '#21584a62' : '#26142577');
  if (live) circle(p.x, p.y, 53 + 4 * sin(t * 6), 1, mint);
  g.save();
  g.translate(p.x, p.y - 17 + (live ? sin(t * 4) * 4 : 0));
  g.rotate(live ? sin(t * 4) * 0.18 : 0);
  glow(0, 0, 44, bright, live ? 0.75 : 0.2);
  circle(0, 8, 5, 1, '#211320', bright);
  g.fillStyle = done ? '#7e5840' : live ? '#f5c272' : '#66506d';
  g.strokeStyle = '#250e13';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-19, 8);
  g.lineTo(-13, -5);
  g.quadraticCurveTo(0, -34, 13, -5);
  g.lineTo(19, 8);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = bright;
  g.fillRect(-15, 1, 30, 3);
  g.restore();
  if (live) plaque('TOUCH · ' + (j + 1), p.x, p.y + 36, bright);
}
export function dragon(e) {
  if (w.below) return vorrakai(e);
  const close = hypot(player.x - e.x, player.y - e.y) < 142 && player.y < e.y + 15;
  g.save();
  g.globalAlpha *= close ? 0.66 : 1;
  vaelrath(e);
  g.restore();
}
export function drawAerie() {
  const d = denAt(player.x, player.y);
  if (!d) {
    projectLandscape();
    return;
  }
  const t = state.time;
  openView(g);
  cavePlate(d);
  if (d.index === 2) {
    g.save();
    g.translate(0, -28);
    marks(d);
    g.restore();
  } else {
    marks(d);
    projectLandscape();
  }
  g.save();
  g.translate(0, -28);
  if (w.mode !== 'fall' && w.mode !== 'dead') {
    bellGate(d.start.x, d.start.y, d.colour, t);
    plaque(withKeys('EXIT · E'), d.start.x, d.start.y + 33, ivory);
  }
  if (w.mode === 'clear') {
    bellGate(d.x, d.y, mint, t);
    plaque(withKeys('RETURN · E'), d.x, d.y + 39, mint);
  } else if (d.index === 2) {
    if (w.mode === 'ready' && w.below) {
      vorrakai({ x: d.x, y: d.y - 28, anim: 1 }, 0, true);
      plaque('VORRAKAI · APPROACH FOR A REMATCH', d.x, d.y + 80, d.colour);
    } else if (w.mode === 'ready') {
      vaelrath({ x: d.x, y: d.y - 28, face: 1.44 }, 0, true);
      plaque('VAELRATH · THE LAST FURNACE', d.x, d.y + 66, d.colour);
      plaque('APPROACH TO CHALLENGE', d.x, d.y + 89, ivory);
    }
    if (w.mode === 'quench') vorrakai({ x: w.deathX, y: w.deathY, anim: 1 }, 1 - w.clock / QUENCH);
    if (w.mode === 'hunt' || w.mode === 'hydra') {
      circle(d.x, d.y, d.r - 4, 4, crimson);
      for (let i = 0; i < 15; i++)
        glow(d.x - 73 + i * 10, d.y + d.r - 18 * sin((PI * i) / 14), 24, fire, 0.39 + 0.26 * sin(t * 4 + i));
    }
    if (w.mode === 'dead') {
      const k = min(1, (COLLAPSE - w.clock) / TOPPLE);
      vaelrath({ x: w.deathX, y: w.deathY, face: w.deathFace }, k);
      for (let j = 0; j < 84; j++) {
        const u = j * 17.74,
          r = (95 + 66 * sin(j * 71)) * k;
        glow(w.deathX + r * cos(u), w.deathY - 61 + r * sin(u) - k * k * 158, 3 + 16 * (1 - k), j % 2 ? fire : ivory, 1 - k);
      }
    }
  } else for (let j = 0; j < 3; j++) bell(d, j);
  g.restore();
  drawCombat(inView);
  g.save();
  g.translate(0, -28);
  marks(d, true);
  g.restore();
  if (w.mode === 'fall') descent(d);
  else drawParty();
  g.restore();
}
