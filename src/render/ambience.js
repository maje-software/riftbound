// What makes each zone feel alive, drawn over the world in some parts of it: shadows that creep through the air of the
// Shadow Wastes, mist banks in the Drowned Hollow, spore-jellies over the Mycelium, stone shards that float over the
// Shattered Meridian, flame jets in the Cinder Sea, ghost-lights marching in the Deathless March, butterflies on the plains,
// and the aurora over the Pale Exile at night (switched off for now: `PALE_AURORA`); in the Southern Reaches fireflies in Thornglade, cinders rising in Ashfall
// Vale, wisps over Cairnmoor at dusk, leaves falling on the Crooked Claw and gulls wheeling over Gullrest Isle. Looks only: nothing here touches the game. Positions follow from the time
// and a hash of the map cell, so nothing is stored and every player sees the same.
import { hash2 } from '../core/math.js';
import { player, state } from '../core/state.js';
import { H, W, cam, ctx } from './canvas.js';
import { glow } from './landscape.js';
import { daylight } from './weather.js';
import { pocketAt } from '../core/constants.js';
import { onGround } from '../world/layers.js';
import { refugeAt } from '../world/refuges.js';
import { regionAt, regionWeights } from '../world/regions.js';
import { atSea, onPeak } from '../world/relief.js';
import { inWater } from '../world/rivers.js';
import { inChasm } from '../world/chasms.js';
import { terrainZ } from '../world/elevation.js';
import { reservedCrossing } from '../world/spans.js';

const CELL = 760;
// Which share of a zone's cells has its effect (the rest is quiet), and how many of the thing each such cell holds.
const KINDS = {
  shadow: { share: 0.5, n: 3, draw: creeper },
  forest: { share: 0.55, n: 3, draw: mist },
  spore: { share: 0.6, n: 5, draw: jelly },
  glass: { share: 0.5, n: 6, draw: shard },
  cinder: { share: 0.45, n: 2, draw: jet },
  march: { share: 0.5, n: 1, draw: procession },
  plains: { share: 0.5, n: 4, draw: butterfly },
  glade: { share: 0.6, n: 7, draw: firefly },
  ashfall: { share: 0.55, n: 6, draw: cinder },
  cairn: { share: 0.4, n: 2, draw: wisp },
  claw: { share: 0.6, n: 5, draw: leaf },
  isle: { share: 0.5, n: 2, draw: gull },
};
const cells = new Map();
function cellKind(i, j) {
  const key = i * 4096 + j;
  let k = cells.get(key);
  if (k === undefined) {
    const x = (i + 0.5) * CELL,
      y = (j + 0.5) * CELL,
      id = regionAt(x, y).id;
    k = id && KINDS[id] && !atSea(x, y, 0) && hash2(i * 3 + 1, j * 7 + 2) < KINDS[id].share ? id : null;
    if (cells.size > 6000) cells.clear();
    cells.set(key, k);
  }
  return k;
}

// Runs every frame inside the camera transform, after the creatures and before the weather.
export function drawAmbience() {
  if (pocketAt(player.x, player.y) || !onGround(player)) return;
  const t = state.time;
  ctx.save();
  // A Gullrest gull can pass 280 units beyond its cell and its shadow follows 120 below it.
  // Cull by the whole orbit so the bird never pops as a cell leaves the viewport.
  for (let i = Math.floor((cam.x - 320) / CELL); i <= (cam.x + W + 320) / CELL; i++)
    for (let j = Math.floor((cam.y - 240) / CELL); j <= (cam.y + H + 300) / CELL; j++) {
      const id = cellKind(i, j);
      if (!id) continue;
      const kind = KINDS[id];
      for (let k = 0; k < kind.n; k++) {
        const seed = hash2(i * 13 + k, j * 17 - k);
        kind.draw(i * CELL + hash2(i, j + k * 5) * CELL, j * CELL + hash2(j + k * 3, i) * CELL, t, seed, k);
      }
    }
  ctx.restore();
}

