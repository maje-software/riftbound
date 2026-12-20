// The Skyreach: the land far below, clouds, floating islands, wind rings, sky whales and birds.
import { plant as floraStamp } from './silva.js';
import { structure } from './masonry.js';
import { lightsForView, lightLandscape } from './sunlight.js';
import { drawBanks } from './terraceArt.js';
import { projectLandscape } from '../render/hills.js';
import { drawGloam } from './gloam.js';
import { firmament, airship, islandArt, navigation } from './aerie.js';
import { OVERWORLD_WIDTH, SKY } from '../core/constants.js';
import { clamp, hash2 } from '../core/math.js';
import { player, state } from '../core/state.js';
import { progress } from '../player/progress.js';
import { drawCombat, drawParty, drawTradersAndChests } from './actors.js';
import { H, W, cam, ctx } from './canvas.js';
import { drawPerson } from './people.js';
import { cameraImpact, shake } from './effects.js';
import { terrainCanvas } from './ground.js';
import { drawLantern } from './rivers.js';
import { layerOf } from '../world/layers.js';
import { aeris, islandEdge, islands, windRings } from '../world/sky.js';
import { waypoints } from '../world/waypoints.js';
import { forEachFlock } from './wilds.js';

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
// ---- Islands ---------------------------------------------------------------------------------------------
const baked = new Map(),
  BAKE = 1;
