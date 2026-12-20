// Shadowstalker silhouettes, crescent knives and the five impressions of a shattered seal.
import { ctx as g } from './canvas.js';
import { glow } from './landscape.js';
import { supportAt } from '../core/projection.js';

const tau = Math.PI * 2,
  ink = '#160e2c',
  lilac = '#d5a0ff',
  moon = '#fff3ff';
const unit = (t) => Math.max(0, Math.min(t, 1));
function poly(color, xy, line, width = 1.5) {
  g.beginPath();
  for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
  g.closePath();
  g.fillStyle = color;
  g.fill();
  if (line) {
    g.strokeStyle = line;
    g.lineWidth = width;
    g.stroke();
  }
}
function glint(x, y, s, color, angle = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  if (s > 5) glow(0, 0, s * 1.4, color, 0.32);
  for (let i = 0; i < 2; i++) {
    poly(i ? moon : color, [
      -s,
      0,
      -0.12 * s,
      -0.1 * s,
      0,
      -0.7 * s,
      0.12 * s,
      -0.1 * s,
      s,
      0,
      0.12 * s,
      0.1 * s,
      0,
      0.7 * s,
      -0.12 * s,
      0.1 * s,
    ]);
    g.rotate(0.73);
    g.scale(0.69, 0.69);
  }
  g.restore();
}
// Blade points toward +X. Keep the spine visible even against snow.
export function moonKnife(scale = 1, hot = false) {
  g.save();
  g.scale(scale, scale);
  g.lineJoin = 'round';
  const edge = hot ? '#d93863' : '#836bb1';
  poly(ink, [-13, -1.6, -3, -2, 0, -6, 2, -4, 7, -3, 17, -7, 11, 1, 1, 4, -2, 6, -4, 2, -13, 2], edge, 1);
  poly(edge, [-1, -2, 9, -2, 16, -6, 10, 0, 2, 3]);
  poly(moon, [1, 2, 9, -1, 17, -7, 11, 1, 3, 4]);
  poly('#ffdd99', [-4, -4, -1, -5, -2, 1, -0.5, 5, -3, 3]);
  poly('#72627d', [1, -1, 8, -1, 14, -5, 10, 0, 4, 1]);
  poly('#e7c189', [-14, 0, -11, -3, -8, 0, -11, 3]);
  poly(edge, [-12, 0, -11, -1.4, -9, 0, -11, 1.4]);
  poly('#bea366', [-8, -1.4, -7, -1.4, -8, 1.4, -9, 1.4]);
  g.restore();
}
// A curved, tapered, two-tone slash. The bright edge travels with the cut.
function slice(a, r, u, bend, hot) {
  if (u < 0 || u >= 1) return;
  const c = hot ? '#e84165' : '#956aba',
    reach = r * (0.82 + 0.2 * unit(u * 3));
  g.save();
  g.rotate(a);
  g.globalAlpha *= Math.min(1, u * 13, (1 - u) * 1.65);
  const x = reach * (-1 + 2 * (1 - (1 - unit(u * 2.8)) ** 2)),
    back = reach * (-1 + 2 * unit((u - 0.22) / 0.81) ** 2);
  const y = (dx) => bend * (dx / reach) ** 2;
  const mid = (x + back) * 0.5,
    curve = 2 * y(mid) - 0.5 * (y(x) + y(back));
  for (const [width, col] of [
    [0.34, ink],
    [0.25, c],
    [0.084, moon],
  ]) {
    const w = (1 - u * 0.72) * width * r;
    g.beginPath();
    g.moveTo(back, y(back));
    g.quadraticCurveTo(mid, curve - w, x, y(x));
    g.quadraticCurveTo(mid, curve + w * 0.24, back, y(back));
    g.fillStyle = col;
    g.fill();
  }
  if (u < 0.64) glint(x, y(x), 17 * (1 - u), c);
  g.restore();
}

