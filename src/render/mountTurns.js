// Facing down shows the bridle and chest between the rider's shins. Facing up exposes the haunches and flowing tail.
import { ctx as g } from './canvas.js';
import { herald } from './heraldry.js';
import { light, linear } from './gradients.js';
const ink = '#1c142b',
  rim = '#ffdb87';
const cut = (path, fill, stroke, width) => herald(g, path, fill, stroke, width);
const coats = {
  courser: ['#a86939', '#583027', '#35212a', '#e26738'],
  ember: ['#c25222', '#741e1d', '#ffb42f', '#ffe482'],
  veil: ['#766ac0', '#383066', '#e5d3ff', '#87edff'],
  saint: ['#f1ebdc', '#8596ae', '#fff5bd', '#ffcf67'],
  cow: ['#f2e5ce', '#4e3f42', '#443737', '#ffce60'],
  bear: ['#eefaff', '#97a8cf', '#ffffff', '#74d5ff'],
  boar: ['#a95331', '#5a282e', '#402031', '#ffc253'],
  glasswing: ['#348c9e', '#153653', '#84fff0', '#83ffe6'],
  lynx: ['#766db1', '#342b56', '#d8dbfa', '#87f7ff'],
};
function oval(x, y, rx, ry, c, tilt = 0) {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, rx, ry, tilt, 0, 6.284);
  g.fill();
}
function stroke(c, w, ...points) {
  g.lineWidth = w;
  g.strokeStyle = c;
  g.beginPath();
  for (const point of points) g.lineTo(...point);
  g.stroke();
}
function fan(t) {
  g.save();
  g.rotate(-0.15 + Math.sin(7 * t) * 0.21);
  g.scale(0.87 + 0.22 * Math.sin(6 * t), 1);
  cut('M0 0L8 -21L24 -34L45 -37L43 -21L31 -10L36 2L26 16L14 12Z', '#46408c', ink);
  cut('M4 -2L10 -19L24 -31L42 -34L39 -21L22 -9L32 1L26 12L17 9Z', '#8867e2');
  cut('M8 -7L17 -24L40 -32L27 -22ZM9 -2L22 -5L28 1L23 8Z', '#64fce8');
  cut('M6 -5L22 -22L41 -32L24 -20L11 -5Z M8 -4L30 1L13 -1L23 10Z', '#fff8c2');
  oval(31, -21, 4.1, 5, ink, 0.5);
  oval(31, -21, 2.9, 3.3, '#ffe188', 0.5);
  oval(31, -21, 1.8, 2.4, '#aa50d7', 0.5);
  g.restore();
}
function antler(t, coat) {
  g.save();
  g.rotate(0.033 * Math.sin(t * 3));
  for (const [c, w] of [
    ['#a380ff5e', 7.5],
    [ink, 3.8],
    [coat, 2.4],
  ]) {
    stroke(c, w, [7, -3], [19, -11], [24, -23], [23, -30]);
    stroke(c, w, [20, -14], [31, -19], [34, -24]);
    stroke(c, w, [14, -9], [15, -19]);
  }
  oval(23, -30, 1.5, 2.5, 'white');
  g.restore();
}
function accents(kind, t, c, back) {
  const [coat, dark, mane, metal] = c;
  for (const s of [1, -1]) {
    g.save();
    g.scale(s, 1);
    if (kind === 'veil') antler(t, mane);
    if (kind === 'bear') {
      oval(11, -8, 5.1, 5.1, ink);
      oval(11, -8, 4.1, 4.1, coat);
      oval(11, -8, 2.8, 2.8, dark);
    } else if (kind === 'cow' || kind === 'boar') {
      if (kind === 'cow') cut('M7 -7Q17 -11 18 -19Q22 -7 10 -2Z', '#ffe6a4', ink);
      cut('M6 -8Q12 -10 21 -5Q13 0 9 -1Z', dark, ink);
      cut('M10 -5L18 -5L13 -3Z', '#ff9c88');
    } else {
      const cat = kind === 'lynx' || kind === 'glasswing';
      cut(cat ? 'M3 -6L16 -20L13 0Z' : 'M3 -5L11 -17L10 0Z', coat, ink, 1.5);
      cut(cat ? 'M7 -7L14 -16L12 -4Z' : 'M6 -7L10 -14L8 -4Z', dark);
      if (kind === 'glasswing') {
        const x = 15 + Math.sin(t * 4) * 2;
        stroke(ink, 2, [3, -5], [4, -16], [x, -24]);
        oval(x, -24, 1.9, 3, metal, 0.4);
      }
    }
    g.restore();
  }
  if (kind === 'saint') {
    light(g, 0, -18, 25, '#fff08e66');
    g.strokeStyle = '#fff5a5';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(0, -18, 18, 4, 0, 0, 6.29);
    g.stroke();
  }
  if (back) cut('M-12 4L-7 -8L0 -13L8 -9L13 4L8 9H-9Z', mane, ink);
}
function face(kind, t, c) {
  const [coat, dark, mane, metal] = c;
  const cat = kind === 'lynx' || kind === 'glasswing',
    bear = kind === 'bear',
    boar = kind === 'boar',
    cow = kind === 'cow';
  const long = !(bear || cat || boar || cow);
  accents(kind, t, c, false);
  cut(
    long
      ? 'M-9 -7Q0 -14 9 -7L13 0L9 7L6 17H-6L-9 7L-13 0Z'
      : 'M-13 -7Q0 -14 13 -7L18 2L14 5L17 8L9 9L5 13H-5L-9 9L-17 8L-14 5L-18 2Z',
    linear(0, -9, 0, 12, coat, coat, dark),
    ink,
    1.7,
  );
  if (kind === 'saint' || kind === 'ember' || boar) {
    cut('M-12 -6L0 -13L12 -6L9 -2L5 -3L0 9L-5 -3L-9 -2Z', boar ? '#55577a' : metal, ink, 1.3);
    cut('M-5 -6L0 -11L5 -6L0 -3Z', rim);
  } else if (long || cow) cut('M-8 -7L1 -12L9 -7L3 -6L0 -1L-1 -5L-6 -1Z', mane);
  if (cow) oval(7, 0, 5, 4, dark, 0.38);
  for (const s of [1, -1]) {
    g.save();
    g.scale(s, 1);
    if (cat || bear) {
      cut('M2 6L11 2L7 6L13 6L7 10L2 11Z', mane);
      if (cat) cut('M9 -7L2 -6L4 -3ZM15 -4L10 -3L13 0Z', dark);
    }
    if (long) {
      stroke(ink, 3, [10, -5], [10, 5], [6, 11]);
      stroke(metal, 1.5, [10, -5], [10, 5], [6, 11]);
      oval(10, 6, 2, 2, rim);
    }
    if (Math.cos(1.77 * t) > 0.998) stroke(ink, 1.8, [4, 1], [10, -0.7]);
    else {
      oval(7, 0.5, cat ? 4 : 3, 2.5, ink, -0.37);
      oval(7, 0.3, cat ? 3 : 1.6, 1.4, long || cat || boar ? metal : dark, -0.33);
      oval(7.8, -0.2, 0.72, 0.75, 'white');
    }
    if (boar) cut('M4 10Q14 11 15 2Q18 12 7 13Z', '#fff4c2', ink, 1.15);
    g.restore();
  }
  if (cat || bear) {
    oval(0, 8, 7, 5, mane);
    cut('M-4 5Q0 3 4 5L0 8Z', ink);
    stroke(ink, 1.1, [-4, 9], [0, 8], [4, 9]);
  } else {
    const y = long ? 14 : 9;
    oval(0, y, 8.5, 5.6, ink);
    oval(0, y, 7.2, 4.6, long ? dark : '#f09f86');
    for (const s of [-1, 1]) oval(s * 3.3, y, 1.3, 2, ink, 0.35 * s);
  }
}
function imprint(kind, t, step, c) {
  const [, , mane, metal] = c;
  g.save();
  g.translate(0, 1);
  g.rotate(0.17 * Math.sin(t * 3.3) + 0.26 * step);
  if (kind === 'bear' || kind === 'boar') {
    oval(0, 1, 5, 5, ink);
    oval(0, 1, 4, 4, mane);
  } else {
    cut('M-5 -6Q4 -8 5 -3L6 5Q11 12 4 22L2 15L-4 21Q-2 15 -6 9Z', mane, ink);
    cut('M-3 -4L-1 6L3 16L-1 3L0 -3Z', '#fff3ca86');
    stroke(metal, 1.6, [-5, -1], [4, -1]);
  }
  g.restore();
}
export function turnMount(kind, t, ride) {
  const { vertical, gait, phase: f, spring, land } = ride;
  const back = vertical < 0;
  const c = coats[kind] || coats.courser,
    [coat, dark, mane, metal] = c;
  const heavy = kind === 'cow' || kind === 'boar' || kind === 'bear';
  const run = gait * (1 - spring),
    step = Math.sin(f) * run;
  const bob = (1 - Math.cos(f)) * (heavy ? 1.2 : 1.8) * run + Math.sin(2.65 * t) * 0.7 * (1 - run) - land * 2.3;
  g.translate(0, -bob);
  if (back) {
    g.save();
    g.translate(step * 1.4, -30 + step);
    accents(kind, t, c, true);
    g.restore();
  }
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    if (kind === 'glasswing') {
      g.save();
      g.translate(9, -10);
      fan(t);
      g.restore();
    }
    for (const far of [true, false]) {
      const q = f + (far ? 2.68 : 0) + s * 0.85,
        fold = Math.max(0, Math.cos(q)) * run + spring;
      const toe = [(far ? 15 : 9) + 1.5 * fold, (far ? 9 : 21) + bob - fold * 6 + Math.sin(q) * run * 3];
      const knee = [toe[0] + (back ? 3 : -2) * fold, 4 - fold * 3];
      for (const [clr, w] of [
        [ink, heavy ? 9 : 7],
        [far ? dark : coat, heavy ? 6.5 : 4.5],
      ])
        stroke(clr, w, [toe[0], -5], knee, toe);
      oval(...toe, heavy ? 5 : 4.3, 2.7, ink);
      if (!far) {
        stroke(metal, 1.6, [toe[0] - 2.5, toe[1] - 3], [toe[0] + 2.5, toe[1] - 2]);
        if (['ember', 'saint', 'veil'].includes(kind)) {
          light(g, ...toe, 10, mane + 'bb');
          oval(...toe, 3, 1.7, mane);
        }
      }
    }
    g.restore();
  }
  cut(
    'M-19 0Q-22 -20 -11 -24Q-2 -28 10 -24Q21 -21 19 1L15 10L8 8L0 11L-9 8L-15 10Z',
    linear(0, -21, 0, 9, coat, coat, dark),
    ink,
    1.7,
  );
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    cut('M6 -11Q17 -15 18 -5L16 5L13 9L14 3L9 -2Z', dark + '88');
    if (kind === 'cow' || kind === 'lynx') oval(12, -4, 4, 5, dark);
    if (kind === 'ember' || kind === 'saint' || kind === 'boar') cut('M8 -12L15 -9L20 0L14 7L8 6Z', metal, ink, 1.2);
    stroke(ink, 4.5, [0, 7], [12, 3], [18, -9]);
    stroke(metal, 2.6, [0, 7], [12, 3], [18, -9]);
    g.restore();
  }
  cut('M-16 -21Q0 -15 16 -21L17 -16Q0 -8 -17 -16Z', '#8e492e', ink);
  if (!back) {
    g.save();
    g.translate(step * 1.55, -6 + Math.sin(f - 0.7) * run * 2 + Math.sin(t * 2.4));
    g.rotate(0.07 * step);
    face(kind, t, c);
    g.restore();
  } else imprint(kind, t, step, c);
  return bob;
}
// Fittings for the player saddle only. Caravan teams and enemy cavalry keep their own trappings.
export function trappings(kind, t, gait, f) {
  if (kind === 'eclipse') return;
  const swing = 0.22 * gait * Math.sin(f - 0.48) + 0.06 * Math.sin(2.9 * t);
  const [, dark, mane, metal] = coats[kind] || coats.courser;
  g.save();
  if (kind === 'courser') {
    // Leather pannier swings from the rear strap.
    g.translate(-17, -12);
    g.rotate(-0.08 + swing);
    cut('M-6 -2L7 -2L8 11L5 14L-5 14L-8 11Z', '#63342a', ink, 1.45);
    cut('M-8 0L7 -1L7 5L-1 9L-8 5Z', '#ad6239', ink, 1.35);
    cut('M-3 -1L1 -1L2 12L-2 12Z', '#d69152', ink, 0.8);
    cut('M-3 4H2V8H-3Z', rim, ink, 0.9);
    stroke('#ffdc9a', 1.2, [-6, 2], [-4, 3]);
  } else if (kind === 'cow') {
    g.translate(23, 1);
    g.rotate(-0.15 + swing * 1.85);
    stroke(ink, 3.6, [0, -6], [1, 5]);
    stroke('#b8432e', 2, [0, -6], [1, 5]);
    oval(1, 12, 2.2, 2.2, ink);
    cut('M-5 11L-3 7Q-3 1 1 1Q5 1 5 7L7 11Z', '#d49336', ink, 1.4);
    cut('M-2 8L-1 3L2 3L2 7ZM-4 9H6V10H-4Z', rim);
  } else if (kind === 'bear' || kind === 'boar') {
    g.translate(kind === 'bear' ? -17 : -22, -7);
    g.rotate(0.06 + swing * 0.54);
    cut('M-10 -1L-2 -10L6 -8L9 1L4 10L-6 7Z', dark, ink, 1.4);
    cut('M-10 -2L-5 -9L3 -12L9 -8L6 1L1 3L-7 3Z', kind === 'bear' ? '#4779ae' : '#48475b', ink, 1.45);
    cut('M-9 -3L-5 -8L3 -11L7 -9L1 -9L-4 -6Z', kind === 'bear' ? '#d1fcfc' : rim);
    cut('M-5 -4L1 -8L5 -5L2 2L-3 4Z', ink, metal, 1.05);
    cut('M-3 -3L1 -6L3 -4L1 0Z', kind === 'bear' ? '#6cffff' : rim);
    stroke(metal, 1.1, [-6, 5], [2, 8], [6, 5]);
    if (kind === 'boar') cut('M-8 -7L-14 -16L-4 -10Z', rim, ink, 1.1);
  } else if (kind === 'glasswing' || kind === 'lynx') {
    g.translate(-17, -9);
    g.rotate(swing);
    for (let i = 0; i < 2; i++) {
      g.save();
      g.translate(-i * 6, i * 2);
      cut('M1 -4L-9 -9L-7 -2L1 4L5 0Z', dark, ink, 1.1);
      cut('M0 -2L-7 -7L-4 -2L1 1Z', kind === 'lynx' ? '#ac94ed' : '#7dfbdc');
      g.restore();
    }
    oval(0, -1, 4.4, 4.4, ink);
    oval(0, -1, 3.5, 3.5, rim);
    oval(0, -1, 2.7, 2.7, dark);
    cut('M0 -4L2 -1L0 2L-2 -1Z', metal);
  } else if (kind === 'veil') {
    g.translate(-18, -7);
    g.rotate(-0.26 + swing);
    cut('M-2 -6A7 7 0 1 0 7 2Q-3 5 -2 -6Z', rim, ink, 1.25);
    cut('M1 -6L2 -3L6 -2L3 -1L2 2L1 -1L-2 -2L0 -3Z', metal);
    light(g, 3, -2, 9, '#83f4ff70');
  } else if (kind === 'ember' || kind === 'saint') {
    g.translate(-16, -6);
    g.rotate(swing * 0.36);
    cut('M4 -6L-13 -14L-9 -8L-14 -8L-8 -1L-11 -1L-5 5L2 4Z', kind === 'saint' ? '#fffddd' : '#ff8937', ink, 1.2);
    cut('M2 -4L-9 -10L-4 -5L-9 -6L-3 -1L-7 -2L-4 2L1 2Z', kind === 'saint' ? '#ecb75f' : '#ffe355');
    cut('M0 -6L4 -2L2 5L-4 3L-5 -2Z', metal, ink, 1.35);
    cut('M0 -4L2 0L0 3L-3 0Z', kind === 'saint' ? '#44cfd8' : '#d13b19');
  }
  g.restore();
  if (kind === 'ember' || kind === 'veil' || kind === 'saint' || kind === 'glasswing') {
    const color = kind === 'ember' ? '#ffaa38' : mane;
    const size = kind === 'glasswing' ? 35 : 23;
    for (let i = 0; i < 5; i++) {
      const u = (t * 1.48 + i / 5) % 1;
      const x = -size - u * (14 + 19 * gait),
        y = -7 - u * 15 + Math.sin(i * 4.18 + t * 3) * 5;
      oval(x, y, 0.38 + (1 - u) * 1.3, 0.56 + (1 - u) * 2.4, color, 0.4);
    }
  }
}
