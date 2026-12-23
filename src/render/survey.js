// The mist over the atlas. Only walking changes the chart (chartWalk). Panning does not count.
import { slotId } from '../save/archive.js';
import { worldSeed } from '../core/seed.js';
import { stillCanvas } from './canvas.js';
import { player } from '../core/state.js';
import { progress } from '../player/progress.js';
import { groundY } from '../world/layers.js';
import { chartKey, survey } from '../core/scout.js';
import { mistCoast } from './worldChart.js';
import { coastline, isles } from '../world/relief.js';
import { shore } from '../world/elevation.js';
const cell = 370;
const allVisible = () => true;
// One soft mask per active chart. Drawing new cells into this low-resolution
// texture avoids a gradient per cell per frame, even at full continent zoom.
const frames = new Map();
const margin = 48,
  units = 5,
  span = 384,
  stride = 512;
// Old charts were packed into a grid 256 columns wide. Expand each visited cell into
// four so exploring a larger world does not mean forgetting the roads already travelled.
function explored(id, zone) {
  const current = localStorage.getItem(id);
  if (current) return new Set(JSON.parse(current));
  const old = JSON.parse(localStorage.getItem(id.replace('survey.3.', 'survey.2.')) || '[]');
  const cells = new Set();
  for (const k of old) {
    const j = Math.round((k - 96) / 256),
      i = k - j * 256;
    const col = 2 * i - (zone === 'tide' ? Math.round(5600 / cell) : 0);
    const base = col + j * 2 * stride;
    for (const offset of [0, 1, stride, stride + 1]) cells.add(base + offset);
  }
  return cells;
}
// What walking one cell clears: a soft spot, its middle in the middle of a pixel like that of a cell.
const SPOT = 3 * units;
let spot;
function clearing() {
  if (spot) return spot;
  spot = stillCanvas(SPOT, SPOT);
  const ink = spot.getContext('2d'),
    mist = ink.createRadialGradient(SPOT / 2, SPOT / 2, units * 0.32, SPOT / 2, SPOT / 2, units * 1.32);
  mist.addColorStop(0, '#000');
  mist.addColorStop(1, '#0000');
  ink.fillStyle = mist;
  ink.fillRect(0, 0, SPOT, SPOT);
  return spot;
}
function shade(frame, cells, zone, reset = true) {
  let { mask } = frame;
  if (!mask) {
    mask = frame.mask = stillCanvas(units * span, units * (zone === 'tide' ? 148 : 210));
  }
  const ink = mask.getContext('2d');
  if (reset) {
    ink.globalCompositeOperation = 'source-over';
    ink.save();
    ink.translate(margin * units, margin * units);
    ink.scale(units / cell, units / cell);
    // Paint the sea background under the contours in mask coordinates.
    ink.save();
    ink.resetTransform();
    ink.fillStyle = zone === 'deep' ? '#100c1d' : zone === 'sky' ? '#15273d' : '#102c41';
    ink.fillRect(0, 0, mask.width, mask.height);
    ink.restore();
    mistCoast(ink, zone, coastline, isles, shore);
    ink.restore();
  }
  ink.globalCompositeOperation = 'destination-out';
  for (const k of cells) {
    const j = Math.floor((k + margin) / stride),
      i = k - j * stride;
    ink.drawImage(clearing(), (i + margin - 1) * units, (j + margin - 1) * units);
  }
}

const layers = ['ground', 'sky', 'deep', 'tide'];
const charts = new Map(); // id -> { cells: all that were walked, fresh: those the mask does not show yet, last }
// The charts of other worlds stay for a return visit, but the browser gives the whole site about five million characters
// and the saved game needs its part: beyond this many they go, the world played longest ago first.
const ROOM = 1.5e6,
  WORLDS = 'rift.worlds'; // the seeds in the order they were played
