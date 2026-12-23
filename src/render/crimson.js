// The sworn pair and blood magic: hanging droplets, braided tethers, shells, the heart and an eclipsed sun.
import { supportAt } from '../core/projection.js';
import { heightOf } from '../combat/altitude.js';
import { ctx as g, cam, W, H, inView } from './canvas.js';
import { player as a, state, curSlot, localSlot, slots, asPlayer } from '../core/state.js';
import { STRIDE } from '../core/constants.js';
import { RATES } from '../player/buffs.js';
import { crimson, team, isHemo } from '../player/abilities/hemomancer.js';
import { shape as p, oval as o, line as l } from './horses.js';
import { glow, shade } from './landscape.js';
import { paintHero } from './hero.js';
const escorts = new WeakMap();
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
  g.translate(from.x, from.y - heightOf(from) - 9);
  const x = to.x - from.x,
    y = to.y - heightOf(to) - from.y + heightOf(from),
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
    const by = -13 * Math.sin(f * Math.PI);
    glow(dist * f, by, wide ? 21 : 12, scarlet, 0.72);
    o(dist * f, by, wide ? 5 : 3, wide ? 3 : 2, pearl);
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
// Where the blood of an eclipse lands, and its rim, on the slopes around its caster. Kept while the caster stands still.
const grounds = new WeakMap(); // avatar -> { x, y, z, drops: [[x, y]], rim: Path2D }
function groundOf(a) {
  let ground = grounds.get(a);
  if (ground && ground.x === a.x && ground.y === a.y && ground.z === a.z) return ground;
  const drops = Array.from({ length: 70 }, (_, i) => {
    const r = (RATES.eclipseReach - 9) * Math.sqrt((i + 0.5) / 70),
      x = a.x + Math.cos(i * 2.39996) * r,
      y = a.y + Math.sin(i * 2.39996) * r;
    return [x, y - supportAt(x, y, a)];
  });
  const rim = new Path2D();
  for (let i = 0; i < 72; i++) {
    const x = a.x + RATES.eclipseReach * Math.cos((i * tau) / 72),
      y = a.y + RATES.eclipseReach * Math.sin((i * tau) / 72);
    rim.lineTo(x, y - supportAt(x, y, a));
  }
  rim.closePath();
  grounds.set(a, (ground = { x: a.x, y: a.y, z: a.z, drops, rim }));
  return ground;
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
export function drawBloodMagic() {
  drawEach(bloodMagic);
  // A shell and the drops of a remembered healing belong to whoever carries them, wherever the healer is. Without a healer in
  // the party a shell comes from a piece of armour, and there is no blood in it.
  const healers = slots.filter((s) => s.avatar.classId === 'hemomancer');
  if (!healers.length) return;
  for (const s of slots) drawShell(s.avatar, healers.includes(s) ? 39 : 31);
  for (const s of healers) for (const ally of crimson(s).allies) drawShell(ally, 31);
}
function drawShell(p, r) {
  const t = state.time;
  if (p.hp <= 0 || !(p.shell > 0 || p.memory > t)) return;
  const y = p.y - heightOf(p);
  if (!inView(p.x, y)) return;
  if (p.shell > 0) {
    o(p.x, y - 11, 32, 36, '#ff164426');
    rune(p.x, y - 11, r, t * 0.5);
  }
  if (p.memory > t) for (let j = 0; j < 4; j++) o(p.x - 18 + 12 * j, y - 45 * ((t * 0.56 + j * 0.3) % 1), 1.6, 2.8, '#f792a3');
}
function sworn() {
  const c = crimson();
  if (!isHemo()) return;
  const t = state.time;
  g.save();
  if (c.eclipse > state.time) {
    const x = a.x,
      y = a.y - a.z - 176 + Math.sin(t) * 5;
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
    // The corona contracts before the final pulse. Droplets end on the actual slope.
    const end = Math.max(0, 1 - (c.eclipse - t));
    g.save();
    g.translate(x, y);
    g.rotate(-t * 0.22);
    for (let i = 0; i < 12; i++) {
      g.rotate(tau / 12);
      const d = 114 + (i % 3 ? 9 : 32) * (1 - end) + Math.sin(t * 6 + i) * 4;
      p(i % 3 ? '#f82c58' : '#ffad67', [93, -6], [d, 0], [93, 6], [106, 0]);
      if (i % 3 === 0) o(d + 9, 0, 4, 4, pearl);
    }
    g.restore();
    const { drops, rim } = groundOf(a),
      trails = new Path2D(),
      beads = new Path2D();
    for (let i = 0; i < drops.length; i++) {
      const [x, y] = drops[i],
        q = (i * 0.411 + t * 1.33) % 1;
      if (q < 0.83) {
        const h = (1 - (q / 0.83) ** 2) * 185;
        trails.moveTo(x + 4, y - h - 21);
        trails.lineTo(x, y - h);
        beads.moveTo(x + 1.8, y - h);
        beads.ellipse(x, y - h, 1.8, 3.8, 0, 0, tau);
      } else {
        const w = (q - 0.83) / 0.17;
        g.save();
        g.globalAlpha = 1 - w;
        g.translate(x, y);
        g.scale(1, 0.42);
        ring(0, 0, w * 16 + 2, '#ff8b91', 2.7);
        g.restore();
      }
    }
    g.strokeStyle = '#fd164693';
    g.lineWidth = 2;
    g.stroke(trails);
    g.fillStyle = '#ff9179';
    g.fill(beads);
    g.strokeStyle = '#ff20598a';
    g.lineWidth = 1.8 + 4 * end;
    g.stroke(rim);
  }
  if (c.bank) {
    const b = { ...c.bank, y: c.bank.y - heightOf(c.bank) },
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
      y = v.y - heightOf(v);
    shade(x, y + 10, 20, 8);
    if (!v.hp) {
      l('#bea9bb', 5, [x - 9, y - 8], [x + 9, y + 9]);
      l('#f7c993', 5, [x + 9, y - 8], [x - 9, y + 9]);
      continue;
    }
    g.save();
    g.translate(x, y);
    g.scale(0.78, 0.78);
    // Keep a presentation avatar for each ally. It shares the player's stride,
    // recoils and contact solver without writing animation state into a network snapshot.
    let actor = escorts.get(v);
    if (!actor) {
      actor = {
        classId: v.role ? 'ranger' : 'warrior',
        raceId: v.role ? 'sylvan' : 'human',
        bodyId: v.role ? 'female' : 'male',
        walkBlend: 0,
        walkCycle: 0,
        x: v.x,
        y: v.y,
        at: t,
        face: 0,
      };
      escorts.set(v, actor);
    }
    const dt = t - actor.at,
      dx = v.x - actor.x,
      dy = v.y - actor.y,
      d = Math.hypot(dx, dy);
    if (dt > 0 && dt < 0.4 && d < 120) {
      actor.walkBlend += (Math.min(1, d / (dt * 194)) - actor.walkBlend) * (1 - Math.exp(-dt * 14));
      actor.walkCycle += d * STRIDE;
      if (d > 0.05) actor.face = Math.atan2(dy, dx);
    }
    if (v.swing > 0) actor.face = v.face || 0;
    Object.assign(actor, { x: v.x, y: v.y, z: heightOf(v), surfaceId: v.surfaceId, hp: v.hp, at: t });
    const cue = v.swing > 0 ? { age: 0.3 - v.swing, slot: 0, aim: v.face || 0 } : null;
    paintHero(g, actor, t, actor.face - 0.47, false, cue);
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
  const chosen = curSlot === localSlot && team()[c.focus];
  if (chosen && chosen.hp > 0) {
    g.strokeStyle = '#ffda78';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(chosen.x, chosen.y - heightOf(chosen) + 12, 33, 12, 0, 0, tau);
    g.stroke();
  }
  for (const f of c.orbs) orb(f.x, f.y - heightOf(f) - 12, 9);
  g.translate(0, -heightOf(a));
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
