// Arena enemies, Shadow Wastes scenery and fog.
import { basrelief, tourney, warmOnyx } from '../render/onyx.js';
export { drawArenaMob } from './blackCourt.draw.js';
import { motes, plaque, glow } from '../render/landscape.js';
import { shape } from '../render/horses.js';
import { SOUTHLANDS, TRANSITION, shadowBorder, whiteBorder } from '../core/constants.js';
import { shapes } from '../combat/shapes.js';
import { state } from '../core/state.js';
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
  fill.addColorStop(0, '#40354e');
  fill.addColorStop(0.36, '#222239');
  fill.addColorStop(0.83, '#1c1830');
  fill.addColorStop(1, '#382b41');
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
  seal(g);
  return c;
}
// Carve a winged executioner's sword across the centre stones. Empty stone between the
// feathers lets the shifting hazard outlines read even through the frost and blood phases.
function seal(g) {
  g.save();
  g.lineJoin = 'round';
  function piece(color, ...v) {
    g.beginPath();
    for (let j = 0; j < v.length; j += 2) g.lineTo(v[j], v[j + 1]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = '#0c101f';
    g.stroke();
  }
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    for (let i = 0; i < 7; i++) {
      const x = 250 - i * 16,
        y = -119 + i * 40;
      piece(
        i % 2 ? '#393650' : '#444060',
        23,
        -78 + i * 26,
        x * 0.68,
        y + 12,
        x,
        y - 47 + i * 3,
        x - 37,
        y + 7,
        53,
        -57 + i * 26,
      );
      piece('#766274', x * 0.64, y + 12, x - 12, y - 31 + i * 3, x - 40, y + 1);
    }
    piece('#675772', 7, -63, 39, -113, 66, -104, 91, -52, 44, -68, 35, -28);
    piece('#92755b', 24, -62, 51, -98, 63, -95, 39, -61, 41, -47);
    g.restore();
  }
  piece('#625a73', -18, -92, 18, -92, 18, 139, 0, 211, -18, 139);
  piece('#2e2842', -12, -71, 0, -59, 0, 184, -12, 132);
  piece('#8c7184', -11, -79, 0, -179, 11, -79);
  piece('#b28c5c', -19, -163, 0, -194, 19, -163, 0, -138);
  piece('#997859', -89, -115, -27, -98, 0, -119, 27, -98, 89, -115, 58, -76, 20, -74, 0, -38, -20, -74, -58, -76);
  piece('#171729', -22, -85, -9, -99, 9, -99, 22, -85, 16, -72, 8, -70, 7, -57, -7, -57, -8, -70, -16, -72);
  for (let i = 0; i < 4; i++) piece('#857283', 0, -30 + i * 37, 9, -15 + i * 37, 0, i * 37, -9, -15 + i * 37);
  g.restore();
}

