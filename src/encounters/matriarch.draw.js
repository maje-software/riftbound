// The Armored Matriarch: drawing of the den, the bears (seen from above) and every attack.
import { MATRIARCH_DEN } from '../core/constants.js';
import { clamp, hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { ROAR, SWIPE, WAVE_GAP, matriarch, waveRadius } from './matriarch.js';
import { H, W, cam, ctx } from '../render/canvas.js';
import { terrainCanvas } from '../render/ground.js';

const den = MATRIARCH_DEN;
const inSight = (x, y, pad) => x > cam.x - pad && x < cam.x + W + pad && y > cam.y - pad && y < cam.y + H + pad;
const wedge = (r, half) => {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r, -half, half);
  ctx.closePath();
};
const oval = (g, x, y, rx, ry, color, rot = 0) => {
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
    c = terrainCanvas(size * FLOOR_SCALE, (size + 120) * FLOOR_SCALE),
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
  if (!inSight(den.x, den.y, den.r + 240)) return;
  floor ??= makeFloor();
  const size = den.r * 2 + 260;
  ctx.drawImage(floor, den.x - size / 2, den.y - size / 2 - 120, size, size + 120);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px Georgia';
  ctx.fillStyle = '#33506a';
  ctx.fillText('THE FROZEN DEN', den.x, den.y - den.r + 96);
  ctx.restore();
  if (matriarch.state === 'asleep') drawSleepers();
  drawWarnings();
}
function drawSleepers() {
  const breath = Math.sin(state.time * 1.4) * 0.02;
  drawBear({ x: den.x, y: den.y, face: 0.5, act: 'sleep', actT: 0, anim: 0.8 }, 1 + breath, true);
  drawBear({ x: den.x + 78, y: den.y + 92, face: -2.4, act: 'sleep', actT: 0, anim: 0 }, 0.4 + breath, false);
  drawBear({ x: den.x - 34, y: den.y + 84, face: -0.6, act: 'sleep', actT: 0, anim: 0 }, 0.4 - breath, false);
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
    drawBear(e, 1, true);
    return;
  }
  if (e.act === 'under') {
    // Only a moving mound of snow.
    for (let i = 0; i < 3; i++)
      oval(ctx, e.x + (i - 1) * 13, e.y + Math.sin(state.time * 14 + i * 2) * 2, 17, 10, ['#b9cfdf', '#e6f2fa', '#fff'][i]);
    return;
  }
  const sink = e.act === 'dig' ? clamp(e.actT / 0.9, 0, 1) : 0;
  drawBear(e, 0.4 * (1 - sink * 0.45), false);
  if (sink)
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + state.time * 9,
        r = 12 + ((i * 7 + state.time * 60) % 26);
      oval(ctx, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.7, 5, 4, '#ffffffdd');
    }
  ctx.fillStyle = '#1c2632bb';
  ctx.fillRect(e.x - 20, e.y - 38, 40, 4);
  ctx.fillStyle = e.scared ? '#ffb27a' : '#9fe0ff';
  ctx.fillRect(e.x - 20, e.y - 38, (40 * e.hp) / e.max, 4);
}
const LINE = '#4b3f35'; // outline, so the pale fur stands out against the ice
// Facing right at angle 0. Armored = the mother.
function drawBear(e, scale, armored) {
  const fury = armored && matriarch.state === 'fighting' ? matriarch.fury : 0,
    asleep = e.act === 'sleep',
    fur = e.hit > 0 ? '#ffffff' : armored ? '#f1e4cf' : '#fbf6ec',
    shade = armored ? '#cdb898' : '#ddd0bb',
    gait = asleep ? 0 : Math.sin(e.anim * 3.2);
  let rear = 0,
    open = 0,
    paw = 0;
  if (e.act === 'slam') {
    const t = e.actT - e.slamWait,
      inWave = t < 0 ? e.actT / e.slamWait : (t % e.slamEvery) / e.slamEvery,
      done = t > e.actFor - 0.4 - e.slamWait + 0.01;
    rear = done ? 0 : t < 0 ? inWave : Math.max(0, inWave * 1.4 - 0.4);
  }
  if (e.act === 'roar' || e.act === 'wake' || e.act === 'chargeWind') open = clamp(e.actT * 3, 0, 1);
  if (e.act === 'mourn') {
    open = 1;
    rear = 0.6 + Math.sin(e.actT * 5) * 0.1;
  }
  if (e.act === 'swipe') paw = clamp(e.actT / e.actFor, 0, 1);
  const s = scale * (1 + rear * 0.16),
    tremble = e.act === 'wobble' ? Math.sin(state.time * 45) * 0.3 : e.act === 'mourn' ? Math.sin(state.time * 50) * 0.02 : 0;
  ctx.save();
  ctx.translate(e.x, e.y);
  oval(ctx, 8, 14 + rear * 16, 96 * scale, 58 * scale, '#2b425555', e.face);
  ctx.rotate(e.face + tremble);
  ctx.scale(s, s);
  // Legs: hind, then front. In a slam the front paws reach forward; a swipe sweeps the right one across.
  for (const side of [-1, 1]) {
    oval(ctx, -52 + gait * side * 9, side * 41, 25, 19, LINE);
    oval(ctx, -52 + gait * side * 9, side * 41, 22, 16, shade);
    ctx.save();
    ctx.translate(34, side * 36);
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
      ctx.lineTo(reach, side * 4);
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
  oval(ctx, -84, 0, 14, 13, LINE);
  oval(ctx, -84, 0, 11, 10, fur);
  oval(ctx, -34, 0, 55, 48, LINE);
  oval(ctx, 17, 0, 50, 46, LINE);
  oval(ctx, -34, 0, 52, 45, shade);
  oval(ctx, -31, -3, 48, 40, fur);
  oval(ctx, 17, 0, 47, 43, shade);
  oval(ctx, 19, -2, 43, 38, fur);
  if (armored) drawArmor(fury);
  drawHead(e, fury, open, asleep, armored, fur, shade);
  ctx.restore();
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
  ctx.strokeStyle = fury === 2 ? '#ff5a3c' : '#ff9b5c';
  ctx.shadowColor = '#ff5a2c';
  ctx.shadowBlur = 8 + Math.sin(state.time * 6) * 4;
  ctx.lineWidth = fury + 1.2;
  for (let i = 0; i < 4 + fury * 4; i++) {
    let x = -48 + hash2(i, 31) * 72,
      y = (hash2(i, 32) - 0.5) * 40;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 3; k++) ctx.lineTo((x += (hash2(i, 33 + k) - 0.5) * 24), (y += (hash2(i, 37 + k) - 0.5) * 24));
    ctx.stroke();
  }
  ctx.restore();
}
function drawHead(e, fury, open, asleep, armored, fur, shade) {
  const big = armored ? 1 : 1.3; // cubs have a large head
  ctx.save();
  ctx.translate(62 + open * 7, 0);
  ctx.scale(big, big);
  for (const side of [-1, 1]) {
    oval(ctx, -13, side * 24, 13, 13, LINE);
    oval(ctx, -13, side * 24, 10, 10, shade);
    oval(ctx, -12, side * 24, 5, 5, '#8d7f88');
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
      ctx.save();
      ctx.shadowColor = '#ff3b1f';
      ctx.shadowBlur = 22;
      oval(ctx, 13, side * 13, 5 + fury, 4 + fury, fury === 2 ? '#ff3b1f' : '#ff8a3d');
      oval(ctx, 14, side * 13, 2.5, 2.5, '#fff3c9');
      ctx.restore();
    } else oval(ctx, 13, side * 13, 4, 4, armored ? '#9fe6ff' : '#1d242c');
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
    if (h.kind === 'spike' && !landed) {
      // The outer circle is the danger; the inner one fills it up and shows when.
      ctx.strokeStyle = '#1f6fae';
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
      const a = h.kind === 'roar' ? ROAR : SWIPE,
        color = h.kind === 'roar' ? '#3c95d6' : '#e0553f';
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
        wedge(330, WAVE_GAP);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
export function drawMatriarchHazards() {
  for (const h of matriarch.hazards) {
    const t = h.age - h.wait;
    if (t < 0) continue;
    ctx.save();
    ctx.translate(h.x, h.y);
    if (h.kind === 'wave') drawWave(h);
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
    if (!inSight(h.x + x, h.y + y, 40)) continue;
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
  ctx.rotate(h.angle);
  const g = ctx.createRadialGradient(0, 0, 30, 0, 0, ROAR.reach);
  g.addColorStop(0.14, 'rgba(235,250,255,0)');
  g.addColorStop(0.24, `rgba(235,250,255,${0.75 * fade})`);
  g.addColorStop(0.7, `rgba(120,195,240,${0.45 * fade})`);
  g.addColorStop(1, 'rgba(120,195,240,0)');
  ctx.fillStyle = g;
  wedge(ROAR.reach, ROAR.half);
  ctx.fill();
  ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const a = (hash2(i, 11) - 0.5) * 2 * ROAR.half * 0.95,
      r = 95 + ((hash2(i, 12) * ROAR.reach + t * (620 + hash2(i, 13) * 380)) % (ROAR.reach - 95)),
      len = 26 + hash2(i, 14) * 48,
      curl = Math.sin(t * 9 + i) * 0.03;
    ctx.globalAlpha = fade * (1 - r / ROAR.reach) * 0.95;
    ctx.strokeStyle = i % 3 ? '#ffffff' : '#4fa5dc';
    ctx.lineWidth = 1.5 + hash2(i, 15) * 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a + curl) * (r + len), Math.sin(a + curl) * (r + len));
    ctx.stroke();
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
