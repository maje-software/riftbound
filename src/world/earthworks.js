// Sparse host-world terrain. A square is 60 units wide, so both layer offsets preserve the grid exactly.
import { DEEP, OVERWORLD_WIDTH, world, pocketAt } from '../core/constants.js';
import { emptyChests, ensureChest, forgetChest, saveChests, validChests } from './coffers.js';
import { groundY } from './layers.js';

export const TILE = 60,
  ROW = 4096,
  RISE = 10,
  BELOW = (DEEP / TILE) * ROW;
export const keyAt = (x, y) => Math.floor(x / TILE) + ROW * Math.floor(y / TILE);
export const midX = (key) => ((key % ROW) + 0.5) * TILE;
export const midY = (key) => (Math.floor(key / ROW) + 0.5) * TILE;
export const sides = [-ROW, 1, ROW, -1];
export const materials = ['wood', 'soil', 'stone', 'iron', 'crystal'];
const fresh = () => ({ wood: 0, soil: 0, stone: 0, iron: 0, crystal: 0, rank: 0 });
export const stores = fresh();
export const MAT = { wood: 'Timber', soil: 'Earth', stone: 'Stone', iron: 'Iron', crystal: 'Crystal' };
// Stable on-disk indexes. Layer 1 is the walking surface, 2 a prop, 3 an overhead roof.
const bases = ['', 'deck', 'pave', 'stair'];
const props = [
  '',
  'wall',
  'stonewall',
  'gate',
  'open',
  'torch',
  'fire',
  'bench',
  'flag',
  'window',
  'ladder',
  'anvil',
  'post',
  'bed',
  'coffer',
  'bell',
];
const roofs = ['', 'roof', 'slate'];

const grid = new Map(),
  chunks = new Map();
export const landmarks = new Map(),
  beds = new Map(),
  bells = new Map();