export function ambush(f, u) {
  const r = Math.max(28, Math.min(f.radius, 64)) * (f.empowered ? 1.3 : 1);
  g.save();
  g.rotate((f.face || 0) * 0.15);
  g.translate(0, -11);
  glow(0, -5, r * 1.14, '#7a23ec', 0.36 * (1 - u));
  slice(0.85, r, u, -0.22 * r, false);
  slice(2.32, r, (u - 0.14) / 0.86, 0.22 * r, false);
  if (f.empowered) {
    for (let i = 0; i < 9; i++) {
      g.rotate(tau / 9);
      const travel = (1 - (1 - u) ** 3) * r;
      g.globalAlpha = 1 - u;
      poly(i % 2 ? moon : lilac, [travel, -1, travel + 17 * (1 - u), 0, travel, 1, travel - 7, 0]);
    }
  }
  if (u > 0.15) glint(0, -5, Math.sin(((u - 0.15) / 0.85) * Math.PI) ** 2 * r * 0.63, '#da99ff', 0.15);
  g.restore();
}

function shade(x, y, flip, t, hot) {
  const color = hot ? '#ff5896' : '#a960ff';
  g.save();
  g.translate(x, y);
  g.scale(flip, 1);
  g.lineJoin = 'round';
  // Split cape, an asymmetric cowl and two narrow eyes.
  const cape = g.createLinearGradient(0, 0, -39, 22);
  cape.addColorStop(0, ink);
  cape.addColorStop(0.52, '#45246ce7');
  cape.addColorStop(1, '#38136700');
  // The leading shoulder pulls a folded cloak behind it. The two tails
  // separate during the plunge, then fold around the target.
  for (let i = 0; i < 3; i++) {
    const reach = 32 + i * 11 + t * (14 - i * 2);
    const sway = Math.sin(t * 5.1 + i) * 5;
    g.beginPath();
    g.moveTo(-5, -8 + i * 4);
    g.bezierCurveTo(-18, -6, -reach * 0.64, 11 + sway, -reach, i * 10 + sway);
    g.quadraticCurveTo(-22, 18 + i * 9, 9, 12);
    g.closePath();
    g.fillStyle = cape;
    g.fill();
    g.beginPath();
    g.moveTo(-7, 3 + i * 2);
    g.quadraticCurveTo(-19, 16 + i * 5, -reach, i * 10 + sway);
    g.strokeStyle = i === 2 ? '#936d9b9c' : '#43294cba';
    g.lineWidth = 1.25;
    g.stroke();
  }
  poly('#211038', [-15, 3, -12, -14, -2, -22, 14, -11, 11, 1, 3, 7, -7, 6], color, 1.6);
  poly('#613185', [-12, -10, -3, -19, 11, -11, 1, -13, -9, -7]);
  poly('#0d0918', [-8, -6, 3, -10, 12, -6, 9, 2, 3, 5, -6, 1]);
  poly('#ffedff', [-4, -5, 3, -2, 1, 0]);
  poly('#ffedff', [6, -2, 11, -5, 9, -1]);
  poly(color, [-11, 0, 3, 4, 12, 0, 7, 8, -8, 7, -18, 14, -26, 13]);
  const arm = 12 + 11 * t,
    wrist = 6 - 6 * t;
  poly('#2c203a', [-7, 0, 7, 4, arm, wrist - 2, arm, wrist + 5, 6, 12, -5, 9], '#9780a2', 0.95);
  poly('#ccaf7b', [arm - 4, wrist - 4, arm, wrist - 4, arm, wrist + 6, arm - 3, wrist + 6]);
  g.translate(arm, wrist);
  g.rotate(0.95 - 1.8 * t);
  moonKnife(1.14, hot);
  g.restore();
}

