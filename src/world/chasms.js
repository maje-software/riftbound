// Mainland and island fractures. Movement, approaches, the atlas and both banks use the same irregular outline.
import { deckAt } from './earthworks.js';
import { greatCuts, jumpPad, onShelf, onStone, surveyCut } from './crossings.js';
import { clamp, terrainHash, segmentHitsCircle } from '../core/math.js';
import { crownBounds, tideWall } from './tide.js';
import { DEEP, OVERWORLD_WIDTH } from '../core/constants.js';

// x, y, horizontal and vertical reach, suspension crossing (1; 2: its planks give way from time to time, world/faults.js).
// Sites are surveyed away from the roads, towns and caves.
// Geometry is independent of the campaign seed, like mountain passes. A new character sees the same crossings.
const sites = {
  forest: [
    [15020, 5700, 960, 330, 1],
    [15630, 14900, 670, 270, 2],
    [23630, 9700, 840, 535, 0, 1],
    [8020, 11650, 641, 442, 0, 2],
    [26520, 6720, 475, 270, 0],
    [8150, 21220, 702, 487, 0, 3],
    [23150, 7450, 204, 136, 0],
    [7520, 18660, 435, 275, 0],
    [19900, 11970, 210, 140, 0],
    [12800, 8390, 297, 192, 0],
    [13050, 15130, 238, 157, 0],
    [17500, 12440, 286, 186, 0],
    [16990, 17970, 307, 198, 0],
    [17870, 9980, 379, 241, 0],
    [20120, 19680, 255, 167, 0],
  ],
  claw: [
    [50510, 32690, 960, 330, 2],
    [62230, 37570, 670, 270, 1],
    [63500, 42520, 159, 109, 0],
    [57090, 43900, 161, 111, 0],
    [68860, 33110, 266, 174, 0],
    [59160, 41330, 237, 156, 0],
    [59880, 39540, 244, 160, 0],
  ],
  shadow: [
    [26520, 29650, 960, 330, 1],
    [27710, 11400, 670, 270, 1],
    [32630, 7900, 670, 270, 0],
    [28000, 32980, 475, 270, 0],
    [31890, 26630, 475, 270, 0],
    [30600, 17320, 475, 270, 0],
    [27120, 23050, 237, 156, 0],
    [27080, 26580, 414, 262, 0],
    [35820, 2350, 265, 173, 0],
    [28770, 6120, 301, 195, 0],
    [31480, 23180, 383, 244, 0],
    [25450, 3340, 245, 161, 0],
    [35560, 19460, 256, 168, 0],
    [30560, 19580, 411, 261, 0],
    [32160, 2030, 223, 148, 0],
  ],
  ashfall: [
    [10940, 34980, 960, 330, 2],
    [21740, 37140, 670, 270, 1],
    [18940, 33630, 670, 270, 0],
    [13270, 37380, 475, 270, 0],
    [13320, 47090, 475, 270, 0],
    [22300, 45220, 475, 270, 0],
    [24180, 46980, 437, 276, 0],
    [10700, 45470, 255, 167, 0],
    [18000, 43500, 344, 220, 0],
    [13030, 41620, 213, 142, 0],
    [21660, 47460, 393, 250, 0],
    [23510, 43510, 208, 139, 0],
    [11960, 44050, 211, 141, 0],
    [15120, 42290, 325, 209, 0],
    [17370, 39160, 220, 146, 0],
  ],
  cinder: [
    [11610, 24270, 960, 330, 1],
    [4890, 28470, 670, 270, 1],
    [23660, 27670, 670, 270, 0],
    [19930, 28170, 475, 270, 0],
    [23590, 30490, 475, 270, 0],
    [18180, 22880, 475, 270, 0],
    [10870, 31200, 428, 271, 0],
    [14150, 25190, 211, 141, 0],
    [7950, 25750, 424, 268, 0],
    [14140, 31610, 240, 158, 0],
    [7440, 30210, 276, 180, 0],
    [21400, 24270, 315, 203, 0],
    [1860, 30170, 458, 270, 0],
    [15980, 32710, 227, 150, 0],
    [3070, 23290, 448, 270, 0],
  ],
  pale: [
    [41970, 3810, 960, 330, 1],
    [42900, 17010, 670, 270, 2],
    [37270, 4140, 670, 270, 0],
    [40650, 15380, 475, 270, 0],
    [35260, 29630, 475, 270, 0],
    [41540, 31710, 475, 270, 0],
    [38110, 20320, 330, 212, 0],
    [46760, 15350, 321, 207, 0],
    [36490, 17660, 289, 187, 0],
    [37680, 14130, 396, 252, 0],
    [36350, 25560, 273, 178, 0],
    [42440, 26230, 270, 176, 0],
    [39710, 22330, 232, 153, 0],
    [41450, 34170, 204, 136, 0],
    [45420, 18150, 213, 142, 0],
  ],
  abyss: [
    [2050, 3720, 960, 330, 1],
    [20740, 2580, 670, 270, 2],
    [10280, 5880, 670, 270, 0],
    [23440, 4800, 276, 180, 0],
    [9910, 1200, 209, 139, 0],
    [13030, 3670, 240, 158, 0],
    [6700, 2470, 292, 189, 0],
    [23250, 2990, 152, 105, 0],
    [7540, 4660, 172, 117, 0],
    [4530, 4410, 166, 114, 0],
    [4640, 2650, 176, 120, 0],
    [18400, 4290, 265, 173, 0],
    [12000, 1450, 212, 141, 0],
    [21500, 4660, 178, 121, 0],
    [15240, 3090, 235, 155, 0],
  ],
  glass: [
    [56840, 24480, 960, 330, 1],
    [62230, 32340, 670, 270, 1],
    [61820, 12110, 670, 270, 0],
    [59110, 3550, 475, 270, 0],
    [60750, 29440, 475, 270, 0],
    [52940, 5530, 475, 270, 0],
    [54270, 7690, 211, 141, 0],
    [58750, 30710, 447, 270, 0],
    [52830, 1630, 232, 153, 0],
    [57560, 17060, 411, 261, 0],
    [59290, 13390, 319, 205, 0],
    [58930, 8980, 314, 202, 0],
    [54250, 24210, 261, 171, 0],
    [54920, 3500, 271, 177, 0],
    [53290, 29620, 372, 237, 0],
  ],
  plains: [
    [5920, 15650, 960, 330, 1],
    [2860, 20110, 222, 147, 0],
    [4730, 20300, 228, 151, 0],
    [1050, 15550, 166, 114, 0],
    [4830, 9420, 233, 154, 0],
    [1240, 18490, 222, 147, 0],
    [3000, 11690, 265, 173, 0],
  ],
  glade: [
    [37770, 36190, 960, 330, 1],
    [49310, 38250, 670, 270, 1],
    [47400, 40210, 670, 270, 0],
    [39120, 46010, 475, 270, 0],
    [44950, 33990, 475, 270, 0],
    [40480, 41640, 475, 270, 0],
    [43990, 45610, 315, 203, 0],
    [42160, 46480, 323, 208, 0],
    [37840, 43530, 215, 143, 0],
    [41000, 38750, 404, 256, 0],
    [45870, 37880, 337, 216, 0],
    [36200, 32970, 426, 270, 0],
    [49290, 41910, 352, 225, 0],
    [46120, 43220, 185, 125, 0],
    [42250, 43430, 282, 183, 0],
  ],
  spore: [
    [50520, 19900, 960, 330, 1],
    [51100, 10710, 670, 270, 2],
    [42050, 29250, 670, 270, 0],
    [46830, 20620, 475, 270, 0],
    [54230, 18150, 475, 270, 0],
    [49380, 25500, 475, 270, 0],
    [50700, 27450, 367, 234, 0],
    [46400, 23270, 396, 252, 0],
    [43330, 9640, 392, 249, 0],
    [45820, 31730, 207, 138, 0],
    [48140, 27590, 287, 186, 0],
    [54760, 14650, 213, 142, 0],
    [46070, 12600, 437, 276, 0],
    [51610, 16060, 331, 213, 0],
    [47740, 32060, 247, 162, 0],
  ],
  cairn: [
    [22640, 40130, 960, 330, 1],
    [32090, 32730, 670, 270, 1],
    [26570, 37690, 670, 270, 0],
    [32950, 47030, 475, 270, 0],
    [32440, 39360, 475, 270, 0],
    [30060, 39870, 475, 270, 0],
    [26250, 44010, 293, 190, 0],
    [32100, 35490, 333, 214, 0],
    [37200, 40380, 397, 252, 0],
    [30310, 45580, 284, 184, 0],
    [34660, 43690, 380, 242, 0],
    [34420, 35120, 258, 169, 0],
    [35310, 38630, 214, 142, 0],
    [31600, 43650, 331, 213, 0],
    [24210, 35890, 386, 246, 0],
  ],
  march: [
    [62300, 26630, 960, 330, 1],
    [71460, 13720, 670, 270, 2],
    [65510, 16310, 670, 270, 0],
    [63160, 2470, 475, 270, 0],
    [68260, 28310, 475, 270, 0],
    [70270, 8470, 475, 270, 0],
    [61010, 23660, 444, 270, 0],
    [65580, 22720, 257, 168, 0],
    [61470, 4850, 291, 189, 0],
    [69800, 31350, 298, 193, 0],
    [71710, 32960, 250, 164, 0],
    [62940, 21000, 293, 190, 0],
    [68030, 10170, 327, 210, 0],
    [67300, 24060, 388, 247, 0],
    [70520, 29600, 211, 141, 0],
  ],
  isle: [
    [8790, 40230, 960, 330, 1],
    [2700, 41580, 670, 270, 1],
    [4480, 39420, 670, 270, 0],
    [9780, 47160, 160, 110, 0],
    // The two offshore sand skerries are landing beaches, clear down to the tide line.
    [7350, 42330, 159, 109, 0],
  ],
};
const coastal = [
  ['isle', 82821, 11448, 567, 241, 1],
  ['isle', 82384, 14466, 476, 198],
  ['plains', 85705, 13974, 525, 199],
  ['plains', 87002, 11649, 642, 237, 1],
  ['plains', 85664, 10947, 452, 225],
  ['forest', 90647, 14216, 636, 236, 1],
  ['forest', 89565, 12403, 520, 210],
  ['forest', 86237, 15263, 490, 240],
  ['forest', 88711, 17317, 526, 246],
  ['cairn', 87008, 9383, 437, 187],
  ['cairn', 89001, 9939, 467, 210],
  ['cinder', 94171, 13125, 405, 162],
  ['cinder', 92939, 10334, 531, 214],
  ['cinder', 91019, 10573, 401, 182],
  ['shadow', 95088, 12028, 361, 139],
  ['shadow', 96384, 9374, 529, 220, 1],
  ['shadow', 94473, 8882, 442, 180],
];
function fracture(zone, [x, y, rx, ry, span, maze], great) {
  const seed = (x * 37 + y * 67) | 0,
    rnd = (i) => terrainHash(seed, i, 314159);
  const n = 2 * Math.ceil(rx / (32 + rnd(1) * 14)),
    step = (2 * rx) / n;
  const north = [],
    south = [];
  const pitch = (rnd(2) - 0.5) * 0.67,
    bend = rnd(3) * 6.28;
  const broad = great || maze;
  const pit = rx < 390,
    ridge = rnd(5) > 0.5;
  for (let i = 0; i <= n; ++i) {
    const u = (2 * i) / n - 1,
      v = x + rx * u;
    const taper = Math.pow(Math.max(0, 1 - u * u), pit ? 0.46 : 0.67);
    const kink = 0.19 * Math.sin(u * 5 + bend) + 0.075 * Math.sin(u * 12 - bend);
    const bendU = (Math.sign(u) * Math.max(0, Math.abs(u) - 0.18)) / 0.82;
    const mid = broad
      ? 0.16 * Math.sin(bendU * 5 + bend) + 0.07 * Math.sin(bendU * 11)
      : pitch * u + (pit ? 0.36 : 1) * kink * taper + 0.06 * (rnd(i + 30) - 0.5);
    const thick = broad
      ? taper * (0.69 + 0.13 * Math.sin(bendU * 9) + 0.07 * Math.cos(bendU * 17 + bend))
      : taper * ((pit ? 0.83 : 0.6) + 0.12 * Math.sin(u * 7 + bend) + 0.07 * Math.sin(u * 5 - bend));
    const tooth = (side) =>
      broad ? 1 + (Math.abs(u) < 0.18 ? 0.03 : 0.1) * (rnd(i + side * 110) - 0.5) : 0.86 + 0.26 * rnd(i + side * 110);
    const edge = (side) => y + ry * clamp(mid + side * thick * tooth(side), -1, 1);
    north.push([v, edge(-1)]);
    south.push([v, edge(1)]);
  }
  const points = north.concat(south.slice(1, -1).reverse());
  let bridge = null;
  if (span) {
    const bank = north.filter(([u]) => Math.abs(u - x) < 115).map(([, v]) => v);
    const toe = south.filter(([u]) => Math.abs(u - x) < 115).map(([, v]) => v);
    const material = ['cinder', 'shadow', 'ashfall', 'march', 'abyss', 'cairn', 'glass'].includes(zone) ? 'cobble' : 'wood';
    bridge = { x, material, top: Math.min(...bank) - 62, bottom: Math.max(...toe) + 62, wide: 64, fragile: span === 2 };
  }
  const c = { x, y, rx, ry, zone, maze, bridge, points, north, south, n, step, seed, pit, ridge, coastal: x > OVERWORLD_WIDTH };
  surveyCut(c, section, great);
  return c;
}
export const chasms = [
  ...Object.entries(sites).flatMap(([zone, list]) => list.map((o) => fracture(zone, o))),
  ...coastal.map(([zone, ...o]) => fracture(zone, o)),
  ...greatCuts.map(([zone, site, name]) => fracture(zone, site, name)),
];
const key = (x, y) => Math.floor(x / 512) + Math.floor(y / 512) * 256;
const grid = new Map();
for (const c of chasms) {
  const { x, y, rx, ry } = c;
  for (let i = Math.floor((x - rx - 512) / 512); i <= Math.floor((x + rx + 512) / 512); i++)
    for (let j = Math.floor((y - ry - 512) / 512); j <= Math.floor((y + ry + 512) / 512); j++) {
      const k = i + j * 256;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(c);
    }
}
function interpolate(a, b, k) {
  return a[1] + (b[1] - a[1]) * k;
}
function section(c, x, side) {
  const d = clamp((x - c.x + c.rx) / c.step, 0, c.n);
  const i = Math.min(c.n - 1, Math.floor(d));
  const bank = side < 0 ? c.north : c.south;
  return interpolate(bank[i], bank[i + 1], d - i);
}
export function overChasm(c, x, y, r = 0) {
  if (Math.abs(x - c.x) > c.rx + r || Math.abs(y - c.y) > c.ry + r) return false;
  if (Math.abs(x - c.x) <= c.rx && y >= section(c, x, -1) && y <= section(c, x, 1)) return true;
  if (!r) return false;
  const start = Math.max(0, Math.floor((x - r - c.x + c.rx) / c.step));
  const end = Math.min(c.n - 1, Math.floor((x + r - c.x + c.rx) / c.step));
  for (let i = start; i <= end; i++) {
    const a = c.north[i],
      b = c.north[i + 1],
      u = c.south[i],
      v = c.south[i + 1];
    if (segmentHitsCircle(a[0], a[1], b[0], b[1], x, y, r) || segmentHitsCircle(u[0], u[1], v[0], v[1], x, y, r)) return true;
  }
  return false;
}
// The Underroads register their round shafts here during setup. Keep this registry
// separate from the surface mesh and use the same lip for movement, falls and network validation.
export const cavePits = [];
export function cavePitAt(x, y, padding = 0) {
  if (y < DEEP) return;
  for (const pit of cavePits) {
    if ((x - pit.x) ** 2 + (y - pit.y) ** 2 < (pit.r + padding) ** 2) return pit;
  }
}
// Only walking checks let a traveller use the bridge. Keep all props away from its landings.
export function nearChasm(x, y, r = 0) {
  const found = r > 380 ? chasms : grid.get(key(x, y));
  if (found)
    for (const c of found) {
      if (c.launch && Math.abs(x - c.launch.x) < 110 + r && Math.abs(y - c.launch.y) < 118 + r) return true;
      if (c.steps && Math.abs(x - c.x) < 164 + r && Math.abs(y - c.y) < c.ry + 140 + r) return true;
      if (c.bridge && Math.abs(x - c.x) < 96 + r && y > c.bridge.top - 100 - r && y < c.bridge.bottom + 100 + r) return true;
      if (overChasm(c, x, y, r)) return true;
    }
  return false;
}
function hasFloor(c, x, y, r) {
  if (onShelf(c, x, y, r)) return true;
  if (c.bridge && Math.abs(x - c.x) <= c.bridge.wide - r) return true;
  if (c.steps && Math.abs(x - c.x) < 200) for (const p of c.steps) if (onStone(p, x, y, r)) return true;
  return false;
}
export function crossingAt(x, y) {
  const found = grid.get(key(x, y));
  if (found)
    for (const c of found) {
      const pad = jumpPad(c, x, y);
      if (pad) return pad;
    }
}
export function openCut(x, y) {
  const found = grid.get(key(x, y));
  if (found) for (const c of found) if (c.launch && overChasm(c, x, y) && !hasFloor(c, x, y, 0)) return c.launch;
}
export function inChasm(x, y, r = 0) {
  if (deckAt(x, y)) return false;
  if (y >= DEEP) return !!cavePitAt(x, y, r * 0.5);
  if (x > OVERWORLD_WIDTH && crownBounds(x, y)) return tideWall(x, y, r);
  const found = r > 512 ? chasms : grid.get(key(x, y));
  if (found)
    for (const c of found) {
      if (hasFloor(c, x, y, r)) continue;
      if (overChasm(c, x, y, r)) return true;
    }
  return false;
}
export function onRopeBridge(x, y, r = 0) {
  const found = grid.get(key(x, y));
  if (found)
    for (const { bridge: b } of found) if (b && Math.abs(x - b.x) <= b.wide - r && y >= b.top && y <= b.bottom) return b.material;
  return false;
}

