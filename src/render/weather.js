// Weather of the biome you are in: sun, rain with thunder, snow, the Pale Exile's snowstorms, and drifting particles.
// Looks and sound only.
import { hour, sunlight } from '../world/day.js';
// What each biome's weather is made of (0..1). Ids: world/regions.js.
import { playSfx } from '../audio/audio.js';
import { pocketAt } from '../core/constants.js';
import { field, flake } from './drift.js';
import { hash2 } from '../core/math.js';
import { player, state, worldPaused } from '../core/state.js';
import { worldBloodAmount } from '../encounters/blood.js';
import { fights } from '../encounters/fights.js';
import { H, W, ctx, stillCanvas } from './canvas.js';
import { onGround } from '../world/layers.js';
import { regionWeights, regions } from '../world/regions.js';
import { snowstorm } from '../world/snowstorm.js';
import { frontSettings } from '../save/settings.js';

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
// (blizzard: around a boss that brings one. gale: the Pale Exile's own snowstorm, world/snowstorm.js.)
export const weather = { sun: 0, mist: 0, rain: 0, snow: 0, blizzard: 0, gale: 0, thunder: 0, embers: 0, spores: 0, dust: 0 };
export const daylight = sunlight;
// The sky cools after dusk. Morning fog burns off, the Hollow's rain deepens at night, and the Pale Exile sometimes clears.
function targetWeather() {
  if (pocketAt(player.x, player.y) || !onGround(player)) return {};
  const w = regionWeights(player.x, player.y),
    out = {};
  for (const key of Object.keys(weather)) out[key] = 0;
  for (let i = 0; i < w.length; i++)
    if (w[i]) {
      const climate = BIOME_WEATHER[regions[i].id];
      for (const key in climate) out[key] += climate[key] * w[i];
    }
  const d = daylight(),
    h = hour(),
    shower = 0.5 + 0.5 * Math.sin(state.time * 0.032 + 0.4),
    cold = out.snow; // how much of the Pale Exile lies around the player
  out.sun *= d;
  out.blizzard = fights().some((f) => f.storm && f.busy()) ? cold : 0;
  // Now and then a snowstorm crosses the Exile: far more snow, and a wind that drives it.
  out.gale = cold * snowstorm();
  out.snow = cold * (0.48 + 0.28 * d + 0.24 * shower) + out.gale * 1.3;
  out.thunder *= shower * shower * (1 - 0.11 * d);
  out.rain *= (0.33 + 0.67 * shower) * (1 - 0.12 * d);
  out.spores *= 1 - 0.53 * d;
  out.dust *= 0.56 + 0.44 * d;
  out.mist = Math.max(0, 1 - Math.abs(h - 5.9) / 2.75) ** 1.2 * (1 - 0.83 * out.embers);
  return out;
}
let flash = 0, // current lightning brightness
  nextBolt = 4,
  thunderIn = 0,
  boltSeed = 1;
// A storm's wind comes in gusts, 0 in a lull and 1 at its hardest; what is heard (audio/gale.js) follows the same curve.
export const gust = () => 0.5 + 0.5 * Math.sin(state.time * 0.41 + 1.7 * Math.sin(state.time * 0.173));
const windNow = () => 0.6 + 0.75 * gust();
// How far the wind has carried the storm's snow, and the ordinary flakes with it: added up frame by frame, so that a
// gust speeds the snow up without making it jump (a place worked out from the time alone would).
let blow = 0,
  drift = 0,
  blownAt = 0;