// ---- Shadow Wastes: a shadow that creeps through the air, trailing tendrils, two eyes in it, leaning toward the living.
const KEEP_OUT = 110; // how far its middle stays from where people live (world/refuges.js)
function creeper(bx, by, t, seed) {
  const s = t * (0.05 + seed * 0.04) + seed * 40;
  let x = bx + Math.sin(s) * 320 + Math.sin(s * 2.3) * 90,
    y = by + Math.cos(s * 0.8) * 220 - 70;
  const dx = player.x - x,
    dy = player.y - 60 - y,
    d = Math.hypot(dx, dy);
  // It notices you: it drifts closer, but never quite reaches.
  if (d < 520 && d > 1) {
    const pull = Math.min(140, (520 - d) * 0.35);
    x += (dx / d) * pull;
    y += (dy / d) * pull;
  }
  // No shadow enters a city, a town or a camp (they drifted through the streets of Lumenfall): one whose haunt lies
  // inside is not there at all, and one that would drift in over the wall waits outside it instead, looking in.
  if (refugeAt(x, y, KEEP_OUT)) {
    let ox = bx,
      oy = by - 70;
    if (refugeAt(ox, oy, KEEP_OUT)) return;
    for (let k = 0; k < 6; k++) {
      const mx = (ox + x) / 2,
        my = (oy + y) / 2;
      if (refugeAt(mx, my, KEEP_OUT)) {
        x = mx;
        y = my;
      } else {
        ox = mx;
        oy = my;
      }
    }
    x = ox;
    y = oy;
  }
  if (x < cam.x - 260 || x > cam.x + W + 260 || y < cam.y - 260 || y > cam.y + H + 260) return;
  const size = 0.8 + seed * 0.7,
    breathe = 1 + 0.08 * Math.sin(t * 1.7 + seed * 9),
    dir = Math.atan2(dy, dx);
  // Tendrils first, behind the body, waving and trailing away from where it heads.
  ctx.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    const a = dir + Math.PI + (k - 2) * 0.42 + Math.sin(t * 1.3 + k + seed * 5) * 0.25,
      L = (90 + 40 * Math.sin(t * 0.9 + k * 1.7)) * size;
    ctx.strokeStyle = `rgba(14,6,24,${0.42 - k * 0.03})`;
    ctx.lineWidth = (14 - k) * size * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const mx = x + Math.cos(a) * L * 0.5 + Math.sin(t * 2 + k) * 18,
      my = y + Math.sin(a) * L * 0.5 + Math.cos(t * 2.2 + k) * 18;
    ctx.quadraticCurveTo(mx, my, x + Math.cos(a + Math.sin(t + k) * 0.4) * L, y + Math.sin(a + Math.sin(t + k) * 0.4) * L);
    ctx.stroke();
  }
  // A cold violet aura behind it, so its outline shows against dark ground.
  glow(x, y - 6, 100 * size * breathe, '#7a4ad0', 0.22);
  // The body: overlapping puffs of darkness.
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05 + t * 0.4,
      r = (46 + 12 * Math.sin(t * 2 + k)) * size * breathe;
    glow(x + Math.cos(a) * 20 * size, y + Math.sin(a) * 14 * size, r, '#0a0414', 0.55);
  }
  // The eyes, which blink now and then.
  const open = Math.sin(t * 0.7 + seed * 20) > -0.92 ? 1 : 0.15,
    ex = Math.cos(dir) * 6 * size,
    ey = Math.sin(dir) * 4 * size;
  for (const side of [-1, 1]) {
    const px = x + ex + side * 9 * size,
      py = y + ey - 4;
    glow(px, py, 12 * size, '#b48cff', 0.6);
    ctx.fillStyle = '#efe2ff';
    ctx.beginPath();
    ctx.ellipse(px, py, 3.2 * size, 1.6 * size * open, side * 0.25, 0, 6.283);
    ctx.fill();
  }
}

