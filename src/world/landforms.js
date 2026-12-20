// Fixed terrain shared by walking, aim and hill shading. Never reads the simulation's random state.
import { DEEP, SKY, OVERWORLD_WIDTH as W, SOUTHLANDS, far, world, pocketAt } from '../core/constants.js';
import { clamp, terrainNoise as noise, terrainSmooth as smooth } from '../core/math.js';
import { crags } from './gloam.js';
import { rivers, bridges } from './rivers.js';
import { land, west, decks, rooms, shore } from './tide.js';
import { FACTIONS, HOLD_R } from './front.js';

// Values at lattice points are cubic B-spline controls. Every derivative along an axis is a
// weighted average of adjacent differences, so a 22/80 cap bounds the full grade by 0.389.
// Two controls of padding surround the map. We allocate the three layers independently.
const cell = 80,
  rise = 22,
  apron = 2 * cell;
const cols = Math.ceil((W + 15200) / cell) + 5,
  rows = Math.ceil(world.h / cell) + 5;
const fields = [],
  layerY = [0, SKY, DEEP];
const blend = (a, b, t) => a + (b - a) * t;

// Fold the high ranges into narrow spurs. Two rotated bands and a slow lateral drift break up
// the grid, with coarser, flatter hills in the meadows and small, crumpled hills underground.
function worn(x, y, layer) {
  const u = 0.8 * x + 0.6 * y,
    v = 0.8 * y - 0.6 * x,
    seed = 2701 + layer * 541,
    broad = noise(u, v, 1190, seed),
    drift = 320 * (broad - 0.5),
    ridge = noise(x + drift, y - 0.6 * drift, layer === 2 ? 370 : 535, seed + 1),
    knoll = noise(v + drift, u, layer ? 220 : 285, seed + 2),
    grit = noise(0.6 * x + 0.8 * y, 0.6 * y - 0.8 * x, 153, seed + 3);
  const roll = 0.39 * broad + 0.32 * ridge + 0.2 * knoll + 0.09 * grit;
  if (layer === 1) return 15 + 115 * smooth(0.14, 0.86, roll) + 28 * (knoll - 0.5);
  const fold = 1 - Math.abs(2 * ridge - 1);
  if (layer === 2) return 10 + 90 * smooth(0.19, 0.8, roll) + 35 * (fold - 0.5);
  const ranges =
    smooth(9300, 13600, x) * (1 - smooth(21000, 23900, x)) + 0.75 * smooth(24800, 27400, x) * (1 - smooth(30000, 32600, x));
  const rugged = Math.max(
    ranges * (1 - smooth(SOUTHLANDS - 1200, SOUTHLANDS + 1500, y)),
    1 - smooth(1200, 3500, y),
    smooth(9800, 12100, y) * (1 - smooth(15700, 17500, y)) * (1 - smooth(10000, 12000, x)),
  );
  const relief = smooth(0.16, 0.84, roll);
  return 8 + 92 * relief + 29 * (knoll - 0.5) + rugged * (43 * fold + 14 * (grit - 0.5));
}

// Long ramps between the built floors keep rooms clear for the bosses' warned attacks.
// The two flights of the Maw run north. The other galleries run west to east.
function interior(x, y, z) {
  const dx = x - W;
  let floor;
  if (dx < 4850) {
    if (y < 1800) floor = 12 + 78 * smooth(1750, 2540, dx);
    else if (y < 5900) floor = 12 + 46 * smooth(1480, 2030, dx) + 47 * smooth(2620, 3160, dx);
    else if (y < 11100) floor = 12 + 39 * smooth(0, 640, 10050 - y) + 54 * smooth(0, 485, 8760 - y);
    else if (y < 14300) floor = 10 + 35 * smooth(1420, 2050, dx) + 46 * smooth(2510, 3200, dx);
    else floor = 84 - 56 * smooth(1490, 2100, dx) + 83 * smooth(2590, 3270, dx);
  } else if (y > 10000) {
    floor = 106 - 42 * smooth(rooms[0].x + 480, rooms[1].x - 460, x) - 57 * smooth(rooms[1].x + 380, rooms[2].x - 400, x);
  } else if (y > 8160 && x > west + 6140) {
    floor = 5 + 32 * smooth(decks[0].x + 260, decks[1].x - 260, x) + 35 * smooth(decks[1].x + 260, decks[2].x - 260, x);
  } else {
    // Vesperra's headlands rise inland from each bay. Neighbouring islands can share a saddle.
    let inland = 0;
    for (const h of land) {
      const a = (x - h.x) / h.rx,
        b = (y - h.y) / h.ry;
      const r2 = a * a + b * b;
      if (r2 > 1.2) continue;
      const radius = shore(Math.atan2(b, a));
      inland = Math.max(inland, 1 - r2 / (radius * radius));
    }
    return (z + 28 * smooth(4600, 3700, y)) * smooth(0, 0.73, inland);
  }
  return floor + 0.12 * z;
}