const watchfires = [];
function gallery() {
  const n = arena.r + 290,
    c = terrainCanvas(n * 2, n + 2);
  const g = c.getContext('2d');
  g.translate(n, n);
  const rand = (i) => {
    const a = Math.sin(i * 382.33) * 5282.51;
    return a - Math.floor(a);
  };
  function p(color, ...v) {
    g.beginPath();
    for (let i = 0; i < v.length; i += 2) g.lineTo(v[i], v[i + 1]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = '#0c0b18';
    g.lineWidth = 2;
    g.stroke();
  }
  function post(x, y, h) {
    g.save();
    g.translate(x, y);
    p('#26213a', -26, -h, -22, 1, 4, 10, 27, 1, 24, -h);
    for (let j = 0; j < h - 10; j += 18) {
      p('#39354e', -21, -j, -20, -j - 16, 4, -j - 9, 4, 7 - j);
      p('#1b172d', 4, 7 - j, 4, -j - 9, 23, -j - 16, 22, -j);
    }
    p('#796680', -28, -h + 3, -23, -h - 9, 8, -h - 13, 27, -h - 4, 28, -h + 2, 4, -h + 10);
    p('#51384c', -19, -h - 19, 21, -h - 19, 14, -h - 3, -11, -h - 3);
    p('#c69b6f', -19, -h - 21, 21, -h - 21, 20, -h - 15, -19, -h - 15);
    g.restore();
    watchfires.push([x, y - h - 20]);
  }
  for (let i = 0; i <= 48; i++) {
    const a = Math.PI + ((i + 0.5) / 49) * Math.PI;
    const x = Math.cos(a) * 625,
      y = Math.sin(a) * 625;
    if (Math.abs(x) < 104) continue;
    const h = 55 + rand(i) * 45;
    p('#171629', x - 34, y + 10, x - 28, y - h, x - 15, y - h - 8, x + 19, y - h + 4, x + 28, y + 15);
    p('#423957', x - 21, y - h + 7, x - 21, y - 22, x - 2, y - 32, x - 2, y - h + 2);
    p('#695373', x - 22, y - h + 8, x - 23, y - h + 2, x + 6, y - h - 4, x + 27, y - h + 5, x + 2, y - h + 7);
    for (let j = 0; j < 4; j++) {
      const u = x + rand(i * 7 + j) * 50 - 25,
        v = y - 21 + rand(i + j) * 25;
      g.fillStyle = '#0c0e1d';
      g.beginPath();
      g.ellipse(u, v, 7, 12, 0, 0, 6.29);
      g.fill();
      g.fillStyle = j % 2 ? '#74bfcc' : '#c67b9b';
      g.fillRect(u - 3, v - 5, 2.2, 1.7);
      g.fillRect(u + 1, v - 5, 2.2, 1.7);
    }
  }
  for (let i = 0; i < 40; i++) {
    const a = Math.PI + (i * Math.PI) / 40,
      b = a + Math.PI / 40;
    const x = Math.cos(a) * 554,
      y = Math.sin(a) * 554,
      u = Math.cos(b) * 554,
      v = Math.sin(b) * 554;
    if (Math.abs(x + u) < 131) continue;
    p('#1c1d30', x, y, u, v, u, v - 36, x, y - 36);
    p('#5e5266', x, y - 36, u, v - 36, u, v - 28, x, y - 28);
    p('#443a58', x, y - 22, u, v - 22, u, v - 7, x, y - 7);
    if (i % 3 === 0) p('#9a444e', x, y - 28, u, v - 28, (u + x) / 2, (v + y) / 2 + 8);
  }
  // The northern gate is a portcullis set in an open, traversable arch.
  for (const side of [-1, 1]) {
    for (const i of [1, 5, 9, 13]) {
      const a = (i * Math.PI) / 34;
      post(Math.round(561 * Math.cos(a)) * side, -Math.round(561 * Math.sin(a)), i % 3 === 1 ? 106 : 76);
    }
    post(98 * side, -549, 142);
    g.save();
    g.scale(side, 1);
    p('#3b3450', 61, -549, 61, -643, 0, -682, 0, -719, 112, -676, 110, -559);
    p('#967459', 55, -622, 0, -677, 0, -690, 65, -637, 65, -549, 55, -549);
    for (let i = 0; i < 4; i++) {
      const u = 7 + 14 * i,
        v = -677 + 15 * i;
      p('#463e58', u, v, u + 9, v + 10, u + 6, v + 42);
    }
    g.restore();
  }
  p('#1b1726', 0, -732, 29, -700, 0, -658, -29, -700);
  p('#d29e64', 0, -724, 18, -699, 0, -679, -18, -699);
  p('#553552', 0, -709, 10, -700, 0, -691, -10, -700);
  return c;
}
let stands;
function runeFloor() {
  const t = state.time,
    busy = arena.state !== 'idle',
    w = arena.wave + (arena.state === 'rest' ? 1 : 0),
    trial = (Math.max(1, w) - 1) % 5;
  const color = busy ? ['#74ffce', '#ffc26d', '#d799ff', '#ff6653', '#72faff'][trial] : '#bca2ff';
  if (!tourney(ctx, arena.r, t, busy, color, trial)) {
    floorPlate ??= mosaic();
    stands ??= gallery();
    ctx.drawImage(floorPlate, -arena.r - 15, -arena.r - 15);
    ctx.drawImage(stands, -arena.r - 290, -arena.r - 290);
    for (let i = 0; i < watchfires.length; i++) {
      const [x, y] = watchfires[i],
        f = Math.sin(t * 7 + i) * 5,
        b = busy ? 9 : 0;
      glow(x, y - 8, 54 + b, color, 0.66 + 0.19 * Math.sin(i + t * 4));
      shape(
        color,
        [-13 + x, y],
        [x - 10, y - 21],
        [x - 5 + f, y - 14],
        [x + f * 1.6, y - 36 - b],
        [x + 7, y - 12],
        [x + 14, y - 18],
        [x + 10, y],
      );
      shape('#fff3df', [x - 8, y], [x + f, y - 19 - b], [x + 8, y]);
      motes(x, y - 12, color, 3, 17);
    }
    // Inlaid tally stones and eye slits brighten as the five champions' seals light up.
  }
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.21,
      x = Math.sin(a) * 276,
      y = -Math.cos(a) * 276;
    shape('#0b0e20', [x - 13, y], [x, y - 20], [x + 13, y], [x, y + 20]);
    shape(busy && i <= trial ? color : '#62506a', [x - 8, y], [x, y - 14], [x + 8, y], [x, y + 14]);
    if (busy && i === trial) glow(x, y, 31, color, 0.6 + 0.22 * Math.sin(t * 4));
  }
  for (const s of [-1, 1]) {
    shape(color, [s * 16, -86], [s * 5, -81], [s * 6, -76], [s * 12, -78]);
    glow(s * 9, -81, 14, color, 0.58);
  }
  if (busy) {
    // Show the safe gaps while the shockwave is still charging.
    for (const h of shapes) {
      if (h.kind !== 'wave' || !h.court || h.age >= h.delay) continue;
      const radius = (h.from || 0) + 55 + 18 * (h.age / h.delay);
      for (const angle of h.gaps) {
        ctx.save();
        ctx.translate(h.x - arena.x, h.y - arena.y);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.arc(0, 0, radius, -h.gap, h.gap);
        ctx.strokeStyle = '#78ffcd';
        ctx.lineWidth = 4;
        ctx.stroke();
        shape('#bbffe4', [radius + 5, -9], [radius + 18, 0], [radius + 5, 9]);
        ctx.restore();
      }
    }
    ctx.save();
    ctx.globalAlpha = 0.4 + 0.16 * Math.sin(t * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      const a = t * 0.17 + (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(0, 0, 513, a, a + 1.13);
      ctx.stroke();
    }
    ctx.restore();
  } else plaque('THE BLACK DEATH   ·   E TO BEGIN', 0, -228, '#f5daff');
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
    if (basrelief(ctx, o.a % 3 > 1 ? 'pillar' : 'pylon', 0, 7, o.size * 1.61, o.a % 2 > 1)) {
      ctx.restore();
      continue;
    }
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
  if (Math.abs(arena.x - cam.x - W / 2) < W / 2 + arena.r + 292 && Math.abs(arena.y - cam.y - H / 2) < H / 2 + arena.r + 292) {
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
// Runs once at startup, called by main.js.
export function setupArenaDraw() {
  warmOnyx();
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
