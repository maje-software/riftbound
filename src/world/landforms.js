// Fixed terrain shared by walking, aim and hill shading. Never reads the simulation's random state.
import { uplink } from './helix.js';
import { skylights, shelfHeight, apronDistance } from './crossings.js';
import { citadel, ramp } from './citadel.js';
import { terraces, terraceWeight } from './terraces.js';
import { scarps, lip, nearbyRims } from './scarps.js';
import { provinces } from './provinces.js';
import { villages } from './coast.js';
import {
  DEEP,
  FAR_ROOMS,
  HEARTHMERE,
  OVERWORLD_WIDTH as W,
  POCKETS,
  SKY,
  SOUTHLANDS,
  far,
  pocketAt,
  world,
} from '../core/constants.js';
import { clamp, terrainNoise as noise, terrainSmooth as smooth } from '../core/math.js';
import { crags } from './gloam.js';
import { rivers, bridges } from './rivers.js';
import { coast, inlandDistance, land, west, decks, rooms, shore, wreckAt } from './tide.js';
import { FACTIONS, HOLD_R } from './front.js';

// Values at lattice points are cubic B-spline controls. Every derivative along an axis is a
// weighted average of adjacent differences, so a 22/80 cap bounds the full grade by 0.389.
// Two controls of padding surround the map. We allocate the three layers independently.
const cell = 80,
  rise = 22,
  apron = 2 * cell;
const cols = Math.ceil((W + 24600) / cell) + 5,
  rows = Math.ceil(world.h / cell) + 5;
const fields = [],
  layerY = [0, SKY, DEEP];
const blend = (a, b, t) => a + (b - a) * t;

// The Foxholt route is shared with the atlas and the vegetation clearance pass.
export const strand = [
  [55340, 44534],
  [57120, 43642],
  [58920, 43040],
  [59520, 41380],
  [60240, 39360],
  [61240, 38760],
  [62400, 38700],
  [64300, 38940],
  [65750, 39250],
  [65750, 39350],
  [65800, 39400],
];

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
    smooth(18600, 27200, x) * (1 - smooth(42000, 47800, x)) + 0.75 * smooth(49600, 54800, x) * (1 - smooth(60000, 65200, x));
  const rugged = Math.max(
    ranges * (1 - smooth(SOUTHLANDS - 2400, SOUTHLANDS + 3000, y)),
    1 - smooth(2400, 7000, y),
    smooth(19600, 24200, y) * (1 - smooth(31400, 35000, y)) * (1 - smooth(20000, 24000, x)),
  );
  const relief = smooth(0.16, 0.84, roll);
  return 8 + 92 * relief + 29 * (knoll - 0.5) + rugged * (43 * fold + 14 * (grit - 0.5));
}

