// The Armored Matriarch: drawing of the den, the bears (seen from above) and every attack.
import { frostRoar } from '../render/omens.js';
import { rimeplate } from '../render/regalia.js';
import { MATRIARCH_DEN } from '../core/constants.js';
import { clamp, hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { ancientFight } from './ancient.js';
import { ROAR, SWIPE, WAVE_GAP, bears, matriarch, matriarchFight, waveRadius } from './matriarch.js';
import { ctx, inView, stillCanvas } from '../render/canvas.js';
import { dashes } from '../render/dashes.js';
import { keep, light } from '../render/gradients.js';
import { still } from '../render/battlePaint.js';
import { terrainZ } from '../world/elevation.js';

const den = MATRIARCH_DEN;
export const wedge = (r, half) => {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r, -half, half);
  ctx.closePath();
};
export const oval = (g, x, y, rx, ry, color, rot = 0) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, 6.283);
  g.fill();
};

// ---- The den ---------------------------------------------------------------------------------------------
let floor = null;
const FLOOR_SCALE = 0.5;
// Baked once: a frozen pond with cracks and claw marks, ringed by ice shards, with the cave to the north.
function makeFloor() {
  const size = den.r * 2 + 260,
    c = stillCanvas(size * FLOOR_SCALE, (size + 120) * FLOOR_SCALE),
    g = c.getContext('2d');
  g.scale(FLOOR_SCALE, FLOOR_SCALE);
  g.translate(size / 2, size / 2 + 120);
  const ice = g.createRadialGradient(0, 0, 60, 0, 0, den.r);
  ice.addColorStop(0, '#dff1fbdd');
  ice.addColorStop(0.75, '#a9cde2cc');
  ice.addColorStop(1, '#8fb6d000');
  g.fillStyle = ice;
  g.beginPath();
  g.arc(0, 0, den.r, 0, 6.283);
  g.fill();
  g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    let a = hash2(i, 61) * 6.283,
      r = 60 + hash2(i, 62) * (den.r - 160);
    g.strokeStyle = i % 2 ? '#ffffffaa' : '#6f9dbb88';
    g.lineWidth = 2 + hash2(i, 63) * 2;
    g.beginPath();
    g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    for (let k = 0; k < 4; k++) {
      a += (hash2(i, 64 + k) - 0.5) * 0.4;
      r += (hash2(i, 70 + k) - 0.35) * 70;
      g.lineTo(Math.cos(a) * Math.min(r, den.r - 40), Math.sin(a) * Math.min(r, den.r - 40));
    }
    g.stroke();
  }
  g.strokeStyle = '#5a86a499';
  g.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
    g.save();
    g.rotate(i * 0.9 + 0.3);
    g.translate(230 + hash2(i, 80) * 250, 0);
    for (let k = -1; k <= 2; k++) {
      g.beginPath();
      g.moveTo(-34, k * 13);
      g.quadraticCurveTo(0, k * 13 - 10, 38, k * 13 + 4);
      g.stroke();
    }
    g.restore();
  }
  for (let i = 0; i < 60; i++) {
    const a = (i * 6.283) / 60 + hash2(i, 90) * 0.05,
      r = den.r + 8 + hash2(i, 91) * 34,
      h = 26 + hash2(i, 92) * 42,
      x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    oval(g, x + 8, y + 4, 22, 8, '#4d6d8444');
    g.fillStyle = ['#cfe9f7', '#a7cfe6', '#8dbbd8'][i % 3];
    g.strokeStyle = '#f5fcff';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x - 13, y + 4);
    g.lineTo(x - 3 + hash2(i, 93) * 8, y - h);
    g.lineTo(x + 13, y + 4);
    g.closePath();
    g.fill();
    g.stroke();
  }
  // The cave: snow-covered boulders around a dark mouth.
  g.translate(0, -den.r - 10);
  for (const [x, y, rx, ry, color] of [
    [0, -22, 190, 108, '#586778'],
    [-120, 8, 84, 62, '#667788'],
    [122, 10, 80, 60, '#4f5e6f'],
    [0, -82, 150, 50, '#f2f9ff'],
    [-126, -34, 66, 24, '#eaf4fb'],
    [124, -30, 60, 22, '#eaf4fb'],
    [0, 22, 88, 66, '#0c121b'],
  ])
    oval(g, x, y, rx, ry, color);
  g.fillStyle = '#dff2ff';
  for (let i = 0; i < 9; i++) {
    const x = -68 + i * 17;
    g.beginPath();
    g.moveTo(x - 7, -34 + Math.abs(i - 4) * 6);
    g.lineTo(x + 7, -34 + Math.abs(i - 4) * 6);
    g.lineTo(x, -8 + Math.abs(i - 4) * 5 + hash2(i, 95) * 14);
    g.closePath();
    g.fill();
  }
  return c;
}
export function drawMatriarchGround() {
  if (!inView(den.x, den.y, den.r + 240)) return;
  floor ??= makeFloor();
  const size = den.r * 2 + 260;
  ctx.drawImage(floor, den.x - size / 2, den.y - size / 2 - 120, size, size + 120);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px Georgia';
  ctx.fillStyle = '#33506a';
  ctx.fillText('THE FROZEN DEN', den.x, den.y - den.r + 96);
  ctx.restore();
  drawIceWall(false);
  if (matriarch.state === 'asleep') drawSleepers();
  drawWarnings();
}
// One shard of the wall in one of three shades of ice, its foot at (0, 0). Painted once, a hundred units tall, and drawn at the
// height it has.
function shard(x, y, i, tall) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, tall / 100);
  still('ice wall ' + (i % 3), 64, 122, 106, () => {
    ctx.fillStyle = ['#8fc4e6', '#a9d6f0', '#7ab3da'][i % 3];
    ctx.strokeStyle = '#2f6fa4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-29, 10);
    ctx.lineTo(-23.2, -80);
    ctx.lineTo(-2.9, -100);
    ctx.lineTo(21.75, -72);
    ctx.lineTo(29, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e9f8ffcc';
    ctx.beginPath();
    ctx.moveTo(-23.2, -80);
    ctx.lineTo(-2.9, -100);
    ctx.lineTo(-8.7, 4);
    ctx.lineTo(-21.75, 6);
    ctx.fill();
  });
  ctx.restore();
}
// The ice wall around the arena during both phases. south: the half in front of everyone, drawn after them.
let wallUp = 0, // 0 to 1, in just over half a second
  wallAt = 0;