const PALETTE = {
  sanctum: { top: '#298684', light: '#7cd699', rock: '#695193' },
  meadow: { top: '#629752', light: '#add666', rock: '#744769' },
  ruin: { top: '#b37151', light: '#ffb96a', rock: '#7c5260' },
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
  // The underside fractures along the actual contour, catching warm top light.
  for (let i = 0; i < 25; i++) {
    const a = ((i + 0.28) * Math.PI) / 25,
      x = Math.cos(a) * islandEdge(o, a),
      y = Math.sin(a) * islandEdge(o, a);
    const endX = x * (0.5 + hash2(i, o.seed) * 0.4),
      depth = o.r * (0.21 + 0.56 * hash2(i + 40, o.seed)) * (0.3 + 0.7 * Math.sin(a));
    const w = o.r * 0.11;
    for (const d of [-1, 1]) {
      g.fillStyle = d < 0 ? p.rock : '#332e58';
      g.beginPath();
      g.moveTo(x - w * d, y - 6);
      g.lineTo(x, y - 3);
      g.lineTo(endX, y + depth);
      g.lineTo(x - w * d, y + depth * 0.36);
      g.fill();
    }
    if (i % 4 === 1) {
      dot(endX, y + depth * 0.76, 1.6, 6, '#8fe2ff');
      dot(endX + 6, y + depth + 8, 2, 3, '#d1fdff');
    }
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
  const wash = g.createLinearGradient(-o.r, -o.r, o.r, o.r);
  wash.addColorStop(0, p.light);
  wash.addColorStop(0.39, p.top);
  wash.addColorStop(1, p.rock);
  g.fillStyle = wash;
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
  // Mica and flagstones. Twisting gullies cut across the older sky islands.
  for (let j = 0; j < 124; j++) {
    const x = (hash2(j, o.seed + 41) * 2 - 1) * o.r,
      y = (hash2(j, o.seed + 817) * 2 - 1) * o.r;
    const k = 3 + hash2(j, 5) * 21;
    g.fillStyle = j % 2 ? '#24203e28' : '#fff9bd2f';
    g.beginPath();
    g.moveTo(x - k, y - 3);
    g.lineTo(x + k * 0.2, y - k * 0.47);
    g.lineTo(x + k, y);
    g.lineTo(x + k * 0.32, y + k * 0.47);
    g.lineTo(x - k * 0.8, y + 6);
    g.fill();
  }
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
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16;
      g.save();
      g.rotate(a);
      g.fillStyle = i % 2 ? '#20314c' : '#182749';
      g.strokeStyle = '#bf914b';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(148, -20);
      g.lineTo(i % 4 ? 206 : 244, 0);
      g.lineTo(148, 20);
      g.fill();
      g.stroke();
      g.restore();
    }
    dot(0, 0, 178, 150, '#f2daa2');
    dot(0, 0, 168, 142, '#694758');
    dot(0, 0, 162, 136, '#4c5574');
    dot(0, 0, 139, 117, '#283855');
    dot(0, 0, 121, 103, '#3c8095');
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
    if (o.kind === 'sanctum' && (t.y < -40 || Math.hypot(t.x - 210, t.y) < 83)) continue;
    const tall = 34 + hash2(t.i, o.seed + 9) * 34;
    dot(t.x + 4, t.y + 4, 18, 7, '#16243a44');
    if (o.kind === 'crystal' && structure(g, 'crystal', t.x, t.y, 0, tall * 1.28, t.i % 2)) continue;
    if (o.kind === 'storm' && floraStamp(g, 'gem3', t.x, t.y, tall * 1.53)) continue;
    if (o.kind === 'ruin' && t.i % 4 === 1 && structure(g, 'archway', t.x, t.y, tall * 1.82)) continue;
    if (
      (o.kind === 'meadow' || (o.kind === 'sanctum' && !(t.i % 2))) &&
      floraStamp(g, ['pear', 'aspen', 'linden', 'mourner', 'willow'][t.i % 5], t.x, t.y, tall * 1.69)
    )
      continue;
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
        ['#783659', '#c9588b', '#fa91b6', '#ffded2'],
        ['#1f5551', '#318771', '#92cc76', '#fff8ad'],
        ['#614e8d', '#a497d7', '#ddcef5', '#fffced'],
      ][t.i % 3];
      const crown = t.y - tall;
      for (const d of [-1, 1]) {
        g.beginPath();
        g.moveTo(t.x + 6, crown + tall * 0.42);
        g.lineTo(t.x + 12 + d * 16, crown - 4);
        g.stroke();
      }
      const buds = Array.from({ length: 8 }, (_, k) => [
        t.x + 10 + (hash2(k, t.i) - 0.5) * 41,
        crown - 1 - k * 2 + hash2(k, t.i + 2) * 15,
        10 + hash2(k, o.seed + t.i) * 7,
      ]);
      for (const [x, y, r] of buds) dot(x, y + 3, r + 2, r * 0.85 + 2, leaf[0]);
      for (const [x, y, r] of buds) {
        dot(x, y, r, r * 0.85, leaf[1]);
        dot(x - 2, y - 4, r - 2, r * 0.62, leaf[2]);
        dot(x - 6, y - 6, 3, 2, leaf[3]);
        dot(x - 1, y - 8, 1.5, 1.5, leaf[3]);
      }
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
  if (!b) {
    // Cap off-screen texture memory during long flights.
    if (baked.size >= 24) baked.delete(baked.keys().next().value);
    baked.set(o, (b = bakeIsland(o)));
  }
  ctx.drawImage(b.c, o.x - b.dx, o.y - b.dy, b.w, b.h);
  if (o.kind === 'meadow' || o.kind === 'sanctum') drawWaterfall(o);
  if (o.kind === 'storm') drawStorm(o);
  islandArt(o);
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
    ['#15275499', 14],
    [done ? '#baf5ff77' : '#ffa23f', 10],
    [done ? '#ffffffaa' : '#fff7d8', 4],
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.42, r, 0, 0, 6.283);
    ctx.stroke();
  }
  for (const d of [-1, 1]) {
    ctx.fillStyle = done ? '#cfffff' : '#ffe4a1';
    const y = d * r;
    ctx.beginPath();
    ctx.moveTo(-18, y);
    ctx.lineTo(0, y - 14);
    ctx.lineTo(18, y);
    ctx.lineTo(0, y + 14);
    ctx.fill();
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
  forEachFlock(2200, 0.5, (lx, ly, a, seed) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(a);
    for (let i = 0; i < 7; i++) {
      const row = Math.ceil(i / 2) * 30,
        x = -row,
        y = (i % 2 ? row : -row) * 0.6,
        flap = Math.sin(state.time * 8 + i + seed * 9) * 6;
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 11 + flap * 0.5);
      ctx.quadraticCurveTo(x + 3, y - 3, x + 5, y);
      ctx.quadraticCurveTo(x + 3, y + 3, x - 4, y + 11 - flap * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  });
}
export function drawSkyScene() {
  ctx.save();
  if (shake > 0) cameraImpact(ctx);
  ctx.translate(-cam.x, -cam.y);
  lightsForView(true);
  firmament();
  cloudLayer(12, 0.52, 1.75, 0.45, 9, 40);
  airship();
  cloudLayer(10, 0.83, 1.26, 0.62, 17, 60);
  for (let i = 0; i < 9; i++) drawWhale(i);
  drawGloam(true);
  const rings = new Set(progress().rings || []);
  for (const o of islands) drawIsland(o);
  drawBanks(1);
  for (const q of windRings) drawRing(q, rings.has(q.id));
  for (const w of waypoints) if (layerOf(w.y) === 'sky' && inView(w.x, w.y)) drawLantern(w.x, w.y, 3);
  if (inView(aeris.x, aeris.y)) drawPerson(aeris);
  projectLandscape();
  lightLandscape(true);
  drawTradersAndChests(inView);
  drawCombat(inView);
  drawParty();
  drawBirds();
  // A few wisps between you and the camera.
  cloudLayer(5, 1.25, 2, 0.13, 30, 80);
  navigation();
  ctx.restore();
  drawCloudVeil();
}

// ---- Through the clouds -----------------------------------------------------------------------------------
let veil = 0,
  lastLayer = 'ground';
// White-out while passing through the clouds, on the ground side and on the sky side.
export function drawCloudVeil() {
  const layer = layerOf(player.y),
    high = player.climbing && layer === 'ground' ? clamp(((player.alt || 0) - 0.62) / 0.38, 0, 1) : 0;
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
