// Costume pieces and profession tools. Coordinates follow each character's moving joints.
import { ctx as g } from './canvas.js';
import { line as l, shape as p, oval as o } from './horses.js';
const ink = '#201427',
  gold = '#ffcd6a',
  bone = '#fff3ca';
function edged(c, ...pts) {
  p(c, ...pts);
  g.strokeStyle = ink;
  g.lineWidth = 1.4;
  g.stroke();
}
function diamond(x, y, r, c) {
  edged(c, [x - r, y], [x, y - r * 1.36], [x + r, y], [x, y + r * 1.36]);
  p('#fff8bf', [x - r * 0.7, y], [x, y - r], [x, y]);
}
function grip(c, b, a) {
  l(ink, 4.4, [0, b], [0, a]);
  l(c, 2.5, [0, b], [0, a]);
  for (let i = 0; i < 3; i++) l(gold, 1, [-1, i * 2 - 3], [1, i * 2 - 2]);
}
const tools = {
  hammer() {
    grip('#985534', 9, -18);
    edged('#625e79', [-9, -25], [8, -25], [10, -16], [4, -14], [-9, -16]);
    p('#cfdada', [-8, -24], [7, -24], [7, -22], [-8, -21]);
    diamond(0, -19, 3, '#ec661d');
  },
  scroll() {
    edged('#d0a767', [-6, 5], [-8, -11], [4, -15], [8, 2]);
    l(bone, 3, [-8, -11], [4, -15]);
    l('#96603e', 1, [-5, -8], [2, -10]);
    l('#96603e', 1, [-4, -5], [2, -7]);
    o(1, 0, 3, 3, '#bd4242');
    l(ink, 1.7, [-8, 5], [-13, -15]);
    edged('#cbe4df', [-10, -6], [-16, -11], [-15, -21], [-11, -17], [-9, -11]);
  },
  potion(t) {
    l('#473046', 5, [1, -1], [1, -12]);
    l('#ffd17f', 3, [1, -12], [1, -9]);
    o(1, 0, 7, 7, ink);
    o(1, 0, 5.6, 5.6, '#91dbff');
    o(1, 1, 4.7, 4.1, '#9b42bb');
    o(-1, -2, 1, 1, bone);
    for (let j = 0; j < 3; j++) {
      const q = (j / 3 + t * 0.54) % 1;
      o(2 * Math.sin(t * 4 + j), -13 - 13 * q, 1.54 - q, 1.54 - q, '#d6ffef');
    }
  },
  crossbow() {
    grip('#824228', 9, -18);
    l(ink, 5, [5, -23], [-4, -17], [-8, -8], [-5, 4], [5, 10]);
    l(gold, 2, [5, -23], [-4, -17], [-8, -8], [-5, 4], [5, 10]);
    l('#fff9c1', 1, [5, -23], [5, 10]);
  },
  shield() {
    edged('#455680', [-8, -8], [0, -12], [8, -7], [6, 4], [0, 10], [-7, 4]);
    l('#f7bb56', 1.7, [-7, -7], [0, -10], [7, -6], [5, 3], [0, 8], [-6, 3], [-7, -7]);
    diamond(0, -1, 4, gold);
  },
  grass(t) {
    grip('#b37547', 11, -19);
    for (const s of [-1, 1]) edged('#88b64b', [0, -15], [s * 8, -23], [s * 8, -14], [0, -10]);
    diamond(0, -24 + Math.sin(t * 2), 4, '#98feb8');
  },
  beacon() {
    l('#965632', 2, [-7, -9], [0, -17], [6, -9]);
    edged('#325875', [-7, -10], [7, -10], [5, 2], [0, 6], [-5, 2]);
    diamond(0, -3, 4.8, '#6be9ed');
  },
  satchel() {
    edged('#874832', [-7, -7], [8, -7], [8, 6], [-7, 6]);
    l(ink, 2, [-4, -7], [-4, -10], [5, -10], [5, -6]);
    p('#c47942', [-7, -6], [7, -6], [4, -1], [-4, -1]);
    o(0, 0, 1.75, 1.75, gold);
  },
  bread() {
    for (let j = -1; j <= 1; j++) {
      o(j * 4, -6, 3.5, 9, ink, j * 0.3);
      o(j * 4, -6, 3, 8, '#df842c', j * 0.3);
      for (let i = 0; i < 3; i++) l(bone, 1, [j * 4 - 1, -9 + i * 2], [j * 4 + 1, -10 + i * 2]);
    }
    edged('#885133', [-9, -4], [8, -4], [6, 3], [-6, 3]);
    l('#fbd070', 1, [-7, -1], [6, -1]);
  },
  bell() {
    l('#341e3a', 2, [0, 1], [0, -15]);
    o(0, -4, 2, 2, gold);
    edged('#cc9036', [-8, -6], [-4, -9], [-3, -16], [0, -19], [4, -16], [5, -9], [8, -6]);
    l(bone, 1.4, [-3, -14], [-4, -9]);
  },
};
const byProfession = {
  smith: 'hammer',
  gems: 'potion',
  hunter: 'crossbow',
  stable: 'satchel',
  alchemist: 'potion',
  books: 'scroll',
  stores: 'shield',
  circle: 'grass',
  cairn: 'hammer',
  tide: 'beacon',
  kindred: 'shield',
  foxfire: 'crossbow',
  gambler: 'satchel',
};
const byName = {
  edda: 'shield',
  quill: 'scroll',
  corvin: 'scroll',
  vetch: 'potion',
  tessaly: 'grass',
  pip: 'scroll',
  nan: 'bread',
  sorrel: 'scroll',
  ysolde: 'bell',
  ilka: 'bell',
  nocturne: 'beacon',
  hama: 'hammer',
  rook: 'satchel',
  brannic: 'shield',
};
const byRole = { Baker: 'bread', Storyteller: 'scroll', Mayor: 'scroll', Innkeeper: 'bell', Fishmonger: 'satchel' };
export function trade(n, t, bob) {
  const job = n.guard ? 'shield' : byName[n.id] || byProfession[n.vendor] || byRole[n.role];
  if (!job) return;
  g.save();
  g.translate(n.guard ? -13 : 14, -1 + bob);
  g.lineCap = g.lineJoin = 'round';
  g.rotate(0.11 + 0.14 * Math.sin(t * 2 + n.x));
  tools[job](t);
  g.restore();
}

