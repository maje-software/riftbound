// Weather of the biome you are in: sun, rain with thunder, snow, and drifting particles. Looks and sound only.
// What each biome's weather is made of (0..1). Ids: world/regions.js.
import { playSfx } from '../audio/audio.js';
import { pocketAt } from '../core/constants.js';
import { hash2 } from '../core/math.js';
import { player, state } from '../core/state.js';
import { worldBloodAmount } from '../encounters/blood.js';
import { fights } from '../encounters/fights.js';
import { H, W, cam, ctx } from './canvas.js';
import { terrainCanvas } from './ground.js';
import { frontSettings } from '../ui/frontierPanel.js';
import { onGround } from '../world/layers.js';
import { regionWeights, regions } from '../world/regions.js';

const BIOME_WEATHER = {
  plains: { sun: 1 },
  forest: { rain: 1, thunder: 1 },
  abyss: { embers: 1 },
  shadow: { rain: 0.3, spores: 0.4 },
  pale: { snow: 1 },
  spore: { spores: 1 },
  glass: { dust: 1 },
  cinder: { embers: 1, dust: 0.3 },
  march: { spores: 0.8, dust: 0.5 },
  isle: { sun: 1 },
  ashfall: { embers: 0.7, dust: 0.6 },
  cairn: { rain: 0.55 },
  glade: { sun: 0.5, spores: 0.35 },
  claw: { sun: 0.8, dust: 0.15 },
};
// The weather right now; it eases towards the biome's weather as you walk.
export const weather = { sun: 0, rain: 0, snow: 0, blizzard: 0, thunder: 0, embers: 0, spores: 0, dust: 0 };
// Eight-minute solar cycle. Weather never changes combat, visibility checks or world generation.
export function daylight() {
  return frontSettings.cycle ? 0.5 + 0.5 * Math.cos(((state.time - 62) * Math.PI) / 240) : 1;
}
function weatherTarget(kind) {
  if (pocketAt(player.x, player.y)) return 0;
  // A boss fight can whip the snow of its zone into a blizzard.
  if (kind === 'blizzard') return fights().some((f) => f.storm && f.busy()) ? weatherTarget('snow') : 0;
  if (!onGround(player)) return 0; // above the clouds, or under the rock
  const weights = regionWeights(player.x, player.y);
  const shower = 0.55 + 0.45 * Math.sin(state.time * 0.058 + 0.4);
  const strength =
    kind === 'sun'
      ? daylight()
      : kind === 'thunder'
        ? shower
        : kind === 'rain'
          ? 0.36 + 0.64 * shower
          : kind === 'spores'
            ? 1 - 0.4 * daylight()
            : 1;
  return strength * regions.reduce((sum, r, i) => sum + weights[i] * (BIOME_WEATHER[r.id][kind] || 0), 0);
}
let flash = 0, // current lightning brightness
  nextBolt = 4,
  thunderIn = 0,
  boltSeed = 1;
export function updateWeather(dt) {
  if (state.talentsPaused) return;
  for (const kind in weather) weather[kind] += (weatherTarget(kind) - weather[kind]) * (1 - Math.exp(-dt * 1.1));
  flash = Math.max(0, flash - dt * 1.5);
  if (!state.started || state.dead) return;
  if (thunderIn > 0 && (thunderIn -= dt) <= 0) playSfx('thunder');
  if (weather.thunder < 0.45) return;
  nextBolt -= dt;
  if (nextBolt <= 0) {
    nextBolt = 5 + Math.random() * 8;
    flash = 1;
    boltSeed = Math.random() * 9999;
    thunderIn = 0.15 + Math.random() * 0.7; // light first, then the sound
  }
}
// Position of particle i on one axis: moves with time, stays put in the world, wraps around the screen.
function wrap(i, step, drift, size, camera) {
  return ((((i * step + drift - camera) % size) + size) % size) - 30;
}
let sunlight = null,
  cloud = null,
  powder = null;
