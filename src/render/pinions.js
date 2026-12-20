// Six articulated wing rewards. Origin is the moving shoulder girdle, all outlines are shared static paths.
import { feather } from './outriders.js';
import { trialEnabled } from '../ui/modelTrial.js';
const shapes = new Map();
const ink = '#140f29';
function part(g, path, fill, outline = ink, width = 1.6) {
  let p = shapes.get(path);
  if (!p) shapes.set(path, (p = new Path2D(path)));
  if (fill) {
    g.fillStyle = fill;
    g.fill(p);
  }
  if (outline) {
    g.strokeStyle = outline;
    g.lineWidth = width;
    g.stroke(p);
  }
}
function line(g, color, width, ...pts) {
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
function bead(g, x, y, r, col) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = col;
  g.fill();
}
function ring(g, x, y, r, col, w) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.strokeStyle = col;
  g.lineWidth = w;
  g.stroke();
}
function relic(g, x, y, r, color, edge = '#fff6ad') {
  bead(g, x, y, r + 1.6, ink);
  bead(g, x, y, r, color);
  ring(g, x, y, r, edge, 1.45);
  bead(g, x - 0.2 * r, y - 0.38 * r, r * 0.32, '#fff');
}
// The long primary feathers rotate individually around the carpal joint. The upper shield covers the roots.
function celestial(g, s) {
  for (let i = 5; i >= 0; i--) {
    g.save();
    g.translate(16 - i * 1.1, -12 + i * 3.1);
    g.rotate(-0.31 + i * (0.15 + s.open * 0.023) + s.lag * (0.1 + i * 0.037) + s.fold * 0.55);
    g.scale(1.08 - i * 0.092, 1 - i * 0.057);
    part(g, 'M0 0 Q18 -6 37 -4 Q55 -4 68 -12 Q65 -2 52 4 L55 6 Q34 15 10 9 Z', i > 3 ? '#8ba8df' : i > 1 ? '#afd5f6' : '#e4f8ff');
    part(g, 'M7 1 Q40 0 64 -9 Q57 1 45 3 L47 5 Q24 9 12 6 Z', '#fffaeb', null);
    part(g, 'M23 4 L57 -4 38 3Z M45 -5 Q58 -6 68 -12 L61 -5 56 -4Z', '#ebaa42', null);
    g.restore();
  }
  part(g, 'M-1 2 Q15 -37 46 -31 L52 -35 Q46 -21 30 -18 L42 -19 Q39 -10 24 -7 L31 -6 Q25 5 4 8Z', '#ffbc4c');
  part(g, 'M3 -4 Q18 -31 43 -29 L28 -22 37 -23 23 -16 32 -16 20 -10 27 -11 13 1Z', '#fff8c1', null);
  part(g, 'M5 2 Q17 -12 23 -24 L27 -13 18 3 8 8Z', '#586da0');
  relic(g, 20, -12, 5, '#57b6ff');
  part(g, 'M8 -2 L-1 9 10 5Z', '#fff8c9', null);
}
// Paired veined quills branch off a living bow of wood. Leaves roll from stem to tip.
function woodland(g, s) {
  for (let i = 4; i >= 0; i--) {
    g.save();
    g.translate(13 + 7 * Math.sin(i * 1.2), -14 + i * 4);
    g.rotate(-0.66 + i * 0.36 + s.fold * 0.36 + 0.15 * Math.sin(s.time - i * 0.59));
    g.scale(1.08 - i * 0.095, 0.83 + 0.22 * Math.sin(s.time + i * 0.62));
    part(
      g,
      'M0 0 Q12 -13 34 -12 L31 -9 Q50 -8 60 -4 L68 -5 Q57 5 46 7 L49 4 Q29 16 8 7Z',
      i % 2 ? '#0c805b' : '#308354',
      '#123332',
      2.3,
    );
    part(g, 'M3 0 Q22 -13 43 -7 L39 -5 Q50 -4 60 -4 Q40 2 5 2Z', i % 2 ? '#8fd956' : '#bded64', null);
    part(g, 'M0 2 Q35 4 63 -4 M18 2l9 -10 M32 1l8 5 M42 -1l7 -4', null, '#deff92', 1.2);
    if (i % 2 === 0) part(g, 'M16 -2L21 -6 26 -2 21 3Z', null, '#f7ffd1', 1.5);
    g.restore();
  }
  part(g, 'M-5 1Q15 -15 16 -36 L22 -28 39 -36 29 -24 Q50 -31 40 -19 L39 -24 26 -16 27 -8 13 7Z', '#7f432c');
  part(g, 'M0 3Q21 -11 18 -30 L21 -23 32 -31 M15 -7 Q36 -12 28 -20Q24 -21 24 -17', null, '#ffdb68', 2);
  relic(g, 17, -9, 4, '#1acd97');
  bead(g, 37, -18, 2.3, '#ffb955');
}
// A hooked thumb and three spars tension a ragged membrane, split with incandescent seams.
function infernal(g, s) {
  g.save();
  g.translate(20, -18);
  g.rotate(s.fold * 0.55 + 0.22 * s.lag);
  part(
    g,
    'M-15 21 Q-5 -13 5 -17 Q35 -29 70 -2 Q52 -7 57 20 Q44 8 35 23 L33 13 Q19 7 16 31 Q13 21 -4 28Z',
    '#54153d',
    '#240e22',
    2.6,
  );
  part(g, 'M5 -15Q37 -22 63 -5 L42 -8 48 -1 25 -3 29 5 14 1 12 14 4 8 -5 16Z', '#a72339', null);
  part(
    g,
    'M-11 26L0 -12 6 -27 10 -17 Q36 -27 71 -2 L61 -1 55 -5 47 -4 43 -9 18 -13 47 -2 58 25 45 2 14 -8 30 5 34 25 26 7 10 -5 18 33 10 28 5 -1 -2 20Z',
    '#302444',
    '#100e20',
    1.9,
  );
  part(g, 'M5 -17L10 -13 17 -16 28 -14 44 -14 64 -5 M10 -11L39 -3 47 2 54 14 M8 -6L27 7 31 15 M6 2L13 25', null, '#ff6935', 2.1);
  part(g, 'M5 -17 6 -25 10 -16 8 -13Z M57 2 L68 -2 72 1 61 2Z M27 9 L37 13 31 14Z', '#ffdf77', null);
  g.restore();
  part(g, 'M0 4L16 -33 14 -42 22 -36 21 -49 35 -31 30 -17 12 4 0 9Z', '#39213d');
  part(g, 'M4 3L19 -23 22 -21 23 -36 30 -30 22 -16Z', '#ff4a26', null);
  part(g, 'M18 -14L26 -28 24 -16Z', '#ffeb6d', null);
  relic(g, 19, -12, 4, '#fe5336', '#ffba4e');
}
// The slotted, telescoping stone plates are linked to the flywheel. Each vane extends in turn.
function foundry(g, s) {
  const brass = '#ffb63c';
  part(g, 'M-4 -2L18 -24 36 -20 37 -4 11 11 0 8Z', '#524766');
  part(g, 'M1 -1L17 -18 32 -16 25 -13 5 5Z', brass, null);
  g.save();
  g.translate(24, -12);
  g.rotate(s.fold * 0.53 + s.lag * 0.1);
  for (let i = 3; i >= 0; i--) {
    g.save();
    g.rotate(-0.46 + i * 0.38 + 0.055 * s.lag * i);
    g.translate(4 * s.open * (3 - i), 0);
    g.scale(0.91 - 0.09 * i, 1);
    part(g, 'M-2 -6L12 -9 18 -13 57 -13 62 -9 55 3 35 9 32 6 18 11 10 7 -1 5Z', '#474860', '#141526', 2.1);
    part(g, 'M17 -11L53 -11 47 -5 22 -4 17 4 9 2Z', '#a1abc9', null);
    part(g, 'M28 -9L56 -9 54 -5 31 -5Z', '#dcedfe', null);
    part(g, 'M17 6L25 -1 48 -1 54 -7', null, '#65feff', 2);
    part(g, 'M35 -11 L43 -11 32 5 27 6Z M55 -12 L60 -9 53 1 48 3Z', brass, ink, 1.1);
    g.restore();
  }
  bead(g, 0, 0, 14, ink);
  g.rotate(0.21 * s.time);
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3);
    part(g, 'M-3 -8L-3 -16 2 -16 4 -9Z', brass);
  }
  ring(g, 0, 0, 10, brass, 3);
  relic(g, 0, 0, 5, '#08a9db', '#c5fcff');
  g.restore();
}
// A sailfish's translucent fan, split streamers and a fork of pink coral.
function lagoon(g, s) {
  g.save();
  g.translate(18, -12);
  g.rotate(s.fold * 0.41 + 0.14 * s.lag);
  for (let i = 3; i >= 0; i--) {
    g.save();
    g.rotate(-0.56 + i * 0.42 + 0.14 * Math.cos(s.time - i * 0.8));
    g.scale(1 - i * 0.093, 0.91 + 0.21 * Math.sin(s.time - i));
    part(
      g,
      'M-5 -3 Q21 -19 44 -10 Q60 -6 73 -14 Q58 19 23 14 L25 10 Q2 12 -5 3Z',
      i % 2 ? '#3b69cbbd' : '#139bbdc7',
      '#12274c',
      1.5,
    );
    part(g, 'M5 0 Q36 -17 68 -11 Q51 2 23 2 L36 -1 Z', '#72e7eeaf', null);
    part(g, 'M0 0 Q35 -10 67 -11 M11 5Q45 12 61 -2', null, '#c2ffef', 1.3);
    for (let j = 0; j < 3; j++) bead(g, 31 + 7 * j, 4 - j, 2.6 - 0.6 * j, '#94fff2');
    g.restore();
  }
  g.rotate(0.14 * s.lag);
  part(g, 'M9 1 Q16 28 52 28 Q71 30 75 17 Q68 37 45 34 Q12 33 4 18 Q12 47 43 46 Q19 58 0 27Z', '#42dad8', '#1b3862');
  part(g, 'M6 8 Q18 32 52 30 Q70 30 75 17 M5 23Q8 41 30 47', null, '#dafffa', 1.7);
  g.restore();
  part(
    g,
    'M-2 2Q18 -8 9 -28 L16 -23 21 -32 21 -19Q29 -21 34 -36 L34 -25 47 -27 Q41 -18 32 -19 L24 -13 32 -12 44 -18 43 -12 23 -4 18 3 0 8Z',
    '#f57e85',
  );
  part(g, 'M4 2L17 -9 15 -23 M17 -9 L31 -17 35 -22', null, '#ffe9ad', 1.8);
  relic(g, 20, -8, 5, '#e3fffe', '#f8b98d');
}
// Three tapering foxfire plumes curve around independently orbiting wisps.
function spirit(g, s) {
  for (let i = 2; i >= 0; i--) {
    g.save();
    g.translate(7, -2 + i * 2);
    g.rotate(-0.35 + i * 0.49 + s.fold * 0.42 + 0.14 * Math.sin(s.time - i * 0.79));
    g.scale(1 - 0.115 * i, 0.87 + 0.15 * Math.cos(s.time - i * 0.65));
    part(
      g,
      'M0 0Q18 -23 41 -20L40 -24Q54 -15 67 -19Q77 -22 79 -31 Q84 -13 62 -5L69 -4Q53 11 36 4 L40 9 Q27 10 6 7Z',
      i === 1 ? '#bd2952' : '#ef5334',
      '#57143a',
      2,
    );
    part(g, 'M5 1 Q27 -18 43 -14 Q58 -8 71 -15 Q63 -6 48 -6 L53 -4 38 -2 42 0 23 0Z', '#ffac31', null);
    part(g, 'M9 3 Q28 -12 42 -9 Q23 -7 20 0 Q37 -5 53 1Q39 1 32 5Z M54 -16Q73 -16 79 -28Q73 -11 53 -9Z', '#fff6ba', null);
    g.restore();
  }
  part(g, 'M0 -1L8 -13 22 -19 17 -10 26 -9 15 0 22 5 9 10Z', '#6e1b45');
  part(g, 'M0 1 Q16 -7 21 -16 L14 -5 22 -8 11 3 17 5 9 6Z', '#ffbd4b', null);
  relic(g, 14, -4, 3.8, '#e83333');
}
const designs = {
  human: [celestial, 7.5, '#ffeb9d'],
  sylvan: [woodland, 9, '#beff65'],
  dreadborn: [infernal, 6.9, '#ff7530'],
  stonekin: [foundry, 5.85, '#57f9ff'],
  tidekin: [lagoon, 6.6, '#90ffff'],
  vulpin: [spirit, 8.2, '#fff19a'],
};
function sparks(g, race, col, s) {
  for (let i = 0; i < 4; i++) {
    const f = (s.seconds * (race === 'stonekin' ? 1.44 : 0.89) + i * 0.25) % 1;
    g.save();
    g.globalAlpha *= Math.sin(f * Math.PI) * 0.94;
    g.translate(
      44 + i * 12 - 16 * f,
      6 - 10 * Math.sin(i * 3.7 + s.time * 0.46) + (race === 'tidekin' || race === 'dreadborn' ? -38 : 36) * f,
    );
    if (race === 'tidekin') ring(g, 0, 0, 2 + f * 2, col, 1.1);
    else if (race === 'dreadborn' || race === 'vulpin') {
      g.rotate(Math.sin(s.time + i) * 0.52);
      part(g, 'M0 4 Q-5 2 -1 -3 L1 -9 Q1 -6 3 -4 Q7 2 0 4Z', race === 'vulpin' ? '#fd3b34' : '#ff751e', null);
      bead(g, 0, 0, 1.9, '#ffff92');
    } else {
      g.rotate(i + s.time * 0.71);
      part(
        g,
        race === 'sylvan'
          ? 'M0 5 Q-7 2 0 -5 Q6 0 0 5Z'
          : race === 'stonekin'
            ? 'M-2 -3L2 -3 2 2 -2 2Z'
            : 'M0 -6 L1 -1 4 0 1 1 0 6 -1 1 -4 0 -1 -1Z',
        col,
        null,
      );
    }
    g.restore();
  }
}
export function pinions(g, v, award, low = false) {
  const { race, rig, t } = v;
  const [paint, rate, col] = designs[race] || designs.human;
  const open = rig.flight,
    fold = 1 - open,
    glide = rig.glide,
    time = t * rate,
    beat = Math.sin(time) * (0.82 - 0.48 * glide) + 0.15 * Math.sin(time * 2 - 0.39),
    lag = Math.sin(time - 0.94) * open * (1 - 0.54 * glide),
    s = { time, lag, open, fold, seconds: t };
  for (const side of [-1, 1]) {
    g.save();
    g.translate(rig.x + side * 7, -12 + rig.y);
    g.scale(side, 1);
    // The downstroke sweeps inward. Gliding damps the stroke without changing phase.
    if (trialEnabled) {
      g.rotate(0.27 * open * beat + 0.056 * fold * Math.sin(t * 2.86) + 0.84 * fold + side * rig.bank);
      g.scale(0.37 + 0.63 * open - 0.076 * lag, 0.36 + 0.64 * open + 0.055 * lag);
      // Individual vanes flex behind the wrist on the downstroke and tuck close on foot.
      g.transform(1, 0.1 * lag, 0.05 * lag, 1, 0, 0);
      feather(g, race, time);
    } else {
      g.rotate(0.21 * open * beat + 0.042 * fold * Math.sin(t * 2.8) + 0.22 * fold + side * rig.bank);
      g.scale(0.47 + 0.53 * open - 0.1 * lag, 0.58 + 0.4 * open);
      paint(g, s);
    }
    if (award & 2) part(g, 'M3 -6L14 -2 9 0 13 4 2 7Z', '#ffdc60');
    if (award & 4) relic(g, 9, 0, 3, '#b96ae9', '#ffefdc');
    if (open > 0.2 && !low) sparks(g, race, col, s);
    g.restore();
  }
}