// How hard a snowstorm blows, seen and heard (audio/gale.js): the Pale Exile's own, or more softly that of a boss.
export const stormStrength = () => Math.max(weather.gale, weather.blizzard * 0.6);
export function updateWeather(dt) {
  if (worldPaused()) return;
  const target = targetWeather(),
    damping = 1 - Math.exp(-dt * 1.1);
  for (const k in weather) weather[k] += ((target[k] || 0) - weather[k]) * damping;
  const step = Math.min(0.1, Math.max(0, state.time - blownAt));
  blownAt = state.time;
  blow += step * windNow();
  drift += step * windNow() * 250 * stormStrength();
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
let cloud = null,
  powder = null;
function makeCloud() {
  const c = stillCanvas(256, 160),
    g = c.getContext('2d');
  for (let i = 0; i < 14; i++) {
    const x = 65 + hash2(i, 3) * 125,
      y = 54 + hash2(i, 7) * 52,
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
  const c = stillCanvas(320, 100),
    g = c.getContext('2d');
  g.scale(3.2, 1);
  const puff = g.createRadialGradient(50, 50, 4, 50, 50, 50);
  puff.addColorStop(0, '#ffffffb0');
  puff.addColorStop(1, '#ffffff00');
  g.fillStyle = puff;
  g.fillRect(0, 0, 100, 100);
  return c;
}
// Move texture banks through world space. A single wrap and a transparent 32 px border keep the edges invisible.
function movingBanks(amount, mist) {
  if (amount <= 0.015) return;
  cloud ??= makeCloud();
  powder ??= makePowder();
  const t = state.time;
  ctx.globalAlpha = amount * (mist ? 0.39 : 0.36);
  const w = mist ? 993 : 831,
    h = mist ? 178 : 491;
  const paint = (x, y) => ctx.drawImage(mist ? powder : cloud, x - w / 2, y - h / 2, w, h);
  for (let i = 0; i < (mist ? 7 : 3); i++) {
    field(i * 773 + t * (mist ? 13 : -14), i * 401 + t * 4 + Math.sin(t * 0.27 + i) * 31, 0.94, 2680, 1460, w / 2, h / 2, paint);
  }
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
    const streak = (x, y) => {
      ctx.moveTo(x, y);
      ctx.lineTo(x - length * 0.3, y + length);
    };
    for (let i = 0; i < count * amount; i++) flake(i, 167, 113 + (i % 7) * 9, -t * fall * 0.3, t * fall, streak);
    ctx.stroke();
  }
  // Splashes on the ground.
  ctx.globalAlpha = amount * 0.4;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 34 * amount; i++) {
    const life = (t * 1.9 + i * 0.37) % 1,
      beat = Math.floor(t * 1.9 + i * 0.37);
    flake(i, 211, 149, beat * 37, beat * 53, (x, y) => {
      ctx.moveTo(x + 2 + life * 6, y);
      ctx.ellipse(x, y, 2 + life * 6, 1 + life * 2.4, 0, 0, 6.283);
    });
  }
  ctx.stroke();
}
function drawSnow(amount, color) {
  const t = state.time;
  ctx.fillStyle = color;
  ctx.strokeStyle = '#7d90b3';
  ctx.lineWidth = 0.7;
  // The far flakes, then the near ones, each kind in one path: a storm brings three times as many, and a fill and a
  // stroke for every flake are draws of their own on Firefox's graphics card.
  for (const near of [false, true]) {
    const r = near ? 3 : 1.7,
      carried = drift * (near ? 1 : 0.72);
    ctx.globalAlpha = near ? 0.9 : 0.7;
    ctx.beginPath();
    for (let i = 0; i < 95 * amount; i++)
      if ((i % 3 === 0) === near)
        flake(i, 173, 131, Math.sin(t * 0.7 + i) * 24 - t * 12 - carried, t * (near ? 46 : 30), (x, y) => {
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, 6.283);
        });
    ctx.fill();
    ctx.stroke();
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
    field(i * 730 - t * (330 + i * 45), i * 410 + t * 70, 1, 2500, 1320, 475, 150, (x, y) =>
      ctx.drawImage(powder, x - 475, y - 150, 950, 300),
    );
  ctx.lineCap = 'round';
  // Far and near flakes as short streaks: a blue edge first, then the white flake on it.
  for (const [count, wind, fall, width, length] of [
    [340, 440, 200, 2, 0.022],
    [150, 680, 300, 3.6, 0.028],
  ]) {
    ctx.beginPath();
    const streak = (x, y) => {
      ctx.moveTo(x, y);
      ctx.lineTo(x + wind * length, y - fall * length);
    };
    for (let i = 0; i < count * amount; i++) {
      const speed = 1 + (i % 5) * 0.08;
      flake(i, 197, 139 + (i % 7) * 11, -t * wind * speed, t * fall * speed + Math.sin(t * 1.3 + i) * 18, streak);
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
// ---- The Pale Exile's own snowstorm. The light goes grey under its cloud and the edge of the view is lost in white;
// sheets of powder are torn along the ground, and the snow is driven across in three depths, far to near. All of it
// swells and slackens with the gusts. Thin where the hero stands: an attack's warning must stay plain to see.
let haze = null;
function makeHaze() {
  const c = stillCanvas(256, 160),
    g = c.getContext('2d');
  g.scale(1.6, 1);
  const fog = g.createRadialGradient(80, 80, 34, 80, 80, 104);
  fog.addColorStop(0, '#e4ecf800');
  fog.addColorStop(0.55, '#e4ecf850');
  fog.addColorStop(1, '#e4ecf8d0');
  g.fillStyle = fog;
  g.fillRect(0, 0, 160, 160);
  return c;
}
// count, wind and fall (px a second), width, length (seconds of flight drawn), how plain
const DRIVEN = [
  [760, 400, 150, 1.3, 0.021, 0.5],
  [460, 590, 215, 2.2, 0.024, 0.8],
  [170, 850, 300, 3.7, 0.029, 0.95],
];
// What sets each flake of a layer apart: how long it is and where it starts.
const SCATTER = DRIVEN.map(([count, speed, , width]) => {
  const list = (f) => Float64Array.from({ length: count }, (_, i) => f(i));
  return {
    size: list((i) => 0.6 + 0.8 * hash2(i, width)),
    x: list((i) => hash2(i, speed) * 1490),
    y: list((i) => hash2(speed, i) * 872),
  };
});
function drawSnowstorm(amount, color) {
  const t = state.time,
    g = gust(),
    wind = windNow();
  powder ??= makePowder();
  haze ??= makeHaze();
  ctx.globalAlpha = amount * 0.2;
  ctx.fillStyle = '#4f6690';
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = amount * (0.42 + 0.3 * g);
  ctx.drawImage(haze, 0, 0, W, H);
  ctx.globalAlpha = amount * (0.45 + 0.4 * g);
  for (let i = 0; i < 7; i++)
    field(i * 730 - blow * (390 + i * 62), i * 410 + t * 64, 1, 2500, 1320, 475, 150, (x, y) =>
      ctx.drawImage(powder, x - 475, y - 150, 950, 300),
    );
  ctx.lineCap = 'round';
  for (const [layer, [count, speed, fall, width, length, plain]] of DRIVEN.entries()) {
    const flakes = SCATTER[layer];
    // A flake's streak lies along its flight (flatter in a gust), and no two are as long or start in step: scattered
    // by a rule alone they stood in rows.
    let dx = 0,
      dy = 0;
    ctx.beginPath();
    const streak = (x, y) => {
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx, y - dy);
    };
    for (let i = 0; i < count * Math.min(1, amount); i++) {
      const pace = 1 + (i % 5) * 0.08,
        size = flakes.size[i] * length;
      dx = speed * wind * size;
      dy = fall * size;
      flake(i, 197, 139, flakes.x[i] - blow * speed * pace, flakes.y[i] + t * fall * pace + Math.sin(t * 1.3 + i) * 18, streak);
    }
    // A blue edge first, then the white flake on it: white alone is lost on the snow.
    ctx.globalAlpha = amount * plain * 0.55;
    ctx.strokeStyle = '#7d90b3';
    ctx.lineWidth = width + 1.2;
    ctx.stroke();
    ctx.globalAlpha = amount * plain;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
function drawDrift(amount, color, count, vx, vy, size, glow) {
  const t = state.time,
    paths = []; // by brightness in twentieths: one fill for each, not one for each particle
  for (let i = 0; i < count * amount; i++) {
    const level = glow ? Math.round(7 + 7 * Math.sin(t * 2 + i)) : 8;
    if (!level) continue;
    const u = t * (0.6 + (i % 5) * 0.2),
      r = i % 5 === 0 ? size * 1.8 : size,
      path = (paths[level] ??= new Path2D());
    flake(i, 167, 113, u * vx + Math.sin(t + i) * 14, t * vy * (0.6 + (i % 4) * 0.25), (x, y) => {
      path.moveTo(x + r, y);
      path.arc(x, y, r, 0, 6.283);
    });
  }
  ctx.fillStyle = color;
  for (let level = 1; level < paths.length; level++) {
    if (!paths[level]) continue;
    ctx.globalAlpha = (level / 20) * Math.min(1, amount * 1.5);
    ctx.fill(paths[level]);
  }
}
// Drawn over the world and under the interface, in screen coordinates.
export function drawWeather() {
  const red = worldBloodAmount() > 0.5,
    w = weather;
  ctx.save();
  movingBanks(w.mist, true);
  if (!red) movingBanks(w.sun, false);
  if (w.rain > 0.02) drawRain(w.rain, red ? '#e34962' : '#b9d8ee');
  if (w.snow > 0.02) drawSnow(w.snow, red ? '#ff9aa9' : '#ffffff');
  // Where a boss's blizzard meets a snowstorm, the storm is what one sees.
  if (w.blizzard * (1 - w.gale) > 0.02) drawBlizzard(w.blizzard * (1 - w.gale), red ? '#ff9aa9' : '#ffffff');
  if (w.gale > 0.02) drawSnowstorm(w.gale, red ? '#ff9aa9' : '#ffffff');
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
  ctx.globalAlpha = strength * 0.19;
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