function drawIceWall(south) {
  if (!inView(den.x, den.y, den.r + 240)) return;
  const closed = matriarchFight.cage() || ancientFight.cage();
  if (!south) {
    const passed = clamp(state.time - wallAt, 0, 0.1);
    wallAt = state.time;
    wallUp = clamp(wallUp + (closed ? 1.8 : -1.8) * passed, 0, 1);
  }
  if (!wallUp) return;
  const n = 84;
  for (let k = 0; k < n / 2; k++) {
    // From back to front.
    const i = south ? (k % 2 ? n / 2 - 1 - (k >> 1) : k >> 1) : (n * 3) / 4 + (k % 2 ? -1 - (k >> 1) : k >> 1),
      a = ((i + 0.5) * 6.283) / n,
      x = den.x + Math.cos(a) * (den.r + 14),
      y = den.y + Math.sin(a) * (den.r + 14);
    if (!inView(x, y, 130)) continue;
    const tall = (78 + hash2(i, 31) * 46) * clamp(wallUp * 1.6 - hash2(i, 32) * 0.6, 0, 1);
    if (tall < 1) continue;
    ctx.globalAlpha = south ? 0.8 : 1;
    // The northern half lies in the picture of the ground, which is laid over the hills as a whole.
    shard(x, south ? y - terrainZ(x, y) : y, i, tall);
  }
  ctx.globalAlpha = 1;
}
export const drawMatriarchFront = () => drawIceWall(true);
function drawSleepers() {
  const breath = Math.sin(state.time * 1.4) * 0.02;
  drawBear({ x: den.x, y: den.y, face: 0.5, act: 'sleep', actT: 0, anim: 0.8 }, 1 + breath, LOOKS.mother);
  drawBear({ x: den.x + 78, y: den.y + 92, face: -2.4, act: 'sleep', actT: 0, anim: 0 }, 0.4 + breath, LOOKS.frost);
  drawBear({ x: den.x - 34, y: den.y + 84, face: -0.6, act: 'sleep', actT: 0, anim: 0 }, 0.4 - breath, LOOKS.fury);
  ctx.save();
  ctx.fillStyle = '#4d6c86';
  ctx.font = 'bold 17px Georgia';
  for (let i = 0; i < 3; i++) {
    const t = (state.time * 0.45 + i / 3) % 1;
    ctx.globalAlpha = Math.sin(t * 3.14);
    ctx.fillText('z', den.x + 70 + t * 24 + i * 4, den.y - 20 - t * 60);
  }
  ctx.restore();
}

