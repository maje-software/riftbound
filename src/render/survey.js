// Only walking changes the chart. Panning does not count.
import { worldSeed } from '../core/seed.js';
import { player } from '../core/state.js';
import { groundY } from '../world/layers.js';
import { chartKey, survey } from '../core/scout.js';
const cell = 370;
const allVisible = () => true;
// One soft mask per active chart. Drawing new cells into this low-resolution
// texture avoids a gradient per cell per frame, even at full continent zoom.
let mask;
const margin = 48,
  units = 5,
  span = 384,
  stride = 512;
// Old charts were packed into a grid 256 columns wide. Expand each visited cell into
// four so exploring a larger world does not mean forgetting the roads already travelled.
function explored(id, zone) {
  if (globalThis.__eastTest) return new Set();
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
function shade(cells, reset = true) {
  if (!mask) {
    mask = document.createElement('canvas');
    mask.width = mask.height = units * span;
  }
  const ink = mask.getContext('2d');
  if (reset) {
    ink.globalCompositeOperation = 'source-over';
    ink.fillStyle = '#101e2c';
    ink.fillRect(0, 0, mask.width, mask.height);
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
const chartId = (z) => 'rift.survey.3.' + worldSeed + '.' + player.raceId + '.' + player.classId + '.' + z;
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
// The portable campaign is a snapshot of walked cells. Debug reveal is never persisted.
export function atlasData() {
  return Object.fromEntries(layers.map((z) => [z, [...readCells(z)]]));
}
function persist(id, cells) {
  if (globalThis.__eastTest) return;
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
  key = '';
}
let key = '',
  last = '';
export function fog(g, w, h, view, named) {
  const z = chartKey();
  if (!layers.includes(z)) return allVisible;
  const id = chartId(z),
    charted = readCells(z);
  const refresh = key !== id || !mask;
  if (refresh) {
    key = id;
    last = '';
  }
  const cx = Math.floor(player.x / cell),
    cy = Math.floor(groundY(player.y) / cell),
    here = cx + cy * stride;
  if (last !== here) {
    last = here;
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
      if (!refresh) shade(fresh, false);
      persist(key, charted);
    }
  }
  if (refresh) shade(charted);
  if (survey.debug) return allVisible;
  const size = cell * view.scale,
    start = view.x / cell - w / (2 * size),
    top = view.y / cell - h / (2 * size);
  g.save();
  g.imageSmoothingEnabled = true;
  g.drawImage(mask, -(start + margin) * size, -(top + margin) * size, span * size, span * size);
  g.restore();
  const known = (x, y) => charted.has(Math.floor(start + x / size) + stride * Math.floor(top + y / size));
  for (let i = named.length - 1; i >= 0; i--) if (!known(named[i].x, named[i].y)) named.splice(i, 1);
  return known;
}