// Apply a local cut, fill or grade to the control field. A brush runs only during field creation.
function brush(field, x, y, r, paint) {
  const right = Math.min(cols - 1, Math.floor((x + r) / cell) + 2),
    bottom = Math.min(rows - 1, Math.floor((y + r) / cell) + 2);
  for (let j = Math.max(0, Math.ceil((y - r) / cell) + 2); j <= bottom; j++) {
    const dy = (j - 2) * cell - y;
    for (let i = Math.max(0, Math.ceil((x - r) / cell) + 2); i <= right; i++) {
      const dx = (i - 2) * cell - x,
        d2 = dx * dx + dy * dy;
      if (d2 > r * r) continue;
      const k = j * cols + i;
      field[k] = paint(field[k], Math.sqrt(d2), dx, dy);
    }
  }
}

function surfaceFeatures(field) {
  // Follow the actual mountain spine and the low country at the foot of its passes.
  for (const peak of crags) {
    const top = peak.inner ? 120 : 137 + 13 * peak.seed;
    brush(field, peak.x, peak.y, 840, (z, d) => Math.max(z, top * (1 - smooth(0, 840, d))));
  }
  const mountain = (x, y, r, top) =>
    brush(field, x, y, r, (z, d) => Math.min(150, Math.max(z, top * (1 - smooth(0.12 * r, r, d)) + (z - 70) * 0.2)));
  mountain(far(11500), far(2600), 1930, 145);
  mountain(15100, 18750, 1700, 108);
  mountain(3200, 20240, 1230, 87);
  // Sheltered towns and clearings. The roads inherit the surrounding grade outside the gates.
  const settle = (x, y, r, target) =>
    brush(field, x, y, r + 530, (z, d) => blend(target + 0.1 * z, z, smooth(r - 130, r + 530, d)));
  settle(far(1000), far(5060), 780, 16);
  settle(FACTIONS.sun.hold.x, FACTIONS.sun.hold.y, HOLD_R, 39);
  settle(FACTIONS.moon.hold.x, FACTIONS.moon.hold.y, HOLD_R, 78);
  settle(far(1780), far(2010), 320, 29);
  settle(21300, 20260, 235, 31);
  settle(15100, 18750, 235, 89);
  settle(8120, 20400, 235, 48);
  settle(3250, 19150, 235, 22);

  // Carve the three channels, tapering the banks into the terrain. Bridge crowns stand above water.
  for (const river of rivers) {
    for (let j = 0; j < river.points.length; j += 2) {
      const p = river.points[j],
        bed = 22 * (1 - clamp(p.y / world.h, 0, 1));
      brush(field, p.x, p.y, 740, (z, d) => Math.min(z, bed + 121 * smooth(p.w + 10, 740, d)));
    }
  }
  for (const b of bridges) {
    const bed = 22 * (1 - b.y / world.h);
    brush(field, b.x, b.y, 270, (z, d, dx, dy) => {
      const run = Math.abs(dx * b.ax + dy * b.ay),
        side = Math.abs(dy * b.ax - dx * b.ay);
      return Math.max(z, (bed + 12) * (1 - smooth(0, b.long + 85, run)) * (1 - smooth(40, 150, side)));
    });
  }

  // The Foxholt strand is the level tidal shelf leading into Skybreak's separate multi-floor geometry.
  const strand = [
    [27650, 22380],
    [28600, 21960],
    [29460, 21520],
    [29760, 20690],
    [30120, 19680],
    [30620, 19380],
    [31200, 19350],
    [32150, 19470],
    [32900, 19570],
  ];
  for (let i = 1; i < strand.length; i++) {
    const [x, y] = strand[i - 1],
      [a, b] = strand[i],
      steps = Math.ceil(Math.hypot(a - x, b - y) / 55);
    for (let k = 0; k <= steps; k++) brush(field, x + ((a - x) * k) / steps, y + ((b - y) * k) / steps, 328, () => 0);
  }
  for (let j = 0; j < rows; j++) {
    const y = (j - 2) * cell;
    if (y < 18480 || y > 22120) continue;
    const lo = Math.abs(y - 19700) < 405 ? 32600 : 33600;
    field.fill(0, j * cols + Math.ceil(lo / cell) + 2, j * cols + Math.floor(36700 / cell) + 3);
  }
}