export function pelt(kind, t, bite) {
  const sway = Math.cos(t * 3);
  if (kind === 'mossStalker' || kind === 'rareStalker') {
    for (const d of [-1, 1]) {
      const x = d * 6 + 9;
      l(ink, 4, [x, -16], [x - 6, -24], [x - 2, -31], [x + 2, -35]);
      l(kind === 'rareStalker' ? '#f6a3ff' : '#c1e680', 2.4, [x, -16], [x - 6, -24], [x - 2, -31], [x + 2, -35]);
      l(bone, 1.5, [x - 5, -26], [x - 11, -29], [x - 12, -34]);
      if (kind === 'mossStalker') p('#85d52f', [x - 5, -27], [x + 3, -26], [x + 5, -31], [x, -31]);
    }
    for (let j = -2; j <= 2; j++) diamond(j * 5, -11 - Math.abs(j % 2) * 2, 2.9, kind === 'rareStalker' ? '#bf83ff' : '#85ed69');
  }
  if (kind === 'ashStalker') {
    for (let j = 0; j < 5; j++) {
      const u = j * 5 - 10,
        v = Math.sin(t * 7 + j) * 5;
      edged('#e04c26', [u - 4, -9], [u - 8, -19 + v], [u - 1, -15], [u + 2, -23 - v], [u + 4, -8]);
      p('#ffd541', [u, -9], [u - 2, -13 + v * 0.5], [u + 3, -17 - v * 0.4], [u + 3, -10]);
    }
    l('#f99832', 2, [6, -19], [12, -7], [8, -4], [11, 0]);
  }
  if (kind === 'moorStalker') {
    for (let j = 0; j < 3; j++) {
      const x = 4 - j * 6;
      edged('#5c7197', [x - 10, -13], [x, -16], [x + 4, -9], [x, -3], [x - 5, -1]);
      p('#c1f5f4', [x - 9, -13], [x, -15], [x + 2, -11], [x, -12]);
    }
    diamond(6, -9, 3, '#9affff');
  }
  if (kind === 'duneProwler') {
    for (const d of [0, 1]) {
      const x = d * 13 + 6;
      edged('#dc9f50', [x - 3, -15], [x - 7, -31 + sway * 2], [x + 3, -26], [x + 4, -15]);
      p('#f9bb9b', [x, -16], [x - 4, -27], [x + 1, -24]);
    }
  }
  if (kind === 'lynxProwler') {
    for (const x of [4, 21]) p(ink, [x - 1, -21], [x - 2, -30 + sway * 2], [x + 3, -24], [x + 2, -19]);
    for (const x of [-20, -16, -12, -10, -6, -4, 0]) o(x, -6 + Math.sin(x) * 2, 1.3, 1.05, ink);
    for (const j of [1, 3]) l(bone, 1, [15, -5 + j], [28, -2 + j + bite]);
  }
}
export function battleKit(e, t, bow, undead, fiend) {
  if (undead) {
    if (!bow) {
      edged('#546b85', [-14, -2], [-10, -10], [0, -14], [9, -9], [11, -3], [4, -5], [-4, -4]);
      l(gold, 1.4, [-11, -5], [0, -10], [9, -6]);
      p('#88fffb', [-14, -1], [-24, -4 + Math.sin(t * 2) * 3], [-17, -8], [-19, -14], [-10, -7]);
      diamond(0, -9, 2.5, '#8af6e8');
    } else {
      edged('#245566', [-13, 1], [-14, -8], [-8, -13], [6, -10], [12, -4], [2, -6], [-6, -4]);
      l('#60bdb4', 2, [-12, -4], [-10, -9], [0, -10], [5, -8]);
    }
  } else if (e.kind === 'cityPatrol') {
    edged('#2e4e75', [-13, 1], [-11, -7], [0, -13], [9, -6], [11, 0], [5, -3], [-6, -3]);
    l(gold, 1.7, [-12, -2], [0, -8], [11, -2]);
    diamond(0, -8, 3, gold);
  } else if (e.kind === 'rareBrute' || e.kind === 'brute') {
    edged(e.rare ? '#ab562c' : '#6e4054', [-14, -3], [-10, -9], [-3, -11], [7, -10], [10, -6], [-4, -6], [-9, -2]);
    for (const x of [1, 9]) edged('#ffecb9', [x - 3, 8], [x, 3], [x + 2, 8]);
    if (e.rare) {
      edged('#474059', [-7, 6], [0, 8], [11, 6], [9, 11], [1, 12], [-5, 10]);
      l(gold, 1.5, [-2, 9], [8, 9]);
    }
  } else if (fiend) {
    for (const x of [-2, 10]) {
      const a = x === -2 ? -1 : 1;
      p('#ffcb53', [x, -5], [x + 11 * a, -14], [x + 6 * a, -5], [x + 2 * a, -1]);
    }
    diamond(2, -6, 2.4, bow ? '#9efbff' : '#ff682b');
  } else if (bow) {
    edged('#b44f2b', [-8, -6], [-20, -16], [-9, -15], [-4, -8]);
    l(gold, 1, [-8, -8], [-16, -14]);
  }
}
