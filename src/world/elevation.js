// Ground-plane support geometry. Heights are in world units, independent of the camera and of flight altitude.
import { offsetAt } from './earthworks.js';
import { DRUM_HEIGHT, drumAt } from './disputes.js';
import { spanAt, upper, riseAt } from './spans.js';
import { shelfZ, rockFace } from './scarps.js';
import { landZ } from './landforms.js';

// The old flight-only rock towers have a walkable crown inside a solid ring.
const crowns = new Map();
export function registerLedge(o) {
  const top = { ...o, z: shelfZ(o.x, o.y, landZ(o.x, o.y)) + 100 };
  for (let i = Math.floor((o.x - o.r) / 512); i <= Math.floor((o.x + o.r) / 512); i++)
    for (let j = Math.floor((o.y - o.r) / 512); j <= Math.floor((o.y + o.r) / 512); j++) {
      const key = i + j * 256;
      if (!crowns.has(key)) crowns.set(key, []);
      crowns.get(key).push(top);
    }
}
export function ledgeAt(x, y) {
  const bucket = crowns.get(Math.floor(x / 512) + Math.floor(y / 512) * 256);
  if (bucket) for (const o of bucket) if ((x - o.x) ** 2 + (y - o.y) ** 2 < o.r ** 2) return o;
}
// Timber terraces built into a low ridge. The south stair rises six units per tread.
export const throatHill = { x: -1000, y: -1000, base: 0 };
export function terrainZ(x, y) {
  return naturalZ(x, y) + offsetAt(x, y);
}
export function naturalZ(x, y) {
  const dx = Math.abs(x - throatHill.x);
  if (dx < 193 && Math.abs(y - throatHill.y) < 194) {
    const dy = y - throatHill.y;
    const rise = dy <= 41 ? 60 : Math.max(0, 60 - 6 * Math.ceil((dy - 41) / 12));
    const edge = Math.min(1, (193 - dx) / 68, (dy + 194) / 108, (194 - dy) / 32);
    const bed = shelfZ(x, y, landZ(x, y));
    return bed + (throatHill.base + rise - bed) * edge;
  }
  if (drumAt(x, y)) return DRUM_HEIGHT;
  return ledgeAt(x, y)?.z ?? shelfZ(x, y, landZ(x, y));
}
export const MAX_SLOPE = 0.45,
  MAX_STEP = 12;
const BODY_HEIGHT = 54,
  STRIDE = 5;
