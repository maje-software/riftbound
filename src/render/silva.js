// Pre-lit 38° landscape models and their foot anchors. The same stamps feed the live crowns and sun shadows.
import { flora } from './silvaAssets.js';
import { canvas, W } from './canvas.js';
const sheets = new Map();
let ready = 0;
export async function setupSilva() {
  const groups = new Set(Object.values(flora).map((entry) => entry[0]));
  await Promise.allSettled(
    [...groups].map(async (group) => {
      const img = new Image();
      const key = 'flora-' + group;
      img.src = globalThis.__riftArt?.[key] || './assets/' + key + '.webp';
      await img.decode();
      const sheet = { full: img };
      sheets.set(group, sheet);
      if (group === 'stone') ready = 1;
      if (group === 'stone' || group === 'frost' || typeof createImageBitmap !== 'function') return;
      sheet.half = await createImageBitmap(img, {
        resizeWidth: img.width / 2,
        resizeHeight: img.height / 2,
        resizeQuality: 'high',
      });
    }),
  );
}
export const stoneState = () => ready;
export function plant(g, name, x, y, h, w = 0) {
  const data = flora[name];
  if (!data) return false;
  const [group, left, top, width, height, fx, fy] = data;
  const atlas = sheets.get(group);
  if (!atlas) return false;
  w ||= (h * width) / height;
  const small = atlas.half && (canvas.width / W) * h < height * 0.55;
  const s = small ? 0.5 : 1;
  g.drawImage(small ? atlas.half : atlas.full, left * s, top * s, width * s, height * s, x - w * fx, y - h * fy, w, h);
  return true;
}

// Companion species drift away from the dominant silhouette at the edge of a stand.
// The first twenty ids are the original painted crowns, retained if decoding ever fails.
const trees = [
  'oak',
  'hornbeam',
  'beech',
  'aspen',
  'linden',
  'pear',
  'redgum',
  'willow',
  'mourner',
  'fir',
  'spruce',
  'yew',
  'rime',
  'cedar',
  'bloodFir',
  'smoulder',
  'blight',
  'phantom',
  'wraith',
  'scarlet',
  'lich',
  'coast',
  'coconut',
  'fan',
  'violet',
  'kelp',
  'inkcap',
];
const forestPalette = {
  plains: 'oak hornbeam oak aspen beech hornbeam fir pear',
  forest: 'linden willow fir willow spruce yew linden aspen',
  abyss: 'bloodFir scarlet scarlet bloodFir rime cedar wraith',
  shadow: 'phantom mourner phantom yew wraith wraith lich',
  pale: 'cedar rime rime bloodFir rime cedar',
  spore: 'violet kelp lich inkcap willow violet kelp',
  glass: 'smoulder beech fan redgum blight',
  march: 'wraith phantom bloodFir lich scarlet',
  cinder: 'blight smoulder blight redgum blight',
  isle: 'coconut coast fan hornbeam coast linden',
  ashfall: 'redgum blight smoulder redgum blight',
  glade: 'pear aspen linden hornbeam linden willow oak fir',
  cairn: 'cedar fir yew spruce cedar rime aspen',
  claw: 'coconut redgum fan beech coast fan',
};
const stands = {
  plains: { 0: 'oak', 3: 'beech', 15: 'hornbeam' },
  forest: { 1: 'fir', 16: 'linden', 10: 'willow' },
  pale: { 6: 'rime', 13: 'cedar', 18: 'rime' },
  shadow: { 11: 'phantom', 2: 'yew', 17: 'wraith' },
  abyss: { 5: 'bloodFir', 17: 'scarlet' },
  spore: { 4: 'violet', 16: 'kelp', 10: 'inkcap' },
  cinder: { 8: 'blight', 19: 'smoulder' },
  ashfall: { 8: 'smoulder', 19: 'blight' },
  glade: { 9: 'aspen', 16: 'pear', 0: 'hornbeam' },
  cairn: { 6: 'cedar', 13: 'spruce', 18: 'yew' },
};
const fallback = [0, 15, 3, 15, 16, 0, 7, 10, 4, 1, 1, 2, 6, 18, 5, 8, 8, 11, 17, 5, 11, 12, 12, 7, 4, 4, 4];
const families = Object.fromEntries(Object.entries(forestPalette).map(([key, list]) => [key, list.split(' ')]));
export function speciesId(kind, area, authored, n) {
  const biome = area === 'salt' ? 'isle' : area === 'fen' ? 'claw' : kind;
  const list = families[biome] || families.forest;
  const dominant = stands[biome]?.[authored];
  const name = dominant && n < 0.81 ? dominant : list[Math.floor(n * list.length) % list.length];
  return 20 + trees.indexOf(name);
}
export const paintedSpecies = (id) => fallback[id - 20] ?? id;
export function drawSpecies(g, id, h) {
  return plant(g, trees[id - 20], 0, 0, h);
}
export function spread(id, h) {
  const model = flora[trees[id - 20]];
  return model ? (h * model[3]) / model[4] : h * 0.75;
}
const deposit = { pale: 1, abyss: 1, cairn: 1, cinder: 2, ashfall: 2, shadow: 3, march: 3, spore: 4, glass: 5, claw: 5 };
export function outcrop(g, x, y, r, id, n) {
  const name = 'cobble' + (deposit[id] || 0) + (n < 0.54 ? 0 : 1);
  const h = r * (1.64 + n * 0.49);
  return plant(g, name, x, y, h, 2.39 * r);
}
const rock = { pine: 0, ice: 1, fire: 2, moon: 3, spore: 4, glass: 5 };
let contact;
function foot(g, x, y, w, h) {
  if (!contact) {
    contact = document.createElement('canvas');
    contact.width = contact.height = 96;
    const c = contact.getContext('2d'),
      v = c.createRadialGradient(48, 48, 2, 48, 48, 48);
    v.addColorStop(0, '#060d1aee');
    v.addColorStop(0.56, '#080f1bbf');
    v.addColorStop(1, '#09122100');
    c.fillStyle = v;
    c.fillRect(0, 0, 96, 96);
  }
  g.drawImage(contact, x - w / 2, y - h / 2, w, h);
}
export function relief(g, kind, v, p, r) {
  const model = 'fell' + rock[kind] + (v % 3);
  if (!sheets.has(flora[model][0])) return false;
  const w = r * (2.65 + 0.22 * p.seed);
  const h = r * ((v % 3 === 1 ? 2.22 : 2.93) + 0.23 * p.seed);
  g.save();
  g.translate(p.x, p.y);
  foot(g, 0.04 * w, 0.037 * h, 1.13 * w, 0.48 * w);
  if (v % 2 === 1) g.scale(-1, 1);
  plant(g, model, 0, 0, h, w);
  g.restore();
  return true;
}
export function hoarfrost(g, x, y, w, h) {
  const info = flora.hoarfrost;
  if (!sheets.has('frost')) return false;
  const height = h + 95;
  return plant(g, 'hoarfrost', x, y - h + height * info[6], height, w);
}

