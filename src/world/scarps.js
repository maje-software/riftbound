// Authored escarpments. North shelves drain towards the south, with a walkable saddle cut into each rim.
import { terrainSmooth as smooth } from '../core/math.js';
import { west } from './tide.js';

// Centre of the cut, half span, clear half width, rise, longitudinal tilt, stone, place.
export const scarps = [
  [4000, 13040, 514, 111, 67, -0.08, 'meadow', 'Shepherd’s Fold'],
  [11000, 10200, 742, 132, 66, 0.12, 'autumn', 'Briarfall Rise'],
  [10000, 19400, 810, 152, 61, -0.09, 'moss', 'The Reed Steps'],
  [19520, 17680, 578, 103, 65, -0.16, 'crystal', 'Moonglass Fault'],
  [8400, 27400, 752, 124, 83, 0.15, 'lava', 'Furnace Gully'],
  [18400, 30400, 716, 146, 70, -0.11, 'lava', 'Cinder Run'],
  [24880, 18960, 552, 110, 72, 0.14, 'dusk', 'The Violet Stair'],
  [30800, 28000, 719, 132, 86, -0.03, 'dusk', 'Nightfall Scar'],
  [39800, 13200, 788, 128, 90, -0.15, 'snow', 'Rimewatch Pass'],
  [41800, 24200, 752, 156, 73, 0.16, 'snow', 'Frostwater Basin'],
  [49400, 16200, 810, 157, 74, 0.1, 'spore', 'Lantern Gorge'],
  [46600, 26200, 751, 117, 63, -0.14, 'spore', 'The Fungal Shelf'],
  [57480, 13720, 831, 148, 80, 0.13, 'ochre', 'Amber Ravine'],
  [58600, 26200, 705, 102, 76, -0.12, 'ochre', 'Sunstone Break'],
  [65600, 21800, 782, 119, 72, -0.02, 'bone', 'The Bone Cut'],
  [68400, 12400, 679, 113, 82, 0.17, 'bone', 'Warden’s Fall'],
  [16800, 38200, 725, 142, 76, -0.08, 'lava', 'Ashfall Steps'],
  [28200, 40200, 727, 138, 83, -0.13, 'slate', 'The Cairn Road'],
  [41200, 37360, 715, 119, 64, 0.14, 'moss', 'Thornwater Dell'],
  [west + 7500, 10488, 550, 140, 67, 0.04, 'coast', 'Gullspire Bluffs'],
  [west + 5220, 13060, 523, 132, 67, 0.11, 'autumn', 'The Honeycomb'],
  [west + 11160, 13270, 637, 163, 65, -0.08, 'coral', 'Redglass Shelf'],
  // Secondary cuts around the western farms and the coast.
  [2710, 14220, 620, 103, 77, 0.11, 'meadow', 'The Crook'],
  [5750, 18850, 684, 135, 72, -0.12, 'meadow', 'Oat Road'],
  [8740, 7030, 793, 138, 89, 0.15, 'autumn', 'The Copper Path'],
  [9120, 13240, 912, 128, 92, -0.05, 'moss', 'Wren Hollow'],
  [14890, 8150, 756, 117, 75, 0.16, 'moss', 'Windfall'],
  [14940, 16290, 872, 118, 79, -0.08, 'crystal', 'The Amber Seal'],
  [8620, 2910, 692, 108, 83, 0.06, 'snow', 'Rimed Scar'],
  [15430, 2270, 642, 103, 67, -0.03, 'lava', 'Thawing Scar'],
  [20160, 7450, 921, 161, 91, 0.13, 'snow', 'The Oxbow'],
  // Broken caldera rims, the Gloamspine and the ice shelf.
  [3950, 30250, 648, 104, 71, -0.09, 'lava', 'Magma Drain'],
  [7830, 24360, 807, 131, 80, 0.09, 'lava', 'Hammerfall'],
  [13010, 27830, 974, 150, 85, -0.15, 'lava', 'Warm Ash'],
  [17890, 25320, 818, 113, 83, 0.12, 'lava', 'Coal Run'],
  [31180, 4990, 808, 142, 98, -0.02, 'dusk', 'The Dark Horn'],
  [25810, 12750, 683, 112, 65, 0.06, 'dusk', 'Shrike’s Step'],
  [28550, 16120, 918, 141, 91, -0.12, 'dusk', 'Black Salt'],
  [26580, 28200, 710, 101, 84, 0.07, 'dusk', 'Weeping Hill'],
  [38930, 5400, 841, 112, 94, -0.1, 'snow', 'Ice Wall'],
  [37280, 10460, 722, 125, 80, 0.16, 'snow', 'Winter Walk'],
  [41950, 18640, 760, 137, 71, 0.01, 'snow', 'Deep Furrow'],
  [37190, 28600, 923, 152, 99, -0.14, 'snow', 'Glacier Gate'],
  // Cliffs of the Meridian, fungal forests and chalk inlets.
  [49420, 10780, 765, 132, 75, 0.11, 'spore', 'Foxfire'],
  [51280, 21100, 891, 146, 95, -0.12, 'spore', 'Bluecap Pass'],
  [48170, 30610, 752, 121, 82, 0.04, 'spore', 'The Green Gap'],
  [57110, 8900, 765, 114, 96, -0.07, 'ochre', 'The Prism'],
  [59780, 17130, 841, 104, 84, 0.14, 'ochre', 'Ochre Gate'],
  [55690, 20820, 755, 130, 66, -0.08, 'ochre', 'Copper Hill'],
  [64050, 13140, 912, 137, 97, -0.08, 'bone', 'The Bone Yard'],
  [70250, 15560, 673, 103, 87, 0.1, 'bone', 'White Valley'],
  [65160, 26300, 794, 123, 84, 0.14, 'bone', 'Barrow Road'],
  // Southern Reaches and Vesperra.
  [6100, 41860, 664, 115, 75, 0.09, 'coast', 'The Salt Steps'],
  [13350, 42910, 792, 127, 91, -0.1, 'lava', 'Rusty Slopes'],
  [18640, 37580, 860, 151, 83, 0.08, 'lava', 'Charcoal Cut'],
  [25390, 45070, 683, 102, 71, -0.08, 'slate', 'The Tombs'],
  [33090, 36890, 881, 128, 96, 0.12, 'slate', 'The Fells'],
  [39260, 40700, 940, 155, 81, -0.14, 'moss', 'The Brambles'],
  [40830, 45250, 745, 124, 80, 0.15, 'moss', 'Stag Trail'],
  [52300, 43030, 663, 125, 67, 0.13, 'ochre', 'The Lower Hook'],
  [west + 6800, 13250, 846, 113, 80, -0.05, 'autumn', 'Gold Coast'],
  [west + 9310, 15500, 752, 120, 78, 0.11, 'coast', 'Saltpine Bank'],
  [west + 13550, 11230, 812, 132, 75, 0.08, 'coral', 'The Red Gorge'],
  [west + 14265, 9640, 488, 100, 87, -0.14, 'slate', 'Grey Scar'],
].map(([x, y, span, pass, rise, tilt, kind, name], i) => ({
  x,
  y,
  span,
  pass,
  rise,
  tilt,
  kind,
  name,
  seed: i + 1,
  coastal: x >= west,
}));

