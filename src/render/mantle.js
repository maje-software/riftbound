// Hero-scale wards and Ember Rush, drawn behind the pose in the rider's local space.
import { light } from './gradients.js';
import { plane, gem, stroke, spot } from './travertine.js';
import { rushWindow } from '../player/rush.js';
const { cos, sin, PI } = Math;
function sparks(g, t, life, n, rise) {
  for (let i = 0; i < n; i++) {
    const f = (i * 0.618 + t * 0.94) % 1;
    const x = (i % 2 ? -1 : 1) * (24 + sin(6 * f + i * 13) * 7 + life * 19);
    const y = 7 - f * rise;
    const w = sin(f * PI) * 2.6;
    gem(g, x, y, w, w * (1.5 + f), i % 3 ? '#ff9c36' : '#fff8ba');
  }
}
function rush(g, t, left, spent, low) {
  const burn = left > 0;
  const f = burn ? 1 - Math.min(1, (rushWindow - left) * 2.6) : spent / 0.45;
  const radius = burn ? 36 + f * f * 48 : 38 + Math.sqrt(f) * 54;
  g.save();
  g.globalAlpha *= burn ? Math.min(1, left * 3) : 1 - f;
  light(g, 0, -14, radius * 1.45, '#ff6c1bbd');
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    for (let i = 0; i < 3; i++) {
      const x = radius - i * 6;
      const y = -30 + i * 14 + sin(t * 6 + i) * 3;
      const d = i ? 16 : 23;
      plane(g, '#8c2d21', x - 12, y + 19, x - 6, y, x + d, y - 24, x + 9, y - 4, x + 13, y - 5);
      plane(g, '#ff8625', x - 10, y + 16, x - 5, y, x + d, y - 24, x + 3, y + 2);
      plane(g, '#fff2a8', x - 7, y + 8, x - 4, y + 1, x + d - 3, y - 19);
    }
    g.restore();
  }
  sparks(g, t, f, low ? 6 : 16, 93);
  g.restore();
}
function ward(g, t, ice) {
  const line = ice ? '#aff8ff' : '#ffd886',
    fill = ice ? '#3177d541' : '#f48a2633';
  g.save();
  g.translate(0, -24);
  if (ice) spot(g, 0, 0, 37, 41, '#47e8ff15');
  for (let i = 0; i < 10; i++) {
    const a = t * 0.67 + (i * PI) / 5,
      x = 36 * cos(a),
      y = 16 * sin(a);
    if (sin(a) > 0 && Math.abs(x) < 22) continue;
    const w = 4 + 5 * Math.abs(sin(a)),
      h = ice ? 19 : 12;
    plane(g, fill, x - w, y - h * 0.8, x, y - h, x + w, y - h * 0.8, x + w, y + 4, x, y + h, x - w, y + 4);
    stroke(g, 1.6, line, x - w, y + 4, x, y + h, x + w, y + 4);
    stroke(g, 1, line, x - w, y - h * 0.8, x, y - h, x + w, y - h * 0.8);
    gem(g, x, y - 4, 1.6, 4, line);
  }
  g.restore();
}
export function mantle(g, a, t, low) {
  if (a.guardUntil > t || (a.barrier > 0 && a.barrierUntil > t)) ward(g, t, a.barrier > 0 && a.barrierUntil > t);
  const spent = a.rushSpent == null ? 1 : t - a.rushSpent;
  if (a.rushUntil > t || (spent >= 0 && spent < 0.45)) rush(g, t, a.rushUntil - t, spent, low);
  else if (a.chainUntil > t) {
    for (let i = 0; i < a.embers; i++) {
      const x = cos(t * 3.5 + PI * i) * 33,
        y = sin(t * 3.5 + PI * i) * 14 - 6;
      light(g, x, y, 15, '#ff6512df');
      gem(g, x, y, 3, 7, '#ffe389');
    }
  }
}
