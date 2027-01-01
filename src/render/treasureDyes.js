// Match the public outfit by name. No inventory fields or per-frame colour conversions on remote heroes.
import { treasures } from '../items/treasures.js';
import { outline } from './outlines.js';
import { cuts } from './sourceMarks.js';

const mix = (a, b, f) => {
  let hex = '#';
  for (let i = 1; i < 7; i += 2) {
    const u = parseInt(a.slice(i, i + 2), 16),
      v = parseInt(b.slice(i, i + 2), 16);
    hex += Math.round(u + (v - u) * f)
      .toString(16)
      .padStart(2, '0');
  }
  return hex;
};
// Earlier saves may include the quality prefix in the display name.
export const equipmentLabel = (name) => name.replace(/^(Common|Uncommon|Rare|Epic|Legendary) /, '');
export const sourceDyes = new Map();
for (const [id, { item, color, mark, area }] of Object.entries(treasures)) {
  const midnight = id === 'nightKite',
    engine = area === 'The Helix Engine';
  const deep = midnight
    ? '#422777'
    : engine
      ? '#152c52'
      : ['scale', 'flame', 'blade', 'fang'].includes(mark)
        ? '#381729'
        : '#122044';
  const shadow = mix(deep, '#07091a', 0.58),
    base = midnight ? '#482978' : mix(deep, color, engine ? 0.29 : 0.36);
  const lit = mix(color, '#fff6f2', 0.23),
    rim = engine ? '#e1f6ff' : mix(color, '#ffcd72', 0.61);
  const fabric = item.equipSlot === 'cloak';
  sourceDyes.set(item.name, {
    mark,
    colors: [base, shadow, lit, rim, color],
    cloth: fabric ? 'woven-' + id : null,
    thread: fabric ? [midnight ? '#aaa2ff' : color, base, shadow, rim] : null,
  });
}
// The same even-odd path is stamped on the journal page. Anchor its centre on the cloth or stone.
export function inlay(g, mark, color, scale) {
  const shape = outline(cuts[mark]);
  g.save();
  g.scale(scale, scale);
  g.translate(-12, -12);
  g.lineJoin = 'round';
  g.lineWidth = 2.5;
  g.strokeStyle = '#120e27';
  g.stroke(shape);
  g.fillStyle = color;
  g.fill(shape, 'evenodd');
  g.restore();
}