function makeSunlight() {
  const c = terrainCanvas(320, 200),
    g = c.getContext('2d'),
    glow = g.createRadialGradient(40, -10, 5, 40, -10, 330);
  glow.addColorStop(0, '#ffe9a8');
  glow.addColorStop(0.35, '#ffcf7688');
  glow.addColorStop(1, '#ffb45a00');
  g.fillStyle = glow;
  g.fillRect(0, 0, 320, 200);
  return c;
}
function makeCloud() {
  const c = terrainCanvas(256, 160),
    g = c.getContext('2d');
  for (let i = 0; i < 14; i++) {
    const x = 60 + hash2(i, 3) * 136,
      y = 50 + hash2(i, 7) * 60,
      r = 26 + hash2(i, 11) * 24,
      puff = g.createRadialGradient(x, y, 2, x, y, r);
    puff.addColorStop(0, '#0a1a2855');
    puff.addColorStop(1, '#0a1a2800');
    g.fillStyle = puff;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return c;
}
function makePowder() {
  const c = terrainCanvas(320, 100),
    g = c.getContext('2d');
  g.scale(3.2, 1);
  const puff = g.createRadialGradient(50, 50, 4, 50, 50, 50);
  puff.addColorStop(0, '#ffffffb0');
  puff.addColorStop(1, '#ffffff00');
  g.fillStyle = puff;
  g.fillRect(0, 0, 100, 100);
  return c;
}
function drawSun(amount) {
  const t = state.time;
  sunlight ??= makeSunlight();
  cloud ??= makeCloud();
  // Soft shadows of passing clouds, then warm light and slow sunbeams from the upper left.
  ctx.globalAlpha = amount * 0.8;
  for (let i = 0; i < 3; i++)
    ctx.drawImage(cloud, wrap(i, 900, t * 16, W + 1500, cam.x) - 700, wrap(i, 620, t * 5, H + 900, cam.y) - 400, 900, 520);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = amount * 0.28;
  ctx.drawImage(sunlight, 0, 0, W, H);
  ctx.fillStyle = '#ffe2a0';
  for (let i = 0; i < 4; i++) {
    const x = W * (0.02 + i * 0.2) + Math.sin(t * 0.11 + i * 2) * 40,
      w = 46 + i * 16;
    ctx.globalAlpha = amount * (0.035 + 0.018 * Math.sin(t * 0.5 + i * 1.7));
    ctx.beginPath();
    ctx.moveTo(x, -20);
    ctx.lineTo(x + w, -20);
    ctx.lineTo(x + w + H * 0.75, H + 20);
    ctx.lineTo(x + H * 0.55, H + 20);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}
function drawRain(amount, color) {
  const t = state.time;
  ctx.globalAlpha = amount * 0.16;
  ctx.fillStyle = '#0b1c30';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = color;
  // Two layers: fine rain far away, longer drops close by.
  for (const [count, fall, length, width, alpha] of [
    [110, 640, 15, 1, 0.3],
    [60, 920, 27, 1.6, 0.42],
  ]) {
    ctx.globalAlpha = alpha * Math.min(1, amount * 1.4);
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = 0; i < count * amount; i++) {
      const x = wrap(i, 167, -t * fall * 0.3, W + 60, cam.x),
        y = wrap(i, 113 + (i % 7) * 9, t * fall, H + 60, cam.y);
      ctx.moveTo(x, y);
      ctx.lineTo(x - length * 0.3, y + length);
    }
    ctx.stroke();
  }
  // Splashes on the ground.
  ctx.globalAlpha = amount * 0.4;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 34 * amount; i++) {
    const life = (t * 1.9 + i * 0.37) % 1,
      beat = Math.floor(t * 1.9 + i * 0.37),
      x = wrap(i, 211, beat * 37, W + 60, cam.x),
      y = wrap(i, 149, beat * 53, H + 60, cam.y);
    ctx.moveTo(x + 2 + life * 6, y);
    ctx.ellipse(x, y, 2 + life * 6, 1 + life * 2.4, 0, 0, 6.283);
  }
  ctx.stroke();
}
function drawSnow(amount, color) {
  const t = state.time;
  ctx.fillStyle = color;
  ctx.strokeStyle = '#7d90b3';
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 95 * amount; i++) {
    const near = i % 3 === 0,
      r = near ? 3 : 1.7,
      x = wrap(i, 173, Math.sin(t * 0.7 + i) * 24 - t * 12, W + 60, cam.x),
      y = wrap(i, 131, t * (near ? 46 : 30), H + 60, cam.y);
    ctx.globalAlpha = near ? 0.9 : 0.7;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.283);
    ctx.fill();
    ctx.stroke(); // a thin blue rim keeps flakes visible on white ground
  }
}
// Added on top of the falling snow: driving flakes in a hard wind and gusts of powder. Thin enough to keep attacks visible.
function drawBlizzard(amount, color) {
  const t = state.time;
  powder ??= makePowder();
  ctx.globalAlpha = amount * 0.13;
  ctx.fillStyle = '#5f7ba6';
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = amount * 0.7;
  for (let i = 0; i < 5; i++)
    ctx.drawImage(
      powder,
      wrap(i, 730, -t * (330 + i * 45), W + 1100, cam.x) - 900,
      wrap(i, 410, t * 70, H + 500, cam.y) - 300,
      950,
      300,
    );
  ctx.lineCap = 'round';
  // Far and near flakes as short streaks: a blue edge first, then the white flake on it.
  for (const [count, wind, fall, width, length] of [
    [340, 440, 200, 2, 0.022],
    [150, 680, 300, 3.6, 0.028],
  ]) {
    ctx.beginPath();
    for (let i = 0; i < count * amount; i++) {
      const speed = 1 + (i % 5) * 0.08,
        x = wrap(i, 197, -t * wind * speed, W + 80, cam.x),
        y = wrap(i, 139 + (i % 7) * 11, t * fall * speed + Math.sin(t * 1.3 + i) * 18, H + 80, cam.y);
      ctx.moveTo(x, y);
      ctx.lineTo(x + wind * length, y - fall * length);
    }
    ctx.globalAlpha = amount * 0.55;
    ctx.strokeStyle = '#7d90b3';
    ctx.lineWidth = width + 1.2;
    ctx.stroke();
    ctx.globalAlpha = amount * 0.95;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
function drawDrift(amount, color, count, vx, vy, size, glow) {
  const t = state.time;
  ctx.fillStyle = color;
  for (let i = 0; i < count * amount; i++) {
    const alpha = (glow ? 0.35 + 0.35 * Math.sin(t * 2 + i) : 0.4) * Math.min(1, amount * 1.5);
    if (alpha < 0.03) continue;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(
      wrap(i, 167, t * vx * (0.6 + (i % 5) * 0.2) + Math.sin(t + i) * 14, W + 60, cam.x),
      wrap(i, 113, t * vy * (0.6 + (i % 4) * 0.25), H + 60, cam.y),
      i % 5 === 0 ? size * 1.8 : size,
      0,
      6.283,
    );
    ctx.fill();
  }
}
// Drawn over the world and under the interface, in screen coordinates.
export function drawWeather() {
  const red = worldBloodAmount() > 0.5,
    w = weather;
  ctx.save();
  const day = daylight();
  if (day < 0.99 && !red) {
    ctx.fillStyle = 'rgba(12,19,76,' + 0.36 * (1 - day) + ')';
    ctx.fillRect(0, 0, W, H);
    const dusk = 1 - Math.abs(day - 0.5) * 2;
    ctx.globalAlpha = 0.21 * dusk * dusk;
    sunlight ??= makeSunlight();
    ctx.drawImage(sunlight, 0, 0, W, H);
    ctx.globalAlpha = 1;
    if (day < 0.38) drawDrift((0.38 - day) * 2.2, '#ffed96', 44, 6, -9, 1.6, true);
  }
  if (w.sun > 0.02 && !red) drawSun(w.sun);
  if (w.rain > 0.02) drawRain(w.rain, red ? '#e34962' : '#b9d8ee');
  if (w.snow > 0.02) drawSnow(w.snow, red ? '#ff9aa9' : '#ffffff');
  if (w.blizzard > 0.02) drawBlizzard(w.blizzard, red ? '#ff9aa9' : '#ffffff');
  if (w.embers > 0.02) drawDrift(w.embers, red ? '#e34962' : '#ff9a5c', 70, 26, -34, 1.5, true);
  if (w.spores > 0.02) drawDrift(w.spores, red ? '#e34962' : '#9df2cb', 70, 12, 9, 1.5, true);
  if (w.dust > 0.02) drawDrift(w.dust, red ? '#e34962' : '#f9d5a5', 80, 70, 10, 1.2, false);
  ctx.restore();
}
export function drawLightning() {
  if (flash <= 0 || !frontSettings.flashes) return;
  // A strike flickers: bright, dark, bright again, fading out.
  const strength = flash > 0.82 ? 1 : flash > 0.72 ? 0.25 : flash / 0.72;
  ctx.save();
  ctx.globalAlpha = strength * 0.42;
  ctx.fillStyle = '#dfeaff';
  ctx.fillRect(0, 0, W, H);
  if (flash > 0.45) {
    let x = W * (Math.sin(boltSeed) > 0 ? 0.78 : 0.2) + Math.sin(boltSeed * 3) * W * 0.12,
      y = -10;
    ctx.globalAlpha = strength * 0.95;
    ctx.strokeStyle = '#ffffff';
    ctx.shadowColor = '#9cc4ff';
    ctx.shadowBlur = 18;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let n = 0; n < 11; n++) {
      x += Math.sin(boltSeed + n * 1.83) * 34;
      y += H * 0.05;
      ctx.lineTo(x, y);
      if (n === 4 || n === 7) {
        ctx.lineTo(x + Math.cos(boltSeed + n) * 60, y + 46);
        ctx.moveTo(x, y);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}