export let layoutVersion = 0;
export const workday = { elapsed: 0 };
const chunk = (x, y) => Math.floor(x / 720) + 512 * Math.floor(y / 720);
export const tile = (key) => grid.get(key);
export const tileAt = (x, y) => (grid.size ? grid.get(keyAt(x, y)) : undefined);
export const offsetAt = (x, y) => (tileAt(x, y)?.level || 0) * RISE;
export const deckAt = (x, y) => tileAt(x, y)?.base === 'deck';
export const worked = (x, y) => {
  const c = tileAt(x, y);
  return !!(c && (c.level || c.base || c.prop || c.roof || c.tunnel));
};
export const raisedWall = (kind) => kind === 'wall' || kind === 'stonewall' || kind === 'window' || kind === 'gate';
export function blockAt(x, y, r) {
  if (!grid.size) return false;
  for (let j = Math.floor((y - r) / TILE); j <= Math.floor((y + r) / TILE); j++)
    for (let i = Math.floor((x - r) / TILE); i <= Math.floor((x + r) / TILE); i++) {
      const c = grid.get(i + j * ROW);
      if (c && raisedWall(c.prop)) return true;
    }
  return false;
}
export function eachTile(x, y, w, h, visit) {
  if (!grid.size) return;
  for (let j = Math.floor(y / 720); j <= Math.floor((y + h) / 720); j++)
    for (let i = Math.floor(x / 720); i <= Math.floor((x + w) / 720); i++) {
      const ids = chunks.get(i + 512 * j);
      if (ids)
        for (const k of ids) {
          const c = grid.get(k);
          if (c.x >= x && c.y >= y && c.x <= x + w && c.y <= y + h) visit(c);
        }
    }
}
export function closestPiece(a, kind, r) {
  if (!grid.size) return;
  let found;
  const k = keyAt(a.x, a.y),
    n = Math.ceil(r / TILE);
  for (let j = -n; j <= n; j++)
    for (let i = -n; i <= n; i++) {
      const c = grid.get(k + i + j * ROW);
      if (c?.prop !== kind) continue;
      const d = Math.hypot(a.x - c.x, a.y - c.y);
      if (d < r) {
        r = d;
        found = c;
      }
    }
  return found;
}
export const nearPiece = (a, kind, radius) => !!closestPiece(a, kind, radius);
// A banner links stations within three squares. Players may share a complete camp but choose homes individually.
export const HEARTH_RANGE = TILE * 2.4;
export const CAMP_RANGE = TILE * 3 + 0.01;
export const sheltered = (c) => c?.prop === 'flag' && nearPiece(c, 'fire', CAMP_RANGE) && nearPiece(c, 'bench', CAMP_RANGE);
export function validKey(k) {
  if (!Number.isSafeInteger(k) || k < 0 || k > ROW * 3000) return false;
  const x = midX(k),
    y = midY(k),
    y0 = groundY(y);
  return (
    y0 >= 30 &&
    y0 < world.h - 30 &&
    (x < OVERWORLD_WIDTH - 30 || (x < OVERWORLD_WIDTH + 24600 - 30 && y < world.h && pocketAt(x, y) === 'tide'))
  );
}
function put(k, c) {
  layoutVersion++;
  const old = grid.get(k);
  if (old?.prop === 'coffer' && c?.prop !== 'coffer') forgetChest(k);
  if (old?.prop === 'bed' && c?.prop !== 'bed') beds.delete(k);
  if (old?.prop === 'bell' && c?.prop !== 'bell') bells.delete(k);
  landmarks.delete(k);
  const x = midX(k),
    y = midY(k),
    b = chunk(x, y);
  if (!c) {
    const ids = chunks.get(b);
    ids?.delete(k);
    if (ids && !ids.size) chunks.delete(b);
    grid.delete(k);
    return;
  }
  if (!chunks.has(b)) chunks.set(b, new Set());
  chunks.get(b).add(k);
  const entry = { ...c, k, x, y };
  grid.set(k, entry);
  if (c.prop === 'bed') beds.set(k, entry);
  if (c.prop === 'bell') bells.set(k, entry);
  if (c.prop === 'flag' || c.prop === 'ladder' || c.prop === 'bell') landmarks.set(k, entry);
}
// Three bits record the deepest natural layer already quarried. Backfilling cannot mint a second seam.
function pack(c) {
  return (
    c.level +
    4 +
    (c.depth << 4) +
    (c.tunnel ? 128 : 0) +
    (bases.indexOf(c.base) << 8) +
    (props.indexOf(c.prop) << 10) +
    (roofs.indexOf(c.roof) << 14) +
    (c.prop === 'bed' ? (c.trade || 0) << 16 : 0)
  );
}
function unpack(v) {
  return {
    level: (v & 15) - 4,
    depth: (v >> 4) & 7,
    tunnel: !!(v & 128),
    base: bases[(v >> 8) & 3],
    prop: props[(v >> 10) & 15],
    roof: roofs[(v >> 14) & 3],
    trade: v >> 16,
  };
}
export const stamp = (k) => (grid.has(k) ? pack(grid.get(k)) : 4);
const quarried = new Set();
export const taken = (id) => quarried.has(id);
let revision = 0;
const history = new Array(1024);
function log(key) {
  history[++revision % history.length] = key;
}
export function quarry(id) {
  quarried.add(id);
  log(-1 - id);
}
export function change(k, delta) {
  const c = { ...(grid.get(k) || unpack(4)), ...delta };
  put(k, pack(c) === 4 ? null : c);
  log(k);
}
export function payMaterials(cost, factor = 1) {
  for (const [name, value] of Object.entries(cost)) stores[name] -= value * factor;
  log(null);
}
export function deposit(cost) {
  payMaterials(cost, -1);
}
export function shortfall(cost) {
  return materials.find((name) => stores[name] < (cost[name] || 0));
}
export function saveWorks(withContents = true) {
  const cells = [];
  for (const [k, c] of grid) cells.push(k, pack(c));
  for (const id of quarried) cells.push(-1 - id, 1);
  const works = { cells, stock: { ...stores } };
  if (withContents) {
    const chests = saveChests();
    if (chests.length) works.chests = chests;
    if (workday.elapsed) works.workday = workday.elapsed;
  }
  return works;
}
export function validWorks(d) {
  if (!d || !Array.isArray(d.cells) || d.cells.length % 2 || !d.stock) return false;
  for (const k of Object.keys(fresh()))
    if (!Number.isSafeInteger(d.stock[k]) || d.stock[k] < 0 || d.stock[k] > (k === 'rank' ? 2 : 1e9)) return false;
  if (d.workday != null && (!Number.isFinite(d.workday) || d.workday < 0 || d.workday >= 90)) return false;
  const boxes = new Set();
  const seen = new Set(),
    ladders = new Set();
  for (let i = 0; i < d.cells.length; i += 2) {
    const k = d.cells[i],
      v = d.cells[i + 1];
    if (seen.has(k)) return false;
    seen.add(k);
    if (Number.isInteger(k) && k < 0 && k > -1000000 && v === 1) continue;
    if (!validKey(k) || !Number.isInteger(v) || v < 0 || v > 262143) return false;
    const c = unpack(v);
    if (c.level > 4 || c.depth > 4 || c.depth < -c.level || c.prop === undefined || c.roof === undefined) return false;
    if (c.trade && c.prop !== 'bed') return false;
    if (c.prop === 'coffer') boxes.add(k);
    const deep = midY(k) >= DEEP;
    if (c.tunnel && !deep) return false;
    if (c.prop === 'ladder') {
      if (c.base || (deep ? !c.tunnel : c.level !== -4)) return false;
      ladders.add(k);
    }
  }
  if (d.chests != null && !validChests(d.chests, boxes)) return false;
  for (const k of ladders) if (!ladders.has(midY(k) < DEEP ? k + BELOW : k - BELOW)) return false;
  return true;
}
// Numbered snapshots guarantee ordered delivery. A reconnect, gap or overwritten log gets a complete replacement.
export function sendWorks(g) {
  const from = g.worksRev;
  if (!g.full && from === revision) return;
  g.worksRev = revision;
  if (g.full || from == null || from > revision || from < revision - history.length) return { ...saveWorks(false), reset: true };
  const keys = new Set(),
    cells = [];
  for (let i = from + 1; i <= revision; i++) keys.add(history[i % history.length]);
  for (const k of keys) if (k !== null) cells.push(k, k < 0 ? 1 : stamp(k));
  return { cells, stock: { ...stores } };
}
export function restoreWorks(d, reset = true) {
  if (reset || d?.reset) {
    layoutVersion++;
    grid.clear();
    beds.clear();
    bells.clear();
    if (reset) {
      emptyChests();
      workday.elapsed = d?.workday || 0;
    }
    landmarks.clear();
    chunks.clear();
    quarried.clear();
    Object.assign(stores, fresh());
    revision = 0;
  }
  if (!d) return;
  if (reset && d.chests) for (const [k, items] of d.chests) ensureChest(k).items = structuredClone(items);
  for (const key of Object.keys(stores)) stores[key] = d.stock[key];
  for (let i = 0; i < d.cells.length; i += 2) {
    const k = d.cells[i],
      v = d.cells[i + 1];
    if (k < 0) quarried.add(-1 - k);
    else put(k, v === 4 ? null : unpack(v));
  }
}