// Bounds include the upper slope and the lowest toe of the pass. The index is independent of campaign RNG.
const grid = new Map();
const key = (x, y) => Math.floor(x / 512) + Math.floor(y / 512) * 256;
for (const s of scarps) {
  for (let i = Math.floor((s.x - s.span - 86) / 512); i <= Math.floor((s.x + s.span + 86) / 512); i++)
    for (let j = Math.floor((s.y - 1250) / 512); j <= Math.floor((s.y + 590) / 512); j++) {
      const k = i + j * 256;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(s);
    }
}
export const nearbyRims = (x, y) => grid.get(key(x, y));
// Whether a cliff passes the test. The cells leave room for a radius of 120; a wider one asks the cells around as well.
function someRim(x, y, r, test) {
  if (r <= 120) return nearbyRims(x, y)?.find(test) || null;
  for (let i = Math.floor((x - r) / 512); i <= Math.floor((x + r) / 512); i++)
    for (let j = Math.floor((y - r) / 512); j <= Math.floor((y + r) / 512); j++) {
      const s = grid.get(i + j * 256)?.find(test);
      if (s) return s;
    }
  return null;
}
export function lip(s, x) {
  const u = x - s.x,
    t = s.seed;
  return (
    s.y + s.tilt * u + 39 * Math.sin(u / 187 + t) * Math.sin(u / 260) + 18 * Math.sin(u / 81) * Math.cos(t) + 6 * Math.sin(u / 37)
  );
}
export const shoulder = (s, u) => smooth(s.pass, s.pass + Math.min(238, (s.span - s.pass) * 0.53), u);
export const crest = (s, u) => s.rise * (1 - smooth(s.span - Math.min(310, (s.span - s.pass) * 0.59), s.span, u));
// The ramp and the exposed vertical rock share their end heights. All walkable grades are continuous.
export const brink = 10;
export const faceRadius = (r) => 11 + r * 1.16;
// Only the steep seam uses a tight transition. Loosen it underneath the painted stone on the base texture.
export function shelfZ(x, y, bed, texture = false) {
  const found = nearbyRims(x, y);
  if (!found) return bed;
  for (const s of found) {
    const u = Math.abs(x - s.x);
    if (u >= s.span || y < s.y - 1210 || y > s.y + 540) continue;
    const v = y - lip(s, x);
    if (v >= 264 || v <= -984) continue;
    const h = crest(s, u) * smooth(-984, -370, v);
    const m = shoulder(s, u),
      r = texture ? 54 : brink;
    return bed + h * ((1 - m) * (1 - smooth(-264, 264, v)) + m * (1 - smooth(-r, r, v)));
  }
  return bed;
}
function onFace(s, x, y, r) {
  const u = Math.abs(x - s.x);
  return u >= s.pass + 43 - r && u <= s.span - 35 + r && Math.abs(y - lip(s, x)) <= faceRadius(r);
}
export function rockFace(x, y, r = 0) {
  return someRim(x, y, r, (s) => onFace(s, x, y, r));
}
export function nearPath(x, y, r = 0) {
  return !!someRim(x, y, r, (s) => Math.abs(x - s.x) < s.pass + r && Math.abs(y - lip(s, x)) < 310 + r);
}
// Probe the curved wall itself. A line between the endpoint heights can clear
// the opening while the actor's feet still clip its corner.
function crosses(s, from, dx, dy, r) {
  const thick = faceRadius(r);
  for (const side of [-1, 1]) {
    const inner = s.x + side * (s.pass + 43 - r),
      outer = s.x + side * (s.span - 35 + r);
    const left = Math.min(inner, outer),
      right = Math.max(inner, outer);
    const lo = Math.max(left, Math.min(from.x, from.x + dx));
    const hi = Math.min(right, Math.max(from.x, from.x + dx));
    if (lo > hi) continue;
    // Clip to the solid flank, including both corners. Probe the same world
    // x positions each tick so a clear route stays clear as we approach.
    const y0 = from.y - lip(s, lo) + (dx ? ((lo - from.x) * dy) / dx : 0);
    const y1 = from.y - lip(s, hi) + (dx ? ((hi - from.x) * dy) / dx : dy);
    if (Math.abs(y0) <= thick || Math.abs(y1) <= thick || y0 * y1 < 0) return true;
    for (let x = Math.ceil(lo / 24) * 24; x < hi; x += 24) {
      const h = from.y + ((x - from.x) * dy) / dx - lip(s, x);
      if (Math.sign(y0) * h <= thick) return true;
    }
  }
  return false;
}