// Long ramps between the built floors keep rooms clear for the bosses' warned attacks.
// The two flights of the Maw run north. The other galleries run west to east. The rock between two rooms gets the floor of one
// of them, so that the smoothed height field has no step at a wall.
function interior(x, y, z) {
  const dx = x - W;
  let floor;
  if (x < FAR_ROOMS) {
    if (pocketAt(x, y) === 'aerie') return 28;
    if (y < POCKETS.mine.bottom) floor = 12 + 78 * smooth(1750, 2540, dx);
    else if (y < POCKETS.verdant.bottom) floor = 12 + 46 * smooth(1480, 2030, dx) + 47 * smooth(2620, 3160, dx);
    else if (y < 11100) floor = 12 + 39 * smooth(0, 640, 10050 - y) + 54 * smooth(0, 485, 8760 - y);
    else if (y < 14300) floor = 10 + 35 * smooth(1420, 2050, dx) + 46 * smooth(2510, 3200, dx);
    else floor = 84 - 56 * smooth(1490, 2100, dx) + 83 * smooth(2590, 3270, dx);
  } else if (y > 20000) {
    floor = 106 - 42 * smooth(rooms[0].x + 948, rooms[1].x - 988, x) - 57 * smooth(rooms[1].x + 988, rooms[2].x - 1068, x);
  } else if (wreckAt(x, y)) {
    floor = 5 + 32 * smooth(decks[0].x + 625, decks[1].x - 625, x) + 35 * smooth(decks[1].x + 625, decks[2].x - 625, x);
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
    // Wide tidal flats, wooded interior and Gullspire's higher granite benches. Buildings
    // stand on graded pads and the rock shelves above the bays provide the sharp changes.
    const inlandRise = smooth(0.03, 0.78, inland);
    const height = (12 + z * 0.28 + 48 * smooth(11800, 8400, y) + 17 * smooth(west + 8600, west + 14400, x)) * inlandRise;
    return height;
  }
  // Masonry has no random hills. Retain the designed changes of level between chambers.
  return floor;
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

// Broad features go in first, before carving passes, grading towns or cutting rivers.
// Preserve a little of the local stone texture on each bench. All of this work runs
// once, only on the controls of the field, so walking and aim still cost four row samples.
function tieredGround(field, layer) {
  for (const t of terraces) {
    if (layer !== t.layer) continue;
    brush(field, t.x, t.y - layerY[layer], t.radius, (z, d, dx, dy) => {
      const x = t.x + dx,
        y = t.y + dy;
      let w = terraceWeight(t, x, y);
      if (!w) return z;
      if (x > W) {
        const land = coast(x, y);
        if (!land) return z;
        w *= smooth(18, 296, inlandDistance(land, x, y));
      }
      return blend(z, Math.min(149, t.level + clamp(z - 66, -60, 60) * 0.082), w);
    });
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
  mountain(30200, 37500, 1700, 108);
  mountain(6400, 40480, 1230, 87);
  // Cut connected valleys into the old rolling hills. Their floor is low at the exposed
  // toe and rises into a steady, shaded approach from the south, with an easy climb through the cut.
  for (const s of scarps) {
    const grade = s.coastal ? (s.kind === 'coast' ? 34 : 18) : s.kind === 'snow' ? 46 : s.kind === 'lava' ? 35 : 27;
    brush(field, s.x, s.y, 1580, (z, d, dx, dy) => {
      const u = Math.abs(dx),
        v = s.y + dy - lip(s, s.x + dx);
      const taper = (1 - smooth(s.span - 120, s.span + 440, u)) * (1 - smooth(300, 940, v));
      const valley = grade + Math.min(1, Math.abs(v - 220) / 640) * 19 + smooth(225, 690, u) * 6;
      // Transfer the rise from the steep rock lip to the underlying hill as
      // the shelf fans out north. This keeps its back from dipping into a trench.
      const climb = smooth(370, 984, -v);
      const toe = Math.min(s.coastal ? z + 6 : 200, valley + z * 0.11);
      return blend(z, blend(toe, z, climb), taper);
    });
  }
  for (const [i, v] of villages.entries()) {
    const r = i === 0 ? 995 : 280;
    brush(field, v.x, v.y, r + 225, (z, d) => blend(v.grade, z, smooth(r - 60, r + 225, d)));
  }
  // Sheltered towns and clearings. The roads inherit the surrounding grade outside the gates.
  const settle = (x, y, r, target) =>
    brush(field, x, y, r + 530, (z, d) => blend(target + 0.1 * z, z, smooth(r - 130, r + 530, d)));
  brush(field, 2260, 10340, 1250, (z, d) => blend(26, z, smooth(930, 1250, d)));
  // Small settlements level their own streets. A capital's broad apron would cut through neighbouring plateaus.
  for (const p of provinces) {
    brush(field, p.x, p.y, p.r + 175, (z, d) => blend(p.grade + 0.1 * z, z, smooth(p.r - 50, p.r + 175, d)));
  }
  settle(HEARTHMERE.x, HEARTHMERE.y, 1450, 16);
  settle(FACTIONS.sun.hold.x, FACTIONS.sun.hold.y, HOLD_R, 39);
  settle(FACTIONS.moon.hold.x, FACTIONS.moon.hold.y, HOLD_R, 78);
  settle(far(1780), far(2010), 320, 29);
  settle(42600, 40520, 235, 31);
  settle(30200, 37500, 235, 89);
  settle(16240, 40800, 235, 48);
  settle(6500, 38300, 235, 22);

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
    brush(field, b.x, b.y, Math.max(270,b.long+290), (z, d, dx, dy) => {
      const run = Math.abs(dx * b.ax + dy * b.ay),
        side = Math.abs(dy * b.ax - dx * b.ay);
      if(b.long>250){
        const deck=bed+13+36*(1-smooth(0,b.long,run));
        return blend(deck,z,Math.max(smooth(58,186,side),smooth(b.long-8,b.long+260,run)));
      }
      return Math.max(z, (bed + 12) * (1 - smooth(0, b.long + 85, run)) * (1 - smooth(40, 150, side)));
    });
  }

  // The Foxholt strand is the level tidal shelf leading into Skybreak's separate multi-floor geometry.
  for (let i = 1; i < strand.length; i++) {
    const [x, y] = strand[i - 1],
      [a, b] = strand[i],
      steps = Math.ceil(Math.hypot(a - x, b - y) / 55);
    for (let k = 0; k <= steps; k++) brush(field, x + ((a - x) * k) / steps, y + ((b - y) * k) / steps, 328, () => 0);
  }
  for (let j = 0; j < rows; j++) {
    const y = (j - 2) * cell;
    if (y < 38180 || y > 41820) continue;
    const lo = Math.abs(y - 39400) < 405 ? 65500 : 66500;
    field.fill(0, j * cols + Math.ceil(lo / cell) + 2, j * cols + Math.floor(69600 / cell) + 3);
  }
}

function build(layer) {
  const field = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    const y = j * cell - apron;
    for (let i = 0; i < cols; i++) {
      const x = i * cell - apron;
      // Flight and cave maps end at the mainland. Beyond the apron the ground goes on level: left at 0, the slope limit
      // below would pull the whole east rim down to it.
      if (layer && x > W + apron) {
        field.fill(field[j * cols + i - 1], j * cols + i, (j + 1) * cols);
        break;
      }
      const z = worn(x, y, layer);
      field[j * cols + i] = clamp(!layer && x > W ? interior(x, y, z) : z, 0, 150);
    }
  }
  tieredGround(field, layer);
  if (!layer) surfaceFeatures(field);
  if (layer === 2) {
    // Catch daylight on the upper shelves. Outside the lip these descend into
    // the old hills, with the same slope bound as the rest of the terrain.
    for (const o of skylights) {
      brush(field, o.x, o.y, Math.hypot(o.rx + 1040, o.ry + 1040), (z, d, dx, dy) => {
        const distance = apronDistance(o, o.x + dx, o.y + dy);
        return blend(shelfHeight + (z - 50) * 0.11, z, smooth(105, 1010, distance));
      });
    }
    // Blackwake's oval measures 562 by 395 from its centre. Leave room for the
    // ground mesh and two spline controls past every edge. Grade the apron
    // down to the surrounding roads within the same neighbour limit as hills.
    brush(field, citadel.x, citadel.y - DEEP - 185, 1660, (z, d, dx, dy) => {
      const y = dy - 185;
      const edge = Math.hypot(Math.max(0, Math.abs(dx) - 790), Math.max(0, Math.abs(dy) - 620));
      const plaza = Math.max(z, 148 - (rise / cell) * edge);
      // Force a straight cross-section under both rails, then blend the low
      // end into the road. The northern plaza stays level through the gates.
      const road = 148 - 0.27 * clamp(y - 368, 0, ramp.apron - 368);
      const weight = (1 - smooth(488, 870, Math.abs(dx))) * (1 - smooth(ramp.apron + 24, 1290, y));
      return y < 0 ? plaza : blend(plaza, road, weight);
    });
  }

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

// The heights of the sky and of the caves are asked for by whoever first goes there, and working them out takes a tenth of a
// second each. main.js calls this when nothing else is going on: it prepares one that is missing, and says whether it did.
export function prepareHeights() {
  const layer = layerY.findIndex((_, i) => !fields[i]);
  if (layer < 0) return false;
  fields[layer] = build(layer);
  return true;
}
// Single-valued base terrain. The deck and slopes of Skybreak are resolved separately by elevation.js.
export function landZ(x, y) {
  if (x > FAR_ROOMS && y >= POCKETS.archive.top && y <= POCKETS.corsair.bottom) {
    const room = pocketAt(x, y);
    if (['beacon', 'briar', 'archive', 'hemon', 'helix', 'corsair'].includes(room)) return 0;
  }
  // These are level interior floors and hand-built water levels, outside the mainland height field.
  if (x > W && x <= FAR_ROOMS && y > POCKETS.highcourt.top && y < POCKETS.weir.bottom) return 0;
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
  const bed = (a + 4 * b + c + s * (3 * (c - a) + s * (3 * (a - 2 * b + c) + s * (d - a + 3 * (b - c))))) / 6;
  if (layer !== 1 || Math.abs(x - uplink.x) > 820 || Math.abs(y - uplink.y) > 820) return bed;
  // One machined landing surface, blended into the sky height field outside the dock.
  return 64 + (bed - 64) * smooth(510, 820, Math.hypot(x - uplink.x, y - uplink.y));
}

// By pocket (core/constants.js pocketAt()).
const names = {
  verdant: 'Root stair',
  belfry: 'Bell walk',
  aerie: 'Basalt chamber',
  mine: 'Foundry ramp',
  maw: 'Choir ascent',
  warren: 'Burrow',
  archive: 'The Hollow Archive',
  hemon: 'The Blood Court',
  corsair: 'Pirate deck',
  beacon: 'Gullwatch Lantern',
  briar: 'Dewthorn Grotto',
  rift: 'Crown descent',
  highcourt: 'Stagheart Palace',
  mooncourt: 'Palace of Tides',
  isle: 'Bellwake Isle',
  weir: 'The Glass Weir',
};
export function landName(x, y) {
  const rim = nearbyRims(x, y)?.find((s) => Math.abs(x - s.x) < s.span && Math.abs(y - lip(s, x)) < 320);
  if (rim) return rim.name;
  // The survey reads the last exposed contour, skipping ground replaced by
  // a river or settlement. Keep this lookup outside the walking and aim paths.
  const z = landZ(x, y);
  for (let i = terraces.length - 1; i >= 0; i--) {
    const t = terraces[i];
    if (Math.abs(x - t.x) > t.radius || Math.abs(y - t.y) > t.radius || Math.abs(z - t.level) > 16) continue;
    if (terraceWeight(t, x, y) > 0.65) return t.name;
  }
  if (y >= DEEP - 1200) return 'Underroads';
  if (y >= SKY - 1200) return 'Skyreach';
  const place = pocketAt(x, y);
  if (place === 'tide') return wreckAt(x, y) ? 'Mercy decks' : 'Vesperra';
  if (place) return names[place];
  if (z < 1) return 'Tidal shelf';
  if (z < 28) return 'Lowlands';
  if (z < 64) return 'Rolling hills';
  if (z < 99) return 'Uplands';
  return 'High ridge';
}