// The natural understory occupies the same authored slots as the sprites it replaces.
// Local movement, sparkles and insects remain layered above this pass by drift().
const thickets = {
  plains: [null, 'hornbeam', 'wheel', 'marsh1', 'briar0', 'marker'],
  forest: [null, 'willow', 'log', 'marsh0', 'inkcap', 'briar3'],
  shadow: [null, 'phantom', 'watch', 'vigil', 'gem3', 'briar2'],
  pale: [null, 'rime', 'stag', 'gem1', 'icepost', 'snowlog'],
  abyss: ['scarlet', 'briar6', 'bones', 'gem3', 'bloodFir', 'wraith'],
  spore: ['kelp', 'violet', 'briar3', 'inkcap', 'lich', 'briar3'],
  cinder: ['cobble20', 'gem2', 'kiln', null, 'gem2', 'gibbet'],
  glade: ['briar1', 'marsh0', 'log', null, 'briar0', 'inkcap'],
  glass: [null, null, null, 'gem5'],
  isle: ['cobble00', 'log', null, null, 'marsh0'],
  ashfall: ['blight', 'gem2', 'cobble21', 'kiln', 'gibbet'],
  cairn: ['marker', 'cobble10', 'briar2', 'icepost', 'stag'],
  claw: ['briar4', 'log', null, null, 'marsh1', 'wheel'],
};
const heights = {
  watch: 151,
  gibbet: 151,
  kiln: 147,
  wheel: 82,
  stag: 96,
  bones: 83,
  marker: 117,
  icepost: 112,
  vigil: 140,
  snowlog: 63,
  log: 55,
  scarlet: 145,
  wraith: 136,
  blight: 145,
  lich: 148,
  bloodFir: 149,
  hornbeam: 182,
  willow: 172,
  rime: 176,
  phantom: 166,
  kelp: 88,
  inkcap: 101,
  violet: 134,
};
export function smallPlant(g, id, v, phase, t) {
  const name = thickets[id]?.[v];
  if (!name || !sheets.has(flora[name][0])) return false;
  const height = heights[name] ?? (name.startsWith('gem') ? 125 : 77);
  const moving = !name.startsWith('gem') && !name.startsWith('cobble') && flora[name][0] !== 'trail';
  const size = height * (0.936 + 0.071 * Math.sin(phase * 5));
  foot(g, 2, 1, Math.min(127, size * 1.54), Math.min(38, size * 0.54));
  g.save();
  if (moving) g.transform(1, 0, 0.015 * Math.sin(t * 1.5 + phase), 1, 0, 0);
  plant(g, name, 0, 0, size);
  g.restore();
  return true;
}
const floor = {
  plains: 'briar0',
  forest: 'marsh0',
  glade: 'briar1',
  cairn: 'briar2',
  pale: 'briar7',
  shadow: 'briar2',
  spore: 'briar3',
  ashfall: 'briar4',
  abyss: 'briar6',
  claw: 'marsh1',
  isle: 'briar1',
  reach: 'briar3',
};
export function lowCover(g, id, n, t, seed) {
  const stone = n < 0.16;
  const name = floor[id];
  if (!stone && (!name || n < 0.32 || (n > 0.5 && (id === 'plains' || id === 'forest' || id === 'glade' || id === 'spore'))))
    return false;
  if (stone ? !sheets.has('stone') : !sheets.has('floor')) return false;
  foot(g, 1, 1, 40, 15);
  if (stone) return outcrop(g, 0, 0, 12 + seed * 7, id, seed);
  g.transform(1, 0, 0.041 * Math.sin(t * 1.22 + seed * 14), 1, 0, 0);
  return plant(g, name, 0, 0, 16 + seed * 16);
}
// Release graphics on permanent navigation. A cached page can be restored intact.
if (typeof window !== 'undefined')
  window.addEventListener('pagehide', ({ persisted }) => {
    if (persisted) return;
    for (const { half } of sheets.values()) half?.close();
    sheets.clear();
  });