// ---- The bears -------------------------------------------------------------------------------------------
export function drawMatriarchMob(e) {
  if (e.kind === 'matriarch') {
    drawBlessings(e);
    drawBear(e, 1, LOOKS.mother);
    if (e.act === 'slumber') drawSlumber(e);
    return;
  }
  const look = LOOKS[e.gift];
  if (matriarch.state === 'fighting' && bears().some((m) => m.kind === 'matriarch' && m.act === 'slumber'))
    drawHealing(e.x, e.y, 34);
  if (e.act === 'under') {
    // Only a moving mound of snow.
    for (let i = 0; i < 3; i++)
      oval(ctx, e.x + (i - 1) * 13, e.y + Math.sin(state.time * 14 + i * 2) * 2, 17, 10, ['#b9cfdf', '#e6f2fa', '#fff'][i]);
    return;
  }
  const sink = e.act === 'dig' ? clamp(e.actT / 0.9, 0, 1) : 0;
  if (!sink) drawCubAura(e);
  drawBear(e, 0.4 * (1 - sink * 0.45), look);
  if (sink)
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + state.time * 9,
        r = 12 + ((i * 7 + state.time * 60) % 26);
      oval(ctx, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.7, 5, 4, '#ffffffdd');
    }
  ctx.fillStyle = '#1c2632bb';
  ctx.fillRect(e.x - 20, e.y - 38, 40, 4);
  ctx.fillStyle = e.scared ? '#ffd27a' : look.bar;
  ctx.fillRect(e.x - 20, e.y - 38, (40 * e.hp) / e.max, 4);
}
// Asleep behind a dome of ice, healing.
function drawSlumber(e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.globalAlpha = clamp(e.actT * 2, 0, 1);
  ctx.fillStyle = keep('matriarch dome', () => {
    const g = ctx.createRadialGradient(-30, -50, 10, 0, 0, 128);
    g.addColorStop(0, '#ffffff66');
    g.addColorStop(0.75, '#7fc4ee55');
    g.addColorStop(1, '#3f8fd0aa');
    return g;
  });
  ctx.strokeStyle = '#eaf8ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) {
    const a = (i * 6.283) / 10 + 0.2,
      r = 120 + (i % 2) * 10;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  drawHealing(e.x, e.y, 92);
}
// Small green crosses that rise.
function drawHealing(x, y, spread) {
  ctx.save();
  ctx.fillStyle = '#2fd07a';
  for (let i = 0; i < 6; i++) {
    const k = (state.time * 0.7 + i / 6) % 1,
      px = x + (hash2(i, 41) - 0.5) * 2 * spread,
      py = y + 20 - k * 80;
    ctx.globalAlpha = Math.sin(k * 3.14);
    ctx.fillRect(px - 6, py - 2, 12, 4);
    ctx.fillRect(px - 2, py - 6, 4, 12);
  }
  ctx.restore();
}
// line: the outline, so the fur stands out against the ice. The mother wears armor; the frost cub has icicles on its back;
// the fury cub smokes with rage.
export const LOOKS = {
  mother: { line: '#4b3f35', fur: '#f1e4cf', shade: '#cdb898', eyes: '#9fe6ff', ears: '#8d7f88', armored: true },
  frost: { line: '#0f2350', fur: '#4f86dc', shade: '#2450a4', eyes: '#c9f6ff', ears: '#16336f', bar: '#4f9dff', icy: true },
  fury: { line: '#3c0b0a', fur: '#e2452f', shade: '#981c16', eyes: '#ffe25a', ears: '#5e100d', bar: '#ff5a3c', mad: true },
  spirit: { line: '#2a63cf', fur: '#a5dcff', shade: '#5fa3ee', eyes: '#ffffff', ears: '#2f6ad0', glow: '#4fb0ff' },
};
// What the living cubs give her: a ring of frost shields that thickens with the armor, and a red heat.
function drawBlessings(e) {
  const { frost, armor, rage, power } = matriarch,
    t = state.time;
  for (const c of bears())
    if (c.kind === 'matriarchCub' && c.hp > 0 && !c.buried) {
      // A thread of light from each cub to its mother.
      const color = LOOKS[c.gift].bar;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.3 + 0.12 * Math.sin(t * 4);
      ctx.lineWidth = 2 + power * 2;
      const thread = [
        [c.x, c.y],
        [e.x, e.y],
      ];
      ctx.stroke(dashes(thread, [16, 12], -t * 60));
      ctx.restore();
    }
  if (rage) light(ctx, e.x, e.y, 118 + power * 14, '#ff3a1c77', 1, 0.22);
  if (frost < 0.02) return;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.globalAlpha = frost;
  const size = 9 + armor * 0.55;
  for (let i = 0; i < 12; i++) {
    const a = t * 0.5 + (i * 6.283) / 12;
    ctx.save();
    ctx.rotate(a);
    ctx.translate(112, 0);
    ctx.fillStyle = i % 2 ? '#8fd0ff' : '#dff5ff';
    ctx.strokeStyle = '#2b66c9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(size * 0.45, 0);
    ctx.lineTo(0, size);
    ctx.lineTo(-size * 0.45, 0);
    ctx.lineTo(0, -size);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
function drawCubAura(c) {
  const t = state.time + (c.gift === 'fury' ? 3 : 0);
  if (c.gift === 'frost') {
    light(ctx, c.x, c.y, 62, '#2f7dff66', 1, 0.13);
    for (let i = 0; i < 6; i++) {
      const a = t * 0.9 + i * 1.05,
        r = 34 + Math.sin(t * 2 + i) * 6;
      oval(ctx, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.7, 3, 3, '#2f7dffcc');
    }
    return;
  }
  // Furious: red heat, and puffs of steam shooting from its ears.
  light(ctx, c.x, c.y, 66 + 6 * Math.sin(t * 13), '#ff2a0c99', 1, 0.12);
  for (let i = 0; i < 6; i++) {
    const k = (t * 1.5 + i / 6) % 1,
      side = i % 2 ? 1 : -1;
    ctx.globalAlpha = (1 - k) * 0.7;
    oval(ctx, c.x + side * (14 + k * 26), c.y - 20 - k * 34, 4 + k * 9, 4 + k * 8, i % 3 ? '#6b5a5a' : '#ff6a3c');
  }
  ctx.globalAlpha = 1;
}
// Facing right at angle 0.
export function drawBear(e, scale, look) {
  const { armored, line: LINE } = look,
    // What the fight has broken stays broken, also on her body.
    fury = armored && matriarch.state !== 'asleep' ? matriarch.fury : 0,
    asleep = e.act === 'sleep' || e.act === 'slumber',
    fur = e.hit > 0 ? '#ffffff' : look.fur,
    { shade } = look,
    moving = ['walk', 'charge', 'lunge'].includes(e.act),
    gait = moving ? Math.sin(e.anim * 1.62) : 0,
    heave = moving ? Math.cos(e.anim * 1.62) : 0,
    recoil = clamp((e.hit || 0) / 0.16, 0, 1);
  let rear = 0,
    open = 0,
    paw = 0;
  if (e.act === 'slam') {
    const t = e.actT - e.slamWait,
      inWave = t < 0 ? e.actT / e.slamWait : (t % (e.slamEvery || 1)) / (e.slamEvery || 1),
      done = t > e.actFor - 0.4 - e.slamWait + 0.01;
    rear = done ? 0 : t < 0 ? inWave : Math.max(0, inWave * 1.4 - 0.4);
  }
  if (e.act === 'roar' || e.act === 'wake' || e.act === 'chargeWind') open = clamp(e.actT * 3, 0, 1);
  if (e.act === 'mourn') {
    open = 1;
    rear = 0.6 + Math.sin(e.actT * 5) * 0.1;
  }
  if (e.act === 'swipe') paw = clamp(e.actT / e.actFor, 0, 1);
  // The shoulder slam: she pulls back, then throws her right side into the ice.
  const lean =
    e.act === 'shoulder'
      ? e.actT < e.actFor - 0.4
        ? -0.5 * clamp(e.actT / (e.actFor - 0.4), 0, 1)
        : 0.45 * clamp((e.actFor - e.actT) / 0.4, 0, 1)
      : 0;
  const s = scale * (1 + rear * 0.16),
    tremble =
      e.act === 'wobble'
        ? Math.sin(state.time * 45) * 0.3
        : e.act === 'mourn' || (look.mad && !asleep)
          ? Math.sin(state.time * 50) * (look.mad ? 0.05 : 0.02)
          : 0;
  ctx.save();
  ctx.translate(e.x, e.y);
  if (!look.glow) oval(ctx, 8, 14 + rear * 16, 96 * scale, 58 * scale, '#2b425555', e.face);
  ctx.rotate(e.face + tremble + lean);
  ctx.scale(s, s);
  // Legs: hind, then front. In a slam the front paws reach forward; a swipe sweeps the right one across.
  for (const side of [-1, 1]) {
    const foot = -52 + gait * side * 12;
    const rise = Math.max(0, heave * side);
    ctx.save();
    ctx.translate(foot, side * (41 - rise * 6));
    ctx.rotate(0.18 * side * rise);
    oval(ctx, 0, 0, 25, 19, LINE);
    oval(ctx, 0, 0, 22, 16, shade);
    for (let i = -1; i <= 1; i++) oval(ctx, 14, i * 8, 7, 4, fur);
    ctx.restore();
    ctx.save();
    ctx.translate(34 + 2 * rear, side * (36 - 6 * Math.max(0, -heave * side)));
    if (side === 1 && e.act === 'swipe') ctx.rotate(1 - paw * 2.3);
    const reach = 18 + rear * 22 - gait * side * 9 + (side === 1 ? Math.sin(paw * 3.14) * 34 : 0);
    ctx.lineCap = 'round';
    oval(ctx, reach + 5, side * 4, 20, 18, LINE);
    for (const [color, width] of [
      [LINE, 33],
      [shade, 27],
    ]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(reach * 0.46, side * (10 + heave * 4 + rear * 7), reach, side * 4);
      ctx.stroke();
    }
    oval(ctx, reach + 5, side * 4, 17, 15, fur);
    ctx.strokeStyle = '#26323d';
    ctx.lineWidth = 3.4;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(reach + 18, side * 4 + k * 8);
      ctx.lineTo(reach + 29, side * 4 + k * 9);
      ctx.stroke();
    }
    ctx.restore();
  }
  const breath = Math.sin(state.time * (asleep ? 1.7 : 2.7) + scale);
  ctx.translate(-5 * recoil + rear * 3, heave * 2.8);
  ctx.rotate(-gait * 0.054 + 0.07 * recoil);
  ctx.scale(1 + 0.012 * breath, 1 + 0.022 * breath);
  oval(ctx, -84, 0, 14, 13, LINE);
  oval(ctx, -84, 0, 11, 10, fur);
  oval(ctx, -34, 0, 55, 48, LINE);
  oval(ctx, 17, 0, 50, 46, LINE);
  oval(ctx, -34, 0, 52, 45, shade);
  oval(ctx, -31, -3, 48, 40, fur);
  oval(ctx, 17, 0, 47, 43, shade);
  oval(ctx, 19, -2, 43, 38, fur);
  if (armored) drawArmor(fury);
  if (look.icy) drawIcicles();
  if (look.mad) drawMane();
  rimeplate(e, look, fury, asleep);
  drawHead(e, fury, look.mad && !asleep ? Math.max(open, 0.7) : open, asleep, look, fur);
  if (armored || look.glow) frostRoar(ctx, state.time, paw, open, asleep);
  ctx.restore();
}
// The cracks in her armor after the first and after the second cub.
const cracks = [];
function crackPath(fury) {
  if (!cracks[fury]) {
    const path = (cracks[fury] = new Path2D());
    for (let i = 0; i < 4 + fury * 4; i++) {
      let x = -48 + hash2(i, 31) * 72,
        y = (hash2(i, 32) - 0.5) * 40;
      path.moveTo(x, y);
      for (let k = 0; k < 3; k++) path.lineTo((x += (hash2(i, 33 + k) - 0.5) * 24), (y += (hash2(i, 37 + k) - 0.5) * 24));
    }
  }
  return cracks[fury];
}
function drawArmor(fury) {
  // A rounded back shell with seams and studs, and two pauldrons; cracks spread and glow as her cubs die.
  const steel = ['#5f7b95', '#56697d', '#4a5765'][fury];
  ctx.strokeStyle = '#1f2b37';
  ctx.lineWidth = 3;
  oval(ctx, -20, 0, 62, 31, steel);
  ctx.stroke();
  ctx.save();
  ctx.clip();
  oval(ctx, -20, -13, 60, 11, '#ffffff26'); // light along one side
  for (const x of [-56, -32, -8, 16]) {
    ctx.strokeStyle = '#1f2b37';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, 0, 11, 36, 0, -1.6, 1.6);
    ctx.stroke();
    ctx.strokeStyle = '#a9c8de';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x - 3, 0, 11, 36, 0, -1.6, 1.6);
    ctx.stroke();
  }
  // The rear plate has broken off.
  if (fury === 2) oval(ctx, -72, 6, 22, 34, '#cdb898');
  ctx.restore();
  for (const x of [-46, -22, 2, 26]) if (fury < 2 || x > -40) oval(ctx, x - 1, 0, 4.5, 4.5, '#dcebf5');
  for (const side of [-1, 1]) {
    if (fury === 2 && side === 1) continue;
    ctx.strokeStyle = '#1f2b37';
    ctx.lineWidth = 3;
    oval(ctx, 30, side * 33, 20, 13, steel, side * 0.25);
    ctx.stroke();
    oval(ctx, 30, side * 33, 4, 4, '#dcebf5');
  }
  if (!fury) return;
  ctx.save();
  // Their glow is two wide faint strokes: a blurred shadow is among the slowest things a canvas can draw.
  const path = crackPath(fury),
    alpha = ctx.globalAlpha,
    beat = 1 + Math.sin(state.time * 6) * 0.4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#ff5a2c';
  for (const [wide, faint] of [
    [11, 0.13],
    [5, 0.24],
  ]) {
    ctx.globalAlpha = alpha * faint;
    ctx.lineWidth = fury + 1.2 + wide * beat;
    ctx.stroke(path);
  }
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = fury === 2 ? '#ff5a3c' : '#ff9b5c';
  ctx.lineWidth = fury + 1.2;
  ctx.stroke(path);
  ctx.restore();
}
// The frost cub: a ridge of ice crystals along its back.
function drawIcicles() {
  ctx.strokeStyle = '#123a86';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const x = -74 + i * 13,
      side = (i % 3) - 1,
      tall = 24 + hash2(i, 41) * 18;
    ctx.fillStyle = i % 2 ? '#e4f8ff' : '#8fd2ff';
    ctx.beginPath();
    ctx.moveTo(x + 9, side * 17 - 9);
    ctx.lineTo(x - tall, side * 30);
    ctx.lineTo(x + 9, side * 17 + 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
// The fury cub: bristling fur with glowing embers.
function drawMane() {
  for (let i = 0; i < 22; i++) {
    const a = hash2(i, 51) * 6.283,
      r = 14 + hash2(i, 52) * 34,
      x = -16 + Math.cos(a) * r * 1.3,
      y = Math.sin(a) * r,
      flick = 14 + Math.sin(state.time * 16 + i * 2) * 5;
    ctx.strokeStyle = ['#ffb43c', '#ff6a2c', '#6d0f0c'][i % 3];
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - flick, y + Math.sign(y) * 7);
    ctx.stroke();
  }
}
function drawHead(e, fury, open, asleep, look, fur) {
  const { armored, shade, line: LINE } = look,
    big = armored || look.glow ? 1 : 1.3; // cubs have a large head
  ctx.save();
  const stride = ['walk', 'charge', 'lunge'].includes(e.act) ? Math.sin(e.anim * 1.62 - 0.7) : 0;
  ctx.translate(62 + open * 7 - 4 * stride, -2.5 * stride);
  ctx.rotate(0.081 * stride + 0.045 * Math.sin(state.time * 2.6 + e.x * 0.01) * (asleep ? 0.2 : 1));
  ctx.scale(big, big);
  for (const side of [-1, 1]) {
    oval(ctx, -13, side * 24, 13, 13, LINE);
    oval(ctx, -13, side * 24, 10, 10, shade);
    oval(ctx, -12, side * 24, 5, 5, look.ears);
  }
  oval(ctx, 0, 0, 32, 30, LINE);
  oval(ctx, 23 + open * 5, -open * 7, 20, 15 - open * 3, LINE);
  oval(ctx, 0, 0, 29, 27, fur);
  if (open) oval(ctx, 25 + open * 4, 0, 18, 9 + open * 8, '#6d2230');
  oval(ctx, 23 + open * 5, -open * 7, 17, 12 - open * 3, shade);
  if (open) {
    oval(ctx, 22 + open * 4, 12, 15, 5, shade);
    ctx.fillStyle = '#fff';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(32, side * 8);
      ctx.lineTo(42, side * 4);
      ctx.lineTo(37, side * 10);
      ctx.fill();
    }
  }
  oval(ctx, 36 + open * 5, -open * 7, 6, 5, '#1d242c');
  if (armored) {
    ctx.fillStyle = ['#5f7b95', '#56697d', '#4a5765'][fury];
    ctx.strokeStyle = '#1f2b37';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-25, -12);
    ctx.quadraticCurveTo(2, -13, 15, -4);
    ctx.quadraticCurveTo(20, 0, 15, 4);
    ctx.quadraticCurveTo(2, 13, -25, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  for (const side of [-1, 1]) {
    if (asleep) {
      ctx.strokeStyle = '#26323d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(13, side * 13, 5, 0.4, 2.7);
      ctx.stroke();
      continue;
    }
    if (fury) {
      light(ctx, 13, side * 13, 25, '#ff3b1f77');
      oval(ctx, 13, side * 13, 5 + fury, 4 + fury, fury === 2 ? '#ff3b1f' : '#ff8a3d');
      oval(ctx, 14, side * 13, 2.5, 2.5, '#fff3c9');
    } else {
      if (!armored) light(ctx, 13, side * 13, look.glow ? 18 : 26, (look.glow || look.bar || look.eyes) + '66');
      oval(ctx, 13, side * 13, armored ? 4 : 6, armored ? 4 : 5, look.eyes);
      if (look.mad) {
        // Brows pulled together, and a little vein of anger.
        ctx.strokeStyle = LINE;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(6, side * 24);
        ctx.lineTo(20, side * 6);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// ---- Attacks ---------------------------------------------------------------------------------------------
// Warnings lie on the ground, below everyone.
function drawWarnings() {
  for (const h of matriarch.hazards) {
    const k = clamp(h.age / h.wait, 0, 1),
      landed = h.age >= h.wait;
    ctx.save();
    ctx.translate(h.x, h.y);
    if ((h.kind === 'spike' || h.kind === 'plate') && !landed) {
      // The outer circle is the danger; the inner one fills it up and shows when.
      ctx.strokeStyle = h.kind === 'plate' ? '#d2742b' : '#1f6fae';
      ctx.lineWidth = 3;
      ctx.fillStyle = '#2f86c733';
      ctx.beginPath();
      ctx.arc(0, 0, h.r, 0, 6.283);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2f86c788';
      ctx.beginPath();
      ctx.arc(0, 0, h.r * k, 0, 6.283);
      ctx.fill();
    } else if ((h.kind === 'roar' || h.kind === 'swipe') && !landed) {
      const a = h.kind === 'roar' ? { half: ROAR.half, reach: h.reach } : SWIPE,
        color = h.echo ? '#b0286a' : h.kind === 'roar' ? '#3c95d6' : '#e0553f';
      if (h.echo && h.wait - h.age > 0.75) ctx.globalAlpha = 0.45;
      ctx.rotate(h.angle);
      ctx.fillStyle = color + '2e';
      ctx.strokeStyle = color + 'cc';
      ctx.lineWidth = 3;
      wedge(a.reach, a.half);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color + '55';
      wedge(a.reach * k, a.half);
      ctx.fill();
    } else if (h.kind === 'wave' && !landed && h.age > h.wait - 1.2) {
      const near = clamp(1 - (h.wait - h.age) / 1.2, 0, 1);
      ctx.strokeStyle = `rgba(214,74,48,${0.25 + near * 0.6})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 170 - near * 100, 0, 6.283);
      ctx.stroke();
      if (h.gap !== null) {
        // Where the opening will be.
        ctx.rotate(h.gap);
        ctx.fillStyle = `rgba(70,190,130,${near * 0.28})`;
        wedge(490, WAVE_GAP);
        ctx.fill();
        ctx.translate(105 + h.order * 31, 0);
        ctx.rotate(-h.gap);
        ctx.fillStyle = '#13473a';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, 6.284);
        ctx.fill();
        ctx.fillStyle = '#b9ffbd';
        ctx.font = '700 16px Barlow';
        ctx.textAlign = 'center';
        ctx.fillText(h.order, 0, 5);
      }
    }
    ctx.restore();
  }
}
export function drawMatriarchHazards() {
  if (!inView(den.x, den.y, den.r + 900)) return; // as far as a wave gets
  for (const h of matriarch.hazards) {
    const t = h.age - h.wait;
    if (t < 0 && !(h.kind === 'plate' && h.age > h.flies)) continue;
    ctx.save();
    ctx.translate(h.x, h.y);
    if (h.kind === 'wave') drawWave(h);
    else if (h.kind === 'plate') drawPlate(h, t);
    else if (h.kind === 'roar') drawWind(h, t);
    else if (h.kind === 'spike') drawSpike(h, t);
    else {
      ctx.rotate(h.angle);
      ctx.strokeStyle = `rgba(255,255,255,${1 - t * 4})`;
      ctx.lineCap = 'round';
      for (let k = 0; k < 4; k++) {
        ctx.lineWidth = 8 - k;
        ctx.beginPath();
        ctx.arc(0, 0, SWIPE.reach - 22 - k * 22, -SWIPE.half, SWIPE.half);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
// A rolling ridge of broken ice. The gap is simply open ground.
function drawWave(h) {
  const r = waveRadius(h),
    from = h.gap === null ? 0 : h.gap + WAVE_GAP,
    span = h.gap === null ? 6.283 : 6.283 - WAVE_GAP * 2;
  for (const [off, width, color] of [
    [-16, 26, '#5d7f9a44'],
    [0, 24, '#2f6f9ecc'],
    [5, 13, '#a9dcf7'],
    [9, 4, '#ffffff'],
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1, r + off), from, from + span);
    ctx.stroke();
  }
  const n = Math.min(90, Math.floor((r * span) / 34));
  ctx.fillStyle = '#e8f7ff';
  ctx.strokeStyle = '#3f7ea8';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < n; i++) {
    const a = from + ((i + 0.5) * span) / n,
      x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    if (!inView(h.x + x, h.y + y, 40)) continue;
    const up = 16 + hash2(i, h.hid % 50) * 18;
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 6);
    ctx.lineTo(x + (hash2(i, 7) - 0.5) * 12, y - up);
    ctx.lineTo(x + 9, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
// Freezing wind: streaks and snow racing outwards inside the cone.
function drawWind(h, t) {
  const fade = clamp(t < ROAR.blow ? t * 6 : 1 - (t - ROAR.blow) * 3.3, 0, 1);
  const { reach } = h;
  ctx.rotate(h.angle);
  wedge(reach, ROAR.half);
  ctx.save();
  ctx.scale(reach, reach);
  ctx.globalAlpha = fade;
  ctx.fillStyle = keep('matriarch wind', () => {
    const g = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1);
    g.addColorStop(0.14, 'rgba(235,250,255,0)');
    g.addColorStop(0.24, 'rgba(235,250,255,.75)');
    g.addColorStop(0.7, 'rgba(120,195,240,.45)');
    g.addColorStop(1, 'rgba(120,195,240,0)');
    return g;
  });
  ctx.fill();
  ctx.restore();
  ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const a = (hash2(i, 11) - 0.5) * 2 * ROAR.half * 0.95,
      r = 95 + ((hash2(i, 12) * reach + t * (620 + hash2(i, 13) * 380)) % (reach - 95)),
      len = 26 + hash2(i, 14) * 48,
      curl = Math.sin(t * 9 + i) * 0.03;
    ctx.globalAlpha = fade * (1 - r / reach) * 0.95;
    ctx.strokeStyle = i % 3 ? '#ffffff' : '#4fa5dc';
    ctx.lineWidth = 1.5 + hash2(i, 15) * 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a + curl) * (r + len), Math.sin(a + curl) * (r + len));
    ctx.stroke();
  }
}
// A piece of ice armor: spins through the air, lands, breaks.
function drawPlate(h, t) {
  const k = clamp((h.age - h.flies) / (h.wait - h.flies), 0, 1),
    piece = (x, y, size, turn) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.fillStyle = '#b9dcf2';
      ctx.strokeStyle = '#2c5f8c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (const [px, py] of [
        [-15, -9],
        [2, -15],
        [16, -4],
        [10, 12],
        [-10, 11],
      ])
        ctx.lineTo(px * size, py * size);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
  if (t < 0) {
    piece((h.fx - h.x) * (1 - k), (h.fy - h.y) * (1 - k) - Math.sin(k * 3.14) * 110, 1.1, h.age * 13 + (h.hid % 7));
    return;
  }
  ctx.globalAlpha = clamp(1 - t / 0.6, 0, 1);
  oval(ctx, 0, 4, h.r, h.r * 0.65, '#5f8fb266');
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + (h.hid % 5);
    piece(Math.cos(a) * (8 + t * 60), Math.sin(a) * (6 + t * 42), 0.5, a * 3);
  }
}
function drawSpike(h, t) {
  const up = clamp(t * 9, 0, 1) * clamp((0.8 - t) * 4, 0, 1);
  oval(ctx, 0, 6, h.r, h.r * 0.62, '#5f8fb266');
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = i ? h.r * 0.28 + hash2(i, 21) * h.r * 0.45 : 0,
      x = Math.cos(a) * r,
      y = Math.sin(a) * r * 0.6,
      tall = (i ? 38 + hash2(i, 22) * 34 : 98) * up,
      wide = i ? 9 : 15;
    ctx.fillStyle = i % 2 ? '#a5d8f5' : '#dff4ff';
    ctx.strokeStyle = '#2f79ad';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - wide, y + 8);
    ctx.lineTo(x + Math.cos(a) * 8, y - tall);
    ctx.lineTo(x + wide, y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
