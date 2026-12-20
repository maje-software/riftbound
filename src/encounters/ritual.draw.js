// N'Zhaloth: drawing.
import { basrelief } from '../render/onyx.js';
import { abyssal } from '../render/abyssal.js';
import { clamp } from '../core/math.js';
import { state } from '../core/state.js';
import { ritual } from './ritual.js';
import { H, W, ctx } from '../render/canvas.js';
import { sealSite } from '../world/map.js';
import { player } from '../core/state.js';

export function drawRitualGround() {
  if (ritual.state === 'hunting' && Math.hypot(player.x - sealSite.x, player.y - sealSite.y) < 1800) {
    ctx.save();
    ctx.translate(sealSite.x, sealSite.y);
    basrelief(ctx, 'censer', 0, 12, 145);
    for (let i = 0; i < 7; i++) {
      const a = (i * 6.283) / 7;
      basrelief(ctx, 'pillar', Math.sin(a) * 141, Math.cos(a) * 135, 23 + (i % 3) * 13);
    }
    if (ritual.awake) {
      ctx.beginPath();
      ctx.arc(0, 0, 620, 0, Math.PI * 2);
      ctx.strokeStyle = '#d577ffb6';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.fillStyle = '#24172dcc';
    ctx.strokeStyle = '#dd92e8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 61, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe2fb';
    ctx.font = 'bold 13px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('THE VIOLET SEAL', 0, -78);
    ctx.rotate(state.time * 0.17);
    for (let i = 0; i < 10; i++) {
      ctx.rotate(Math.PI / 5);
      ctx.strokeStyle = '#af5bc7';
      ctx.beginPath();
      ctx.moveTo(-22, 30);
      ctx.lineTo(0, -38);
      ctx.lineTo(22, 30);
      ctx.stroke();
      ctx.fillStyle = i < ritual.kills ? '#fff0bc' : '#932fb3';
      ctx.fillRect(-5, -58, 10, 10);
    }
    ctx.restore();
  }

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
  abyssal(e, ritual.marks);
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