export const causeway = { x: 65800, y: 39320, w: 1200, h: 160 };
export const shore = [
  [66820, 38970],
  [66950, 38900],
  [67050, 38730],
  [67300, 38710],
  [67460, 38535],
  [67710, 38585],
  [67880, 38700],
  [68150, 38640],
  [68310, 38665],
  [68450, 38535],
  [68650, 38595],
  [68810, 38790],
  [69090, 38880],
  [69155, 39050],
  [69245, 39250],
  [69200, 39630],
  [69090, 39860],
  [69120, 40030],
  [69045, 40210],
  [68830, 40360],
  [68895, 40590],
  [69010, 40720],
  [68930, 41080],
  [68735, 41270],
  [68460, 41310],
  [68330, 41220],
  [68170, 41255],
  [67940, 41440],
  [67710, 41485],
  [67430, 41325],
  [67210, 41340],
  [67080, 41170],
  [67050, 40870],
  [67100, 40710],
  [66940, 40570],
  [66925, 40280],
  [67015, 40190],
  [67050, 40015],
  [66900, 39905],
  [66835, 39705],
  [66820, 39450],
  [66800, 39210],
];
function surface(id, kind, x, y, w, h, axis = '', steps = 0) {
  const z = 120;
  return { id, kind, x, y, w, h, z, axis, steps, slope: axis ? z / (axis === 'N' ? h : w) : 0 };
}
export const surfaces = [
  surface('west', 'plateau', 67350, 39150, 450, 600),
  surface('east', 'plateau', 68320, 39150, 450, 600),
  surface('bridge', 'bridge', 67800, 39320, 520, 160),
  surface('ramp', 'ramp', 66970, 39310, 380, 180, 'E'),
  surface('hill', 'hill', 67400, 39750, 340, 850, 'N'),
  surface('stairs', 'stairs', 68450, 39750, 190, 280, 'N', 12),
  surface('steep', 'steep', 68770, 39310, 300, 180, 'W'),
  surface('scree', 'scree', 68770, 39560, 150, 150, 'W'),
];
const byId = new Map(surfaces.map((s) => [s.id, s]));
// The boxes around the raised surfaces and around the whole isle with its causeway, for cheap first questions.
const boxOf = (points) => {
  const xs = points.map(([x]) => x),
    ys = points.map(([, y]) => y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
};
const corners = ({ x, y, w, h }) => [
  [x, y],
  [x + w, y + h],
];
const isle = boxOf(shore),
  raised = boxOf(surfaces.flatMap(corners)),
  trial = boxOf([...shore, ...corners(causeway)]);
const SEAWARD = causeway.x + 100; // from here on the causeway has left the mainland
export const isDeck = (id) => id === 'bridge' || upper(id);
function wall(id, x, y, w, h, z, height) {
  return { id, x, y, w, h, z, height };
}
export const walls = [
  wall('quay', 67750, 40200, 230, 36, 0, 82),
  wall('battlement', 67430, 39215, 196, 28, 120, 68),
  wall('pier', 68160, 39368, 40, 64, 0, 65),
  wall('cloister', 68180, 40570, 340, 42, 0, 102),
  wall('arcade', 68680, 40570, 110, 42, 0, 102),
  wall('return', 68748, 40612, 42, 330, 0, 76),
  wall('garden', 68180, 40900, 270, 42, 0, 76),
];
const clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t));
export function contains(s, x, y, pad = 0) {
  return x >= s.x - pad && x <= s.x + s.w + pad && y >= s.y - pad && y <= s.y + s.h + pad;
}
function segmentSq(x, y, ax, ay, bx, by) {
  const dx = bx - ax,
    dy = by - ay;
  const k = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
  return (ax + dx * k - x) ** 2 + (ay + dy * k - y) ** 2;
}
// A broad phase avoids searching the coastline elsewhere in the world. Positive margin expands the footprint.
export function inTrialBounds(x, y, pad = 0) {
  return x >= trial.left - pad && x <= trial.right + pad && y >= trial.top - pad && y <= trial.bottom + pad;
}
export function isTrial(x, y, pad = 0) {
  if (!inTrialBounds(x, y, pad)) return false;
  if (contains(causeway, x, y, pad)) return true;
  if (x < isle.left - pad) return false;
  let inside = false;
  for (let i = 0, j = shore.length - 1; i < shore.length; j = i++) {
    const [ax, ay] = shore[j],
      [bx, by] = shore[i];
    if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) inside = !inside;
    if (pad && segmentSq(x, y, ax, ay, bx, by) <= pad * pad) return pad > 0;
  }
  return inside;
}
export function surfaceZ(s, x, y) {
  if (!s) return terrainZ(x, y);
  if (s.kind === 'viaduct') return terrainZ(x, y) + riseAt(s, x);
  if (!s.axis) return s.z;
  const t = clamp(s.axis === 'N' ? 1 - (y - s.y) / s.h : s.axis === 'E' ? (x - s.x) / s.w : 1 - (x - s.x) / s.w);
  return s.z * (s.steps ? Math.round(t * s.steps) / s.steps : t);
}
// Bridge deck and strand are distinct even when their X/Y positions coincide.
export function surfaceAt(x, y, id = '') {
  if (upper(id)) {
    const span = spanAt(x, y);
    if (span?.id === id) return span;
  }
  const preferred = byId.get(id);
  if (preferred && contains(preferred, x, y)) return preferred;
  if (x < raised.left || x > raised.right || y < raised.top || y > raised.bottom) return null;
  return surfaces.find((s) => s.kind !== 'bridge' && contains(s, x, y)) || null;
}
function support(x, y, id) {
  const s = surfaceAt(x, y, id);
  return {
    x,
    y,
    z: surfaceZ(s, x, y),
    surfaceId: s?.id || (contains(causeway, x, y) && x < isle.left + 50 ? 'causeway' : isTrial(x, y) ? 'strand' : ''),
  };
}
const last = new WeakMap();
export function syncSupport(a) {
  if (a.surfaceId || isTrial(a.x, a.y)) {
    const p = support(a.x, a.y, a.surfaceId);
    a.surfaceId = p.surfaceId;
    a.z = p.z;
  } else a.z = terrainZ(a.x, a.y);
}
export function setSupport(a, id = '') {
  const pos = support(a.x, a.y, id);
  a.surfaceId = pos.surfaceId;
  a.z = pos.z;
  last.delete(a);
  return a;
}
// Gates are open intervals in the outline of a surface. Their endpoints stay solid for a player's radius.
// Entering a slope from its side or a bridge from below is never a legal change of support.
const gates = [];
function gate(a, b, x1, y1, x2, y2) {
  gates.push({ a, b, x1, y1, x2, y2 });
}
for (const s of surfaces) {
  if (s.kind === 'plateau' || s.kind === 'scree') continue;
  const { x, y, w, h, axis, id } = s;
  if (isDeck(id)) {
    gate('west', id, x, y, x, y + h);
    gate(id, 'east', x + w, y, x + w, y + h);
  } else if (axis === 'N') {
    gate('strand', id, x, y + h, x + w, y + h);
    gate(id, id === 'hill' ? 'west' : 'east', x, y, x + w, y);
  } else {
    const lo = axis === 'E' ? x : x + w,
      hi = axis === 'E' ? x + w : x;
    gate('strand', id, lo, y, lo, y + h);
    gate(id, axis === 'E' ? 'west' : 'east', hi, y, hi, y + h);
  }
}
const touches = (g, x, y, r) => segmentSq(x, y, g.x1, g.y1, g.x2, g.y2) <= r * r;
const edges = [];
function edge(s, x1, y1, x2, y2) {
  const vertical = x1 === x2;
  let start = vertical ? y1 : x1;
  const stop = vertical ? y2 : x2;
  const add = (end) => {
    if (end > start)
      edges.push({
        owner: s.id,
        x1: vertical ? x1 : start,
        y1: vertical ? start : y1,
        x2: vertical ? x1 : end,
        y2: vertical ? end : y1,
      });
  };
  const cuts = gates
    .filter((g) => (g.a === s.id || g.b === s.id) && (vertical ? g.x1 === x1 && g.x2 === x1 : g.y1 === y1 && g.y2 === y1))
    .sort((a, b) => (vertical ? a.y1 - b.y1 : a.x1 - b.x1));
  for (const g of cuts) {
    add(vertical ? g.y1 : g.x1);
    start = vertical ? g.y2 : g.x2;
  }
  add(stop);
}
for (const s of surfaces) {
  const { x, y, w, h } = s;
  edge(s, x, y, x + w, y);
  edge(s, x, y + h, x + w, y + h);
  edge(s, x, y, x, y + h);
  edge(s, x + w, y, x + w, y + h);
}
// A cliff and its red scree share a lip. Report the slope consistently from either side.
edges.sort((a, b) => Number(b.owner === 'scree') - Number(a.owner === 'scree'));
export const solidEdges = edges;
function obstruction(p, r) {
  const { x, y, z, surfaceId: id } = p;
  if (rockFace(x, y, r)) return 'cliff';
  const s = byId.get(id);
  if (s && s.slope > MAX_SLOPE) return 'slope';
  if (id && x >= SEAWARD && !isTrial(x, y, -r)) return 'shore';
  for (const wall of walls) {
    if (z >= wall.z + wall.height || z + BODY_HEIGHT <= wall.z) continue;
    const dx = x - clamp(x, wall.x, wall.x + wall.w),
      dy = y - clamp(y, wall.y, wall.y + wall.h);
    if (dx * dx + dy * dy < r * r) return 'wall';
  }
  for (const e of edges) {
    if (isDeck(e.owner) && !isDeck(id)) continue;
    if (touches(e, x, y, r)) return e.owner === 'scree' ? 'slope' : isDeck(e.owner) ? 'rail' : 'cliff';
  }
  // The eastern and western ends of the deck meet solid cliffs for the ground path.
  if (!s) for (const g of gates) if ((isDeck(g.a) || isDeck(g.b)) && touches(g, x, y, r)) return 'cliff';
  return '';
}
// Used by flat placement probes. The default under a bridge is its lower path, never a lift onto the deck.
export function blockedAt(x, y, r = 13, id = '') {
  return !!obstruction(support(x, y, id), r);
}
function sample(prev, x, y, r) {
  let id = prev.surfaceId;
  if ((id === 'west' || id === 'east') && contains(byId.get('bridge'), x, y)) id = 'bridge';
  const dest = support(x, y, id);
  if (!dest.surfaceId && prev.surfaceId && x >= SEAWARD) return 'shore';
  const a = prev.surfaceId,
    b = dest.surfaceId;
  if (a !== b) {
    if (byId.has(a) || byId.has(b)) {
      if (!gates.some((g) => ((g.a === a && g.b === b) || (g.a === b && g.b === a)) && touches(g, x, y, STRIDE + 0.01)))
        return 'cliff';
    } else if ((!a || !b) && x >= SEAWARD) return 'shore';
  }
  const stop = obstruction(dest, r);
  if (stop) return stop;
  if (Math.abs(dest.z - prev.z) > MAX_STEP + 0.0001) return 'step';
  return dest;
}
export function stepSupport(a, x, y) {
  const start = support(a.x, a.y, a.surfaceId);
  const fail = (reason) => ({ ...start, ok: false, reason });
  if (!Number.isFinite(x) || !Number.isFinite(y)) return fail('invalid');
  const dx = x - a.x,
    dy = y - a.y,
    n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / STRIDE));
  if (n > 2000) return fail('distance');
  let pos = start;
  for (let i = 1; i <= n; i++) {
    const to = sample(pos, a.x + (dx * i) / n, a.y + (dy * i) / n, a.r || 13);
    if (typeof to === 'string') return fail(to);
    pos = to;
  }
  return { ...pos, ok: true, reason: '' };
}
// What the last step of a body did, in numbers: every creature does this every tick. terrainState() puts it into words.
export function recordStep(a, fromZ, walked, collision, fromId = a.surfaceId) {
  let step = last.get(a);
  if (!step) last.set(a, (step = { dz: 0, walked: false, collision: '', from: '', to: '' }));
  step.dz = (a.z || 0) - fromZ;
  step.walked = walked;
  step.collision = collision;
  step.from = fromId;
  step.to = a.surfaceId;
}
const label = (id) => id || 'ground';
export function terrainState(a) {
  const p = support(a.x, a.y, a.surfaceId);
  const { dz = 0, walked, collision, from, to } = last.get(a) || {};
  const change =
    from !== to ? label(from) + ' → ' + label(to) : Math.abs(dz) > 0.0001 ? (dz > 0 ? '+' : '') + dz.toFixed(2) + ' Z' : 'level';
  return {
    motion: !walked ? 'idle' : Math.abs(dz) < 1e-6 ? 'walking' : dz > 0 ? 'climbing' : 'descending',
    transition: collision && !walked ? 'blocked' : change,
    collision: collision || 'clear',
    valid: Math.abs((a.z || 0) - p.z) < 0.001 && !obstruction(p, a.r || 13),
  };
}
