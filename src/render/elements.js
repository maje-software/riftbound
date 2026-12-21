// Elemental tells: crystalline splinters, expanding steam, and forked arcs joining wet targets.
import { state } from '../core/state.js';
import { project } from '../core/projection.js';
import { ctx } from './canvas.js';
import { glow } from './landscape.js';

const tau = Math.PI * 2;
function line(color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
function fill(color) {
  ctx.fillStyle = color;
  ctx.fill();
}
function shard(x, y, a, size) {
  const dx = Math.cos(a) * size,
    dy = Math.sin(a) * size;
  ctx.beginPath();
  ctx.moveTo(x + dx, y + dy);
  ctx.lineTo(x - 0.28 * dy, y + 0.28 * dx);
  ctx.lineTo(x - 0.46 * dx, y - 0.46 * dy);
  ctx.lineTo(x + 0.28 * dy, y - 0.28 * dx);
  ctx.closePath();
  fill('#59b7f7');
  line('#134063', 1);
  ctx.beginPath();
  ctx.moveTo(x + dx, y + dy);
  ctx.lineTo(x - 0.28 * dy, y + 0.28 * dx);
  ctx.lineTo(x - 0.46 * dx, y - 0.46 * dy);
  fill('#eaffff');
}

// Draw at the actor's projected feet, leaving the silhouette, nameplate and stun stars clear.
export function drawElements(e) {
  const t = state.time,
    cold = e.rimeUntil > t,
    hot = e.emberUntil > t,
    wet = e.soakedUntil > t;
  if (!cold && !hot && !wet) return;
  ctx.save();
  ctx.translate(e.x, e.y + 1);
  const r = Math.max(14, Math.min(e.r || 18, 50));
  if (wet) {
    ctx.globalAlpha = Math.min(0.85, (e.soakedUntil - t) * 1.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.24, r * 0.43, 0, 0, tau);
    fill('#1588ca52');
    line('#1a3a66', 3.3);
    line('#64e6ff', 1.4);
    for (let i = 0; i < 3; i++) {
      const k = (t * 1.6 + i / 3) % 1,
        x = (i - 1) * r * 1.1,
        y = 3 - (1 - k * k) * 17;
      ctx.beginPath();
      ctx.moveTo(x, y - 5);
      ctx.quadraticCurveTo(x + 4.4, y + 2, x, y + 2);
      ctx.quadraticCurveTo(x - 4.4, y + 2, x, y - 5);
      fill('#80f5ff');
      line('#0a6189', 1);
    }
  }
  if (cold || hot) {
    ctx.globalAlpha = Math.min(1, ((cold ? e.rimeUntil : e.emberUntil) - t) * 1.8);
    for (let i = -2; i <= 2; i++) {
      const x = r * 0.48 * i,
        y = r * (0.41 - i * i * 0.117);
      if (cold) shard(x, y, -1.57 + i * 0.33, 8 + Math.abs(i) * 2 + Math.sin(t * 4 + i));
      else {
        const k = (t * 1.45 + i * 0.37 + 1) % 1;
        glow(x, y - 4, 12, '#ff5012', 0.6);
        ctx.beginPath();
        ctx.moveTo(x - 4, y);
        ctx.quadraticCurveTo(x - 3, y - 6, x + Math.sin(t * 9 + i) * 5, y - 18 + 8 * k);
        ctx.quadraticCurveTo(x + 11, y + 3, x - 4, y);
        fill('#ff5735');
        ctx.fillStyle = '#ffde75';
        ctx.fillRect(x - 1.5, y - 4, 3, 4);
        ctx.fillRect(x - 2, y - 13 - 11 * k, 1.7, 2);
      }
    }
  }
  ctx.restore();
}

function surge(f, k) {
  ctx.globalAlpha = 1 - k;
  glow(0, -12, 55, '#40dfff', 0.95);
  ctx.beginPath();
  ctx.ellipse(0, 0, f.radius * k, f.radius * k * 0.54, 0, 0, tau);
  line('#208ad7', 5);
  line('#bdffff', 2);
  for (let i = 0; i < 7; i++) {
    const a = (tau * i) / 7 + k * 0.8;
    shard(Math.cos(a) * 40 * k, Math.sin(a) * 24 * k - 14 * Math.sin(k * 3.14), a, 8);
  }
}

function conduction(f, k) {
  const dx = f.dx,
    dy = project(f.x + dx, f.y + f.dy, f.endZ).y - project(f.x, f.y, f.z).y;
  const length = Math.hypot(dx, dy);
  ctx.translate(0, -14);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.lineJoin = 'round';
  ctx.globalAlpha = 1 - k * k;
  const phase = Math.floor(k * 6) * 1.6 + f.x;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let i = 1; i < 12; i++) {
    const x = (length * i) / 12;
    const y = Math.sin(i * 39 + phase) * (i % 2 ? 11 : 4);
    ctx.lineTo(x, y);
    if (i === 3 || i === 8) {
      const sign = i === 3 ? 1 : -1;
      ctx.lineTo(x + 12, y + sign * 17);
      ctx.lineTo(x + 15, y + sign * 12);
      ctx.lineTo(x + 22, y + sign * 29);
      ctx.moveTo(x, y);
    }
  }
  ctx.lineTo(length, 0);
  line('#166dff85', 12);
  line('#39eaff', 5);
  line('#f4ffff', 2);
  glow(length, 0, 34, '#3bd8ff', 0.9);
}

function shatter(f, k) {
  const travel = f.radius * (1 - (1 - k) ** 2);
  ctx.globalAlpha = 1 - k * k;
  glow(0, -16, 82, '#92f6ff', (1 - k) * 0.85);
  for (let i = 0; i < 15; i++) {
    const a = (tau * i) / 15,
      r = travel * (i % 2 ? 1 : 0.7);
    shard(Math.cos(a) * r, -9 + Math.sin(a) * r * 0.63 - Math.sin(k * 3.14) * 28, a + k, (i % 2 ? 18 : 11) * (1 - k));
  }
}

function steam(f, k) {
  const r = f.radius * (1 - (1 - k) ** 3);
  ctx.globalAlpha = 1 - k;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.72, 0, 0, tau);
  line('#fb875574', 7);
  line('#b3f3ff', 1.8);
  for (let i = 0; i < 11; i++) {
    const a = (tau * i) / 11,
      x = Math.cos(a) * r * 0.73 + 8 * Math.sin(a + k * 5);
    const y = Math.sin(a) * r * 0.55 - k * k * (i % 2 ? 61 : 38);
    glow(x, y, 19 + 21 * k, i % 2 ? '#bef6fd' : '#ffe4c6', 0.83);
    ctx.globalAlpha = 0.44 * (1 - k);
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.bezierCurveTo(x - 22, y - 12, x + 19, y - 11 - k * 16, x, y - 31 - k * 11);
    line('#f4feff', 2 + 3 * k);
    ctx.globalAlpha = 1 - k;
  }
}

export const elementArts = { surge, conduction, shatter, steam };
