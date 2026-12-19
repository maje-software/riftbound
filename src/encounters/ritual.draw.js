// N'Zhaloth: drawing.
import { reapers } from '../render/regalia.js';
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
// N'Zhaloth: a god rising out of a cracked pit. Tentacles with suckers writhe up from the ground, a many-eyed head
// blinks eye by eye, a jaw of teeth opens and shuts, veins pulse, ichor drips. Phase 3 turns it red.
const hInk = '#0a0612';
function hPath(pts, fill, width = 2) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (width) {
    ctx.strokeStyle = hInk;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
function tentacle(t, i, angry, phase) {
  const a = (i / 8) * 6.283 + 0.2,
    base = [Math.cos(a) * 70, Math.sin(a) * 30 + 10],
    reach = 95 + (i % 3) * 22 + phase * 8,
    w1 = Math.sin(t * 2.2 + i * 1.7),
    w2 = Math.cos(t * 1.6 + i * 0.9);
  const pts = [];
  for (let k = 0; k <= 12; k++) {
    const q = k / 12,
      curl = q * q * (2.2 + w2 * 0.8);
    pts.push([
      base[0] + Math.cos(a) * reach * q * 0.7 + Math.sin(curl + i) * 22 * q + w1 * 18 * q,
      base[1] - reach * q * 1.05 + Math.sin(a) * 18 * q + Math.cos(curl) * 14 * q,
    ]);
  }
  // Thick at the root, thin at the tip; a darker underside and a row of suckers.
  for (let k = 0; k < pts.length - 1; k++) {
    const q = k / 12,
      w = 22 * (1 - q) + 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = hInk;
    ctx.lineWidth = w + 4;
    ctx.beginPath();
    ctx.moveTo(...pts[k]);
    ctx.lineTo(...pts[k + 1]);
    ctx.stroke();
    ctx.strokeStyle = angry ? (k % 2 ? '#7a1a3a' : '#8e2246') : k % 2 ? '#3e2a6a' : '#4a3278';
    ctx.lineWidth = w;
    ctx.stroke();
    if (k % 2 === 0 && k < 10) {
      ctx.fillStyle = angry ? '#ffb0c0' : '#d8a6e8';
      ctx.beginPath();
      ctx.arc(pts[k][0] + w * 0.25, pts[k][1], w * 0.16 + 0.8, 0, 6.283);
      ctx.fill();
    }
  }
}
export function drawHorror(e) {
  reapers(e, true);
  const t = state.time,
    angry = e.phase === 3,
    rise = Math.sin(t * 1.4) * 5;
  ctx.save();
  ctx.translate(e.x, e.y);
  // The pit: cracked earth glowing from below.
  const pit = ctx.createRadialGradient(0, 8, 10, 0, 8, 120);
  pit.addColorStop(0, angry ? '#ff3a6acc' : '#a86affcc');
  pit.addColorStop(0.35, '#1a0f2acc');
  pit.addColorStop(1, '#03000a00');
  ctx.fillStyle = pit;
  ctx.beginPath();
  ctx.ellipse(0, 8, 120, 46, 0, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = angry ? '#ff6a8a' : '#b88aff';
  ctx.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.283;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 70, 8 + Math.sin(a) * 26);
    ctx.lineTo(Math.cos(a + 0.12) * 104, 8 + Math.sin(a + 0.12) * 40);
    ctx.lineTo(Math.cos(a + 0.05) * 128, 8 + Math.sin(a + 0.05) * 48);
    ctx.stroke();
  }
  ctx.globalAlpha = e.hit > 0 ? 0.8 : 1;
  // Back tentacles, then the head, then the front tentacles.
  for (let i = 0; i < 8; i++) if (Math.sin((i / 8) * 6.283 + 0.2) < 0) tentacle(t, i, angry, e.phase);
  ctx.translate(0, -60 + rise);
  // The head: a great bulb, veined, with a crown of bone.
  const skin = ctx.createRadialGradient(-20, -30, 6, 0, 0, 80);
  skin.addColorStop(0, angry ? '#c4486e' : '#6e4a98');
  skin.addColorStop(0.6, angry ? '#5a1430' : '#2e1e50');
  skin.addColorStop(1, '#120a22');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0, 0, 64, 70, 0, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = hInk;
  ctx.lineWidth = 3;
  ctx.stroke();
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
  ctx.strokeStyle = angry ? `rgba(255,90,120,${0.4 + pulse * 0.4})` : `rgba(180,120,255,${0.35 + pulse * 0.4})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const a = -2.6 + i * 0.42;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 62, Math.sin(a) * 66);
    ctx.quadraticCurveTo(Math.cos(a) * 34 + 8, Math.sin(a) * 40, Math.cos(a) * 20, Math.sin(a) * 24 + 10);
    ctx.stroke();
  }
  for (let i = -3; i <= 3; i++) {
    const h = 34 - Math.abs(i) * 6 + (angry ? 10 : 0);
    hPath(
      [
        [i * 17 - 7, -60 + Math.abs(i) * 4],
        [i * 21, -60 - h + Math.abs(i) * 6],
        [i * 17 + 7, -60 + Math.abs(i) * 4],
      ],
      '#e8dcc4',
      1.6,
    );
  }
  // Eyes: each blinks on its own clock; the big one follows the nearest player.
  const eyes = [
    [0, -14, 15],
    [-30, -30, 8],
    [30, -30, 8],
    [-40, 2, 6],
    [40, 2, 6],
    [-18, -42, 5],
    [18, -42, 5],
    [-24, 22, 5],
    [24, 22, 5],
  ].slice(0, 5 + e.phase * 2);
  eyes.forEach(([x, y, r], i) => {
    const shut = (t * (0.33 + i * 0.07) + i * 0.37) % 1 < 0.06;
    ctx.fillStyle = hInk;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.5, r * 1.05, 0, 0, 6.283);
    ctx.fill();
    if (shut) {
      ctx.strokeStyle = angry ? '#ff708e' : '#a8f8e8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - r * 1.2, y);
      ctx.lineTo(x + r * 1.2, y);
      ctx.stroke();
      return;
    }
    ctx.fillStyle = angry ? '#ff708e' : '#c8fff0';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.25, r * 0.85, 0, 0, 6.283);
    ctx.fill();
    const look = Math.sin(t * 0.9 + i) * r * 0.35;
    ctx.fillStyle = '#16061e';
    ctx.beginPath();
    ctx.ellipse(x + look, y, r * 0.3, r * 0.72, 0, 0, 6.283);
    ctx.fill();
  });
  // The jaw opens and shuts; teeth above and below, ichor dripping.
  const gape = 8 + Math.max(0, Math.sin(t * 2.3)) * (angry ? 22 : 14);
  ctx.fillStyle = '#12020c';
  ctx.beginPath();
  ctx.ellipse(0, 44, 34, gape, 0, 0, 6.283);
  ctx.fill();
  for (let i = -4; i <= 4; i++) {
    hPath(
      [
        [i * 7.5 - 3.5, 44 - gape + 2],
        [i * 7.5 + 3.5, 44 - gape + 2],
        [i * 7.5, 44 - gape + 12],
      ],
      '#efe2d0',
      1,
    );
    hPath(
      [
        [i * 7.5 - 3.5, 44 + gape - 2],
        [i * 7.5 + 3.5, 44 + gape - 2],
        [i * 7.5, 44 + gape - 11],
      ],
      '#efe2d0',
      1,
    );
  }
  for (let i = 0; i < 3; i++) {
    const d = (t * 0.8 + i / 3) % 1;
    ctx.fillStyle = angry ? `rgba(255,90,140,${1 - d})` : `rgba(170,255,210,${1 - d})`;
    ctx.beginPath();
    ctx.ellipse(-14 + i * 14, 44 + gape + d * 40, 2.4, 3.6, 0, 0, 6.283);
    ctx.fill();
  }
  ctx.translate(0, 60 - rise);
  for (let i = 0; i < 8; i++) if (Math.sin((i / 8) * 6.283 + 0.2) >= 0) tentacle(t, i, angry, e.phase);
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
