// Costume pieces and profession tools. Coordinates follow each character's moving joints.
import { gradient, piece } from './foeRig.js';
import { ctx as g } from './canvas.js';
import { line as l, shape as p, oval as o } from './horses.js';
import { part } from './parts.js';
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
// Each as it is held. What of it moves by itself is below.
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
  potion() {
    l('#473046', 5, [1, -1], [1, -12]);
    l('#ffd17f', 3, [1, -12], [1, -9]);
    o(1, 0, 7, 7, ink);
    o(1, 0, 5.6, 5.6, '#91dbff');
    o(1, 1, 4.7, 4.1, '#9b42bb');
    o(-1, -2, 1, 1, bone);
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
  grass() {
    grip('#b37547', 11, -19);
    for (const s of [-1, 1]) edged('#88b64b', [0, -15], [s * 8, -23], [s * 8, -14], [0, -10]);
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
  // It hangs and swings: see below.
  fish() {},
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
const alive = {
  potion(t) {
    g.fillStyle = '#d6ffef';
    g.beginPath();
    for (let j = 0; j < 3; j++) {
      const q = (j / 3 + t * 0.54) % 1,
        x = 2 * Math.sin(t * 4 + j),
        r = 1.54 - q;
      g.moveTo(x + r, -13 - 13 * q);
      g.arc(x, -13 - 13 * q, r, 0, 6.283);
    }
    g.fill();
  },
  grass(t) {
    g.translate(0, -24 + Math.sin(t * 2));
    part('light on a staff', () => diamond(0, 0, 4, '#98feb8'));
  },
};
function hangingFish(t) {
  l(ink, 2, [0, -2], [0, 6]);
  g.save();
  g.translate(0, 3);
  g.rotate(0.22 * Math.sin(t * 3.24));
  part('fish', () => {
    edged('#d57548', [-1, 9], [-5, 15], [0, 13], [5, 15], [1, 9]);
    o(0, 5, 5, 7.6, ink);
    o(0, 5, 4.1, 6.5, '#51adbd');
    o(1.8, 5, 1.8, 5, '#d2f8ed');
    o(-1, 2, 1.6, 1.6, bone);
    o(-1, 2, 0.91, 0.91, ink);
    p('#ff8842', [-1, 6], [-5, 4], [-3, 8]);
  });
  g.restore();
}
function anvil(hot) {
  o(37, 14, 15, 4, '#13132666');
  edged('#4e495b', [24, 2], [48, 2], [44, 6], [39, 7], [39, 10], [44, 13], [29, 13], [33, 10], [33, 7], [28, 6]);
  p('#c5c6d1', [26, 3], [45, 3], [42, 5], [30, 5]);
  l(ink, 3.5, [27, 1], [43, 1]);
  l(hot ? '#ff823c' : '#8f8395', 2.4, [27, 1], [44, 1]);
  l('#fffaba', 1, [35, 1], [42, 1]);
}
function forge(work, cycle) {
  part(work > 0.5 ? 'hot anvil' : 'anvil', () => anvil(work > 0.5));
  const spark = (cycle - 0.64) / 0.22;
  if (work > 0.94 && spark > 0 && spark < 1)
    for (let i = 0; i < 5; i++) {
      const x = 37 + (i - 2) * spark * 8;
      const y = 2 - (17 + (i % 3) * 5) * Math.sin(spark * 2.3);
      l(i % 2 ? '#ffbb54' : '#fff5cd', 1.4, [x, y], [x + i - 2, y - 3]);
    }
}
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
const byRole = { Baker: 'bread', Storyteller: 'scroll', Mayor: 'scroll', Innkeeper: 'bell', Fishmonger: 'fish' };
// Equipment, forearm and hand share an action track. A nearby player interrupts
// the task so the quest giver can turn and acknowledge them without sliding away.
export function occupation(n) {
  return n.guard ? 'shield' : n.look?.tool || byProfession[n.vendor] || byRole[n.role];
}
const ease = (u) => {
  u = Math.min(1, Math.max(0, u));
  return u * u * (3 - 2 * u);
};
// The working arm as people.js draws it, with what trade() needs to put the tool in its hand.
export function tradeArm(n, t, bob, visitor, night) {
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
  return {
    ...{ side: arm, elbow: [Math.max(13, x * 0.75 + 5), Math.max(-5, y * 0.6 + 1)], wrist: [x, y] },
    ...{ angle, job, work, cycle },
  };
}
export function trade(t, skin, { side, wrist, angle, job, work, cycle }) {
  g.save();
  g.scale(side, 1);
  if (job === 'hammer') forge(work, cycle);
  g.translate(...wrist);
  g.rotate(angle);
  if (job === 'fish') hangingFish(t);
  const bare = !['shield', 'bread', 'potion', 'satchel'].includes(job);
  part(`hand ${job} ${bare && skin}`, () => {
    tools[job]?.();
    if (!bare) return;
    o(0, 0, 3.5, 3.5, ink);
    o(0, 0, 2.55, 2.55, skin);
    o(-1, -1, 0.8, 0.8, bone);
  });
  alive[job]?.(t);
  g.restore();
}

// Plumes and hood tips trail changes of direction.
export function plume(a, undead) {
  g.save();
  g.translate(undead ? -6 : -7, undead ? -11 : -7);
  g.rotate(Math.sin(a.tide * 4.3) * 0.095 - a.turn - a.strike * 0.2);
  part(undead ? 'crest' : 'hood tip', () => {
    if (undead) {
      piece(
        'M2 2Q-6 -5 -13 -5L-10 -2Q-19 -3 -19 3L-24 6Q-16 8 -12 4L-14 7Q-7 7 -3 3Z',
        gradient(-16, -3, 4, 10, '#95ffeb', '#379fbd', '#214063'),
        1,
      );
      piece('M-2 0Q-10 -3 -17 2L-11 -2Q-7 -3 -2 0Z', '#a0ffeb', 0);
    } else {
      piece(
        'M0 1L-8 -1L-6 -2L-14 -4L-11 -5L-16 -11Q-6 -10 0 -3Z',
        gradient(-12, -10, 5, 11, '#ffdd65', '#da5228', '#812a32'),
        1.1,
      );
      l(gold, 0.69, [0, -1], [-10, -7]);
    }
  });
  g.restore();
}
// Headgear is socketed above the eyes.
export function battleKit(e, bow, undead, fiend) {
  if (undead) {
    if (!bow) {
      piece(
        'M-13 2L-11 -10L1 -15L9 -10L11 -3L6 -4L3 -2L-6 -4L-7 3L-11 7L-12 1Z',
        gradient(-8, -13, 12, 13, '#a4e0e4', '#425e83', '#1d2646'),
        1.25,
      );
      piece('M-11 -8L-2 -13L2 -13L-3 -8Z M-11 -5L-7 -7L-11 3Z', '#c1eff3', 0);
      piece('M-12 -5L1 -10L10 -6L9 -4L1 -7L-11 -3Z', gold, 0.7);
      diamond(2, -8, 2.5, '#76fff4');
    } else {
      piece('M-13 4L-16 -8L-7 -15L6 -11L12 -4L2 -6L-6 -4L-7 5Z', gradient(-11, -14, 5, 18, '#54aaa4', '#245566', '#142038'), 1.1);
      piece('M-13 -6L-7 -13L4 -10L-6 -10L-11 -4ZM-12 1L-10 -5L-7 -5L-11 -2Z', '#95ecdb', 0);
      l('#45aeaf', 1, [-8, 2], [-7, -5], [1, -8], [10, -5]);
    }
  } else if (e.kind === 'cityPatrol') {
    edged('#2e4e75', [-13, 1], [-11, -7], [0, -13], [9, -6], [11, 0], [5, -3], [-6, -3]);
    l(gold, 1.7, [-12, -2], [0, -8], [11, -2]);
    diamond(0, -8, 3, gold);
  } else if (e.kind === 'rareBrute' || e.kind === 'brute') {
    // Broken iron forehead guard, hooked lower canines and a battered brass jaw plate.
    piece(
      'M-11 1L-14 -5L-10 -11L-3 -13L7 -11L11 -7L6 -6L5 -7L5 -5L-4 -5L-9 -1Z',
      gradient(-8, -13, 2, 12, e.rare ? '#ffc34f' : '#ab7067', e.rare ? '#a84a22' : '#693d49', '#311e32'),
      1.25,
    );
    piece('M-12 -6L-9 -10L-3 -12L-5 -8L-9 -8Z M0 -12L6 -10L8 -9L1 -9Z', '#ea9c68', 0);
    l('#592037', 1.2, [1, -4], [-1, 1], [-2, 4]);
    for (const x of [-8, -3, 4, 8]) o(x, -8, 0.64, 0.64, gold);
    piece('M-4 5Q3 8 12 4L10 10L2 12L-4 9Z', gradient(3, 4, 0, 8, '#795041', '#3a273d', '#171526'), 1.15);
    for (const x of [0, 10]) {
      g.save();
      g.translate(x, 8);
      g.scale(x === 0 ? 1 : -0.83, 1);
      piece('M-2 0L-3 -7Q-1 -3 2 0L1 1Z', bone, 0.84);
      g.restore();
    }
    l(gold, 0.9, [1, 10], [8, 9]);
    if (e.rare) diamond(4, 9, 2, '#ff5146');
  } else if (fiend) {
    const flame = bow ? '#88ebff' : '#ff9940';
    // Curl the horns away from the brow and keep a clear silhouette around the face.
    for (const s of [-1, 1]) {
      g.save();
      g.translate(1, -2);
      g.scale(s, s > 0 ? 0.88 : 1);
      piece(
        'M3 -2Q12 -6 11 -18Q18 -12 15 -7L17 -9Q15 -1 7 2Z',
        gradient(10, -17, 4, 17, '#fff1be', flame, '#702c46', '#281730'),
        1.24,
      );
      piece('M12 -16Q15 -6 8 -3Q14 -5 12 -16Z', bone, 0);
      l('#351a3c', 0.96, [9, -6], [13, -4]);
      g.restore();
    }
    piece('M-9 -4L-7 -10L-1 -7L2 -14L5 -7L10 -10L10 -5L4 -1L2 -2Z', gradient(-2, -10, 2, 8, flame, '#542750', '#341730'), 1.1);
    diamond(2, -6, 2.3, bow ? '#9efbff' : '#ff571f');
  }
}
