// The Skyreach: the land far below, clouds, floating islands, wind rings, sky whales and birds.
import { OVERWORLD_WIDTH, SKY, terrainStep, world } from '../core/constants.js';
import { clamp, hash2 } from '../core/math.js';
import { player, state } from '../core/state.js';
import { progress } from '../player/progress.js';
import { drawCombat, drawParty, drawTradersAndChests } from './actors.js';
import { H, W, cam, ctx } from './canvas.js';
import { drawPerson } from './people.js';
import { setShakeValue, shake } from './effects.js';
import { groundTextures, terrainCanvas } from './ground.js';
import { drawLantern } from './rivers.js';
import { layerOf } from '../world/layers.js';
import { aeris, islandEdge, islands, windRings } from '../world/sky.js';
import { waypoints } from '../world/waypoints.js';

const inView = (x, y, pad = 80) => x + pad >= cam.x && x - pad <= cam.x + W && y + pad >= cam.y && y - pad <= cam.y + H;
// A position that drifts and wraps around the screen. depth: 1 moves with the world, less = farther below.
const wrap = (v, size, camera, depth) => ((((v - camera * depth) % size) + size) % size) - 400;

let clouds = null;
function makeClouds() {
  return [0, 1, 2].map((n) => {
    const c = terrainCanvas(640, 360),
      g = c.getContext('2d');
    // Blue-grey undersides first, then white tops.
    for (const [dy, color] of [
      [26, '#8fb0d6'],
      [8, '#d5e5f6'],
      [-8, '#ffffff'],
    ])
      for (let i = 0; i < 26; i++) {
        const k = hash2(i, 100 + n),
          x = 120 + k * 400,
          y = 190 - Math.sin(k * 3.14) * 70 * hash2(i, 110 + n) + dy,
          r = 34 + Math.sin(k * 3.14) * 52 * (0.5 + hash2(i, 120 + n) * 0.5),
          puff = g.createRadialGradient(x, y, r * 0.2, x, y, r);
        puff.addColorStop(0, color + 'cc');
        puff.addColorStop(0.6, color + '77');
        puff.addColorStop(1, color + '00');
        g.fillStyle = puff;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    return c;
  });
}
function cloudLayer(count, depth, size, alpha, speed, seed) {
  clouds ??= makeClouds();
  ctx.globalAlpha = alpha;
  const w = W + 1300,
    h = H + 1000;
  for (let i = 0; i < count; i++) {
    const s = size * (0.7 + hash2(i, seed) * 0.7),
      x = cam.x + wrap(hash2(i, seed + 1) * w + state.time * speed * (0.7 + hash2(i, seed + 2) * 0.6), w, cam.x, depth) - 200,
      y = cam.y + wrap(hash2(i, seed + 3) * h, h, cam.y, depth) - 100;
    ctx.drawImage(clouds[i % 3], x, y, 640 * s, 360 * s);
  }
  ctx.globalAlpha = 1;
}
// The real map, small and hazy, right under your feet.
function drawLandBelow() {
  const scale = 0.5,
    px = cam.x + W / 2,
    py = cam.y + H / 2 - SKY;
  ctx.fillStyle = '#6fa3d8';
  ctx.fillRect(cam.x - 30, cam.y - 30, W + 60, H + 60);
  ctx.drawImage(
    groundTextures[0],
    0,
    0,
    OVERWORLD_WIDTH / terrainStep,
    world.h / terrainStep,
    cam.x + W / 2 - px * scale,
    cam.y + H / 2 - py * scale,
    OVERWORLD_WIDTH * scale,
    world.h * scale,
  );
  // The edges of the world dissolve in haze.
  const left = cam.x + W / 2 - px * scale,
    top = cam.y + H / 2 - py * scale,
    right = left + OVERWORLD_WIDTH * scale,
    bottom = top + world.h * scale;
  for (const [x1, y1, x2, y2] of [
    [left, 0, left + 420, 0],
    [right, 0, right - 420, 0],
    [0, top, 0, top + 420],
    [0, bottom, 0, bottom - 420],
  ]) {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, '#6fa3d8');
    g.addColorStop(1, '#6fa3d800');
    ctx.fillStyle = g;
    ctx.fillRect(cam.x - 30, cam.y - 30, W + 60, H + 60);
  }
  ctx.fillStyle = 'rgba(126,176,226,.45)';
  ctx.fillRect(cam.x - 30, cam.y - 30, W + 60, H + 60);
}