function forgetOldWorlds() {
  try {
    const here = String(worldSeed),
      played = JSON.parse(localStorage.getItem(WORLDS) || '[]').filter((seed) => seed !== here),
      sizes = new Map(); // seed -> characters
    let all = 0;
    for (const key of Object.keys(localStorage)) {
      const seed = /^rift\.survey\.[23]\.([^.]+)\./.exec(key)?.[1];
      if (!seed) continue;
      const size = key.length + localStorage.getItem(key).length;
      sizes.set(seed, (sizes.get(seed) || 0) + size);
      all += size;
    }
    const oldest = [...sizes.keys()].filter((seed) => seed !== here).sort((a, b) => played.indexOf(a) - played.indexOf(b));
    for (const seed of oldest) {
      if (all <= ROOM) break;
      all -= sizes.get(seed);
      for (const key of Object.keys(localStorage))
        if (key.startsWith(`rift.survey.3.${seed}.`) || key.startsWith(`rift.survey.2.${seed}.`)) localStorage.removeItem(key);
    }
    localStorage.setItem(WORLDS, JSON.stringify([...played.slice(-60), here]));
  } catch {}
}
let tidied = false;
function chartId(z) {
  // Keep local charts of migrated heroes separate from humans of the same class and seed.
  const origin = progress().homeDistrict === 'claw' ? 'vulpin' : player.raceId;
  // The first character still reads legacy charts. Two heroes can share a seed, race and class.
  const hero = slotId === 'first' ? '' : slotId + '.';
  return 'rift.survey.3.' + worldSeed + '.' + hero + origin + '.' + player.classId + '.' + z;
}
function chartOf(z) {
  const id = chartId(z);
  if (!tidied) {
    tidied = true;
    forgetOldWorlds();
  }
  if (!charts.has(id)) {
    let cells;
    try {
      cells = explored(id, z);
    } catch {
      cells = new Set();
    }
    charts.set(id, { cells, fresh: [] });
  }
  return charts.get(id);
}
// Only visited mainland charters are eligible for the atlas directory. Temporary reveal never
// grants a permanent shortcut to an unexplored settlement.
export function visitedMainland({ x, y }) {
  return visitedOn({ x, y }, 'ground');
}
export function visitedOn({ x, y }, layer) {
  return chartOf(layer).cells.has(Math.floor(x / cell) + stride * Math.floor(groundY(y) / cell));
}
// The portable campaign is a snapshot of walked cells. Debug reveal is never persisted.
export function atlasData() {
  return Object.fromEntries(layers.map((z) => [z, [...chartOf(z).cells]]));
}
function persist(id, cells) {
  try {
    localStorage.setItem(id, JSON.stringify([...cells]));
  } catch {}
}
// Walked but not written down yet. A whole chart is thousands of numbers and a runner enters a new cell every second or
// two, so after one is written the next waits a few seconds, or for the page to close (ui/mapFrame.js).
const unsaved = new Set();
let savedAt = -Infinity;
export function saveWalk() {
  if (!unsaved.size) return;
  for (const id of unsaved) persist(id, charts.get(id).cells);
  unsaved.clear();
  savedAt = performance.now();
}
// Called every frame of play: the country around the hero is known from now on.
export function chartWalk() {
  if (unsaved.size && performance.now() - savedAt > 4000) saveWalk();
  const z = chartKey();
  if (!layers.includes(z)) return;
  const chart = chartOf(z),
    here = Math.floor(player.x / cell) + Math.floor(groundY(player.y) / cell) * stride;
  if (chart.last === here) return;
  chart.last = here;
  const before = chart.fresh.length;
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const k = here + i + j * stride;
      if (i * i + j * j > 17 || chart.cells.has(k)) continue;
      chart.cells.add(k);
      chart.fresh.push(k);
    }
  if (chart.fresh.length > before) unsaved.add(chartId(z));
}
export function restoreAtlas(data) {
  for (const z of layers) {
    if (!Array.isArray(data[z])) continue;
    const cells = new Set(data[z].filter((k) => Number.isSafeInteger(k) && k >= -25000 && k <= 172000));
    charts.set(chartId(z), { cells, fresh: [] });
    persist(chartId(z), cells);
  }
  frames.clear();
}
export function fog(g, w, h, view, named, z = chartKey()) {
  if (!layers.includes(z)) return allVisible;
  const id = chartId(z),
    { cells: charted, fresh } = chartOf(z);
  let frame = frames.get(id);
  if (!frame) {
    // One for each layer; both shores can be on one map.
    if (frames.size >= layers.length) frames.delete(frames.keys().next().value);
    frames.set(id, (frame = {}));
    shade(frame, charted, z);
  } else if (fresh.length) shade(frame, fresh, z, false);
  fresh.length = 0;
  const mask = frame.mask;
  if (survey.debug) return allVisible;
  const size = cell * view.scale,
    start = view.x / cell - w / (2 * size),
    top = view.y / cell - h / (2 * size);
  g.save();
  g.imageSmoothingEnabled = true;
  const f = size / units;
  const ax = -(start + margin) * size,
    ay = -(top + margin) * size;
  const u = Math.max(0, -ax / f - 1),
    v = Math.max(0, -ay / f - 1),
    dw = Math.min(mask.width - u, w / f + 2),
    dh = Math.min(mask.height - v, h / f + 2);
  if (dw > 0 && dh > 0) g.drawImage(mask, u, v, dw, dh, ax + u * f, ay + v * f, dw * f, dh * f);
  g.restore();
  const known = (x, y) => charted.has(Math.floor(start + x / size) + stride * Math.floor(top + y / size));
  for (let i = named.length - 1; i >= 0; i--) if (!known(named[i].x, named[i].y)) named.splice(i, 1);
  return known;
}
