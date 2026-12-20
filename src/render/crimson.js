// The sworn pair and blood magic: hanging droplets, braided tethers, shells, the heart and an eclipsed sun.
import { supportAt } from '../core/projection.js';
import { heightOf } from '../combat/altitude.js';
import { ctx as g, cam, W, H } from './canvas.js';
import { player as a, state, curSlot, localSlot, slots, asPlayer } from '../core/state.js';
import { crimson, team, isHemo } from '../player/abilities/hemomancer.js';
import { shape as p, oval as o, line as l } from './horses.js';
import { glow, shade } from './landscape.js';
import { campaignPalm, drawCampaignHero } from './cantor.js';
import { trialEnabled } from '../ui/modelTrial.js';
import { paintHero } from './hero.js';
const escorts = new WeakMap();
const tau = Math.PI * 2,
  scarlet = '#dc294e',
  pearl = '#ffd2af',
  wine = '#550f2d';
function ring(x, y, r, color, w = 1.4) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.stroke();
}
// A single shaded ruby is reused for the orbit, the flying heals and the reservoir.
let gem;
function orb(x, y, r) {
  if (!gem) {
    gem = document.createElement('canvas');
    gem.width = gem.height = 96;
    const c = gem.getContext('2d');
    const shade = c.createRadialGradient(32, 28, 5, 46, 46, 46);
    shade.addColorStop(0, '#ff8c77');
    shade.addColorStop(0.27, '#de2040');
    shade.addColorStop(0.6, '#8f1233');
    shade.addColorStop(0.86, '#390f28');
    shade.addColorStop(1, '#b95544');
    c.beginPath();
    c.arc(48, 48, 45, 0, tau);
    c.fillStyle = shade;
    c.fill();
    c.strokeStyle = '#5d1025';
    c.lineWidth = 3.5;
    c.stroke();
    c.beginPath();
    c.arc(48, 48, 42, 2.94, 4.96);
    c.lineWidth = 4;
    c.strokeStyle = '#ffdba3';
    c.stroke();
    c.beginPath();
    c.arc(48, 48, 36, 0.45, 1.68);
    c.strokeStyle = '#ff895d';
    c.stroke();
    c.beginPath();
    c.ellipse(30, 25, 11, 5, -0.66, 0, tau);
    c.fillStyle = '#ffe6cf';
    c.fill();
  }
  g.drawImage(gem, x - r, y - r, r * 2, r * 2);
}
// The orbiting brass calendar is a single cached tile. Only the occulting disc
// and ten moving arcs of plasma need to be drawn as the eclipse progresses.
let calendar;
function dial() {
  if (calendar) return calendar;
  calendar = document.createElement('canvas');
  calendar.width = calendar.height = 480;
  const c = calendar.getContext('2d');
  c.setTransform(2, 0, 0, 2, 240, 240);
  for (const [r, w, col] of [
    [83, 9, '#321525'],
    [79, 2, '#eca65d'],
    [83, 3, '#82422d'],
    [87, 1.6, '#dca953'],
    [97, 1.6, '#b88c50'],
  ]) {
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  for (let j = 0; j < 72; j++) {
    c.rotate(tau / 72);
    if (j % 6) {
      c.fillStyle = j % 3 ? '#dca354' : '#fae0a1';
      c.fillRect(85, -0.7, j % 3 ? 5 : 10, 1.5);
      continue;
    }
    const tip = j % 18 ? 105 : 117;
    c.beginPath();
    c.moveTo(75, 0);
    c.lineTo(94, -8);
    c.lineTo(tip, 0);
    c.lineTo(94, 8);
    c.closePath();
    c.fillStyle = '#53262a';
    c.fill();
    c.strokeStyle = '#ebb762';
    c.lineWidth = 1.6;
    c.stroke();
    c.beginPath();
    c.moveTo(94, 0);
    c.lineTo(94, -6);
    c.lineTo(tip, 0);
    c.fillStyle = '#efcb84';
    c.fill();
    c.beginPath();
    c.arc(90, 0, 3.5, 0, tau);
    c.fillStyle = '#fa6543';
    c.fill();
  }
  return calendar;
}
function eclipse(x, y, t, remaining) {
  const age = 9 - remaining;
  const start = Math.min(1, Math.max(0, age * 1.6)),
    end = Math.min(1, remaining * 1.2);
  const coverage = 1 - (1 - start) ** 3;
  const beat = 0.5 + Math.sin(t * 4) * 0.5;
  g.save();
  g.translate(x, y + (1 - coverage) * 83 + (1 - end) * 46);
  g.globalAlpha *= Math.min(0.77, start * 4, end * 3);
  const scale = 0.12 + 0.88 * coverage * (0.18 + 0.82 * end);
  g.scale(scale, scale);
  glow(0, 0, 170, '#ce123b', 0.43);
  for (let i = 0; i < 10; i++) {
    g.rotate(tau / 10);
    const v = t * 3 + i * 2.4;
    const h = 89 + 9 * Math.sin(v) + 4 * Math.sin(v * 1.74);
    g.beginPath();
    g.moveTo(67, -19);
    g.bezierCurveTo(h - 3, -18, h - 16, -4, h + 17, 10 * Math.sin(v));
    g.quadraticCurveTo(h - 8, -2, 67, 16);
    g.fillStyle = i % 3 ? '#c01b3dbd' : '#f16331af';
    g.fill();
  }
  const sun = g.createRadialGradient(0, 0, 40, 0, 0, 80);
  sun.addColorStop(0, '#8d132c');
  sun.addColorStop(0.5, '#ef4832');
  sun.addColorStop(0.87, '#ffcc79');
  sun.addColorStop(1, '#f14638');
  o(0, 0, 79, 79, sun);
  g.save();
  g.beginPath();
  g.arc(0, 0, 79, 0, tau);
  g.clip();
  const moon = g.createRadialGradient(-31, -35, 2, 0, 0, 73);
  moon.addColorStop(0, '#40202c');
  moon.addColorStop(0.8, '#150f1f');
  moon.addColorStop(1, '#400f20');
  const transit = (1 - coverage) * 136 - (1 - end) * 112;
  o(transit - 1 + 2.8 * Math.sin(t), -1, 71 + beat * 1.7, 71 + beat * 1.7, moon);
  g.restore();
  g.save();
  g.rotate(t * 0.17 + 1 - coverage);
  g.drawImage(dial(), -120, -120, 240, 240);
  g.restore();
  // A narrow lens of light travels along the exposed edge.
  const a = t * 0.87;
  g.rotate(a);
  p(pearl, [67, 0], [73, -2], [76, -16], [78, -2], [93, 0], [78, 2], [76, 16], [73, 2]);
  g.rotate(-a);
  g.globalAlpha *= coverage * end;
  rune(0, 0, 34 + beat * 3, -t * 0.31);
  orb(0, 0, 16 + beat * 3);
  g.restore();
}
function thread(from, to, wide) {
  const t = state.time;
  g.save();
  const hand = wide && from !== to && trialEnabled ? campaignPalm(from) : null;
  const ax = from.x + (hand?.[0] ?? 0);
  const ay = from.y - heightOf(from) + (hand ? 15 + hand[1] : -21);
  g.translate(ax, ay);
  const x = to.x - ax,
    y = to.y - heightOf(to) - 21 - ay,
    dist = Math.hypot(x, y);
  // A self-targeted stream coils upward around the caster instead of collapsing into a dot.
  if (dist < 16 && wide) {
    for (let i = 0; i < 7; i++) {
      const u = (t * 1.26 + i / 7) % 1;
      const a = u * tau + t;
      orb(Math.cos(a) * 24, 24 - 53 * u + Math.sin(a) * 5, 2.3 + 1.9 * Math.sin(Math.PI * u));
    }
    g.restore();
    return;
  }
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
    glow(dist * f, by, wide ? 17 : 10, scarlet, 0.34);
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
      y = a.y - a.z - 176 + Math.sin(t) * 5;
    eclipse(x, y, t, c.eclipse - t);
    const end = Math.max(0, 1 - (c.eclipse - t));
    // The boundary and each droplet end on the target's supporting surface.
    for (let i = 0; i < 70; i++) {
      const a0 = i * 2.39996,
        r = 421 * Math.sqrt((i + 0.5) / 70);
      const x = a.x + Math.cos(a0) * r,
        ty = a.y + Math.sin(a0) * r;
      const y = ty - supportAt(x, ty, a),
        q = (i * 0.411 + t * 1.33) % 1;
      if (q < 0.83) {
        const h = (1 - (q / 0.83) ** 2) * 185;
        l('#fd164693', 2, [x + 4, y - h - 21], [x, y - h]);
        o(x, y - h, 1.8, 3.8, '#ff9179');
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
    g.beginPath();
    for (let i = 0; i < 72; i++) {
      const x = a.x + 430 * Math.cos((i * tau) / 72),
        y = a.y + 430 * Math.sin((i * tau) / 72);
      g.lineTo(x, y - supportAt(x, y, a));
    }
    g.closePath();
    g.strokeStyle = '#ff20598a';
    g.lineWidth = 1.8 + 4 * end;
    g.stroke();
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
  if (c.affinity < 100) orbit(c.affinity, t, false);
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
      actor.walkCycle += d * 0.14;
      if (d > 0.05) actor.face = Math.atan2(dy, dx);
    }
    if (v.swing > 0) actor.face = v.face || 0;
    Object.assign(actor, { x: v.x, y: v.y, z: heightOf(v), surfaceId: v.surfaceId, hp: v.hp, at: t });
    const cue = v.swing > 0 ? { age: 0.3 - v.swing, slot: 0, aim: v.face || 0 } : null;
    if (trialEnabled) {
      g.translate(0, 15);
      drawCampaignHero(
        g,
        actor,
        {
          time: t,
          face: actor.face,
          phase: actor.walkCycle * 0.52,
          run: actor.walkBlend,
          attack: cue?.age ?? -1,
          cast: cue ? (v.role ? 'nock' : 'cleave') : '',
          slot: 0,
          ground: 0.31,
        },
        false,
      );
    } else paintHero(g, actor, t, actor.face - 0.47, false, cue);
    g.restore();
    if (v.warn > 0) ring(x, y, 16 + 12 * v.warn, '#ff733f', 2.5);
    g.fillStyle = '#170d19';
    g.fillRect(x - 22, y - 54, 44, 6);
    g.fillStyle = '#66e5ad';
    g.fillRect(x - 20, y - 53, (40 * v.hp) / v.max, 3);
    g.font = 'bold 11px Georgia';
    g.textAlign = 'center';
    g.fillStyle = pearl;
    g.strokeStyle = '#24111d';
    g.lineWidth = 2.4;
    g.strokeText(v.name, x, y - 58);
    g.fillText(v.name, x, y - 58);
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
    g.translate(0, -heightOf(p));
    if (curSlot === localSlot && i === c.focus) {
      g.strokeStyle = '#ffda78';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(p.x, p.y + 12, 33, 12, 0, 0, tau);
      g.stroke();
    }
    if (p.shell > 0) {
      const strength = Math.min(1, p.shell / Math.max(1, p.max * 0.25));
      const rad = i && slots.length === 1 ? 28 : 35;
      const y = p.y - 16;
      o(p.x, y, rad, rad, '#fc1e3915');
      g.save();
      g.translate(p.x, y);
      g.rotate(t * 0.83);
      for (let j = 0; j < 6; j++) {
        g.rotate(tau / 6);
        const gap = 0.045 + 0.14 * (1 - strength);
        g.beginPath();
        g.arc(0, 0, rad, gap, tau / 6 - gap);
        g.arc(0, 0, rad - 4 - 3 * strength, tau / 6 - gap - 0.11, gap + 0.11, true);
        g.closePath();
        g.fillStyle = '#991330b3';
        g.fill();
        g.lineWidth = 1.25;
        g.strokeStyle = j % 2 ? '#ff6f5f' : '#fee6a6';
        g.stroke();
        orb(rad, 0, 3.8);
      }
      g.restore();
    }
    if (p.memory > t)
      for (let j = 0; j < 4; j++) o(p.x - 18 + 12 * j, p.y - 45 * ((t * 0.56 + j * 0.3) % 1), 1.6, 2.8, '#f792a3');
    g.restore();
  }
  if (c.stream) thread(a, c.stream.ally, true);
  for (const f of c.orbs) {
    const h = Math.min(1, (f.age ?? 1) / 0.21);
    const dist = Math.hypot(f.x - a.x, f.y - a.y);
    const lift = 10 * Math.sin(h * Math.PI) + Math.max(0, 1 - dist / 170) * 10;
    const x = f.x,
      y = f.y - heightOf(f) - 15 - lift;
    if (dist > 1) {
      const n = Math.min(28, dist) / dist;
      for (let i = 3; i > 0; i--) orb(x + ((a.x - x) * n * i) / 3, y + ((a.y - f.y) * n * i) / 3 + i, 5.5 - i);
    }
    glow(x, y, 19, scarlet, 0.36);
    orb(x, y, 10);
  }
  if (c.affinity >= 100) {
    const phase = t * 7;
    const beat = 0.06 * Math.sin(phase) + 0.035 * Math.sin(2 * phase - 0.5);
    g.translate(a.x, a.y - heightOf(a) - 83 + 3 * Math.sin(t * 2));
    g.scale(1 + beat, 1 + beat);
    glow(0, 0, 41, scarlet, 0.34);
    g.beginPath();
    g.moveTo(0, -9);
    g.bezierCurveTo(-12, -28, -30, -9, -15, 5);
    g.quadraticCurveTo(-3, 16, 0, 21);
    g.quadraticCurveTo(3, 16, 15, 5);
    g.bezierCurveTo(30, -9, 12, -28, 0, -9);
    const ruby = g.createRadialGradient(-9, -9, 2, 0, 0, 23);
    ruby.addColorStop(0, '#ff9374');
    ruby.addColorStop(0.45, '#de2341');
    ruby.addColorStop(0.83, '#6b1232');
    ruby.addColorStop(1, '#c63234');
    g.fillStyle = ruby;
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = '#471b29';
    g.stroke();
    g.lineWidth = 0.9;
    g.strokeStyle = '#f6cb79';
    g.stroke();
    o(-10, -11, 5, 1.8, pearl, -0.43);
    p('#f8d384', [0, 19], [3, 12], [0, 14], [-3, 12]);
    rune(0, 0, 27, t * 0.42);
  } else orbit(c.affinity, t, true);
  g.restore();
}
// The back half is drawn with the sworn party, the front half after the avatar.
// Keep the seven possible sockets stable when a successful heal creates another orb.
function orbit(energy, t, front) {
  const n = 3 + Math.floor(energy / 20);
  const y = a.y - heightOf(a) - 25;
  for (let j = 0; j < n; j++) {
    const u = t * 1.64 + (j < 3 ? (tau * j) / 3 : (tau * (j - 2.5)) / 4);
    const depth = Math.sin(u);
    if (depth >= 0 !== front) continue;
    const r = j < 3 ? 37 : 45;
    const bx = a.x + Math.cos(u) * r,
      by = y + depth * 14 + Math.sin(3 * t + j) * 2.2;
    const radius = 4.6 + 0.85 * depth;
    orb(a.x + Math.cos(u - 0.17) * r, by - 2.5 * Math.cos(u), radius * 0.32);
    orb(bx, by, radius);
  }
}
