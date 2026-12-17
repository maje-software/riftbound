// Arena enemies, Shadow Wastes scenery and fog.
import { TRANSITION, shadowBorder, whiteBorder, world } from '../core/constants.js';
import { clamp } from '../core/math.js';
import { state } from '../core/state.js';
import { arenaTypes } from './arena.js';
import { worldBloodAmount } from './blood.js';
import { H, W, cam, ctx } from '../render/canvas.js';
import { terrainCanvas } from '../render/ground.js';
import { arena } from '../world/map.js';
import { regionWeights } from '../world/regions.js';

let arenaFog;
let shadowDecor;
export function drawShadowLand() {
  if (cam.x + W < shadowBorder - 180) return;
  ctx.save();
  for (const o of shadowDecor) {
    if (o.x < cam.x - 100 || o.x > cam.x + W + 100 || o.y < cam.y - 130 || o.y > cam.y + H + 100) continue;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.fillStyle = '#090614';
    ctx.beginPath();
    ctx.ellipse(0, 8, o.size * 1.3, o.size * 0.45, 0, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#21172f';
    ctx.strokeStyle = '#674593';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-o.size * 0.55, 0);
    ctx.lineTo(-o.size * 0.3, -o.size * 0.9);
    ctx.lineTo(Math.sin(o.a) * o.size * 0.45, -o.size * 2.3);
    ctx.lineTo(o.size * 0.52, -o.size * 0.6);
    ctx.lineTo(o.size * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (Math.abs(arena.x - cam.x - W / 2) < W / 2 + arena.r + 70 && Math.abs(arena.y - cam.y - H / 2) < H / 2 + arena.r + 70) {
    ctx.translate(arena.x, arena.y);
    ctx.fillStyle = '#130c24b8';
    ctx.beginPath();
    ctx.arc(0, 0, arena.r, 0, 6.283);
    ctx.fill();
    ctx.strokeStyle = '#4e326d';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.strokeStyle = arena.state === 'idle' ? '#8b6bb6' : '#d2a0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, arena.r - 12, 0, 6.283);
    ctx.stroke();
    ctx.setLineDash([12, 18]);
    ctx.beginPath();
    ctx.arc(0, 0, arena.r - 25, 0, 6.283);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        x = Math.cos(a) * (arena.r - 38),
        y = Math.sin(a) * (arena.r - 38);
      ctx.fillStyle = '#38224d';
      ctx.fillRect(x - 7, y - 7, 14, 14);
      ctx.strokeStyle = '#b78be4';
      ctx.strokeRect(x - 7, y - 7, 14, 14);
    }
    ctx.strokeStyle = '#694996';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 95, 0, 6.283);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 45, Math.sin(a) * 45);
      ctx.lineTo(Math.cos(a + 0.39) * 85, Math.sin(a + 0.39) * 85);
      ctx.lineTo(Math.cos(a + 0.79) * 45, Math.sin(a + 0.79) * 45);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cdb4ec';
    ctx.font = 'bold 24px Georgia';
    ctx.fillText('BLACK DEATH ARENA', 0, -125);
    ctx.font = '12px Georgia';
    ctx.fillText(arena.state === 'idle' ? 'TOUCH THE SEAL · PRESS E' : 'THE VEIL IS OPEN', 0, -105);
  }
  ctx.restore();
}
export function drawShadowFog() {
  if (cam.x + W < shadowBorder - TRANSITION - 400 || cam.x > whiteBorder + TRANSITION + 400) return;
  ctx.save();
  for (let i = 0; i < 12; i++) {
    const x = cam.x + ((i * 213 + state.time * 14) % (W + 480)) - 240,
      y = cam.y + ((i * 139 + Math.sin(state.time * 0.16 + i) * 90 + H + 300) % (H + 300)) - 150;
    const w = regionWeights(x, y)[3];
    if (w < 0.025) continue;
    ctx.globalAlpha = (worldBloodAmount() > 0.5 ? 0.25 : 0.64) * w;
    ctx.drawImage(arenaFog, x - 200, y - 65, 400, 130);
  }
  ctx.restore();
}
export function drawArenaMob(e) {
  const t = arenaTypes[e.arenaType],
    r = e.r,
    b = Math.sin(state.time * 3 + e.seed) * 3;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.globalAlpha = e.arrival > 0 ? 0.25 + 0.65 * (1 - e.arrival / 1.4) : e.hit > 0 ? 0.6 : 1;
  ctx.fillStyle = '#07040b';
  ctx.beginPath();
  ctx.ellipse(0, 5, r * 1.1, r * 0.55, 0, 0, 6.283);
  ctx.fill();
  if (e.windup > 0) {
    ctx.strokeStyle = '#eeb3ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, e.arenaType === 3 ? 108 : r + 14, 0, 6.283);
    ctx.stroke();
  }
  ctx.translate(0, -8 + b);
  ctx.strokeStyle = t.color;
  ctx.fillStyle = '#22152f';
  ctx.lineWidth = 2;
  if (e.arenaType === 0) {
    ctx.rotate(e.face || 0);
    ctx.beginPath();
    ctx.moveTo(-r * 1.35, 0);
    ctx.lineTo(-r * 0.5, -r * 0.75);
    ctx.lineTo(r * 0.3, -r * 0.5);
    ctx.lineTo(r * 0.7, -r);
    ctx.lineTo(r * 0.8, -r * 0.4);
    ctx.lineTo(r * 1.25, 0);
    ctx.lineTo(r * 0.45, r * 0.6);
    ctx.lineTo(-r * 0.6, r * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = t.color;
    ctx.fillRect(r * 0.55, -r * 0.3, 5, 3);
  } else if (e.arenaType === 1) {
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3 + state.time * 0.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.65, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.65, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = t.color;
    ctx.fillRect(-3, -3, 6, 6);
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.4);
    ctx.lineTo(r * 0.85, -r * 0.5);
    ctx.lineTo(r * 1.05, r * 0.6);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 1.05, r * 0.6);
    ctx.lineTo(-r * 0.85, -r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = t.color;
    ctx.fillRect(-r * 0.36, -r * 0.45, 6, 3);
    ctx.fillRect(r * 0.15, -r * 0.45, 6, 3);
    ctx.beginPath();
    ctx.moveTo(r * 0.9, r * 0.5);
    ctx.lineTo(r * 1.55, -r * 0.5);
    ctx.lineTo(r * 1.1, -r * 1.05);
    ctx.stroke();
    if (e.arenaType === 2) {
      ctx.strokeStyle = '#d487de';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, r * 0.7);
      ctx.lineTo(-r * 1.5, -r * 0.75);
      ctx.quadraticCurveTo(-r * 1.3, -r * 1.7, r * 0.1, -r * 1.45);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#35283e';
      ctx.strokeStyle = t.color;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.6, -r * 0.6);
        ctx.lineTo(side * r * 1.55, -r * 0.7);
        ctx.lineTo(side * r * 1.35, r * 0.55);
        ctx.lineTo(side * r * 0.65, r * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  ctx.fillStyle = '#160b20';
  ctx.fillRect(e.x - r, e.y - r - 22, r * 2, 4);
  ctx.fillStyle = t.color;
  ctx.fillRect(e.x - r, e.y - r - 22, r * 2 * clamp(e.hp / e.max, 0, 1), 4);
}

// Runs once at startup, called by main.js.
export function setupArenaDraw() {
  // Cached fog and terrain adornments; combat art is deliberately inexpensive.
  arenaFog = terrainCanvas(256, 128);
  {
    const g = arenaFog.getContext('2d'),
      grad = g.createRadialGradient(128, 64, 4, 128, 64, 64);
    grad.addColorStop(0, '#a692c644');
    grad.addColorStop(0.5, '#7e719f25');
    grad.addColorStop(1, '#17102400');
    g.save();
    g.scale(2, 1);
    const h = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    h.addColorStop(0, '#8e77bd45');
    h.addColorStop(0.45, '#74658e28');
    h.addColorStop(1, '#3a2a6200');
    g.fillStyle = h;
    g.fillRect(0, 0, 128, 128);
    g.restore();
  }
  shadowDecor = Array.from({ length: 170 }, (_, i) => ({
    x: shadowBorder + 140 + ((i * 337) % (whiteBorder - shadowBorder - 280)),
    y: 90 + ((i * 617) % (world.h - 180)),
    size: 13 + (i % 7) * 5,
    a: i * 1.91,
  })).filter((o) => Math.hypot(o.x - arena.x, o.y - arena.y) > arena.r + 35);
}