// ---- Islands ---------------------------------------------------------------------------------------------
const baked = new Map(),
  BAKE = 0.7;
const PALETTE = {
  sanctum: { top: '#7fc07a', light: '#b5dd8f', rock: '#8f8199' },
  meadow: { top: '#6fb26a', light: '#a8d67c', rock: '#85715f' },
  ruin: { top: '#8aa27c', light: '#bcc79a', rock: '#7c7a84' },
  crystal: { top: '#6f9fb8', light: '#a9d7e6', rock: '#586b93' },
  storm: { top: '#5a6288', light: '#8089b8', rock: '#3f4262' },
};
// Painted once per island, the first time it comes into view.
function bakeIsland(o) {
  const pad = 60,
    w = o.r * 2 + pad * 2,
    h = o.r * 2 + pad * 2 + o.r * 1.1,
    c = terrainCanvas(w * BAKE, h * BAKE),
    g = c.getContext('2d'),
    p = PALETTE[o.kind],
    shape = (grow, dy, squash = 1) => {
      g.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (i * 6.283) / 72,
          e = islandEdge(o, a) * grow;
        g.lineTo(Math.cos(a) * e, Math.sin(a) * e * squash + dy);
      }
      g.closePath();
    },
    dot = (x, y, rx, ry, color) => {
      g.fillStyle = color;
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, 6.283);
      g.fill();
    };
  g.scale(BAKE, BAKE);
  g.translate(w / 2, o.r + pad);
  // The rock tapers downwards in layers, with hanging roots.
  for (let k = 9; k >= 1; k--) {
    shape(1 - k * 0.085, 16 + k * o.r * 0.12, 0.96);
    g.fillStyle = p.rock;
    g.fill();
    g.fillStyle = `rgba(20,18,48,${0.16 + k * 0.055})`;
    g.fill();
  }
  for (let i = 0; i < 16; i++) {
    const a = 0.35 + (i / 16) * 2.45,
      e = islandEdge(o, a),
      x = Math.cos(a) * e * 0.94,
      y = Math.sin(a) * e * 0.94 + 10;
    g.strokeStyle = i % 2 ? '#4f6b46' : '#3c5138';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (hash2(i, 5) - 0.5) * 24, y + 24, x + (hash2(i, 6) - 0.5) * 16, y + 34 + hash2(i, 7) * 40);
    g.stroke();
  }
  shape(1.015, 13);
  g.fillStyle = '#5d4a45';
  g.fill();
  shape(1, 0);
  g.fillStyle = p.top;
  g.fill();
  g.save();
  g.clip();
  for (let i = 0; i < 60; i++) {
    const a = hash2(i, o.seed) * 6.283,
      r = Math.sqrt(hash2(i, o.seed + 1)) * o.r,
      s = 14 + hash2(i, o.seed + 2) * 46;
    g.globalAlpha = 0.28;
    dot(Math.cos(a) * r, Math.sin(a) * r, s, s * 0.6, i % 3 ? p.light : p.rock);
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 150; i++) {
    const a = hash2(i, o.seed + 3) * 6.283,
      r = Math.sqrt(hash2(i, o.seed + 4)) * o.r * 0.95,
      x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    if (i % 5 === 0 && o.kind !== 'storm') dot(x, y, 2.6, 2.6, ['#fff7d0', '#ffc6dc', '#c6dcff'][i % 3]);
    else {
      g.strokeStyle = p.light;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(x - 3, y + 3);
      g.lineTo(x - 1, y - 5);
      g.moveTo(x + 2, y + 3);
      g.lineTo(x + 4, y - 4);
      g.stroke();
    }
  }
  if (o.kind === 'sanctum') {
    // A round terrace with a star of inlaid stone.
    dot(0, 0, 178, 150, '#d9d2c4');
    dot(0, 0, 164, 137, '#bfb6ad');
    g.strokeStyle = '#f2e6ba';
    g.lineWidth = 5;
    for (let k = 0; k < 8; k++) {
      const a = k * 0.785;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * 150, Math.sin(a) * 126);
      g.stroke();
    }
    dot(0, 0, 46, 38, '#7fc6e6');
    dot(0, 0, 34, 28, '#dff6ff');
  }
  g.restore();
  shape(1, 0);
  g.strokeStyle = p.light;
  g.lineWidth = 4;
  g.stroke();
  // What stands on it, from back to front, always away from the middle.
  const things = Array.from({ length: Math.round(o.r / 17) }, (_, i) => {
    const a = i * 2.39996 + o.seed,
      r = o.r * (0.56 + hash2(i, o.seed + 8) * 0.28);
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, i };
  }).sort((a, b) => a.y - b.y);
  for (const t of things) {
    const tall = 34 + hash2(t.i, o.seed + 9) * 34;
    dot(t.x + 4, t.y + 4, 18, 7, '#16243a44');
    if (o.kind === 'crystal' || o.kind === 'storm') {
      for (const [dx, k] of [
        [-9, 0.6],
        [9, 0.7],
        [0, 1],
      ]) {
        g.fillStyle = o.kind === 'storm' ? ['#8a86ff', '#5f55d8'][t.i % 2] : ['#9ff0ff', '#57b9e6'][t.i % 2];
        g.strokeStyle = '#f2fdff';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(t.x + dx - 7, t.y + 4);
        g.lineTo(t.x + dx * 1.8, t.y - tall * k);
        g.lineTo(t.x + dx + 7, t.y + 4);
        g.closePath();
        g.fill();
        g.stroke();
      }
    } else if (o.kind === 'ruin' || (o.kind === 'sanctum' && t.i % 2)) {
      const whole = o.kind === 'sanctum' || t.i % 3 === 0,
        high = tall * (whole ? 1.3 : 0.7);
      g.fillStyle = '#cfc9c0';
      g.fillRect(t.x - 8, t.y - high, 16, high + 3);
      g.fillStyle = '#9c95a0';
      g.fillRect(t.x + 3, t.y - high, 5, high + 3);
      g.fillStyle = '#e9e4da';
      if (whole) g.fillRect(t.x - 12, t.y - high - 6, 24, 8);
      g.fillRect(t.x - 11, t.y - 2, 22, 7);
    } else {
      // Wind-bent trees with blossom crowns.
      g.strokeStyle = '#6b4c3a';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(t.x, t.y + 3);
      g.quadraticCurveTo(t.x + 2, t.y - tall * 0.5, t.x + 12, t.y - tall);
      g.stroke();
      const leaf = [
        ['#e58fb6', '#ffc3da'],
        ['#5fa565', '#9fd987'],
        ['#f0f3ff', '#ffffff'],
      ][t.i % 3];
      for (let k = 0; k < 6; k++)
        dot(t.x + 12 + (hash2(k, t.i) - 0.5) * 44, t.y - tall - 6 + (hash2(k, t.i + 9) - 0.5) * 24, 17, 13, leaf[+(k > 2)]);
    }
  }
  return { c, w, h, dx: w / 2, dy: o.r + pad };
}
function drawIsland(o) {
  if (!inView(o.x, o.y + o.r * 0.4, o.r * 1.7)) return;
  ctx.fillStyle = '#31548a26';
  ctx.beginPath();
  ctx.ellipse(o.x + 60, o.y + o.r * 1.5, o.r * (0.95 + Math.sin(state.time * 0.8 + o.seed) * 0.03), o.r * 0.4, 0, 0, 6.283);
  ctx.fill();
  let b = baked.get(o);
  if (!b) baked.set(o, (b = bakeIsland(o)));
  ctx.drawImage(b.c, o.x - b.dx, o.y - b.dy, b.w, b.h);
  if (o.kind === 'meadow' || o.kind === 'sanctum') drawWaterfall(o);
  if (o.kind === 'storm') drawStorm(o);
}
// Water falls over the edge into nothing.
function drawWaterfall(o) {
  const a = 1.2 + Math.sin(o.seed) * 0.4,
    e = islandEdge(o, a),
    x = o.x + Math.cos(a) * e,
    y = o.y + Math.sin(a) * e - 4,
    g = ctx.createLinearGradient(0, y, 0, y + 260);
  g.addColorStop(0, '#dff6ffee');
  g.addColorStop(1, '#dff6ff00');
  ctx.fillStyle = g;
  ctx.fillRect(x - 13, y, 26, 260);
  ctx.fillStyle = '#ffffffaa';
  for (let i = 0; i < 12; i++) {
    const k = (state.time * 0.8 + hash2(i, 3)) % 1;
    ctx.globalAlpha = 1 - k;
    ctx.fillRect(x - 12 + hash2(i, 4) * 22, y + k * 250, 2.5, 20);
  }
  ctx.globalAlpha = 1;
}
function drawStorm(o) {
  ctx.globalAlpha = 0.75;
  for (let i = 0; i < 4; i++) {
    const a = state.time * 0.15 + i * 1.57;
    ctx.drawImage(clouds[i % 3], o.x + Math.cos(a) * o.r * 1.1 - 190, o.y + Math.sin(a) * o.r * 0.9 - 90, 380, 200);
  }
  ctx.globalAlpha = 1;
  if (Math.sin(state.time * 1.7 + o.seed * 5) < 0.96) return;
  let x = o.x + o.r * 0.7,
    y = o.y - o.r;
  ctx.strokeStyle = '#e6e2ff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let k = 0; k < 6; k++) ctx.lineTo((x += Math.sin(k * 9 + Math.floor(state.time * 10)) * 34), (y += o.r * 0.28));
  ctx.stroke();
}