// Nearest walkable crossing for pursuit. Approach from the bank before turning along a bridge or around the tip.
export function chasmRoute(from, to) {
  const found = grid.get(key(from.x, from.y));
  if (!found) return to;
  const dx = to.x - from.x,
    dy = to.y - from.y,
    r = from.r || 14;
  const length = Math.hypot(dx, dy);
  if (length < 8) return to;
  for (const c of found) {
    if (Math.abs(c.x - from.x) > c.rx + 420 || Math.abs(c.y - from.y) > c.ry + 420) continue;
    const b = c.bridge && c.bridge.wide > r + 7 ? c.bridge : null;
    const side = (p) => (p.y < (section(c, p.x, -1) + section(c, p.x, 1)) / 2 ? -1 : 1);
    const goal = side(to);
    if (b && Math.abs(c.x - from.x) <= b.wide - r && from.y > b.top && from.y < b.bottom) {
      if (Math.abs(to.x - c.x) <= b.wide - r) return to;
      return { x: c.x, y: goal < 0 ? b.top - 25 : b.bottom + 25 };
    }
    let blocked = false;
    for (let d = 12; d <= Math.min(length, 360); d += 22) {
      const x = from.x + (dx * d) / length,
        y = from.y + (dy * d) / length;
      if (b && Math.abs(x - c.x) <= b.wide - r) continue;
      if (overChasm(c, x, y, r + 3)) {
        blocked = true;
        break;
      }
    }
    if (!blocked) continue;
    const bank = side(from),
      left = c.x - c.rx - 58 - r,
      right = c.x + c.rx + 58 + r;
    const detour = (x) => Math.abs(x - from.x) + Math.abs(x - to.x);
    let cross = detour(left) < detour(right) ? left : right;
    if (b && detour(c.x) <= detour(cross)) cross = c.x;
    if (goal === bank) cross = to.x;
    const x = from.x + clamp(cross - from.x, -74, 74);
    if (Math.abs(from.x - cross) < (cross === left || cross === right ? 46 : 22))
      return { x: cross, y: section(c, cross, goal) + goal * (r + 106) };
    const a = section(c, x, bank),
      d = section(c, from.x, bank),
      m = section(c, (x + from.x) / 2, bank);
    return { x, y: bank * (Math.max(bank * a, bank * d, bank * m) + r + 88) };
  }
  return to;
}
