// Ground-plane support geometry. Heights are in world units, independent of the camera and of flight altitude.
import { landZ } from './landforms.js';

// The old flight-only rock towers have a walkable crown inside a solid ring.
const crowns = new Map();
export function registerLedge(o) {
  const top = { ...o, z: landZ(o.x, o.y) + 100 };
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
export function terrainZ(x, y) {
  return ledgeAt(x, y)?.z ?? landZ(x, y);
}
export const MAX_SLOPE = 0.45,
  MAX_STEP = 12;
const BODY_HEIGHT = 54,
  STRIDE = 5;
export const causeway = { x: 32900, y: 19620, w: 1200, h: 160 };
export const shore = [
  [33920, 19270],
  [34050, 19200],
  [34150, 19030],
  [34400, 19010],
  [34560, 18835],
  [34810, 18885],
  [34980, 19000],
  [35250, 18940],
  [35410, 18965],
  [35550, 18835],
  [35750, 18895],
  [35910, 19090],
  [36190, 19180],
  [36255, 19350],
  [36345, 19550],
  [36300, 19930],
  [36190, 20160],
  [36220, 20330],
  [36145, 20510],
  [35930, 20660],
  [35995, 20890],
  [36110, 21020],
  [36030, 21380],
  [35835, 21570],
  [35560, 21610],
  [35430, 21520],
  [35270, 21555],
  [35040, 21740],
  [34810, 21785],
  [34530, 21625],
  [34310, 21640],
  [34180, 21470],
  [34150, 21170],
  [34200, 21010],
  [34040, 20870],
  [34025, 20580],
  [34115, 20490],
  [34150, 20315],
  [34000, 20205],
  [33935, 20005],
  [33920, 19750],
  [33900, 19510],
];
function surface(id, kind, x, y, w, h, axis = '', steps = 0) {
  const z = 120;
  return { id, kind, x, y, w, h, z, axis, steps, slope: axis ? z / (axis === 'N' ? h : w) : 0 };
}
export const surfaces = [
  surface('west', 'plateau', 34450, 19450, 450, 600),
  surface('east', 'plateau', 35420, 19450, 450, 600),
  surface('bridge', 'bridge', 34900, 19620, 520, 160),
  surface('ramp', 'ramp', 34070, 19610, 380, 180, 'E'),
  surface('hill', 'hill', 34500, 20050, 340, 850, 'N'),
  surface('stairs', 'stairs', 35550, 20050, 190, 280, 'N', 12),
  surface('steep', 'steep', 35870, 19610, 300, 180, 'W'),
  surface('scree', 'scree', 35870, 19860, 150, 150, 'W'),
];
const byId = new Map(surfaces.map((s) => [s.id, s]));
export const isDeck = (id) => id === 'bridge';
function wall(id, x, y, w, h, z, height) {
  return { id, x, y, w, h, z, height };
}
export const walls = [
  wall('quay', 34850, 20500, 230, 36, 0, 82),
  wall('battlement', 34530, 19515, 196, 28, 120, 68),
  wall('pier', 35260, 19668, 40, 64, 0, 65),
  wall('cloister', 35280, 20870, 340, 42, 0, 102),
  wall('arcade', 35780, 20870, 110, 42, 0, 102),
  wall('return', 35848, 20912, 42, 330, 0, 76),
  wall('garden', 35280, 21200, 270, 42, 0, 76),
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
  return x >= 32900 - pad && x <= 36350 + pad && y >= 18800 - pad && y <= 21800 + pad;
}
export function isTrial(x, y, pad = 0) {
  if (!inTrialBounds(x, y, pad)) return false;
  if (contains(causeway, x, y, pad)) return true;
  if (x < 33900 - pad) return false;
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
  if (!s.axis) return s.z;
  const t = clamp(s.axis === 'N' ? 1 - (y - s.y) / s.h : s.axis === 'E' ? (x - s.x) / s.w : 1 - (x - s.x) / s.w);
  return s.z * (s.steps ? Math.round(t * s.steps) / s.steps : t);
}
// Bridge deck and strand are distinct even when their X/Y positions coincide.
export function surfaceAt(x, y, id = '') {
  const preferred = byId.get(id);
  if (preferred && contains(preferred, x, y)) return preferred;
  if (x < 34070 || x > 36170 || y < 19450 || y > 20900) return null;
  return surfaces.find((s) => s.kind !== 'bridge' && contains(s, x, y)) || null;
}
function support(x, y, id) {
  const s = surfaceAt(x, y, id);
  return {
    x,
    y,
    z: surfaceZ(s, x, y),
    surfaceId: s?.id || (contains(causeway, x, y) && x < 33950 ? 'causeway' : isTrial(x, y) ? 'strand' : ''),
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
  const s = byId.get(id);
  if (s && s.slope > MAX_SLOPE) return 'slope';
  if (id && x >= 33000 && !isTrial(x, y, -r)) return 'shore';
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
  if (!dest.surfaceId && prev.surfaceId && x >= 33000) return 'shore';
  const a = prev.surfaceId,
    b = dest.surfaceId;
  if (a !== b) {
    if (byId.has(a) || byId.has(b)) {
      if (!gates.some((g) => ((g.a === a && g.b === b) || (g.a === b && g.b === a)) && touches(g, x, y, STRIDE + 0.01)))
        return 'cliff';
    } else if ((!a || !b) && x >= 33000) return 'shore';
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
export function recordStep(a, fromZ, walked, collision, fromId = a.surfaceId) {
  const dz = (a.z || 0) - fromZ;
  const motion = !walked ? 'idle' : Math.abs(dz) < 1e-6 ? 'walking' : dz > 0 ? 'climbing' : 'descending';
  const label = (id) => id || 'ground';
  const change =
    fromId !== a.surfaceId
      ? label(fromId) + ' → ' + label(a.surfaceId)
      : Math.abs(dz) > 0.0001
        ? (dz > 0 ? '+' : '') + dz.toFixed(2) + ' Z'
        : 'level';
  last.set(a, { motion, transition: collision && !walked ? 'blocked' : change, collision: collision || 'clear' });
}
export function terrainState(a) {
  const p = support(a.x, a.y, a.surfaceId);
  return {
    ...(last.get(a) || { motion: 'idle', collision: 'clear', transition: 'level' }),
    valid: Math.abs((a.z || 0) - p.z) < 0.001 && !obstruction(p, a.r || 13),
  };
}
