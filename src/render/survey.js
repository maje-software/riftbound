// Only walking changes the chart. Panning does not count.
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
    const x = (i + margin + 0.5) * units,
      y = (j + margin + 0.5) * units;
    const mist = ink.createRadialGradient(x, y, units * 0.32, x, y, units * 1.32);
    mist.addColorStop(0, '#000');
    mist.addColorStop(1, '#0000');
    ink.fillStyle = mist;
    ink.fillRect(x - units * 2, y - units * 2, units * 4, units * 4);
  }
}

const layers = ['ground', 'sky', 'deep', 'tide'];
const charts = new Map();
function chartId(z) {
  // Keep local charts of migrated heroes separate from humans of the same class and seed.
  const origin = progress().homeDistrict === 'claw' ? 'vulpin' : player.raceId;
  return 'rift.survey.3.' + worldSeed + '.' + origin + '.' + player.classId + '.' + z;
}
function readCells(z) {
  const id = chartId(z);
  if (!charts.has(id)) {
    let cells;
    try {
      cells = explored(id, z);
    } catch {
      cells = new Set();
    }
    charts.set(id, cells);
  }
  return charts.get(id);
}
// Only visited mainland charters are eligible for the atlas directory. Temporary reveal never
// grants a permanent shortcut to an unexplored settlement.
export function visitedMainland({ x, y }) {
  return visitedOn({ x, y }, 'ground');
}
export function visitedOn({ x, y }, layer) {
  return readCells(layer).has(Math.floor(x / cell) + stride * Math.floor(groundY(y) / cell));
}
// The portable campaign is a snapshot of walked cells. Debug reveal is never persisted.
export function atlasData() {
  return Object.fromEntries(layers.map((z) => [z, [...readCells(z)]]));
}
function persist(id, cells) {
  try {
    localStorage.setItem(id, JSON.stringify([...cells]));
  } catch {}
}
export function restoreAtlas(data) {
  for (const z of layers) {
    if (!Array.isArray(data[z])) continue;
    const cells = new Set(data[z].filter((k) => Number.isSafeInteger(k) && k >= -25000 && k <= 172000));
    charts.set(chartId(z), cells);
    persist(chartId(z), cells);
  }
  frames.clear();
}
export function fog(g, w, h, view, named, z = chartKey()) {
  if (!layers.includes(z)) return allVisible;
  const id = chartId(z),
    charted = readCells(z);
  const refresh = !frames.has(id);
  if (refresh) {
    // Two independent charts can be visible. Never let a distant shore count as a visit.
    if (frames.size >= 3) frames.delete(frames.keys().next().value);
    frames.set(id, {});
  }
  const frame = frames.get(id);
  const cx = Math.floor(player.x / cell),
    cy = Math.floor(groundY(player.y) / cell),
    here = cx + cy * stride;
  if (z === chartKey() && frame.last !== here) {
    frame.last = here;
    const fresh = [];
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        const k = here + i + j * stride;
        if (i * i + j * j <= 17 && !charted.has(k)) {
          charted.add(k);
          fresh.push(k);
        }
      }
    if (fresh.length) {
      if (!refresh) shade(frame, fresh, z, false);
      persist(id, charted);
    }
  }
  if (refresh) shade(frame, charted, z);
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
