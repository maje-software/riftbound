// Clockwork platforms, articulated fox and owl rigs, timing indicators and the brass lift.
import { projectLandscape } from '../render/hills.js';
import { ctx as g, cam, W, H } from '../render/canvas.js';
import { oval as o, shape as p, line as l } from '../render/horses.js';
import { drawParty, drawCombat } from '../render/actors.js';
import { glow, shade, plaque } from '../render/landscape.js';
import { works as w, hatch, lift, floors, switches } from '../world/works.js';
import { state } from '../core/state.js';
const tau = 2 * Math.PI,
  brass = '#e7a551',
  light = '#ffdc89',
  ink = '#130f1d',
  teal = '#64f6ed',
  hot = '#ff6e28';
const vis = (x, y, r = 80) => x + r > cam.x && y + r > cam.y && x - r < cam.x + W && y - r < cam.y + H;
function ring(x, y, r, c, w = 2) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.stroke();
}
function gear(r, a, c, count = 16) {
  g.save();
  g.rotate(a);
  ring(0, 0, r * 0.83, ink, r * 0.26);
  ring(0, 0, r * 0.83, c, r * 0.18);
  g.fillStyle = c;
  for (let j = 0; j < count; j++) {
    g.rotate(tau / count);
    g.fillRect(-r * 0.09, r * 0.85, r * 0.18, r * 0.17);
  }
  for (let j = 0; j < 6; j++) {
    g.rotate(tau / 6);
    g.fillRect(-r * 0.04, 0, r * 0.08, r * 0.83);
  }
  o(0, 0, r * 0.25, r * 0.25, c);
  o(0, 0, r * 0.12, r * 0.12, ink);
  g.restore();
}
function portal(x, y) {
  g.save();
  g.translate(x, y);
  shade(0, 8, 66, 24);
  g.translate(0, -37);
  gear(61, state.time * 0.3, brass, 18);
  ring(0, 0, 37, ink, 10);
  ring(0, 0, 35, light, 2);
  o(0, 0, 33, 33, '#09293b');
  glow(0, 0, 42, teal, 0.88);
  gear(24, -state.time, teal, 10);
  for (const s of [-1, 1]) {
    l(ink, 15, [s * 47, -12], [s * 47, 50]);
    l(brass, 8, [s * 47, -12], [s * 47, 50]);
    o(s * 47, -14, 8, 8, light);
  }
  g.restore();
}
export function foundryGate() {
  if (vis(hatch.x, hatch.y, 160)) {
    portal(hatch.x, hatch.y);
    plaque('CINDERCLOCK WORKS', hatch.x, hatch.y + 35, light);
  }
}
export function clockmaker(e) {
  const owl = e.index,
    t = state.time,
    step = Math.sin(e.anim) * 4,
    wind = Math.min(1, e.wind * 3),
    c = owl ? teal : hot;
  g.save();
  g.translate(e.x, e.y);
  shade(0, 15, 30, 10);
  if (Math.cos(e.face) < 0) g.scale(-1, 1);
  g.translate(0, (owl ? -12 + Math.sin(t * 3) * 6 : -Math.abs(step)) - wind * 4);
  g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const x = s * 10 + step * s;
    l(ink, 11, [s * 8, 1], [x, 13]);
    l(brass, 6, [s * 8, 1], [x, 13]);
    p(ink, [x - 6, 8], [x + 5, 8], [x + 12, 16], [x - 7, 16]);
    l(light, 2, [x - 3, 11], [x + 4, 11]);
  }
  if (owl)
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      g.rotate(-wind * 0.58 + Math.sin(t * 4) * 0.24);
      for (let j = 0; j < 6; j++) {
        g.rotate(0.18);
        const b = 78 - j * 6;
        p(ink, [7, -13], [b, -43], [b - 12, -18], [9, 7]);
        p(j % 2 ? '#257682' : '#324863', [12, -12], [b - 5, -38], [b - 14, -20], [10, 4]);
        l(j % 2 ? brass : teal, 2, [18, -7], [b - 7, -35]);
      }
      g.restore();
    }
  else {
    g.save();
    g.translate(-12, 1);
    g.rotate(0.27 * Math.sin(t * 4));
    p(ink, [0, 0], [-24, 10], [-53, -1], [-61, -35], [-25, -12], [0, -21]);
    p('#c3461d', [-1, 0], [-27, 6], [-49, -3], [-57, -29], [-26, -9], [-2, -17]);
    p(light, [-40, -15], [-57, -29], [-49, -3], [-33, 4], [-43, -8]);
    g.restore();
  }
  g.save();
  g.translate(0, -13);
  gear(25, t * 1.3, brass, 12);
  g.restore();
  p(ink, [-18, -16], [0, -25], [21, -14], [11, 4], [0, 10], [-13, 3]);
  p('#844325', [-16, -14], [0, -19], [16, -14], [9, 2], [0, 6], [-10, 0]);
  p(light, [-15, -13], [0, -4], [16, -14], [7, 0], [0, 5], [-8, 0]);
  o(0, -5, 5, 6, c);
  g.save();
  g.translate(2, -29 + Math.cos(t * 3) * 2);
  g.rotate(Math.sin(t * 2) * 0.085);
  for (let s of [-1, 1]) {
    p(ink, [s * 2, -6], [s * 23, -32], [s * 18, 5]);
    p(brass, [s * 6, -5], [s * 20, -23], [s * 15, 2]);
    p('#7f3525', [s * 12, -7], [s * 18, -19], [s * 15, -2]);
  }
  p(ink, [-18, -13], [0, -19], [18, -12], [23, 4], [0, 18], [-22, 4]);
  p(owl ? '#346177' : '#c5491c', [-16, -12], [0, -17], [16, -11], [20, 3], [0, 14], [-18, 3]);
  for (let s of [-1, 1]) {
    o(s * 9, -3, 10, 10, ink);
    ring(s * 9, -3, 9, brass, 2.5);
    o(s * 9, -3, 4, wind ? 6 : 3, c);
    o(s * 9, -4, 1.5, 2, '#fff');
    p(light, [s * 2, -5], [s * 23, -16], [s * 8, -5]);
  }
  p(light, [-5, 2], [5, 2], [2, 12]);
  g.restore();
  if (!owl) {
    g.save();
    g.translate(19, -9);
    g.rotate(-0.6 * wind + 0.13 * Math.sin(t * 5));
    l('#583341', 9, [0, 0], [22, 0]);
    for (let s of [-1, 1]) {
      g.save();
      g.rotate(s * (wind * 0.56 + 0.14));
      p(ink, [8, 0], [45, -5], [60, 0], [20, 6]);
      p('#cbe1ea', [12, 0], [42, -4], [55, 0], [21, 3]);
      g.restore();
    }
    g.translate(12, 0);
    gear(12, t * 2, brass, 8);
    g.restore();
  }
  if (e.hit > 0 || wind) glow(0, -22, 44, e.hit > 0 ? '#ffffff' : c, e.hit > 0 ? 0.62 : 0.32);
  g.restore();
}
function floor(f, i) {
  if (!vis(f.x, f.y, 580)) return;
  g.save();
  g.translate(f.x, f.y);
  const r = f.r;
  gear(r + 28, state.time * 0.03 * (i ? 1 : -1), '#a56539', 40);
  o(0, 0, r, r, ink);
  ring(0, 0, r - 5, brass, 6);
  for (let k = 0; k < 32; k++) {
    g.rotate(tau / 32);
    for (let j = 0; j < 4; j++) {
      const a = r * (0.16 + j * 0.2),
        b = a + r * 0.198;
      p(['#31404c', '#293541', '#333948', '#342f3c'][(k + j) % 4], [a, 0], [b, 0], [b * 0.981, b * 0.19], [a * 0.981, a * 0.19]);
    }
    l(light, 2, [r * 0.93, 0], [r * 0.985, 0]);
    if (k % 2 === 0) o(r * 0.974, 0, 5, 5, brass);
  }
  for (let j = 1; j <= 4; j++) ring(0, 0, r * (0.16 + j * 0.2), '#674432', 3);
  gear(r * 0.23, -state.time * 0.075, '#76523a', 18);
  ring(0, 0, r * 0.255, '#c49456', 2);
  for (let k = 0; k < 12; k++) {
    g.rotate(tau / 12);
    l(brass, 7, [0, r * 0.78], [0, r * 0.91]);
    l(light, 2, [0, r * 0.8], [0, r * 0.91]);
  }
  g.restore();
}
export function worksScene() {
  const t = state.time;
  g.fillStyle = '#22131f';
  g.fillRect(0, 0, W, H);
  for (let j = 0; j < 12; j++) {
    const x = (j * 237) % W;
    glow(x, H * 0.73 + Math.sin(j * 2 + t * 0.7) * 125, 215, hot, 0.32);
  }
  g.save();
  g.translate(-cam.x, -cam.y);
  for (let j = 0; j < 19; j++) {
    g.save();
    g.translate(floors[0].x - 550 + j * 156, floors[0].y + (j % 2 ? 1 : -1) * (j % 3 ? 348 : 225));
    gear(123 + (j % 4) * 14, t * 0.15 * (j % 2 ? 1 : -1), '#713f2e', 16);
    g.restore();
  }
  for (let i = 0; i < 210; i++) {
    const a = (i * 0.293 + t * 0.17) % 1;
    g.fillStyle = i % 2 ? brass : hot;
    g.fillRect(cam.x + ((i * 157.1) % W) + Math.sin(i + t) * 11, cam.y + (1 - a) * H, 2, 4);
  }
  floors.forEach(floor);
  if (w.power === 3) {
    for (let i = 0; i < 23; i++) {
      const x = floors[0].x + 377 + i * 35,
        y = floors[0].y;
      g.fillStyle = ink;
      g.fillRect(x, y - 88, 35, 176);
      g.fillStyle = i % 2 ? '#754431' : '#905136';
      g.fillRect(x + 1, y - 84, 32, 168);
      for (const s of [-1, 1]) {
        o(x + 16, y + s * 67, 5, 5, ink);
        l(light, 4, [x, y + s * 84], [x + 35, y + s * 84]);
      }
      if (i % 4 === 0) l(teal, 4, [x, y - 13], [x + 13, y], [x, y + 13]);
    }
  }
  portal(lift.x, lift.y);
  plaque('EXIT', lift.x, lift.y + 36, light);
  if (w.mode === 'levers' || w.power === 3)
    switches.forEach(({ x, y }, i) => {
      const lit = w.power & (1 << i);
      shade(x, y, 30, 9);
      o(x, y, 24, 10, ink);
      ring(x, y, 28, lit ? teal : light, 2);
      l(brass, 7, [x, y], [x + (lit ? 16 : -16), y - 25]);
      o(x + (lit ? 16 : -16), y - 25, 10, 10, lit ? teal : hot);
      plaque(lit ? 'ON' : 'E · PULL', x, y - 58, lit ? teal : light);
    });
  if (w.mode === 'cleared') {
    portal(floors[1].x, floors[1].y);
    plaque('RETURN', floors[1].x, floors[1].y + 34, light);
  }
  for (const h of w.hazards) {
    g.save();
    g.translate(h.x, h.y);
    const f = Math.min(1, h.age / h.wait),
      color = h.safe ? teal : '#ff9756';
    g.lineWidth = 3;
    g.strokeStyle = color;
    g.fillStyle = h.safe ? '#29daf24a' : h.hit ? '#fff08799' : '#f540324d';
    if (h.angle === null) {
      o(0, 0, h.r, h.r, g.fillStyle);
      ring(0, 0, h.r, color, 3);
      ring(0, 0, h.r * (1 - f), light, 2);
      if (h.safe) plaque('SAFE', 0, -42, teal);
    } else {
      g.rotate(h.angle);
      g.fillRect(-960, -h.r, 1920, h.r * 2);
      g.strokeRect(-960, -h.r, 1920, h.r * 2);
      for (let d of [-1, 1]) l(light, 2, [-960, h.r * d * (1 - f)], [960, h.r * d * (1 - f)]);
    }
    g.restore();
  }
  projectLandscape();
  drawCombat(vis);
  drawParty();
  g.restore();
}
