// A vertical section of the shared world. Down is positive, distances are in world units.
import { clamp, hash2 } from '../core/math.js';

export const PIT_DEPTH = 1420;
export const CROSSING = 200;
export const shaftRoof = CROSSING - 16,
  lowerReveal = PIT_DEPTH - 220;
export const solidSection = (d) => (d.sealed || d.depth >= shaftRoof) && d.depth <= lowerReveal;
export const reaches = new Set(['Lantern Rest', 'Coalsong', 'Winter Market', 'Glowcap Colony']);
const paths = new Map();
// Ledges are one-way. The open column in the middle always clears a running jump's footprint.
export function shelves(d) {
  const cached = paths.get(d.name);
  if (cached?.x === d.x) return cached.path;
  const first = d.name === 'Millstone Cellar' || hash2(d.x, 15) > 0.5 ? 1 : -1;
  const list = [null];
  const heights = [310, 478, 645, 832, 1010, 1190];
  for (let i = 0; i < heights.length; i++) {
    // A pair of terraces along the same wall makes a switchback in each sealed gallery.
    const turn = reaches.has(d.name) && i >= 2 + Math.floor(3 * hash2(d.x, 12));
    const side = (i % 2 ? -1 : 1) * first * (turn ? -1 : 1);
    const z = heights[i] + Math.round(30 * hash2(d.x, i + 1) - 15);
    const edge = 70 + Math.round(hash2(d.x, i + 22) * 52) + (list[i]?.side === side ? 89 : 0);
    const end = 345 + Math.round(hash2(d.x, i + 72) * 55);
    list.push({ id: i + 1, side, z, edge, end, x: side * (edge + 52) });
  }
  paths.set(d.name, { x: d.x, path: list });
  return list;
}
const shaftAxis = (k) => Number(!!(k.d || k.arrowright)) - Number(!!(k.a || k.arrowleft));
export function shaftKeys(k, jump) {
  return (shaftAxis(k) + 1) | (k.w || k.arrowup ? 4 : 0) | (k.s || k.arrowdown ? 8 : 0) | (jump ? 16 : 0);
}
const gravity = 1690;
// Hold up or tap Space. The first step launches an assisted arc. A/D can also steer loose falls.
function leap(a, to) {
  const d = a.dive,
    p = shelves(d)[to];
  const rise = d.depth - (p?.z || 0);
  const duration = 0.72 + Math.max(0, rise - 180) * 0.001;
  d.buffer = false;
  d.launch = a.x;
  d.to = to;
  d.time = 0;
  d.duration = duration;
  d.start = d.depth;
  d.v = -rise / duration - 0.5 * gravity * duration;
  d.vx = 0;
  d.stand = 0;
  d.wait = 0;
}
export function enterSection(a, m, fromBelow, hop, now) {
  const depth = fromBelow ? PIT_DEPTH : 0;
  a.dive = {
    name: m.name,
    x: m.x,
    y: m.y,
    sealed: reaches.has(m.name),
    originX: a.x,
    originY: a.y,
    hop: hop ? now : 0,
    depth,
    stand: 0,
    to: -1,
    wait: 0,
    v: 185,
    vx: 0,
  };
  a.diveT = hop ? 0 : 1;
  a.fallT = 0.001;
  // Stable marker through stops and jumps. Only floor contact ends a traversal.
  a.shaftUntil = now + 3.5;
  if (fromBelow) leap(a, shelves(a.dive).length - 1);
}
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
function land(a, p) {
  const d = a.dive;
  d.v = d.vx = 0;
  d.depth = p.z;
  d.stand = p.id;
  d.to = -1;
  d.wait = 0.14;
  d.stride = 0;
  return 'land';
}
export function stepSection(a, dt, now, buttons) {
  const d = a.dive,
    path = shelves(d),
    side = (buttons & 3) - 1;
  if (a.diveT < 1) {
    a.diveT = clamp((now - d.hop) * 2, 0, 1);
    a.x = lerp(d.originX, d.x, a.diveT);
    a.y = lerp(d.originY, d.y, a.diveT);
    return;
  }
  if (d.stand) {
    const p = path[d.stand];
    d.wait = Math.max(0, d.wait - dt);
    if (buttons & 16) d.buffer = true;
    if (!d.wait && buttons & 8) {
      d.stand = 0;
      d.buffer = false;
      d.v = 120;
    } else if (!d.wait && (buttons & 4 || d.buffer) && (!d.sealed || p.id > 1)) {
      leap(a, p.id - 1);
      return 'spring';
    } else {
      d.vx = d.wait ? 0 : side * 217;
      d.stride += Math.abs(d.vx) * dt;
      const x = Math.min(p.end - 7, (a.x - d.x + d.vx * dt) * p.side);
      a.x = d.x + x * p.side;
      if (x < p.edge - 3) {
        d.stand = 0;
        d.v = 50;
      }
      return;
    }
  }
  if (d.to >= 0) {
    const p = path[d.to];
    d.time = Math.min(d.duration, d.time + dt);
    const t = d.time / d.duration;
    a.x = lerp(d.launch, d.x + (p?.x || 0), ease(t));
    d.depth = d.start + d.v * d.time + gravity * d.time * d.time * 0.5;
    if (t >= 1) return p ? land(a, p) : 'exit';
    return;
  }
  const old = d.depth;
  d.v = Math.min(535, d.v + dt * 540);
  d.depth = Math.min(PIT_DEPTH, old + dt * d.v);
  if (d.depth > 66) {
    const desired = side * 332;
    d.vx = lerp(d.vx, desired, 1 - Math.exp(-dt * (side ? 16 : 21)));
    a.x = d.x + clamp(a.x - d.x + d.vx * dt, -348, 348);
  }
  for (let i = 1; i < path.length; i++) {
    const p = path[i],
      x = (a.x - d.x) * p.side;
    if (old < p.z && d.depth >= p.z && x >= p.edge - 3 && x <= p.end && !(buttons & 8)) return land(a, p);
  }
  if (d.depth >= PIT_DEPTH) return 'bottom';
}