function reap(f, u) {
  const n = Math.max(2, Math.min(5, 1 + (f.points || 0))),
    hot = f.execute;
  const r = Math.max(49, Math.min(91, f.radius)),
    col = hot ? '#ff427a' : '#b568ff';
  const explode = unit((u - 0.59) / 0.41);
  glow(0, 0, r, col, 0.38 * (1 - u));
  // A five-part seal opens along the paths of the daggers.
  for (let i = 0; i < 5; i++) {
    g.save();
    g.rotate((tau * i) / 5 + 0.36 * u);
    g.globalAlpha = (1 - explode) * unit(u * 10);
    const a = r * 0.47 + r * 0.72 * (1 - (1 - explode) ** 3);
    g.translate(a, 0);
    g.rotate(explode * (i % 2 ? 1 : -1));
    poly(i < f.points ? col : ink, [5, 0, 0, 8, -5, 0, 0, -8], lilac, 1);
    poly(moon, [0, -4, 2, 0, 0, 4, -2, 0]);
    g.strokeStyle = col;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(-r * 0.47, 0, r * 0.47, 0.21, 1.02);
    g.stroke();
    g.restore();
  }
  for (let i = 0; i < n; i++) {
    const t = (u - (0.36 * i) / (n - 1)) / 0.39;
    if (t <= 0 || t >= 1) continue;
    const a = (f.face || 0) + i * 2.4 - 0.75,
      dx = Math.cos(a),
      dy = Math.sin(a);
    const plunge = unit((t - 0.17) / 0.57) ** 2,
      dist = (1 - plunge) * r * (1.12 - 0.26 * unit(t * 5));
    const x = dx * dist,
      y = dy * dist * 0.81 - 12;
    g.save();
    g.globalAlpha = Math.min(1, t * 8, (1 - t) * 3);
    g.strokeStyle = col;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(dx * r * 1.22, dy * r - 15);
    g.quadraticCurveTo(x - 18 * dy, y + 18 * dx, x, y);
    g.stroke();
    shade(x, y, dx > 0 ? -1 : 1, plunge, hot);
    g.restore();
    slice(a + 0.45, r * 0.82, (t - 0.43) * 1.8, 12, hot);
  }
  if (explode) {
    g.save();
    g.globalAlpha = (1 - explode) ** 1.45;
    glint(0, -6, (hot ? 78 : 49) * (1 - 0.74 * explode), col, 0.16);
    for (let i = 0; i < 15; i++) {
      g.rotate(2.4);
      const x = (1 - (1 - explode) ** 2) * (r + 10 * (i % 4));
      poly(i % 3 ? col : moon, [x - 12, -2, x + 6, 0, x - 5, 3]);
    }
    g.restore();
  }
}

function siphon(f, u) {
  const count = f.to?.length || 6;
  for (let i = 0; i < count; i++) {
    const t = unit((u - 0.11 * (i % 3)) / 0.72);
    if (t === 0 || t === 1) continue;
    const a = (i * tau) / count,
      r = f.radius;
    let x = r * Math.cos(a),
      y = r * Math.sin(a);
    if (f.to?.[i]) {
      const [tx, ty, tz] = f.to[i];
      x = tx - f.x;
      y = ty - f.y + (f.z || 0) - (tz ?? supportAt(tx, ty, f));
    }
    g.save();
    g.globalAlpha = Math.min(1, t * 10, (1 - t) * 6);
    g.rotate(Math.atan2(y, x));
    const length = Math.hypot(x, y);
    for (const [w, c] of [
      [10, '#5c1a988f'],
      [4, '#fd356f'],
      [1.4, '#ffd9ed'],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      for (let j = 0; j <= 10; j++) {
        const p = Math.max(0, t - 0.35 + j * 0.035);
        g.lineTo(length * (1 - p * p), length * 0.26 * Math.sin(p * Math.PI));
      }
      g.stroke();
    }
    g.translate(length * (1 - t * t), length * 0.26 * Math.sin(t * Math.PI));
    g.rotate(t * 5.6);
    moonKnife(0.92, true);
    g.restore();
  }
  if (u > 0.57) {
    const t = (u - 0.57) / 0.43;
    g.save();
    g.globalAlpha = Math.sin(t * Math.PI);
    glint(0, -12, 36, '#ff4987');
    g.strokeStyle = '#ff81cd';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(0, 3, 8 + t * 38, 4 + t * 19, 0, 0, tau);
    g.stroke();
    g.restore();
  }
}
export const shadeArts = { ambush, reap, siphon };
