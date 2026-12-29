// Blade trails, drifting openings and falling sigils use the same cast clock and dimensions as their collisions.
import { bladeAt, gateAt } from '../combat/encirclement.js';
import { ctx as g } from './canvas.js';
import { light } from './gradients.js';
import { beam } from './spellfront.js';
import { stroke, plane, spot, gem } from './travertine.js';

const { cos, sin, PI } = Math,
  tau = 2 * PI;
const ink = '#180e27',
  ivory = '#fff8cd',
  mint = '#81ffd7';

function ring(r, w, c, start = 0, span = tau) {
  g.beginPath();
  g.arc(0, 0, r, start, start + span);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
function flare(x, y, c, age) {
  g.save();
  g.translate(x, y);
  g.globalAlpha *= 1 - age;
  light(g, 0, 0, 98, c + 'c9');
  for (let i = 0; i < 7; i++) {
    g.rotate(2.4);
    gem(g, 0, (34 + 27 * (i % 3)) * age, 3, 7 + 8 * age, i % 2 ? ivory : c);
  }
  g.restore();
}
function crescent(r, c) {
  g.save();
  g.scale(r / 40, r / 40);
  for (let i = 0; i < 3; i++) {
    g.rotate(tau / 3);
    g.fillStyle = c;
    g.strokeStyle = ink;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-10, -4);
    g.bezierCurveTo(-23, -23, 4, -46, 28, -28);
    g.quadraticCurveTo(4, -26, 7, -9);
    g.closePath();
    g.stroke();
    g.fill();
    plane(g, ivory, -10, -10, -9, -23, 3, -32, 18, -32, 3, -28, -5, -21);
    gem(g, 0, -17, 3, 7, ink);
  }
  spot(g, 0, 0, 14, 14, ink);
  ring(11, 2, c);
  gem(g, 0, 0, 7, 10, ivory);
  g.restore();
}
export function drawBlades(s, wait, at) {
  const live = at >= 0,
    t = s.age,
    c = s.color,
    r = s.radius;
  g.globalAlpha *= Math.max(0, Math.min(1, (s.lasts - at) / 0.26));
  for (let i = 0; i < s.count; i++) {
    const p = bladeAt(s, i, t);
    g.save();
    for (let j = 1; j <= 13; j++) {
      const q = bladeAt(s, i, Math.max(t, s.delay) + 0.052 * j);
      if (j % 2) spot(g, q.x, q.y, 3, 3, ivory);
      if (live) {
        const f = bladeAt(s, i, t - 0.014 * j);
        spot(g, f.x, f.y, r * (1 - j / 14), r * (1 - j / 14), c + '25');
      }
    }
    g.translate(p.x, p.y);
    light(g, 0, 0, r * 2.5, c + (live ? 'ac' : '57'));
    ring(r, 5, ink);
    ring(r, 2.5, c);
    if (!live) ring(r - 6, 2, ivory, -PI / 2, tau * wait);
    g.rotate(Math.sign(s.spin) * t * (live ? 8 : 3) + i);
    crescent(r * 0.95, c);
    g.restore();
  }
  if (at >= 0 && at < 0.24) flare(0, 0, c, at / 0.24);
}
export function drawGate(s, wait, at) {
  g.save();
  g.rotate(s.a);
  const p = gateAt(s, s.age);
  const live = at >= 0,
    c = s.color;
  g.globalAlpha *= Math.max(0, Math.min(1, (s.lasts - at) / 0.19));
  // Guide the moving gap through the sweep with lit chevrons on the floor.
  for (let i = 0; i <= 12; i++) {
    const t = s.delay + (s.lasts * i) / 12;
    if (t < s.age) continue;
    const { x, y } = gateAt(s, t);
    stroke(g, 5, ink, x - 6, y - 8, x + 3, y, x - 6, y + 8);
    stroke(g, 2, mint, x - 6, y - 8, x + 3, y, x - 6, y + 8);
  }
  for (const sign of [-1, 1]) {
    g.save();
    g.translate(p.x, p.y + sign * s.gap);
    g.rotate((sign * PI) / 2);
    const len = s.span - s.gap - sign * p.y;
    g.save();
    beam(s.school, 0, len, s.half, wait, live);
    g.restore();
    for (let i = 36; i < len; i += 60) {
      const dx = (live ? 22 : 16) + sin(s.age * 9 + i) * 7;
      plane(g, ink, i - 12, -dx + 4, i, -dx - 17, i + 12, -dx + 4, i, -dx - 4);
      plane(g, ivory, i - 8, -dx, i, -dx - 14, i + 8, -dx, i, -dx - 7);
    }
    gem(g, 0, 0, 18, s.half + 6, ink);
    gem(g, 0, 0, 14, s.half + 2, c);
    gem(g, 0, 0, 8, s.half - 5, ivory);
    light(g, -14, 0, 56, '#38ffbbc3');
    gem(g, -12, 0, 6, 15, mint);
    if (live && at < 0.29) flare(0, 0, c, at / 0.29);
    g.restore();
  }
  g.restore();
}
// Leave the hazard perimeter to drawArea. Inside it, each family has its own moving silhouette.
function signature(s, t) {
  const c = s.color;
  const load = Math.min(1, s.age / s.delay);
  const hit = Math.max(0, t / 0.4);
  g.globalAlpha *= 1 - hit;
  if (s.school === 'tide') {
    // Foam crests move inwards across the wet band. Keep the eye clear.
    const r = s.r - (s.r - (s.r0 || 0)) * (0.12 + 0.72 * load);
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12 - s.age * 0.8;
      ring(r, 6, '#115b88', a, 0.39);
      ring(r, 3, ivory, a, 0.27);
      spot(g, r * cos(a), r * sin(a), 5, 5, c);
    }
    return;
  }
  const r = s.r * (0.45 + 0.45 * load + hit * 0.14);
  if (s.school === 'winter') {
    g.rotate(s.age * 0.33);
    for (let i = 0; i < 6; i++) {
      g.rotate(PI / 3);
      stroke(g, 7, ink, 0, 0, 0, -r);
      stroke(g, 3, ivory, 0, 0, 0, -r);
      stroke(g, 3, c, -r * 0.2, -r * 0.8, 0, -r * 0.56, r * 0.2, -r * 0.8);
      gem(g, 0, -r * 0.38, 6, r * 0.29, c);
    }
  } else if (s.school === 'thorn') {
    for (let i = 0; i < 5; i++) {
      g.rotate(tau / 5);
      const w = r * (0.24 + sin(i + s.age * 4) * 0.06);
      plane(g, ink, 0, 0, -w, -r * 0.53, 0, -r, w, -r * 0.62);
      plane(g, '#48a550', 0, 0, -w * 0.84, -r * 0.53, 0, -r * 0.9);
      stroke(g, 2.5, c, 0, 0, 0, -r * 0.87);
    }
    spot(g, 0, 0, 8, 8, ivory);
  } else {
    // A falling ember breaks out of a ragged plume.
    const y = -120 * (1 - load);
    light(g, 0, y, 76, '#ff5600bb');
    for (let j = -2; j <= 2; j++) {
      const x = j * 9;
      plane(
        g,
        j % 2 ? '#ffb421' : '#e3481b',
        x - 10,
        y,
        x + 6 * sin(s.age * 16 + j),
        y - 62 - 17 * cos(j + s.age * 11),
        x + 9,
        y,
      );
    }
    gem(g, 0, y, 22, 27, ink);
    gem(g, 0, y, 17, 22, c);
    gem(g, 0, y, 9, 14, ivory);
  }
  if (t >= 0) flare(0, 0, c, hit);
}
export function drawSeal(s) {
  const t = s.age - s.delay,
    c = s.color;
  g.save();
  if (s.school === 'winter' || s.school === 'thorn' || s.school === 'tide' || s.school === 'kiln') {
    if (t < 0.4) signature(s, t);
  } else if (t < 0) {
    g.rotate(s.age * 0.45);
    for (let j = 0; j < 12; j++) {
      g.rotate(PI / 6);
      const y = s.r - 5 + Math.sin(s.age * 10) * 3;
      gem(g, 0, y, 6, 13, ink);
      gem(g, 0, y, 4, 10, c);
      gem(g, 0, y, 2, 5, ivory);
    }
    if (!s.r0) {
      const y = t * 207;
      light(g, 0, y, 65, c + 'b9');
      plane(g, c + '8c', -13, y, 0, y - 95, 13, y);
      gem(g, 0, y, 14, 24, ink);
      gem(g, 0, y, 10, 19, c);
      gem(g, 0, y, 5, 13, ivory);
      ring(18 + Math.abs(t) * 13, 2, c);
    }
  } else if (t <= 0.4) {
    if (s.r0) {
      for (let j = 0; j < 8; j++) {
        const a = (j * PI) / 4;
        flare(s.r * cos(a), s.r * sin(a), c, t / 0.4);
      }
    } else flare(0, 0, c, t / 0.4);
  }
  g.restore();
}
