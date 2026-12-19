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
  span = 256;
function shade(cells) {
  if (!mask) {
    mask = document.createElement('canvas');
    mask.width = mask.height = units * span;
  }
  const ink = mask.getContext('2d');
  ink.globalCompositeOperation = 'source-over';
  ink.fillStyle = '#101e2c';
  ink.fillRect(0, 0, mask.width, mask.height);
  ink.globalCompositeOperation = 'destination-out';
  for (const k of cells) {
    const j = Math.round((k - 96) / 256),
      i = k - j * 256;
    const x = (i + margin + 0.5) * units,
      y = (j + margin + 0.5) * units;
    const mist = ink.createRadialGradient(x, y, units * 0.32, x, y, units * 1.32);
    mist.addColorStop(0, '#000');
    mist.addColorStop(1, '#0000');
    ink.fillStyle = mist;
    ink.fillRect(x - units * 2, y - units * 2, units * 4, units * 4);
  }
}

let key = '',
  charted = new Set(),
  last = '';
export function fog(g, w, h, view, named) {
  const z = chartKey();
  if (!['ground', 'deep', 'sky', 'tide'].includes(z)) return allVisible;
  const id = 'rift.survey.2.' + worldSeed + '.' + player.raceId + '.' + player.classId + '.' + z;
  if (key !== id) {
    key = id;
    mask = null;
    last = '';
    charted = new Set();
    try {
      charted = new Set(JSON.parse(localStorage.getItem(key) || '[]'));
    } catch {}
  }
  const cx = Math.floor(player.x / cell),
    cy = Math.floor(groundY(player.y) / cell),
    here = cx + cy * 256;
  if (last !== here) {
    last = here;
    const old = charted.size;
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (i * i + j * j <= 17) charted.add(here + i + j * 256);
    if (old !== charted.size) {
      shade(charted);
      try {
        localStorage.setItem(key, JSON.stringify([...charted]));
      } catch {}
    }
  }
  if (survey.debug) return allVisible;
  if (!mask) shade(charted);
  const size = cell * view.scale,
    start = view.x / cell - w / (2 * size),
    top = view.y / cell - h / (2 * size);
  g.save();
  g.imageSmoothingEnabled = true;
  g.drawImage(mask, -(start + margin) * size, -(top + margin) * size, span * size, span * size);
  g.restore();
  const known = (x, y) => charted.has(Math.floor(start + x / size) + 256 * Math.floor(top + y / size));
  for (let i = named.length - 1; i >= 0; i--) if (!known(named[i].x, named[i].y)) named.splice(i, 1);
  return known;
}