// ---- Drowned Hollow: a low bank of mist rolling slowly over the ground.
function mist(bx, by, t, seed) {
  const x = bx + Math.sin(t * 0.03 + seed * 30) * 260,
    y = by;
  if (x < cam.x - 420 || x > cam.x + W + 420 || y < cam.y - 200 || y > cam.y + H + 200) return;
  const a = 0.22 + 0.12 * (1 - daylight());
  for (let k = 0; k < 7; k++) glow(x + (k - 3) * 70 + Math.sin(t * 0.2 + k) * 20, y + Math.sin(k * 2.1) * 26, 110, '#c8dce6', a);
  // Fireflies in it at dusk and night.
  if (daylight() < 0.6)
    for (let k = 0; k < 5; k++) {
      const fx = x + Math.sin(t * 0.7 + k * 2.4 + seed) * 180,
        fy = y - 40 + Math.cos(t * 0.9 + k * 1.3) * 50,
        on = 0.5 + 0.5 * Math.sin(t * 3 + k * 5);
      glow(fx, fy, 14, '#e7ff8a', on * (0.6 - daylight()));
    }
}

// ---- Luminous Mycelium: a spore-jelly drifting upward, its frills pulsing, then fading out high above.
function jelly(bx, by, t, seed) {
  const life = 14 + seed * 8,
    u = ((t + seed * 50) % life) / life,
    x = bx + Math.sin(t * 0.4 + seed * 20) * 50,
    y = by - u * 420;
  if (x < cam.x - 80 || x > cam.x + W + 80 || y < cam.y - 80 || y > cam.y + H + 80) return;
  const fade = Math.sin(u * Math.PI),
    pulse = 1 + 0.15 * Math.sin(t * 3 + seed * 9),
    r = (9 + seed * 8) * pulse;
  glow(x, y, r * 4, seed > 0.5 ? '#6fe4b9' : '#8ad8ff', 0.5 * fade);
  ctx.globalAlpha = 0.8 * fade;
  ctx.fillStyle = '#d8fff2';
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.7, 0, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#9affd6';
  ctx.lineWidth = 1.2;
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath();
    ctx.moveTo(x + k * r * 0.35, y);
    ctx.quadraticCurveTo(x + k * r * 0.4 + Math.sin(t * 4 + k) * 4, y + r, x + k * r * 0.3, y + r * 1.8);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// ---- Shattered Meridian: a broken stone floating and turning slowly, a glint of gold on its edge.
function shard(bx, by, t, seed) {
  const x = bx + Math.sin(t * 0.1 + seed * 10) * 40,
    y = by - 90 - 30 * Math.sin(t * 0.8 + seed * 12);
  if (x < cam.x - 60 || x > cam.x + W + 60 || y < cam.y - 60 || y > cam.y + H + 160) return;
  const r = 8 + seed * 16,
    a = t * (0.2 + seed * 0.3) + seed * 6;
  // Its shadow on the ground.
  ctx.fillStyle = 'rgba(30,20,12,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, by + 10, r * 1.1, r * 0.35, 0, 0, 6.283);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = '#bba57e';
  ctx.strokeStyle = '#3a3020';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-r, -r * 0.3);
  ctx.lineTo(-r * 0.2, -r * 0.8);
  ctx.lineTo(r, -r * 0.2);
  ctx.lineTo(r * 0.5, r * 0.6);
  ctx.lineTo(-r * 0.6, r * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ead9b4';
  ctx.beginPath();
  ctx.moveTo(-r, -r * 0.3);
  ctx.lineTo(-r * 0.2, -r * 0.8);
  ctx.lineTo(0, -r * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Dust falls off it now and then.
  const u = (t * 0.6 + seed * 3) % 1;
  ctx.fillStyle = `rgba(230,210,170,${0.6 * (1 - u)})`;
  ctx.fillRect(x - 1, y + r * 0.5 + u * (by - y), 2, 2);
  if (Math.sin(t * 2 + seed * 30) > 0.96) glow(x + r * 0.6, y - r * 0.3, 12, '#ffe7a0', 0.9);
}

// ---- Cinder Sea: now and then the ground splits and a jet of flame roars up.
function jet(bx, by, t, seed) {
  if (bx < cam.x - 80 || bx > cam.x + W + 80 || by < cam.y - 60 || by > cam.y + H + 260) return;
  if (atSea(bx, by, 24) || inWater(bx, by, 24) || reservedCrossing(bx, by, 20) || inChasm(bx, by, 22)) return;
  for (let y = by; y <= by + 520; y += 130) if (onPeak(bx, y, 48)) return;
  by -= terrainZ(bx, by);
  const period = 7 + seed * 6,
    u = ((t + seed * 30) % period) / period;
  // The vent: a cracked mouth glowing more as the jet nears.
  glow(bx, by, 30, '#ff5a1f', 0.3 + 0.4 * (u > 0.7 ? (u - 0.7) / 0.3 : 0));
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(seed * 0.85 - 0.42);
  ctx.beginPath();
  ctx.moveTo(-26, 3);
  ctx.lineTo(-12, -2);
  ctx.lineTo(-4, 1);
  ctx.lineTo(8, -3);
  ctx.lineTo(15, -1);
  ctx.lineTo(25, -7);
  for (const [width, color] of [
    [6, '#492532'],
    [3, '#c34419'],
    [1.2, '#ffad42'],
  ]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  ctx.restore();
  if (u > 0.16) return;
  const k = u / 0.16,
    h = 190 * Math.sin(k * Math.PI);
  for (let n = 0; n < 9; n++) {
    const f = n / 9,
      w = 18 * (1 - f) + 4;
    glow(bx + Math.sin(t * 30 + n) * 5 * f, by - h * f, w * 1.6, n % 2 ? '#ffb347' : '#ff5a1f', 0.85 * (1 - f * 0.6));
  }
  glow(bx, by - h, 26, '#fff1b0', 0.7);
}

// ---- The Deathless March: a file of ghost-lights walking the old roads in silence.
function procession(bx, by, t, seed) {
  const dir = seed * 6.283,
    speed = 22,
    len = 1200,
    head = ((t * speed + seed * 900) % len) - len / 2;
  for (let k = 0; k < 7; k++) {
    const d = head - k * 46,
      x = bx + Math.cos(dir) * d,
      y = by + Math.sin(dir) * d * 0.6;
    if (x < cam.x - 40 || x > cam.x + W + 40 || y < cam.y - 60 || y > cam.y + H + 60) continue;
    const bob = Math.sin(t * 4 + k) * 3,
      fade = Math.min(1, (len / 2 - Math.abs(d)) / 200);
    if (fade <= 0) continue;
    glow(x, y - 30 + bob, 22, '#9fe8d8', 0.5 * fade);
    ctx.fillStyle = `rgba(190,255,240,${0.32 * fade})`;
    ctx.beginPath();
    ctx.moveTo(x - 7, y + bob);
    ctx.quadraticCurveTo(x - 8, y - 30 + bob, x, y - 38 + bob);
    ctx.quadraticCurveTo(x + 8, y - 30 + bob, x + 7, y + bob);
    ctx.closePath();
    ctx.fill();
  }
}

// ---- Sunlit Plains: butterflies by day.
function butterfly(bx, by, t, seed) {
  const day = daylight();
  if (day < 0.3) return;
  const x = bx + Math.sin(t * 0.3 + seed * 20) * 160 + Math.sin(t * 1.7 + seed) * 20,
    y = by + Math.cos(t * 0.24 + seed * 11) * 120 - 30 + Math.sin(t * 2.3) * 10;
  if (x < cam.x - 20 || x > cam.x + W + 20 || y < cam.y - 20 || y > cam.y + H + 20) return;
  const flap = Math.abs(Math.sin(t * 14 + seed * 40)),
    c = ['#ffd36a', '#f39bb5', '#9fd4ff', '#ffffff'][Math.floor(seed * 4)];
  ctx.globalAlpha = day;
  ctx.fillStyle = c;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + s * 3 * flap, y, 4 * flap + 0.6, 3, s * 0.5, 0, 6.283);
    ctx.fill();
  }
  ctx.fillStyle = '#2a1a10';
  ctx.fillRect(x - 0.6, y - 2, 1.2, 4);
  ctx.globalAlpha = 1;
}

// ---- Thornglade: fireflies drifting low between the trees, faint by day and bright at dusk.
function firefly(bx, by, t, seed, k) {
  const x = bx + Math.sin(t * 0.21 + seed * 30) * 220 + Math.sin(t * 1.3 + k) * 14,
    y = by + Math.cos(t * 0.17 + seed * 17) * 160 - 26 + Math.sin(t * 1.9 + seed * 9) * 9;
  if (x < cam.x - 30 || x > cam.x + W + 30 || y < cam.y - 30 || y > cam.y + H + 30) return;
  const pulse = Math.max(0, Math.sin(t * (1.4 + seed) + seed * 40)),
    light = (0.3 + 0.7 * (1 - daylight())) * pulse;
  if (light < 0.04) return;
  glow(x, y, 14, '#d8ff6a', light * 0.8);
  ctx.globalAlpha = Math.min(1, light * 1.4);
  ctx.fillStyle = '#f6ffc4';
  ctx.fillRect(x - 1, y - 1, 2.4, 2.4);
  ctx.globalAlpha = 1;
}

// ---- Ashfall Vale: cinders and flakes of ash rising off the ground and drifting away on the warm air.
function cinder(bx, by, t, seed, k) {
  const life = 7 + seed * 5,
    u = ((t + seed * 50) / life) % 1,
    lap = Math.floor((t + seed * 50) / life),
    ox = bx + (hash2(lap, k + seed * 99) - 0.5) * 600,
    oy = by + (hash2(k, lap + 7) - 0.5) * 500,
    x = ox + Math.sin(t * 0.8 + seed * 9) * 26 + u * 90,
    y = oy - u * 260;
  if (x < cam.x - 20 || x > cam.x + W + 20 || y < cam.y - 20 || y > cam.y + H + 20) return;
  const fade = Math.min(1, u * 6, (1 - u) * 3);
  if (seed < 0.45) {
    glow(x, y, 8, '#ff7a2a', fade * 0.7);
    ctx.globalAlpha = fade;
    ctx.fillStyle = '#ffd27a';
    ctx.fillRect(x - 1, y - 1, 2, 2);
  } else {
    ctx.globalAlpha = fade * 0.65;
    ctx.fillStyle = '#cfc8c4';
    ctx.beginPath();
    ctx.ellipse(x, y, 3, 1.6, t * 2 + seed * 9, 0, 6.283);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- Cairnmoor: pale wisps that bob over the heather at dusk and at night, and drift away from whoever comes near.
function wisp(bx, by, t, seed) {
  const night = 1 - daylight();
  if (night < 0.25) return;
  let x = bx + Math.sin(t * 0.09 + seed * 20) * 240,
    y = by + Math.cos(t * 0.07 + seed * 13) * 180 - 34 + Math.sin(t * 1.6 + seed * 5) * 8;
  const dx = x - player.x,
    dy = y - player.y,
    d = Math.hypot(dx, dy);
  if (d < 260 && d > 1) {
    x += (dx / d) * (260 - d) * 0.6;
    y += (dy / d) * (260 - d) * 0.6;
  }
  if (x < cam.x - 40 || x > cam.x + W + 40 || y < cam.y - 40 || y > cam.y + H + 40) return;
  const a = Math.min(1, (night - 0.25) * 2.5) * (0.65 + 0.35 * Math.sin(t * 3 + seed * 20));
  glow(x, y, 26, '#b8f0ff', a * 0.6);
  ctx.globalAlpha = a;
  ctx.fillStyle = '#eaffff';
  ctx.beginPath();
  ctx.ellipse(x, y, 3.2, 4.2, 0, 0, 6.283);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// ---- The Crooked Claw: leaves spinning down from the autumn oaks.
function leaf(bx, by, t, seed, k) {
  const life = 6 + seed * 4,
    u = ((t + seed * 30) / life) % 1,
    lap = Math.floor((t + seed * 30) / life),
    x = bx + (hash2(lap, k * 3 + 1) - 0.5) * 640 + Math.sin(t * 2.2 + seed * 9) * 22 + u * 60,
    y = by + (hash2(k * 5, lap) - 0.5) * 520 - 120 + u * 150;
  if (x < cam.x - 20 || x > cam.x + W + 20 || y < cam.y - 20 || y > cam.y + H + 20) return;
  ctx.globalAlpha = Math.min(1, u * 5, (1 - u) * 5);
  ctx.fillStyle = ['#c4421c', '#e8742a', '#f2a33a', '#ffd36a'][Math.floor(seed * 4)];
  ctx.beginPath();
  ctx.ellipse(x, y, 4.5 * Math.abs(Math.sin(t * 3 + seed * 20)) + 1, 2.4, t * 1.7 + seed * 9, 0, 6.283);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// ---- Gullrest Isle: gulls wheeling over the shore by day, their shadows sliding over the ground beneath them.
function gull(bx, by, t, seed) {
  const day = daylight();
  if (day < 0.25) return;
  const a = t * (0.25 + seed * 0.2) * (seed < 0.5 ? 1 : -1) + seed * 40,
    r = 120 + seed * 160,
    x = bx + Math.cos(a) * r,
    y = by + Math.sin(a) * r * 0.6 - 90;
  if (x < cam.x - 60 || x > cam.x + W + 60 || y < cam.y - 136 || y > cam.y + H + 24) return;
  const flap = Math.sin(t * 7 + seed * 30) * 4,
    dir = seed < 0.5 ? 1 : -1;
  ctx.globalAlpha = 0.18 * day;
  ctx.fillStyle = '#0c1a1c';
  ctx.beginPath();
  ctx.ellipse(x + 20, y + 120, 9, 3, 0, 0, 6.283);
  ctx.fill();
  ctx.globalAlpha = day;
  ctx.strokeStyle = '#f4f6f2';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 11, y - flap);
  ctx.quadraticCurveTo(x - 5 * dir, y - 4 - flap * 0.5, x, y);
  ctx.quadraticCurveTo(x + 5 * dir, y - 4 - flap * 0.5, x + 11, y - flap);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

// The Pale Exile's aurora (its green and violet curtains, and the stars with them) is switched off for now, on request:
// set this to true to have it back. The red one over the Crimson-Frost Abyss is not touched by it.
const PALE_AURORA = false;
// Long rippling curtains fade both vertically and horizontally. Their knots follow the wind over the world.
export function drawAurora() {
  if (pocketAt(player.x, player.y) || !onGround(player)) return;
  const dark = 1 - daylight();
  if (dark <= 0.15) return;
  const weights = regionWeights(cam.x + 0.5 * W, cam.y + 0.5 * H),
    pale = PALE_AURORA ? weights[4] : 0,
    abyss = weights[2];
  if (pale + abyss < 0.03) return;
  const t = state.time,
    strength = Math.min(1, (dark - 0.15) / 0.78) * (pale + abyss);
  const colors = pale > abyss ? ['#68fabd', '#9c88ff'] : ['#ee478b', '#e887ff'];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const n = Math.ceil(W / 18);
  for (let band = 0; band < 2; band++) {
    const knots = [];
    for (let i = -1; i <= n + 1; i++) {
      const x = i * 18,
        wx = x + cam.x * 0.2;
      const y =
        H * (0.17 + 0.09 * band) +
        57 * Math.sin(wx * 0.006 + t * 0.19 + band * 3 + cam.y * 0.0009) +
        15 * Math.sin(wx * 0.018 - t * 0.28);
      const glow = 90 + 25 * Math.sin(wx * 0.021 + t * 0.69) + 15 * Math.sin(wx * 0.047 + t);
      knots.push([x, y, glow]);
    }
    ctx.fillStyle = colors[band];
    for (let i = -12; i < 6; i++) {
      ctx.globalAlpha = strength * 0.198 * Math.exp(-Math.abs(i) * 0.29);
      ctx.beginPath();
      for (const [u, v, width] of knots) ctx.lineTo(u, v + i * width * 0.117);
      for (let j = knots.length - 1; j >= 0; j--) {
        const [u, v, width] = knots[j];
        ctx.lineTo(u, v + (i + 1) * width * 0.117 + 0.65);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  // Stars visible on clear winter nights. Light falls off towards the horizon.
  ctx.fillStyle = '#b1eaff';
  for (let i = 0; i < 80; i++) {
    const x = (W + ((hash2(i, 41) * W - cam.x * 0.083) % W)) % W;
    const y = hash2(i, 71) * H * 0.42;
    const r = i % 9 === 0 ? 1.8 : 0.95;
    ctx.globalAlpha = strength * Math.max(0, 1 - y / (H * 0.42)) * (0.68 + 0.26 * Math.sin(i + t));
    ctx.fillRect(x - r, y - 0.6, r * 2, 1.2);
    ctx.fillRect(x - 0.6, y - r, 1.2, r * 2);
  }
  ctx.restore();
}