// ---- Wind rings, whales, birds -----------------------------------------------------------------------------
function drawRing(q, done) {
  if (!inView(q.x, q.y, 90)) return;
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(q.angle);
  const r = 60 + Math.sin(state.time * 3 + q.x) * 4;
  for (const [color, width] of [
    [done ? '#ffffff66' : '#f2a93bcc', 10],
    [done ? '#ffffffaa' : '#fff7d8', 4],
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.42, r, 0, 0, 6.283);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff99';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const k = (state.time * 1.2 + i / 5) % 1,
      y = (hash2(i, 9) - 0.5) * 84;
    ctx.globalAlpha = Math.sin(k * 3.14) * 0.8;
    ctx.beginPath();
    ctx.moveTo(-70 + k * 140, y);
    ctx.lineTo(-44 + k * 140, y);
    ctx.stroke();
  }
  ctx.restore();
}
// Slow giants that swim across the whole sky. The same for everyone, because they only depend on the time.
function drawWhale(i) {
  const t = state.time * 34 + i * 7900,
    x = (t % (OVERWORLD_WIDTH + 2400)) - 1200,
    y = SKY + 1700 + i * 2700 + Math.sin(t / 900) * 420;
  if (!inView(x, y, 560)) return;
  const beat = Math.sin(state.time * 1.1 + i * 2),
    part = (px, py, rx, ry, color, rot = 0) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, rot, 0, 6.283);
      ctx.fill();
    };
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.cos(t / 900) * 0.16);
  part(40, 210, 300, 60, '#2a4c8222');
  for (const side of [-1, 1]) part(30, side * 120, 52, 130 + beat * 14, '#3a5f95', side * (0.5 + beat * 0.12));
  for (const side of [-1, 1]) part(-372, side * 60, 34, 84, '#3a5f95', side * -0.7 + beat * 0.1);
  part(-240, beat * 8, 150, 44, '#44699f');
  part(0, 0, 270, 112, '#4c74ac');
  part(20, 0, 240, 84, '#6590c6');
  part(150, 0, 110, 72, '#79a4d6');
  ctx.strokeStyle = '#cfe4fb99';
  ctx.lineWidth = 4;
  for (let k = -3; k <= 3; k++) {
    ctx.beginPath();
    ctx.moveTo(90, k * 17);
    ctx.lineTo(236 - Math.abs(k) * 10, k * 15);
    ctx.stroke();
  }
  for (const side of [-1, 1]) {
    part(196, side * 66, 9, 9, '#12233f');
    part(199, side * 68, 3, 3, '#fff');
  }
  // Moss, a few trees and a tiny house on its back.
  part(-40, 0, 92, 40, '#6fae68');
  for (let k = 0; k < 7; k++) part(-110 + k * 22, (hash2(k, 2) - 0.5) * 44, 13, 12, k % 2 ? '#4f8f55' : '#8cc97a');
  ctx.fillStyle = '#e8d3a8';
  ctx.fillRect(-30, -14, 26, 20);
  ctx.fillStyle = '#b3553f';
  ctx.beginPath();
  ctx.moveTo(-36, -14);
  ctx.lineTo(-17, -32);
  ctx.lineTo(2, -14);
  ctx.fill();
  for (let k = 0; k < 24; k++) {
    const shine = 0.5 + 0.5 * Math.sin(state.time * 2 + k);
    part((hash2(k, 31) - 0.5) * 420, (hash2(k, 32) - 0.5) * 150, 2.5, 2.5, `rgba(220,245,255,${shine})`);
  }
  ctx.restore();
}
function drawBirds() {
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let f = 0; f < 3; f++) {
    const x0 = cam.x + wrap(f * 900 + state.time * (70 + f * 16), W + 900, cam.x, 1),
      y0 = cam.y + wrap(f * 640 + Math.sin(state.time * 0.3 + f) * 90, H + 800, cam.y, 1);
    for (let i = 0; i < 7; i++) {
      const row = Math.ceil(i / 2) * 30,
        x = x0 - row,
        y = y0 + (i % 2 ? row : -row) * 0.6,
        flap = Math.sin(state.time * 8 + i + f) * 6;
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 11 + flap * 0.5);
      ctx.quadraticCurveTo(x + 3, y - 3, x + 5, y);
      ctx.quadraticCurveTo(x + 3, y + 3, x - 4, y + 11 - flap * 0.5);
      ctx.stroke();
    }
  }
}
export function drawSkyScene() {
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    setShakeValue(Math.max(0, shake - 0.6));
  }
  ctx.translate(-cam.x, -cam.y);
  drawLandBelow();
  cloudLayer(13, 0.6, 1.5, 0.55, 9, 40);
  cloudLayer(11, 0.82, 1.2, 0.8, 14, 60);
  for (let i = 0; i < 3; i++) drawWhale(i);
  const rings = new Set(progress().rings || []);
  for (const o of islands) drawIsland(o);
  for (const q of windRings) drawRing(q, rings.has(q.id));
  drawTradersAndChests(inView);
  for (const w of waypoints) if (layerOf(w.y) === 'sky' && inView(w.x, w.y)) drawLantern(w.x, w.y, 3);
  if (inView(aeris.x, aeris.y)) drawPerson(aeris);
  drawCombat(inView);
  drawParty();
  drawBirds();
  // A few wisps between you and the camera.
  cloudLayer(5, 1.25, 2, 0.22, 30, 80);
  ctx.restore();
  const glow = ctx.createRadialGradient(W * 0.12, -40, 20, W * 0.12, -40, W * 0.75);
  glow.addColorStop(0, '#fff3c0aa');
  glow.addColorStop(1, '#fff3c000');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  drawCloudVeil();
}

// ---- Through the clouds -----------------------------------------------------------------------------------
let veil = 0,
  lastLayer = 'ground';
// White-out while passing through the clouds, on the ground side and on the sky side.
export function drawCloudVeil() {
  const layer = layerOf(player.y),
    high = layer === 'ground' ? clamp(((player.alt || 0) - 0.62) / 0.38, 0, 1) : 0;
  if (layer !== lastLayer && (layer === 'sky' || lastLayer === 'sky')) veil = 1;
  lastLayer = layer;
  veil = Math.max(high, veil - 0.028);
  if (veil < 0.02) return;
  clouds ??= makeClouds();
  ctx.globalAlpha = Math.min(1, veil * 1.2);
  for (let i = 0; i < 10; i++) {
    const s = 1.6 + hash2(i, 91) * 1.4 + veil,
      x = hash2(i, 92) * W * 1.2 - 420 * s + Math.sin(state.time + i) * 30;
    ctx.drawImage(clouds[i % 3], x, hash2(i, 93) * H * 1.2 - 220 * s, 640 * s, 360 * s);
  }
  ctx.globalAlpha = veil * veil * 0.85;
  ctx.fillStyle = '#f1f7ff';
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
}
