// Creatures of the sky and the caves: gale wraith, ram sentinel, cave crawler, gloom seer, crystal golem.
import { clamp } from '../core/math.js';
import { player, state } from '../core/state.js';
import { ctx } from './canvas.js';

const oval = (x, y, rx, ry, color, rot = 0) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, 6.283);
  ctx.fill();
};
// Each is painted around (0, 0), looking to the right.
const PAINT = {
  galeWraith(t) {
    oval(0, 24, 18, 6, '#1d315533');
    for (let i = 0; i < 7; i++) {
      ctx.globalAlpha = 0.75 - i * 0.09;
      oval(Math.sin(t * 4 + i * 0.8) * (3 + i * 2), -14 + i * 7, 17 - i * 2, 9 - i * 0.6, i % 2 ? '#bfe0ff' : '#7fb0ee');
    }
    ctx.globalAlpha = 1;
    oval(0, -18, 12, 12, '#2c4d8c');
    ctx.strokeStyle = '#e8f5ff';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      oval(s * 5, -19, 3, 4, '#fff9c9');
      ctx.beginPath();
      ctx.moveTo(s * 12, -8);
      ctx.quadraticCurveTo(s * 30, -20 + Math.sin(t * 5 + s) * 8, s * 34, 2);
      ctx.stroke();
    }
  },
  ramSentinel(t, e) {
    const step = Math.sin(t * 7) * 4;
    oval(0, 20, 26, 8, '#1d315544');
    ctx.fillStyle = '#4c4a58';
    for (const [x, k] of [
      [-14, 1],
      [-6, -1],
      [7, 1],
      [15, -1],
    ])
      ctx.fillRect(x - 3, 8, 6, 13 + step * k * 0.6);
    for (let i = 0; i < 9; i++)
      oval(-16 + (i % 5) * 8, -8 + Math.floor(i / 5) * 11, 11, 10, e.hit > 0 ? '#fff' : i % 2 ? '#f2f5ff' : '#d8e0f4');
    oval(24, -12, 11, 10, '#555266');
    oval(29, -14, 2.4, 2.6, '#ffd75e');
    ctx.strokeStyle = '#e3b75c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(18, -16, 10, 0.6, 5.2);
    ctx.stroke();
  },
  caveCrawler(t, e) {
    oval(0, 12, 24, 8, '#0007');
    ctx.strokeStyle = '#231b2e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const lift = Math.sin(t * 12 + i * 1.7 + s) * 4,
          x = -12 + i * 8;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + (i - 1.5) * 8, s * 16 - 8 + lift);
        ctx.lineTo(x + (i - 1.5) * 13, s * 22 + 6);
        ctx.stroke();
      }
    oval(-8, -3, 18, 14, e.hit > 0 ? '#fff' : '#43324f');
    for (let i = 0; i < 5; i++) oval(-18 + i * 5, -6 + (i % 2) * 6, 3, 3, '#69f0d0');
    oval(13, -2, 11, 9, '#5a4468');
    for (const y of [-6, -1, 4]) oval(19, y, 2.2, 2.2, '#9effe4');
  },
  gloomSeer(t, e) {
    oval(0, 20, 16, 6, '#0007');
    ctx.fillStyle = e.hit > 0 ? '#fff' : '#3a2c57';
    ctx.beginPath();
    ctx.moveTo(-16, 20);
    ctx.quadraticCurveTo(-16, -22, 0, -30);
    ctx.quadraticCurveTo(16, -22, 16, 20);
    for (let i = 0; i < 4; i++) ctx.lineTo(12 - i * 8, i % 2 ? 20 : 14);
    ctx.fill();
    oval(0, -13, 9, 10, '#0d0916');
    oval(0, -13, 5 + Math.sin(t * 3), 5, '#c58bff');
    oval(0, -13, 2, 3.5, '#fff');
    for (let i = 0; i < 3; i++) {
      const a = t * 1.8 + i * 2.1;
      oval(Math.cos(a) * 26, -8 + Math.sin(a) * 12, 4, 4, '#d9a8ff');
    }
  },
  crystalGolem(t, e) {
    const swing = Math.sin(t * 3) * 5;
    oval(0, 34, 40, 12, '#0008');
    for (const s of [-1, 1]) {
      oval(s * 15, 26, 11, 13, '#4b4459');
      oval(s * 35, 4 + swing * s, 12, 20, '#5a526a');
      oval(s * 37, 24 + swing * s, 13, 12, '#6b627d');
    }
    oval(0, 0, 29, 30, e.hit > 0 ? '#fff' : '#564d66');
    for (const [x, y, h, hue] of [
      [-18, -14, 34, 190],
      [0, -22, 46, 205],
      [17, -12, 30, 180],
      [-8, 6, 18, 195],
      [12, 8, 16, 210],
    ]) {
      ctx.fillStyle = `hsl(${hue} 80% ${62 + Math.sin(t * 2 + x) * 8}%)`;
      ctx.beginPath();
      ctx.moveTo(x - 8, y);
      ctx.lineTo(x + x * 0.3, y - h);
      ctx.lineTo(x + 8, y);
      ctx.fill();
    }
    for (const s of [-1, 1]) oval(s * 9, -7, 4, 5, '#ffe27a');
  },
};
// Returns false when this creature is not one of them.
export function drawRealmMob(e) {
  const paint = PAINT[e.kind];
  if (!paint) return false;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.save();
  if (player.x < e.x) ctx.scale(-1, 1);
  if (e.rare) {
    ctx.strokeStyle = '#ffd36d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, e.r, e.r * 1.3, e.r * 0.5, 0, 0, 6.283);
    ctx.stroke();
  }
  paint(state.time + (e.homeX || 0), e);
  ctx.restore();
  ctx.fillStyle = '#12101bcc';
  ctx.fillRect(-e.r, -e.r - 26, e.r * 2, 4);
  ctx.fillStyle = '#ff7f8f';
  ctx.fillRect(-e.r, -e.r - 26, e.r * 2 * clamp(e.hp / e.max, 0, 1), 4);
  ctx.restore();
  return true;
}
