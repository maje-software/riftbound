// On the ground map: cave mouths and the high ledges.
import { hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { H, W, cam, ctx } from './canvas.js';
import { drawMushroom } from './caves.js';
import { mouths } from '../world/caves.js';
import { ledges } from '../world/ledges.js';

const inView = (x, y, pad = 80) => x + pad >= cam.x && x - pad <= cam.x + W && y + pad >= cam.y && y - pad <= cam.y + H;
const oval = (x, y, rx, ry, color) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 6.283);
  ctx.fill();
};
export function drawCaveMouths() {
  for (const m of mouths) {
    if (!inView(m.x, m.y, 190)) continue;
    oval(m.x, m.y + 14, 104, 50, '#00000055');
    for (let i = 0; i < 11; i++) {
      const a = Math.PI + (i * Math.PI) / 10,
        x = m.x + Math.cos(a) * 80,
        y = m.y + Math.sin(a) * 54;
      oval(x, y, 30, 26, i % 2 ? '#55505b' : '#6a6470');
      oval(x - 5, y - 7, 18, 13, '#8a8390');
    }
    oval(m.x, m.y, 68, 40, '#0a0910');
    oval(m.x, m.y + 8, 54, 26, '#030306');
    ctx.fillStyle = '#4c4038';
    for (let k = 0; k < 4; k++) ctx.fillRect(m.x - 34 + k * 5, m.y + 20 + k * 8, 68 - k * 10, 6);
    // Cold breath, and two glowing mushrooms show the way.
    for (let i = 0; i < 6; i++) {
      const k = (state.time * 0.35 + i / 6) % 1;
      ctx.globalAlpha = (1 - k) * 0.35;
      oval(m.x + (hash2(i, 2) - 0.5) * 70, m.y - k * 46, 14 + k * 16, 8 + k * 8, '#b8d8e8');
    }
    ctx.globalAlpha = 1;
    drawMushroom(m.x - 92, m.y + 30, 1.4, 170, 1);
    drawMushroom(m.x + 94, m.y + 26, 1.2, 280, 2);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px Georgia';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0b0a12bb';
    ctx.fillStyle = '#eadcc2';
    ctx.strokeText(m.name.toUpperCase(), m.x, m.y - 92);
    ctx.fillText(m.name.toUpperCase(), m.x, m.y - 92);
    ctx.restore();
  }
}
export function drawLedges() {
  for (const o of ledges) {
    if (!inView(o.x, o.y + 60, 300)) continue;
    const r = o.r + 22,
      edge = (a) => r * (0.94 + 0.06 * Math.sin(a * 5 + o.seed));
    ctx.save();
    ctx.translate(o.x, o.y);
    oval(34, 130, r * 1.15, r * 0.62, '#00000044');
    // The cliff below the top, in vertical slabs.
    for (let i = 0; i < 30; i++) {
      const a = (i * Math.PI) / 29,
        x = Math.cos(a) * edge(a),
        y = Math.sin(a) * edge(a) * 0.96,
        deep = 92 + hash2(i, o.seed) * 26;
      ctx.fillStyle = ['#6b6470', '#5a5461', '#7d7582'][i % 3];
      ctx.fillRect(x - 11, y, 22, deep);
      ctx.fillStyle = '#2b273344';
      ctx.fillRect(x + 5, y, 6, deep);
    }
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i * 6.283) / 48;
      ctx.lineTo(Math.cos(a) * edge(a), Math.sin(a) * edge(a));
    }
    ctx.closePath();
    ctx.fillStyle = '#8f8793';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#bdb4be';
    ctx.stroke();
    ctx.clip();
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 26; i++) {
      const a = hash2(i, o.seed + 1) * 6.283,
        q = Math.sqrt(hash2(i, o.seed + 2)) * r;
      oval(Math.cos(a) * q, Math.sin(a) * q, 12 + hash2(i, 8) * 26, 8 + hash2(i, 9) * 12, i % 3 ? '#7fa06a' : '#a29aa6');
    }
    ctx.restore();
  }
}
