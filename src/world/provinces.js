// The inhabited countryside. The charter fixes each road junction and the grade of each square on every seed.
import { provincialLife } from './provincialLife.js';

// id • place • district • centre • junction on an existing highway • ground level • local trade • street plan.
const west = [
  ['barley', 'Barleycross', 'village', 5909, 10227, 5312, 10227, 77, 'mill', 1],
  ['reed', 'Reedhaven', 'town', 11936, 14277, 11936, 13555, 31, 'mill', -1],
  ['alder', 'Alder Fold', 'village', 12895, 6303, 13492, 6303, 96, 'garden', -1],
  ['wick', 'Longwick Lookout', 'outpost', 20114, 8993, 20114, 8471, 38, 'tower', 1],
  ['toll', 'Old Toll Fort', 'outpost', 18155, 16884, 18155, 17406, 22, 'mill', -1],
  ['orchard', 'Pear Hollow', 'village', 10701, 21478, 10701, 22075, 34, 'cider', -1],
  ['ash', 'Ashguard', 'outpost', 21661, 26720, 21661, 26198, 65, 'forge', -1],
  ['copper', 'Bellfoundry', 'town', 11113, 26777, 11113, 26055, 65, 'forge', 1],
];
const east = [
  ['sleet', 'Sleetwatch', 'outpost', 36950, 11802, 36950, 11280, 131, 'tower', -1],
  ['rime', 'Rimeglass', 'town', 40837, 11510, 40837, 12232, 125, 'lens', 1],
  ['silk', 'Silkbank', 'village', 46354, 10678, 46354, 11275, 77, 'loom', 1],
  ['moss', 'Mosslight', 'village', 51445, 12220, 51445, 11623, 90, 'garden', -1],
  ['opal', 'Opal Court', 'town', 53655, 16198, 52933, 16198, 19, 'glass', -1],
  ['needle', 'Needle Pass', 'outpost', 57111, 22466, 57111, 22988, 102, 'lens', 1],
  ['shard', 'Shardwell', 'village', 58656, 15406, 58656, 14809, 15, 'glass', 1],
  ['last', 'Last Lantern', 'outpost', 64012, 15252, 64012, 14730, 70, 'forge', 1],
];
const stops = { town: ['post', 'Royal Post', 590], village: ['inn', 'Wayside Inn', 465], outpost: ['watch', 'Watch House', 390] };
function charter(side, [id, name, kind, x, y, rx, ry, grade, trade, m]) {
  const [service, label, r] = stops[kind],
    buildings = [];
  const p = { id, name, side, kind, x, y, r, grade, trade, spur: { x: rx, y: ry }, buildings };
  // Buildings, garden plots, walls and civic doors share the same front-edge anchors as the renderer.
  function place(type, u, v, w, d) {
    const b = { type, x: x + u * m, y: y + v, w, d, seed: buildings.length + Math.abs(x - y) };
    buildings.push(b);
    if (type === service)
      p.service = { id: id + '-' + service, side, provinceId: id, kind: service, name: label, x: b.x, y: b.y + 48 };
  }
  let residents;
  const dx = Math.sign(rx - x),
    dy = Math.sign(ry - y);
  function post(distance, offset) {
    return [dx * distance - dy * offset, dy * distance + dx * offset];
  }
  // Leave four clear approaches to the green. The guards face the turnpike.
  const patrols = [post(r - 68, 58)];
  if (kind === 'town') {
    const tiers = trade === 'mill' || trade === 'glass';
    place('post', -182, -128, 216, 104);
    place(trade, 210, tiers ? -114 : -145, 166, 104);
    place('tower', -350, -247, 88, 68);
    place('house', -149, -307, 143, 67);
    place('house', 94, -322, 114, 72);
    place('hall', 277, -284, 180, 76);
    place('hall', -368, tiers ? 179 : 127, 162, 82);
    place('stall', -198, 184, 112, 60);
    place('stall', 165, 196, 124, 60);
    place('house', 356, 148, 130, 70);
    place('house', -318, 321, 110, 62);
    place('house', -158, tiers ? 365 : 329, 152, 70);
    place(tiers ? 'stall' : 'house', 158, 357, 148, 80);
    place('tower', 336, 309, 88, 68);
    for (const s of [-1, 1]) {
      place('wall', s * 217, -402, 270, 26);
      place('wall', s * 208, 421, 252, 26);
      place('bastion', s * 82, 422, 56, 42);
      place('bastion', s * 82, -395, 56, 42);
    }
    residents = [
      [-234 * m, 13],
      [240 * m, 40],
      [35, 228],
    ];
    patrols.push(post(506, -58), post(-483, 23));
  } else if (kind === 'village') {
    const linear = dx !== 0;
    place('inn', -150, -110, 181, 86);
    place(trade, 166, linear ? -67 : -102, 141, 86);
    place('house', linear ? 29 : -105, -246, 130, 60);
    place('house', -252, linear ? 175 : 154, 127, 68);
    place('stall', -109, 214, 98, 56);
    place('house', 194, linear ? 163 : 232, 146, 66);
    place('gardenPlot', linear ? 185 : 119, -250, 120, 57);
    place('gardenPlot', linear ? 222 : 304, linear ? 288 : 79, 116, 59);
    place('fence', -225, 287, 181, 16);
    place('fence', 209, 346, 153, 16);
    residents = [
      [-136 * m, 67],
      [121 * m, 32],
    ];
  } else {
    place('watch', -120, -73, 145, 69);
    place(trade, 124, -87, 93, 66);
    place('tent', m > 0 ? 118 : -135, 160, 126, 68);
    place('supply', m > 0 ? -140 : 137, 176, 89, 51);
    for (const s of [-1, 1]) {
      place('wall', s * 145, -215, 174, 26);
      place('wall', s * 145, 227, 174, 26);
      for (const j of [-1, 1]) {
        place('rampart', s * 231, j * 134 + 72, 28, 144);
        place(j === -1 ? 'tower' : 'bastion', s * 230, j * 212 + 10, 59, 44);
      }
    }
    residents = [[112 * m, 15]];
    patrols.push(post(-305, 22));
  }
  return Object.assign(p, provincialLife(p, residents, patrols));
}

export const provinces = [...west.map((t) => charter('sun', t)), ...east.map((t) => charter('moon', t))];
export const provinceCitizens = provinces.flatMap((p) => p.citizens);
export const provinceGuards = provinces.flatMap((p) => p.guards);
export const provinceServices = provinces.map((p) => p.service);
export function provinceAt(x, y, pad = 0) {
  for (const p of provinces) {
    const r = p.r + pad,
      dx = x - p.x;
    if (dx > -r && dx < r && dx * dx + (y - p.y) ** 2 < r * r) return p;
  }
}
export function provinceSolid(x, y, r = 0) {
  const p = provinceAt(x, y, r);
  if (!p) return false;
  for (const b of p.buildings) {
    const dx = Math.max(0, Math.abs(x - b.x) - b.w / 2),
      dy = Math.max(0, y - b.y, b.y - b.d - y);
    if (dx * dx + dy * dy <= r * r) return true;
  }
  return false;
}
