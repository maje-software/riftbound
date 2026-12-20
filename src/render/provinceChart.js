// The political atlas. Charters are fixed to the land, while banners and the two disputed crossings can change hands.
import { OVERWORLD_WIDTH, SOUTHLANDS } from '../core/constants.js';
import { FACTIONS } from '../world/front.js';
import { offices, palaceDoor, stateAt } from '../world/states.js';
import { provinces } from '../world/provinces.js';
import { tint, stateMark } from './stateCharts.js';

// Trace the actual sovereignty test, including neutral enclaves. Each row is sampled once per terrain
// sheet. A narrow wash under the line separates the Spine and the independent homelands from both states.
export function provincialBorders(g) {
  const step = 96,
    w = Math.ceil(OVERWORLD_WIDTH / step) + 2,
    h = Math.ceil(SOUTHLANDS / step) + 2;
  const grid = Array.from({ length: h }, (_, j) => Array.from({ length: w }, (_, i) => stateAt((i - 1) * step, (j - 1) * step)));
  g.save();
  for (const side of ['sun', 'moon']) {
    const edge = new Path2D(),
      areas = new Path2D();
    for (let j = 0; j < h - 1; j++) {
      let start = null;
      for (let i = 0; i < w - 1; i++) {
        const x = (i - 1) * step,
          y = (j - 1) * step,
          a = grid[j][i] === side,
          b = grid[j][i + 1] === side,
          c = grid[j + 1][i + 1] === side,
          d = grid[j + 1][i] === side;
        if (a && start === null) start = x;
        if (!a && start !== null) {
          areas.rect(start, y, x - start, step);
          start = null;
        }
        if (a === b && a === c && a === d) continue;
        const points = [];
        if (a !== b) points.push([x + step / 2, y]);
        if (b !== c) points.push([x + step, y + step / 2]);
        if (c !== d) points.push([x + step / 2, y + step]);
        if (d !== a) points.push([x, y + step / 2]);
        for (let r = 0; r < points.length; r += 2) {
          edge.moveTo(...points[r]);
          edge.lineTo(...points[r + 1]);
        }
      }
      if (start !== null) areas.rect(start, (j - 1) * step, OVERWORLD_WIDTH - start, step);
    }
    g.fillStyle = side === 'sun' ? '#dc674e18' : '#46bed51c';
    g.fill(areas);
    g.lineWidth = 340;
    g.strokeStyle = side === 'sun' ? '#8a2b3452' : '#10496761';
    g.stroke(edge);
    g.lineWidth = 124;
    g.strokeStyle = FACTIONS[side].dark + 'a8';
    g.stroke(edge);
    g.lineWidth = 53;
    g.strokeStyle = tint[side];
    g.stroke(edge);
  }
  g.restore();
}

// Hide minor settlements at continent scale and show the actual local service on detailed city charts.
// All pin coordinates remain the real doorway even where the pictogram stands in for a whole capital.
const keys = new Map();
export function provinceMarks(k, small) {
  const key = (small ? 16 : 0) + [0.019, 0.021, 0.04, 0.092, 0.11, 0.115, 0.15].filter((v) => k >= v).length;
  if (keys.has(key)) return keys.get(key);
  const marks = [];
  function add(at, kind, label, caption, size, shift) {
    marks.push({ at, kind, label, caption, size: small ? Math.min(size, 7) : size, shift });
  }
  for (const side of ['sun', 'moon']) {
    const door = palaceDoor(side),
      f = FACTIONS[side];
    if (k < 0.04) add(door, 'seal', f.hold.name + ' · ' + f.name + ' · ' + door.name, f.hold.name, 13, -24);
    else {
      add(door, 'court', door.name + ' · Royal audience', door.name, 10, -21);
      for (const o of offices) {
        if (o.side !== side || o.kind === 'palace' || (!o.zone && k < 0.115)) continue;
        if (o.zone) add(o, 'battle', o.name + ' · ' + (o.zone === 'isle' ? 'Barracks' : 'Armoury'), o.name, 9, 0);
        else add(o, 'lore', o.name, k >= 0.15 ? o.name : null, 7, 18);
      }
    }
  }
  for (const p of provinces) {
    if (k < 0.021 && p.kind !== 'town') continue;
    const at = k >= 0.092 ? p.service : p;
    add(
      at,
      p.kind,
      p.name + ' · ' + FACTIONS[p.side].short + ' ' + p.kind + ' · ' + p.service.name,
      k >= 0.11 ? p.name + ' · ' + p.service.name : k >= 0.019 ? p.name : null,
      8,
      -19,
    );
  }
  keys.set(key, marks);
  return marks;
}
export function drawProvinceMarks(g, marks, put, known) {
  for (const { at, kind, label, size } of marks) {
    if (!known(at.x, at.y)) continue;
    put(at.x, at.y, label, (x, y) => stateMark(g, x, y, at.side, kind, size), { landmark: at });
  }
}
