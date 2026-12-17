// N'Zhaloth: drawing.
import { clamp } from '../core/math.js';
import { state } from '../core/state.js';
import { ritual } from './ritual.js';
import { H, W, ctx } from '../render/canvas.js';

export function drawRitualGround() {
  if (ritual.state === 'summoning') {
    const a = ritual.age,
      x = ritual.x,
      y = ritual.y,
      r = 65 + a * 35;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(80,0,62,.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let j = 0; j < 3; j++) {
      ctx.strokeStyle = j === 1 ? '#f878c5' : '#a03b8b';
      ctx.lineWidth = j === 1 ? 3 : 2;
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        r * (0.55 + j * 0.24),
        r * (0.34 + j * 0.15),
        0,
        a * (j % 2 ? 1 : -1),
        a * (j % 2 ? 1 : -1) + Math.PI * 1.85,
      );
      ctx.stroke();
    }
    ctx.strokeStyle = '#e675bc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 13; i++) {
      let ang = (i * Math.PI * 10) / 6 + a * 0.4,
        px = Math.cos(ang) * r * 0.8,
        py = Math.sin(ang) * r * 0.47;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,110,197,.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const ang = i * 2.4 + a * 0.9,
        px = Math.cos(ang) * r * 0.7,
        py = Math.sin(ang) * r * 0.42;
      ctx.moveTo(px, py);
      ctx.lineTo(px * 0.4, py - 60 - a * 24);
      ctx.lineTo(px * 0.6, py - 100 - a * 30);
    }
    ctx.stroke();
    ctx.restore();
  }
  for (const m of ritual.marks) {
    ctx.save();
    const p = clamp(1 - m.left / m.total, 0, 1);
    ctx.fillStyle = m.hit ? 'rgba(255,115,202,.48)' : 'rgba(133,14,73,.35)';
    ctx.strokeStyle = m.hit ? '#ffe0f3' : '#ff6ca1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r * p, 0, Math.PI * 2);
    ctx.stroke();
    if (m.hit) {
      ctx.beginPath();
      ctx.moveTo(m.x - 12, m.y - 120);
      ctx.lineTo(m.x + 9, m.y - 67);
      ctx.lineTo(m.x - 7, m.y - 32);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
export function drawHorror(e) {
  const t = state.time,
    bob = Math.sin(t * 1.9) * 6;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.fillStyle = 'rgba(3,0,10,.58)';
  ctx.beginPath();
  ctx.ellipse(0, 8, 83, 33, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(0, -35 - bob);
  ctx.globalAlpha = e.hit > 0 ? 0.8 : 1;
  // An impossible, many-eyed silhouette with branching, animated tendrils.
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      dir = Math.cos(a),
      dy = Math.sin(a),
      w = Math.sin(t * 2.4 + i * 1.9),
      ex = dir * (93 + e.phase * 8) + w * 14,
      ey = dy * 65 + Math.cos(t * 2 + i) * 14;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#100c1e';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(dir * 30, dy * 24);
    ctx.bezierCurveTo(dir * 63, dy * 45 + w * 25, ex - dir * 15, ey + w * 29, ex, ey);
    ctx.stroke();
    ctx.strokeStyle = i % 2 ? '#7d2a67' : '#39477a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#d86ba3';
    ctx.beginPath();
    ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  const g = ctx.createRadialGradient(-15, -19, 3, 0, 0, 58);
  g.addColorStop(0, e.phase === 3 ? '#ac365a' : '#5b396f');
  g.addColorStop(0.55, '#271b40');
  g.addColorStop(1, '#100c20');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, 49, 55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#95619f';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#100917';
  ctx.beginPath();
  ctx.moveTo(-37, -35);
  ctx.lineTo(-57, -81);
  ctx.lineTo(-13, -49);
  ctx.lineTo(0, -76);
  ctx.lineTo(13, -49);
  ctx.lineTo(57, -81);
  ctx.lineTo(37, -35);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#81547e';
  ctx.stroke();
  for (let i = 0; i < 7 + e.phase * 2; i++) {
    const a = i * 2.39996,
      rad = i ? Math.sqrt(i / 13) * 37 : 0,
      x = Math.cos(a) * rad,
      y = Math.sin(a) * rad;
    const r = i === 0 ? 12 : 5 + ((i * 3) % 4);
    ctx.fillStyle = '#140c23';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.45, r * 0.86, a * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = e.phase === 3 ? '#ff708e' : '#a8f8e8';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.55, a * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#220e2b';
    ctx.fillRect(x - 1.5, y - r * 0.45, 3, r * 0.9);
  }
  ctx.fillStyle = '#0b0815';
  ctx.beginPath();
  ctx.ellipse(0, 34, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b5cb';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 6 - 2, 28);
    ctx.lineTo(i * 6 + 3, 28);
    ctx.lineTo(i * 6, 36);
    ctx.fill();
  }
  ctx.restore();
}
export function drawRitualScreen() {
  const active = ritual.state === 'summoning',
    fighting = ritual.state === 'fighting';
  if (!active && !fighting && !ritual.after && !ritual.flash) return;
  ctx.save();
  if (active || fighting) {
    ctx.fillStyle = active ? `rgba(88,0,56,${0.13 + ritual.age * 0.035})` : 'rgba(66,0,59,.10)';
    ctx.fillRect(0, 0, W, H);
  }
  if (ritual.flash > 0) {
    ctx.fillStyle = `rgba(232,120,209,${ritual.flash * 0.26})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (active) {
    const a = ritual.age;
    ctx.fillStyle = 'rgba(7,0,15,.7)';
    ctx.fillRect(0, 0, W, Math.min(75, H * 0.12));
    ctx.fillRect(0, H - Math.min(75, H * 0.12), W, Math.min(75, H * 0.12));
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd2e9';
    ctx.font = `bold ${Math.min(39, W * 0.065)}px Georgia`;
    ctx.fillText(a < 2.3 ? 'THE SEAL IS BROKEN' : 'N’ZHALOTH', W / 2, H * 0.22);
    ctx.font = 'bold 13px Georgia';
    ctx.fillText(a < 2.3 ? 'TEN SOULS HAVE FED THE ABYSS' : 'THE GOD BENEATH', W / 2, H * 0.22 + 28);
  }
  ctx.restore();
}
