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
  fish(t) {
    l(ink, 2, [0, -2], [0, 6]);
    g.save();
    g.translate(0, 3);
    g.rotate(0.22 * Math.sin(t * 3.24));
    edged('#d57548', [-1, 9], [-5, 15], [0, 13], [5, 15], [1, 9]);
    o(0, 5, 5, 7.6, ink);
    o(0, 5, 4.1, 6.5, '#51adbd');
    o(1.8, 5, 1.8, 5, '#d2f8ed');
    o(-1, 2, 1.6, 1.6, bone);
    o(-1, 2, 0.91, 0.91, ink);
    p('#ff8842', [-1, 6], [-5, 4], [-3, 8]);
    g.restore();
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
  thessaly: 'grass',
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
const byRole = { Baker: 'bread', Storyteller: 'scroll', Mayor: 'scroll', Innkeeper: 'bell', Fishmonger: 'fish' };
// Equipment, forearm and hand share an action track. A nearby player interrupts
// the task so the quest giver can turn and acknowledge them without sliding away.
export function occupation(n) {
  return n.guard ? 'shield' : byName[n.id] || byProfession[n.vendor] || byRole[n.role];
}
const ease = (u) => {
  u = Math.min(1, Math.max(0, u));
  return u * u * (3 - 2 * u);
};
export function trade(n, t, bob, colors, visitor, night) {
  const job = occupation(n);
  const arm = n.guard ? -1 : 1;
  const cycle = (t * 0.58 + n.x * 0.017) % 1;
  let x = 13,
    y = bob - 1,
    angle = 0.11 + 0.14 * Math.sin(t * 2 + n.x);
  const work = night ? 0 : 1 - ease((visitor - 0.1) / 0.54);
  const offer = visitor * (0.63 + 0.37 * Math.sin(t * 3.25 + n.x));
  if (job === 'hammer') {
    const lift = ease(cycle / 0.52);
    const down = ease((cycle - 0.52) / 0.14);
    const swing = down * (1 - ease((cycle - 0.81) / 0.19));
    const load = lift * (1 - down);
    // The head of the hammer lands at the glowing tip of the billet.
    angle += work * (0.54 - 0.34 * load + (Math.PI / 2 - 0.54) * swing - angle);
    x += work * (15 + 3 * swing - x);
    y += work * (-4 - 6 * load - 5 * swing - y);
    o(37, 14, 15, 4, '#13132666');
    edged('#4e495b', [24, 2], [48, 2], [44, 6], [39, 7], [39, 10], [44, 13], [29, 13], [33, 10], [33, 7], [28, 6]);
    p('#c5c6d1', [26, 3], [45, 3], [42, 5], [30, 5]);
    l(ink, 3.5, [27, 1], [43, 1]);
    l(work > 0.5 ? '#ff823c' : '#8f8395', 2.4, [27, 1], [44, 1]);
    l('#fffaba', 1, [35, 1], [42, 1]);
    const spark = (cycle - 0.64) / 0.22;
    if (work > 0.94 && spark > 0 && spark < 1)
      for (let i = 0; i < 5; i++) {
        const x = 37 + (i - 2) * spark * 8;
        const y = 2 - (17 + (i % 3) * 5) * Math.sin(spark * 2.3);
        l(i % 2 ? '#ffbb54' : '#fff5cd', 1.4, [x, y], [x + i - 2, y - 3]);
      }
  } else if (job === 'potion' && work) {
    const stir = t * 3 + n.y * 0.26;
    x += work * (1 + 2.8 * Math.sin(stir));
    y += work * (-6 + 3 * Math.cos(stir));
    angle += work * 0.23 * Math.sin(stir);
  } else if (job === 'scroll') {
    x = 16 + work * Math.sin(t * 4.81) + 2 * offer;
    y += work * (-3.1 + Math.sin(t * 1.4));
    angle += 0.36 + work * 0.06 * Math.sin(t * 6.4) + 0.18 * offer;
  } else if (job === 'fish') {
    x = 16 + 2 * offer;
    y -= 9 + 3 * offer + 1.5 * Math.sin(t * 2);
    angle *= 0.3;
  } else if (job === 'shield') {
    x += 2 * offer;
    y -= 2 + 2.3 * offer;
    angle -= 0.24 * offer;
  } else if (job === 'bread' || job === 'satchel' || job === 'beacon') {
    y -= 3 * visitor + 3 * offer;
    x += 3 * offer;
    angle *= 0.52;
  } else if (job === 'crossbow' || job === 'grass') {
    y -= 2.6 * offer;
    angle += 0.25 * offer;
  } else if (job === 'bell' && !night) {
    angle += Math.sin(t * 9.4) * 0.39;
    y -= 2 + Math.sin(t * 9.4) * 0.92;
  } else if (!job && !n.guard && !n.ghost) {
    const greeting = visitor * (0.52 + 0.48 * Math.sin(t * 4.12 + n.y));
    x += 2 * visitor + 4 * greeting;
    y -= visitor * 11 + 6 * greeting;
  }
  const wrist = [x, y],
    elbow = [Math.max(13, x * 0.75 + 5), Math.max(-5, y * 0.6 + 1)],
    shoulder = [9, -9 + bob];
  g.save();
  g.scale(arm, 1);
  g.lineCap = g.lineJoin = 'round';
  l(ink, 6.9, shoulder, elbow, wrist);
  l(colors.coat, 4.6, shoulder, elbow, wrist);
  l(colors.trim, 2, [elbow[0] - 1.5, elbow[1]], [elbow[0] + 1.5, elbow[1]]);
  g.translate(...wrist);
  g.rotate(angle);
  if (job) tools[job](t);
  if (!['shield', 'bread', 'potion', 'satchel'].includes(job)) {
    o(0, 0, 3.5, 3.5, ink);
    o(0, 0, 2.55, 2.55, colors.skin);
    o(-1, -1, 0.8, 0.8, bone);
  }
  g.restore();
}

export function pelt(kind, t) {
  const sway = Math.cos(t * 3);
  if (kind === 'mossStalker' || kind === 'rareStalker') {
    for (const d of [-1, 1]) {
      const x = d * 6 + 9;
      l(ink, 4, [x, -16], [x - 6, -24], [x - 2, -31], [x + 2, -35]);
      l(kind === 'rareStalker' ? '#f6a3ff' : '#c1e680', 2.4, [x, -16], [x - 6, -24], [x - 2, -31], [x + 2, -35]);
      l(bone, 1.5, [x - 5, -26], [x - 11, -29], [x - 12, -34]);
      if (kind === 'mossStalker') p('#85d52f', [x - 5, -27], [x + 3, -26], [x + 5, -31], [x, -31]);
    }
    for (let j = -2; j <= 0; j++) diamond(j * 5, -11 - Math.abs(j % 2) * 2, 2.5, kind === 'rareStalker' ? '#bf83ff' : '#85ed69');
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
    for (const x of [5, 21]) p(ink, [x - 2, -22], [x - 5, -33 + sway * 2], [x + 1, -27], [x + 2, -20]);
    for (const x of [-20, -16, -12, -10, -6, -4, 0]) o(x, -6 + Math.sin(x) * 2, 1.3, 1.05, ink);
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
