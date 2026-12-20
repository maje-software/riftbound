// The sworn pair and blood magic: hanging droplets, braided tethers, shells, the heart and an eclipsed sun.
import { heightOf } from '../combat/altitude.js';
import { ctx as g, cam, W, H } from './canvas.js';
import { player as a, state, curSlot, localSlot, slots, asPlayer } from '../core/state.js';
import { crimson, team, isHemo } from '../player/abilities/hemomancer.js';
import { shape as p, oval as o, line as l } from './horses.js';
import { glow, shade } from './landscape.js';
import { paintHero } from './hero.js';
const tau = Math.PI * 2,
  scarlet = '#ff184e',
  pearl = '#ffd2af',
  wine = '#5d052c';
function ring(x, y, r, color, w = 1.4) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.stroke();
}
function orb(x, y, r) {
  glow(x, y, r * 2.8, scarlet, 0.58);
  o(x, y, r, r, '#390822');
  o(x, y, r * 0.84, r * 0.86, '#c4143b');
  o(x, y - r * 0.19, r * 0.69, r * 0.58, scarlet);
  o(x - r * 0.29, y - r * 0.48, 0.33 * r, 0.17 * r, '#ffe4c3', -0.5);
  ring(x, y, r, '#ff8273', 1.15);
}
function thread(from, to, wide) {
  const t = state.time;
  g.save();
  g.translate(from.x, from.y-heightOf(from) - 9);
  const x = to.x - from.x,
    y = to.y -heightOf(to)- from.y+heightOf(from),
    dist = Math.hypot(x, y);
  g.rotate(Math.atan2(y, x));
  for (let j = 0; j < 3; j++) {
    g.beginPath();
    for (let i = 0; i <= 25; i++) {
      const f = i / 25;
      g.lineTo(dist * f, Math.sin(f * 3.14) * (-13 + (wide ? 9 : 5) * Math.sin(j * 2.1 + f * 11 - t * 7)));
    }
    g.lineWidth = wide ? 5 - j : 2.1 - j * 0.4;
    g.strokeStyle = [wine, scarlet, wide ? pearl : '#ff6c93'][j];
    g.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const f = (i * 0.25 + t * 0.94) % 1;
    o(dist * f, -13 * Math.sin(f * 3.14), 3, 2, pearl);
  }
  g.restore();
}
function rune(x, y, r, t) {
  g.save();
  g.translate(x, y);
  g.rotate(t);
  ring(0, 0, r, scarlet, 2.5);
  ring(0, 0, r * 0.84, '#ffb89b');
  for (let k = 0; k < 12; k++) {
    g.rotate(tau / 12);
    l(
      k % 3 ? scarlet : pearl,
      2,
      [-r * 0.07, -r * 0.89],
      [0, -r * 1.09],
      [r * 0.07, -r * 0.89],
      [0, -r * 0.73],
      [-r * 0.07, -r * 0.89],
    );
  }
  g.restore();
}
function drawEach(draw) {
  for (const s of slots)
    if (
      !s.sim.dead &&
      s.avatar.classId === 'hemomancer' &&
      Math.abs(s.avatar.x - cam.x - W / 2) < W / 2 + 650 &&
      Math.abs(s.avatar.y - cam.y - H / 2) < H / 2 + 650
    )
      asPlayer(s, draw);
}
export const drawSworn = () => drawEach(sworn);
export const drawBloodMagic = () => drawEach(bloodMagic);
function sworn() {
  const c = crimson();
  if (!isHemo()) return;
  const t = state.time;
  g.save();
  if (c.eclipse > state.time) {
    const x = a.x,
      y = a.y-a.z - 176 + Math.sin(t) * 5;
    glow(x, y, 209, '#fb133d', 0.8);
    o(x, y, 85, 85, '#240517');
    rune(x, y, 102, t * 0.29);
    for (let i = 0; i < 48; i++) {
      const q = (i * tau) / 48;
      const v = 86 + Math.sin(t * 4 + i) * 6;
      l(
        i % 2 ? '#ff1c55' : '#ff8e55',
        2,
        [x + Math.cos(q) * 77, y + Math.sin(q) * 77],
        [x + Math.cos(q - 0.05) * (v + 15), y + Math.sin(q - 0.05) * (v + 15)],
      );
    }
    o(x, y, 77, 77, '#140618');
    ring(x, y, 77, '#ff5336', 5);
    ring(x, y, 74, '#ffebba', 2);
    rune(x, y, 45, -t * 0.53);
    orb(x, y, 18 + Math.sin(t * 6) * 2);
    for (let i = 0; i < 133; i++) {
      const x = a.x + ((i * 233) % 904) - 452,
        q = (i * 0.019 + t * 0.96) % 1,
        y = a.y-a.z - 360 + q * 635;
      l('#fd16469a', 2, [x + 4, y - 21], [x, y]);
      o(x, y, 1.7, 3.8, '#ff7969');
    }
    ring(a.x, a.y-a.z, 430, '#ff20598a');
  }
  if (c.bank) {
    const b = {...c.bank,y:c.bank.y-heightOf(c.bank)},
      y = b.y - 42 + Math.sin(t * 3) * 6;
    shade(b.x, b.y, 30, 9);
    orb(b.x, y, 15 + (b.stored / b.cap) * 13);
    rune(b.x, y, 31, t);
    ring(b.x, b.y, b.r, '#ff678668');
  }
  if (c.bond) thread(c.bond.p, c.bond.q, false);
  if (c.stream) thread(a, c.stream.ally, true);
  for (const v of c.allies) {
    const x = v.x,
      y = v.y-heightOf(v);
    shade(x, y + 10, 20, 8);
    if (!v.hp) {
      l('#bea9bb', 5, [x - 9, y - 8], [x + 9, y + 9]);
      l('#f7c993', 5, [x + 9, y - 8], [x - 9, y + 9]);
      continue;
    }
    g.save();
    g.translate(x, y);
    g.scale(0.78, 0.78);
    paintHero(
      g,
      {
        classId: v.role ? 'ranger' : 'warrior',
        raceId: 'human',
        face: v.face || 0,
        walkBlend: 0.45,
        walkCycle: v.stride,
        swordSwing: v.swing,
        bowAim: v.face || 0,
        bowAt: v.role && v.swing ? t - (0.3 - v.swing) : -10,
      },
      t,
      v.face || 0,
    );
    g.restore();
    if (v.warn > 0) ring(x, y, 16 + 12 * v.warn, '#ff733f', 2.5);
    g.fillStyle = '#170d19';
    g.fillRect(x - 22, y - 48, 44, 6);
    g.fillStyle = '#66e5ad';
    g.fillRect(x - 20, y - 47, (40 * v.hp) / v.max, 3);
    g.font = 'bold 11px Georgia';
    g.textAlign = 'center';
    g.fillStyle = pearl;
    g.fillText(v.name, x, y - 52);
  }
  g.restore();
}
function bloodMagic() {
  const c = crimson();
  if (!isHemo()) return;
  const t = state.time;
  g.save();
  for (const [i, p] of team().entries()) {
    if (p.hp <= 0) continue;
    g.save();
    g.translate(0,-heightOf(p));
    if (curSlot === localSlot && i === c.focus) {
      g.strokeStyle = '#ffda78';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(p.x, p.y + 12, 33, 12, 0, 0, tau);
      g.stroke();
    }
    if (p.shell > 0) {
      o(p.x, p.y - 11, 32, 36, '#ff164426');
      rune(p.x, p.y - 11, i ? 31 : 39, t * 0.5);
    }
    if (p.memory > t)
      for (let j = 0; j < 4; j++) o(p.x - 18 + 12 * j, p.y - 45 * ((t * 0.56 + j * 0.3) % 1), 1.6, 2.8, '#f792a3');
    g.restore();
  }
  for (const f of c.orbs) orb(f.x, f.y - heightOf(f) - 12, 9);
  g.translate(0,-a.z);
  if (c.affinity >= 100) {
    const r = 1 + 0.09 * Math.sin(t * 6);
    g.translate(a.x, a.y - 75);
    g.scale(r, r);
    glow(0, 0, 58, scarlet, 0.84);
    o(-8, -5, 12, 11, scarlet);
    o(8, -5, 12, 11, scarlet);
    p(scarlet, [-19, 0], [0, 21], [19, 0], [0, -7]);
    p('#9c0833', [0, 19], [16, 1], [0, 3]);
    o(-9, -10, 6, 2, pearl, -0.5);
    rune(0, 0, 27, t);
  } else {
    const n = 3 + Math.floor(c.affinity / 20);
    for (let j = 0; j < n; j++) {
      const u = t * 1.85 + (tau * j) / n;
      orb(a.x + Math.cos(u) * 37, a.y - 32 + Math.sin(u) * 18, 4.9);
    }
  }
  g.restore();
}