function build(layer) {
  const field = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    const y = j * cell - apron;
    for (let i = 0; i < cols; i++) {
      const x = i * cell - apron;
      const z = worn(x, y, layer);
      field[j * cols + i] = clamp(!layer && x > W ? interior(x, y, z) : z, 0, 150);
    }
  }
  if (!layer) surfaceFeatures(field);

  // Separable distance transform. No point can rise more than 'rise' above a neighbour.
  for (let k = 0; k < field.length; k += cols) {
    for (let i = k + 1; i < k + cols; i++) field[i] = Math.min(field[i], field[i - 1] + rise);
    for (let i = k + cols - 2; i >= k; i--) field[i] = Math.min(field[i], field[i + 1] + rise);
  }
  for (let i = cols; i < field.length; i++) field[i] = Math.min(field[i], field[i - cols] + rise);
  for (let i = field.length - cols - 1; i >= 0; i--) field[i] = Math.min(field[i], field[i + cols] + rise);
  return field;
}

function row(f, i, u) {
  const a = f[i],
    b = f[i + 1],
    c = f[i + 2],
    d = f[i + 3];
  return (a + 4 * b + c + u * (3 * (c - a) + u * (3 * (a - 2 * b + c) + u * (d - a + 3 * (b - c))))) / 6;
}

// Single-valued base terrain. The deck and slopes of Skybreak are resolved separately by elevation.js.
export function landZ(x, y) {
  const layer = y < SKY - 1200 ? 0 : y < DEEP - 1200 ? 1 : 2;
  const f = (fields[layer] ??= build(layer));
  const u = clamp(x / cell, 0, cols - 5),
    v = clamp((y - layerY[layer]) / cell, 0, rows - 5);
  const i = Math.floor(u),
    j = Math.floor(v),
    k = (j + 1) * cols + i + 1,
    t = u - i,
    s = v - j;
  const a = row(f, k, t),
    b = row(f, k + cols, t),
    c = row(f, k + 2 * cols, t),
    d = row(f, k + 3 * cols, t);
  return (a + 4 * b + c + s * (3 * (c - a) + s * (3 * (a - 2 * b + c) + s * (d - a + 3 * (b - c))))) / 6;
}

const names = {
  verdant: 'Root stair',
  belfry: 'Bell walk',
  mine: 'Foundry ramp',
  maw: 'Choir ascent',
  warren: 'Burrow',
  rift: 'Crown descent',
};
export function landName(x, y) {
  if (y >= DEEP - 1200) return 'Underroads';
  if (y >= SKY - 1200) return 'Skyreach';
  const place = pocketAt(x, y);
  if (place === 'tide') return y > 8160 && x > west + 6140 ? 'Mercy decks' : 'Vesperra';
  if (place) return names[place];
  const z = landZ(x, y);
  if (z < 1) return 'Tidal shelf';
  if (z < 28) return 'Lowlands';
  if (z < 64) return 'Rolling hills';
  if (z < 99) return 'Uplands';
  return 'High ridge';
}