// Keep following the near lip until there is room to cross, then take the
// original bearing as soon as the entire path to the destination is clear.
export function passRoute(from, to, descend = false) {
  const dx = to.x - from.x,
    dy = to.y - from.y;
  if (Math.abs(dx) > 2400 || Math.abs(dy) > 2400) return to;
  const found = nearbyRims(from.x, from.y) || nearbyRims(to.x, to.y);
  if (!found) return to;
  const r = from.r || 15;
  for (const s of found) {
    if (Math.abs(from.x - s.x) > s.span + 180) continue;
    if (Math.max(from.y, to.y) < s.y - 280 || Math.min(from.y, to.y) > s.y + 280) continue;
    if (!crosses(s, from, dx, dy, r + 4)) continue;
    const a = from.y - lip(s, from.x),
      b = to.y - lip(s, to.x);
    if (descend && b > 0 && b >= a) continue;
    // A smaller target can stand closer to the lip than its pursuer.
    // Approach to within reach on the target's side, never through the rock.
    const sameBank = a * b >= 0;
    if (sameBank && Math.abs(dx) < 28 && onFace(s, to.x, to.y, r + 4)) continue;
    const side = Math.sign(from.x - s.x) || 1;
    const outer = s.x + side * (s.span + 50);
    const viaEnd = Math.abs(from.x - outer) + Math.abs(to.x - outer);
    const cut = viaEnd < Math.abs(from.x - s.x) + Math.abs(to.x - s.x) ? outer : s.x;
    // After rounding a corner, clear it vertically before turning along the far bank.
    const goal = sameBank ? (Math.abs(a) < r + 30 ? from.x : to.x) : cut;
    const x = from.x + Math.max(-85, Math.min(85, goal - from.x));
    const bank = Math.abs(cut - from.x) < (cut === s.x ? s.pass - 8 : 44) || sameBank ? b : a;
    return { x, y: lip(s, x) + Math.sign(bank) * (r + 60) };
  }
  return to;
}
