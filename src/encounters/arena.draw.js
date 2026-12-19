// Arena enemies, Shadow Wastes scenery and fog.
import { titan } from '../render/regalia.js';
import { drawTrialSpirit } from '../render/elites.js';
import { motes, plaque, glow, shade } from '../render/landscape.js';
import { shape } from '../render/horses.js';
import { SOUTHLANDS, TRANSITION, shadowBorder, whiteBorder } from '../core/constants.js';
import { clamp } from '../core/math.js';
import { state } from '../core/state.js';
import { arenaTypes } from './arena.js';
import { worldBloodAmount } from './blood.js';
import { H, W, cam, ctx } from '../render/canvas.js';
import { terrainCanvas } from '../render/ground.js';
import { arena } from '../world/map.js';
import { regionWeights } from '../world/regions.js';

// The arena floor is a single cached mosaic. The rim lights and the runes move independently.
let floorPlate;
function mosaic() {
  const n = arena.r + 15,
    c = terrainCanvas(2 * n, 2 * n),
    g = c.getContext('2d');
  g.translate(n, n);
  const fill = g.createRadialGradient(0, 0, 20, 0, 0, n);
  fill.addColorStop(0, '#644875');
  fill.addColorStop(0.36, '#352344');
  fill.addColorStop(0.83, '#1c1830');
  fill.addColorStop(1, '#462b50');
  g.fillStyle = fill;
  g.beginPath();
  g.arc(0, 0, n - 15, 0, 6.284);
  g.fill();
  for (let row = 0; row < 7; row++) {
    const inner = 100 + row * 57,
      count = 16 + row * 7;
    for (let i = 0; i < count; i++) {
      const a = ((i + row * 0.4) * 6.283) / count,
        b = a + 6.283 / count - 0.007;
      g.beginPath();
      g.arc(0, 0, inner + 55, a, b);
      g.arc(0, 0, inner, b, a, true);
      g.closePath();
      g.fillStyle = ['#68468529', '#170f273d', '#af7dcb12', '#0a091738', '#31294171'][(i * i + row * 3 + i * row) % 5];
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = '#0e0a1d88';
      g.stroke();
      g.beginPath();
      g.arc(0, 0, inner + 2, a, b);
      g.lineWidth = 1;
      g.strokeStyle = '#cc99e629';
      g.stroke();
    }
  }
  for (const radius of [98, 111, 301, 309, 484, 490, 525, 531]) {
    g.strokeStyle = radius > 480 ? '#a97bc2' : '#805b8d88';
    g.lineWidth = radius === 531 ? 6 : 2;
    g.beginPath();
    g.arc(0, 0, radius, 0, 6.284);
    g.stroke();
  }
  for (let i = 0; i < 64; i++) {
    g.rotate(Math.PI / 32);
    g.strokeStyle = '#976da4';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-14, -506);
    g.lineTo(0, -517);
    g.lineTo(14, -506);
    g.lineTo(0, -497);
    g.closePath();
    g.stroke();
    g.fillStyle = '#b398c8';
    g.fillRect(-2, -510, 4, 7);
    if (i % 8 === 0) {
      g.beginPath();
      g.moveTo(-27, -304);
      g.lineTo(0, -432);
      g.lineTo(27, -304);
      g.lineTo(0, -144);
      g.closePath();
      g.fillStyle = '#e2a9ff0c';
      g.fill();
      g.strokeStyle = '#b87ede40';
      g.stroke();
    }
  }
  return c;
}
function runeFloor() {
  const r = arena.r,
    t = state.time,
    busy = arena.state !== 'idle';
  floorPlate ??= mosaic();
  ctx.drawImage(floorPlate, -r - 15, -r - 15);
  ctx.save();
  ctx.rotate(0.065 * t);
  for (let i = 0; i < 16; i++) {
    ctx.rotate(Math.PI / 8);
    ctx.globalAlpha = (busy ? 0.75 : 0.34) + 0.19 * Math.sin(t * 2 + i);
    ctx.strokeStyle = '#d593ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-11, -61);
    ctx.lineTo(0, -94);
    ctx.lineTo(11, -61);
    ctx.lineTo(0, -30);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#ffdfa0';
    ctx.fillRect(-2, -75, 4, 9);
  }
  ctx.restore();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      x = Math.cos(a) * (r - 8),
      y = Math.sin(a) * (r - 8);
    glow(x, y, 72, '#c462ff', busy ? 0.66 : 0.25);
    ctx.save();
    ctx.translate(x, y);
    shape('#130e24', [-24, 0], [-13, -13], [12, -13], [24, 0], [8, 11], [-12, 11]);
    const bob = Math.sin(t * 2 + i * 0.45) * 4;
    ctx.translate(0, -22 + bob);
    shape('#7737c7', [-11, 0], [0, -28], [11, 0], [0, 17]);
    shape('#ffdeff', [-11, 0], [0, -28], [0, -3]);
    shape('#cb84ff', [0, -28], [11, 0], [0, -3]);
    shape('#9c78ff', [-11, 0], [0, -3], [0, 17]);
    motes(0, -3, '#ecbbff', 3, 13);
    ctx.restore();
  }
  if (!busy) {
    plaque('BLACK DEATH ARENA   ·   E to begin', 0, -125, '#f5daff');
  }
}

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
    runeFloor();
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
  const kind = e.arenaType,
    attack = e.windup > 0,
    arrival = clamp((e.arrival || 0) / 1.4, 0, 1);
  const time = state.time + (e.seed || 0);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.lineJoin = ctx.lineCap = 'round';
  shade(0, 7, r * 1.2, r * 0.56);
  if (attack) {
    const phase = 1 - e.windup / [0.24, 0.45, 0.24, 0.75][kind];
    ctx.save();
    ctx.rotate(e.aim || 0);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#ffb18a';
    ctx.fillStyle = '#ff715637';
    if (kind === 1) {
      for (let j = -1; j <= 1; j++) {
        ctx.save();
        ctx.rotate(0.2 * j);
        ctx.fillRect(8, -7, 250, 14);
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(260 * phase, 0);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      const reach = kind === 3 ? 112 : r + 36;
      ctx.beginPath();
      ctx.arc(0, 0, reach, 0, 6.284);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fff8c2';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.arc(0, 0, reach, -Math.PI / 2, phase * 6.284 - Math.PI / 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (arrival) {
    ctx.strokeStyle = t.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 5, r + arrival * 21, r * 0.6 + arrival * 14, 0, 0, 6.284);
    ctx.stroke();
    glow(0, 0, r * 2, t.color, 0.7);
    motes(0, 2, t.color, 6, r);
    ctx.globalAlpha = 1 - arrival * 0.8;
  }
  ctx.translate(0, -6 + b - arrival * 46);
  const scale = [0.88, 0.93, 1.09, 1.45][kind] * (1 - arrival * 0.42);
  ctx.scale(Math.cos(e.face || 0) < 0 ? -scale : scale, scale);
  if (attack) ctx.rotate(-e.windup * 0.32);
  if (kind === 3) titan(attack);
  drawTrialSpirit(kind, time, e.hit > 0, attack);
  ctx.restore();
  const y = e.y - [36, 63, 65, 68][kind] - arrival * 31;
  ctx.fillStyle = '#100a19';
  ctx.fillRect(e.x - r - 1, y - 1, r * 2 + 2, 6);
  ctx.fillStyle = t.color;
  ctx.fillRect(e.x - r, y, r * 2 * clamp(e.hp / e.max, 0, 1), 4);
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
    y: 90 + ((i * 617) % (SOUTHLANDS - 180)),
    size: 13 + (i % 7) * 5,
    a: i * 1.91,
  })).filter((o) => Math.hypot(o.x - arena.x, o.y - arena.y) > arena.r + 35);
}
