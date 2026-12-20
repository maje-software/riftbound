// Crossing catalogue and spatial lookup. The lower path is terrain, the upper one is a continuous ramp, span, ramp.
const sites = [
  ['Sunbell Arcade', 3840, 13300, 'abbey', 112],
  ['The Crown Steps', 3733, 21290, 'citadel', 94],
  ['Stag’s Crossing', 14442, 11741, 'root', 91],
  ['The Old Kiln', 12999, 29811, 'basalt', 119],
  ['Briar Vault', 15008, 35431, 'ruin', 103],
  ['Moon Door', 32835, 17800, 'ruin', 118],
  ['Lumenfall Aqueduct', 31206, 9250, 'citadel', 108],
  ['The Cloven Thorn', 53650, 19310, 'root', 105],
  ['Gate of the Last Light', 55604, 22021, 'abbey', 112],
  ['Coppergate', 15200, 19350, 'citadel', 90],
  ['Dawn Market', 3464, 16302, 'abbey', 92],
];
export const spans = [];
const grid = new Map();
const index = (x, y) => (x >> 10) + (y >> 10) * 256;
export function setupSpans(mouths, canStand) {
  spans.length = 0;
  grid.clear();
  const tunnels = [
    ['Saltcellar', 0, 'abbey'],
    ['The Ember Vent', 2, 'basalt'],
    ['Wintervault', 4, 'ice'],
    ['The Frost Spout', 8, 'ice'],
    ['The Mycelium Vault', 5, 'root'],
  ];
  for (const [name, x, y, style, rise] of sites.concat(tunnels.map(([n, i, s]) => [n, mouths[i].x, mouths[i].y, s, 124]))) {
    // Survey both landings on this seed. A displaced cave door keeps its portal centred.
    const cave = spans.length >= sites.length;
    let best = Infinity,
      chosen;
    for (const offset of cave ? [0, -40, 40, -62, 62] : [0, 60, -60, 125, -125, 195, -195, 260, -260]) {
      for (const len of [500, 454, 390, 546, 600, 693, 765, 890, 1010, 1110]) {
        let score = Math.abs(offset) / 10 + Math.abs(500 - len) / 8;
        const half = 140;
        for (let v = -110; v <= 110; v += 22) if (!canStand(x, y + offset + v, 18)) score += 70;
        for (const side of [-1, 1])
          for (let i = 0; i <= 120; i += 24) {
            if (!canStand(x + side * (len + i), y + offset, 23)) score += 80;
          }
        if (score < best) {
          best = score;
          chosen = {
            name,
            style,
            rise,
            cave,
            id: 'arch' + spans.length,
            kind: 'viaduct',
            cx: x,
            cy: y + offset,
            half,
            len,
            x: x - len,
            y: y + offset - 68,
            w: len * 2,
            h: 136,
          };
        }
      }
    }
    spans.push(chosen);
    for (let u = (chosen.x - 70) >> 10; u <= (chosen.x + chosen.w + 70) >> 10; u++)
      for (let v = (chosen.y - 280) >> 10; v <= (chosen.y + chosen.h + 70) >> 10; v++) {
        const k = u + v * 256;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(chosen);
      }
  }
}
export function spanAt(x, y, pad = 0) {
  const near = grid.get(index(x, y));
  if (near) for (const s of near) if (Math.abs(x - s.cx) <= s.len + pad && Math.abs(y - s.cy) <= s.h * 0.5 + pad) return s;
}
export const upper = (id) => typeof id === 'string' && id.startsWith('arch');
export function riseAt(s, x) {
  const f = Math.min(1, Math.max(0, (s.len - Math.abs(x - s.cx)) / (s.len - s.half)));
  return s.rise * f;
}
// Crossing the short end on foot commits to the ramp. Crossing a long edge stays below. Rails block lateral exit.
export function crossStep(s, id, px, py, x, y, r) {
  if (!s) return '';
  const side = Math.abs(y - s.cy),
    along = Math.abs(x - s.cx);
  const active = id === s.id;
  if (active && side > s.h / 2 - r && along < s.len - 44) return null;
  if (along > s.len || side > s.h / 2) return '';
  if (active) return id;
  if (along >= s.len - 14 && Math.abs(px - s.cx) > s.len && side <= s.h / 2 - r) return s.id;
  return '';
}
