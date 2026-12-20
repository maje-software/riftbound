// Visual-only timing curves and class silhouettes for attacks, impacts and ultimates.
import { moonKnife } from './shadowArts.js';
import { ultimates } from '../player/ultimates.js';
const tau = Math.PI * 2;
const ice = '#edffff';
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => t * t * (3 - 2 * t);
function fleck(g, x, y, r, c, angle = 0) {
  const dx = r * Math.cos(angle),
    dy = r * Math.sin(angle);
  g.beginPath();
  g.moveTo(x - dx, y - dy);
  g.lineTo(x - dy * 0.24, y + dx * 0.24);
  g.lineTo(x + dx, y + dy);
  g.lineTo(x + dy * 0.24, y - dx * 0.24);
  g.closePath();
  g.fillStyle = c;
  g.fill();
}
function glimmer(g, x, y, r, c) {
  fleck(g, x, y, r, c);
  fleck(g, x, y, r * 0.86, c, Math.PI / 2);
  fleck(g, x, y, r * 0.6, ice);
}
function filament(g, colour, width, x, y, u, v, h, k) {
  g.lineCap = 'round';
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(u, v, h, k);
  g.stroke();
}
// Release time matches player/abilities/ranger.js. The grip and string are
// computed once for the bow, free hand, nock and both bending limbs.
export function bowFrame(age) {
  const fired = age >= 0.12,
    elapsed = age - 0.12;
  const pull = age < 0 ? 0 : fired ? Math.exp(-elapsed * 33) * Math.cos(elapsed * 80) : ease(clamp(age / 0.12));
  const recoil = fired ? Math.sin(elapsed * 44) * Math.exp(-elapsed * 16) : 0;
  const grip = 24 + pull * 3.6 - recoil * 3.8;
  const draw = fired ? ease(clamp((elapsed - 0.026) / 0.144)) : 0;
  const string = -11 - 21 * pull;
  return {
    grip,
    pull,
    string,
    tip: -11 - pull * 6,
    span: 31 - pull * 4,
    hand: fired ? (-8 - 8 * recoil) * (1 - draw) + 13 * draw : grip + string,
    reload: fired ? ease(clamp((elapsed - 0.094) / 0.068)) : 1,
    hold: fired ? 1 - ease(clamp((elapsed - 0.064) / 0.106)) : ease(clamp(age / 0.043)),
    kick: recoil,
    burst: fired ? clamp(1 - elapsed / 0.13) : 0,
  };
}
export function bowString(g, b, c) {
  if (!b.burst) return;
  g.save();
  g.globalAlpha *= b.burst;
  const reach = 21 + 14 * (1 - b.burst);
  for (const d of [-1, 1]) {
    filament(g, c, 1.9, 1, d * 23, reach * 0.7, d * 19, reach * 0.8, d * 3);
    fleck(g, reach - 5, d * (9 + 8 * (1 - b.burst)), 11, '#ecffc5', -d * 0.17);
  }
  glimmer(g, 11, 0, 12 * b.burst, '#ffffaa');
  g.restore();
}
// A spell leaves a short rotating seal. Its centre remains attached to the
// staff head, so aiming up or across the body never detaches the effect.
export function staffSpark(g, v, x, y) {
  if (v.swing <= 0) return;
  const t = 1 - v.swing,
    rad = 9 + 18 * (1 - v.swing * v.swing);
  g.save();
  g.translate(x, y);
  g.globalAlpha *= Math.min(1, v.swing * 2.2);
  g.scale(0.67, 1);
  g.rotate(t * 2.5);
  const colour = v.hemo ? '#ff3758' : v.mage ? '#91edf9' : '#8ffdaf';
  const count = v.hemo ? 4 : v.mage ? 6 : 3;
  for (let j = 0; j < count; j++) {
    g.rotate(tau / count);
    g.beginPath();
    g.arc(0, 0, rad, 0.12, tau / count - 0.16);
    g.lineWidth = 2;
    g.strokeStyle = colour;
    g.stroke();
    if (v.necro && !v.hemo) filament(g, colour, 3, rad, 0, rad * 1.4, -rad * 0.8, 0, -rad * 0.47);
    else fleck(g, rad, 0, 5, ice, Math.PI / 2);
  }
  glimmer(g, 0, 0, 17 * v.swing, colour);
  g.restore();
}
// Impact sparks belong to the target. The game already sends hit timers
// for each enemy, so guest views never need to infer where the shot landed.
export function contact(g, e) {
  if (!(e.hit > 0 && e.hit <= 0.16)) return;
  const u = 1 - e.hit / 0.16,
    r = Math.min(42, e.r || 18);
  g.save();
  g.translate(e.x, e.y - r * 0.28);
  g.globalAlpha *= 1 - u * u;
  for (let k = 0; k < 5; k++) {
    const a = k * 2.4 + (e.hx || e.x) * 0.123;
    const dist = (r + 9) * (0.85 + 0.28 * Math.sin(4 * k + e.y)) * (1 - (1 - u) ** 2) + 5;
    fleck(g, Math.cos(a) * dist, Math.sin(a) * dist + u * u * 9, 2 + 5 * (1 - u), k % 2 ? ice : '#ffd174', a + u * 0.22);
  }
  if (u < 0.55) glimmer(g, 0, 0, 14 * (1 - u), '#ffdf91');
  g.restore();
}
export function fallingStone(g, x, y, k, r) {
  g.save();
  // The impact circle stays unobstructed as the fireball accelerates.
  g.strokeStyle = '#ffdf83';
  g.lineWidth = 2;
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8 + k * 0.66;
    g.beginPath();
    g.arc(0, 0, r * 0.92, a, a + 0.4);
    g.stroke();
  }
  // The plume points along the descent vector. Thin, bright cores lag less than
  // the broad red wake. Rock facets rotate independently of the moving fire.
  g.translate(x, y);
  g.rotate(-Math.atan2(260, 560));
  const tail = 92 + 77 * k;
  for (let j = 0; j < 7; j++) {
    const u = (j - 3) / 3;
    const at = u * 20;
    const root = at * 1.24;
    const drift = Math.sin(j * 2.3 + k * 17) * 11;
    const h = (tail + Math.sin(j * 2 + k * 14) * 16) * (1 - u * u * 0.53);
    const c = j % 2 ? '#f27629a4' : '#aa3518ac';
    g.beginPath();
    g.moveTo(at - 7, 11);
    g.bezierCurveTo(at - 17, -32, root + drift + 10, -h * 0.76, root + drift, -h);
    g.quadraticCurveTo(root + drift - 6, -h * 0.48, at + 14, 7);
    g.fillStyle = c;
    g.fill();
    fleck(g, root + drift, -h - 9, (1 + Math.sin(k * 31 - j)) * 3.2, '#ffcf79', 1.58);
  }
  for (let j = -1; j <= 1; j++) {
    const h = 56 + Math.sin(k * 27 + j * 1.87) * 14;
    g.beginPath();
    g.moveTo(-17 + j * 9, 1);
    g.quadraticCurveTo(j * 25, -34, j * 15, -h);
    g.quadraticCurveTo(j * 12, -26, 17 + j * 9, 4);
    g.fillStyle = '#ffce79b8';
    g.fill();
  }
  g.rotate(k * 4.75);
  const corners = [];
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9,
      d = 24 + Math.sin(i * 2.4) * 3.3;
    corners.push([d * Math.cos(a), d * Math.sin(a)]);
  }
  const core = [5, 3];
  const facets = ['#653125', '#8b3925', '#4e2923', '#3f2427', '#72372c', '#563029', '#902f21', '#2b2027', '#553029'];
  g.beginPath();
  for (const q of corners) g.lineTo(...q);
  g.closePath();
  g.fillStyle = '#ec6128';
  g.fill();
  g.strokeStyle = '#ffb258';
  g.lineWidth = 3;
  g.stroke();
  for (let i = 0; i < 9; i++) {
    const [x, y] = corners[i],
      [x1, y1] = corners[(i + 1) % 9];
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x1, y1);
    g.lineTo(x1 * 0.46 + 1.75, y1 * 0.62);
    g.lineTo(core[0] + Math.sin(i) * 1.8, core[1]);
    g.lineTo(x * 0.52 + 1, y * 0.54);
    g.closePath();
    g.fillStyle = facets[i];
    g.fill();
    if (i % 3 === 1) filament(g, '#ffad55', 1.25, x, y, x * 0.51, y * 0.51, core[0], core[1]);
  }
  g.restore();
}
// One silhouette per field. These are short, sparse bursts, keeping hostile
// warning circles visible under the effects of a full party.
export function ultimateMark(g, f, u, rad) {
  const key = f.color;
  const spikes = key === ultimates.warrior[3],
    wings = key === ultimates.ranger[3],
    icy = key === ultimates.mage[3];
  const fangs = key === ultimates.necromancer[3],
    shade = key === ultimates.shadowstalker[3],
    blood = key === ultimates.hemomancer[3];
  if (!(spikes || wings || icy || fangs || shade || blood)) return false;
  g.save();
  g.globalAlpha *= 0.75;
  if (spikes) {
    for (let i = 0; i < 12; i++) {
      g.rotate(tau / 12);
      g.beginPath();
      g.moveTo(rad * 0.17, 0);
      g.lineTo(rad * 0.34, 8);
      g.lineTo(rad * 0.59, -12);
      g.lineTo(rad * 0.76, 3);
      g.lineTo(rad * 0.98, 0);
      g.strokeStyle = '#321c25';
      g.lineWidth = 6;
      g.stroke();
      g.strokeStyle = '#ffcd72';
      g.lineWidth = 2.5;
      g.stroke();
      const v = Math.sin(u * Math.PI);
      const lift = (8 + 16 * Math.cos(2.4 * i)) * v;
      fleck(g, rad * 0.68, lift, 10, key, 0.65 * i + u);
      fleck(g, rad * 0.56, lift * 1.64, 5, '#ffe09d', 0.65 * i + u * 3);
    }
  } else if (wings) {
    for (let j = 0; j < 8; j++) {
      const x = (j % 2 ? -1 : 1) * (25 + Math.floor(j * 0.5) * 0.2 * rad),
        y = -135 * (1 - u) + j * 9;
      const spread = (1 - u) * 26 * (j % 2 ? -1 : 1);
      filament(g, '#d9ff9c', 1.9, x + spread, y - 46, x + spread * 0.5, y - 22, x, y);
      fleck(g, x, y, 10, ice, 1.57 + Math.atan2(spread, 50));
    }
  } else if (icy) {
    for (let j = 0; j < 3; j++) {
      g.rotate(tau / 3 + u * 0.3);
      g.strokeStyle = '#a8fcff';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(0, 0, rad * 0.69, rad * 0.22, 0, 0, tau);
      g.stroke();
      const a = u * 9 + j * 1.47;
      glimmer(g, Math.cos(a) * rad * 0.69, Math.sin(a) * rad * 0.22, 14, ice);
    }
  } else if (shade) {
    for (let j = 0; j < 6; j++) {
      const a = (tau * j) / 6 + u * 2.2;
      const x = rad * 0.57 * Math.cos(a),
        y = rad * 0.57 * Math.sin(a);
      g.save();
      g.rotate(a);
      const r = rad * 0.78;
      g.beginPath();
      g.arc(0, 0, r, -0.92, 0);
      g.arc(0, 0, r * 0.87, 0, -0.61, true);
      g.fillStyle = '#72469aab';
      g.fill();
      g.beginPath();
      g.arc(0, 0, r, -0.69, 0);
      g.strokeStyle = '#ffedff';
      g.lineWidth = 1.8;
      g.stroke();
      g.translate(r, 0);
      g.rotate(1.85);
      moonKnife(1.26);
      g.restore();
      glimmer(g, x, y, 7, key);
    }
  } else {
    for (let j = 0; j < 9; j++) {
      const a = (tau * j) / 9 + u * 0.4;
      const x = rad * 0.62 * Math.cos(a),
        y = rad * 0.59 * Math.sin(a);
      if (blood) {
        filament(g, key, 3, x, y, x - 21, y - 51 * u, x, y - 90 * u);
        glimmer(g, x, y - 90 * u, 10, '#ffb7b1');
      } else {
        const v = 50 * Math.sin(u * Math.PI);
        for (let d = -1; d <= 1; d++)
          filament(g, d === 0 ? '#e4ffd3' : key, 3, x, y, x + d * 7, y - v * 0.75, x + d * 10, y - v + Math.abs(d) * 9);
      }
    }
  }
  g.restore();
  return true;
}
