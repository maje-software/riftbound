// The same heraldry is chased into armour, embroidered on cloaks and projected on a charged hit.
import { tierSets } from '../items/sets.js';
import { chimeImpact } from './kestrelArms.js';
import { machineImpact } from './helixRelics.js';
import { disk, ink, path, star, white } from './enamel.js';
import { linear } from './gradients.js';

// Enamel, deep fold, edge, metalwork, inner light. Each silhouette is in right shoulder coordinates.
export const houses = {
  warrior: {
    colors: ['#536176', '#171827', '#e6f6ff', '#ffbc59', '#ff5d1c'],
    crest: 'M-9 -7H9L7 -3H4L2 0V4L7 7H-7L-2 4V0L-5 -3H-8Z',
    shell: 'M-7 1L-5 -13H1L1 -9H5V-17H11V-10L17 -13L20 -3L17 2L18 7L5 12L-3 8Z',
    ridge: 'M-4 -7L7 -4L18 -8L18 -4L7 0L-4 -3Z M-2 5L7 7L17 3L15 7L6 10Z',
  },
  ranger: {
    colors: ['#1c6446', '#0a292b', '#bde56c', '#fbd287', '#bcff37'],
    crest: 'M0 10L-2 3L-8 0L-10 -8L-3 -2L0 -10L3 -2L10 -8L8 0L2 3Z',
    shell: 'M-6 4Q-7 -9 5 -12L5 -5L21 -22L18 -11L24 -15L18 -4L22 -6Q17 6 5 10L1 7L-3 12Z',
    ridge: 'M-3 7Q7 -3 19 -18L10 -4L20 -11L11 -1L17 -3L3 7Z',
  },
  shadowstalker: {
    colors: ['#303062', '#0c0a1f', '#9097ed', '#cdc8ff', '#6ff9ff'],
    crest: 'M-10 -8L-1 -3L0 2L1 -3L10 -8L7 1L2 4L0 10L-2 4L-7 1Z',
    shell: 'M-6 2L-2 -9L8 -12L21 -6L16 -4L25 1L14 2L21 7L10 6L15 13L4 8L-2 10Z',
    ridge: 'M-3 4L1 -7L7 -10L18 -6L7 -7L3 -3L14 0L4 0L11 5L1 3Z',
  },
  mage: {
    colors: ['#2745ae', '#120c44', '#7ccaff', '#ffd66e', '#68fcff'],
    crest: 'M0 -11L3 -3L10 -6L5 0L10 6L3 3L0 11L-3 3L-10 6L-5 0L-10 -6L-3 -3Z',
    shell: 'M-6 4L-2 -8L3 -4L8 -18L13 -6L18 -11L16 1L10 11L4 7Z',
    ridge: 'M-6 -9Q-6 -14 12 -5Q28 4 16 6L15 4Q22 3 9 -3Q-3 -9 -4 -7Z M8 -15L10 -4L8 2L6 -5Z',
  },
  necromancer: {
    colors: ['#345153', '#150f25', '#97ab94', '#f7e4b6', '#50ffae'],
    crest: 'M-9 -2Q-8 -11 0 -9Q8 -11 9 -2L7 3L4 4L4 9H-4L-4 4L-7 3Z',
    shell: 'M-6 6L-5 -11L1 -6L3 -18L8 -7Q19 -9 18 -20Q26 -8 16 -3L19 2L13 0L12 10L8 4L3 13L0 6Z',
    ridge: 'M2 -13L6 -4Q20 -4 20 -14Q21 0 9 0L4 7L1 1L-4 -7L2 -3Z',
  },
  hemomancer: {
    colors: ['#a71c46', '#2b092b', '#fb6c8a', '#ffd297', '#ff2756'],
    crest: 'M0 10Q-15 -1 -8 -7Q-4 -11 0 -5Q4 -11 8 -7Q15 -1 0 10Z',
    shell: 'M-5 5Q-10 -6 0 -13L4 -8Q10 -16 16 -14L15 -5Q25 0 13 7L6 13Z',
    ridge: 'M-2 2Q-5 -11 5 -5Q10 -10 14 -10L11 -3Q18 1 8 8L1 4L10 4L5 -1Z',
  },
  abyss: {
    colors: ['#372c63', '#090f29', '#7799cc', '#98eadb', '#43ffdf'],
    crest: 'M-10 0Q0 -13 10 0Q0 13 -10 0Z',
    shell: 'M-6 4Q-7 -12 3 -15L2 -7Q13 -9 14 -19Q21 -15 15 -5Q24 -3 19 7Q18 -1 13 0Q19 10 8 14Q13 7 6 5L1 12Z',
    ridge: 'M-3 -1Q14 -3 15 -15Q17 -3 7 -1L10 7L4 3L0 7Z',
  },
  valedorn: {
    colors: ['#9b3822', '#310e23', '#ff9e3e', '#ffe082', '#fff962'],
    crest: 'M-10 -6L-4 -1L0 -10L4 -1L10 -6L7 6H-7Z M-7 8H7V10H-7Z',
    shell: 'M-5 6L-6 -8L1 -5L5 -16L9 -6L20 -15L16 -2L20 3L12 11L7 8L3 13Z',
    ridge: 'M-5 -6L2 -2L5 -12L8 -1L18 -11L14 0L2 3Z M1 6L13 3L8 8Z',
  },
  caelune: {
    colors: ['#225291', '#10123b', '#74e4ec', '#e1edff', '#84ffff'],
    crest: 'M6 -9A10 10 0 1 0 9 6Q-7 6 6 -9Z',
    shell: 'M-5 6Q-7 -13 7 -10Q16 -20 23 -19Q23 -5 14 -3Q23 1 14 8L9 5L13 14L2 6Z',
    ridge: 'M-2 4Q4 -11 20 -16L15 -8L7 -3Q18 -2 14 5L6 0L9 8Z',
  },
};
const old = {
  hollow: ['#463175', '#110d27', '#b193f2', '#e6d8ff', '#ed66ff'],
  unburnt: ['#802c36', '#240e29', '#ff9051', '#ffd478', '#ff8425'],
};
export const houseOf = (item) => tierSets.get(item?.set)?.style;
export function insignia(g, id, t, size = 1) {
  const house = houses[id];
  if (!house) return;
  const [base, shade, light, metal, glow] = house.colors;
  g.save();
  g.scale(size, size);
  path(g, house.crest, linear(-4, -7, 4, 9, white, metal, base, metal), 2);
  if (id === 'necromancer') {
    for (const x of [-3.5, 3.5]) {
      disk(g, x, -1, 2.7, shade);
      disk(g, x, -1, 1.4, glow);
    }
  } else if (id === 'abyss') {
    disk(g, 0, 0, 5, shade);
    disk(g, 0, 0, 3.7, glow);
    path(g, 'M0 -4L1 0L0 4L-1 0Z', ink);
  } else {
    disk(g, 0, 0, 3.4, shade);
    disk(g, 0, 0, 2.5, glow);
    star(g, 0, 0, 3.4 + Math.sin(t * 3), light, t * 0.5);
  }
  g.restore();
}
export function mantle(g, a, t) {
  const h = houses[a.house];
  path(g, h.shell, linear(-2, -11, 10, 7, a.light, a.base, a.shade, a.base), 2.8);
  path(g, h.ridge, linear(0, -10, 4, 6, white, a.rim, a.base, a.rim), 1);
  g.translate(5, 0);
  g.rotate(-0.18);
  insignia(g, a.house, t, 0.72);
  if (a.socket) disk(g, 0, 5, 2, a.gem);
  const u = (t * 0.73) % 1;
  star(g, 7 + 3 * u, -7 - 9 * u, 3.2 * Math.sin(Math.PI * u), a.gem);
}
export function impact(g, id, k, legend = false) {
  if (id === 'kestrel') return chimeImpact(g, k);
  if (id === 'rail' || id === 'trinity') return machineImpact(g, k, id === 'trinity');
  const colors = houses[id]?.colors || old[id];
  if (!Array.isArray(colors)) return;
  const [base, , light, metal, glow] = colors;
  g.translate(0, -18 - k * 13);
  if (legend) {
    g.rotate(0.62 + k * 0.25);
    g.scale(1 - k * 0.8, 0.4 + Math.sqrt(k));
    path(g, 'M0 -50L4 -8L15 0L4 7L0 50L-4 9L-16 0L-4 -7Z', glow, 2, base);
    star(g, 0, 0, 17, white);
    return;
  }
  const r = 13 + 33 * Math.sqrt(k);
  g.lineWidth = 3 * (1 - k) + 0.5;
  g.strokeStyle = glow;
  for (let i = 0; i < 6; i++) {
    g.save();
    g.rotate((i * Math.PI) / 3 + k);
    g.beginPath();
    g.arc(0, 0, r, 0, 0.75);
    g.stroke();
    g.translate(r, 0);
    const w = 4 * (1 - k);
    g.scale(w, w);
    path(g, 'M-2 0L0 -1L3 0L0 1Z', light, 0.5, base);
    g.restore();
  }
  const s = 1 + Math.sin(k * Math.PI) * 0.75;
  if (houses[id]) insignia(g, id, k, s);
  else {
    g.scale(s, s);
    path(g, id === 'hollow' ? 'M-12 0Q0 -13 12 0Q0 13 -12 0Z' : 'M0 10Q-12 6 -8 -6L-4 -2L2 -13L4 -3L8 -7Q11 6 0 10Z', glow, 2);
    star(g, 0, 1, 7, metal);
  }
}
