// Articulated titans, Ashfrost and the bone wyrm. Poses are local to the renderer, never stored on enemies.
import { ctx as g } from './canvas.js';
import { shape as p, line as l, lines, oval as o } from './horses.js';
import { beginFigure, part } from './parts.js';
import { clamp } from '../core/math.js';
import { state } from '../core/state.js';

const ink = '#120f23',
  pearl = '#fffce2',
  jade = '#7afbdd';
const poses = new WeakMap();
// Travel drives the foot cycle. Keep the last strike briefly visible past the end of its warning.
export function monsterPose(e, warning = 0, duration = 1) {
  const now = state.time;
  let a = poses.get(e);
  if (!a || now < a.time || now - a.time > 0.4) {
    a = { x: e.x, y: e.y, time: now, phase: 0, speed: 0, armed: false, released: -Infinity };
    poses.set(e, a);
  }
  if (now > a.time) {
    const dt = now - a.time,
      dist = Math.min(Math.hypot(e.x - a.x, e.y - a.y), dt * 380);
    // Smooth the captain's long strides through the gaps between network snapshots.
    if (e.type === 'corsairCaptain') {
      a.stride = (a.stride || 0) + (Math.min(155, dist / dt) - (a.stride || 0)) * (1 - Math.exp(-dt * 14));
      a.phase += a.stride * dt * 0.069;
    } else a.phase += dist * 0.09;
    a.speed += (Math.min(1, dist / (dt * 75)) - a.speed) * Math.min(1, dt * 15);
    a.x = e.x;
    a.y = e.y;
    a.time = now;
  }
  if (a.armed && !warning) a.released = now;
  a.armed = !!warning;
  const progress = clamp(1 - warning / duration, 0, 1);
  const release = clamp((now - a.released) / 0.33, 0, 1);
  const stop = release < 0.19 ? release / 0.19 : 1 - (release - 0.19) / 0.81;
  const follow = 1 - Math.min(1, release * 5.26);
  return {
    step: Math.sin(a.phase) * a.speed,
    lift: Math.cos(a.phase) * a.speed,
    wind: warning ? 0.22 + 0.78 * Math.sin(progress * Math.PI * 0.5) : follow * follow,
    strike: stop * stop * (3 - 2 * stop),
    flinch: clamp((e.hit || 0) * 7, 0, 1),
  };
}

const giants = {
  colossus: ['#2c1a38', '#775987', '#c39cb6', '#ffaa44', '#fff1a2'],
  glass: ['#612c39', '#c87250', '#ffc67d', '#ffd467', '#fff7d1'],
  crystal: ['#18204a', '#554e92', '#a690e7', '#18cef5', '#e2ffff'],
  spore: ['#162c36', '#276058', '#8cad66', '#38e9ba', '#b0fff3'],
};
function at(x, y, angle, sx, sy, draw) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(sx, sy);
  draw();
  g.restore();
}
function crystal(h, w, a, b, faceted = true) {
  p(ink, [-w - 1, 0], [-w, -h * 0.62], [0, -h - 1], [w, -h * 0.65], [w + 1, 0], [0, 4]);
  p(a, [-w, 0], [-w + 1, -h * 0.58], [0, -h], [w - 1, -h * 0.6], [w, 0], [0, 3]);
  p(b, [-w + 1, -h * 0.58], [0, -h], [0, -h * 0.45], [-w, 0]);
  if (faceted) p('#11163688', [0, -h * 0.45], [w - 1, -h * 0.6], [w, 0], [0, 3]);
  l(pearl, 0.8, [-w + 1, -h * 0.58], [0, -h * 0.45], [w - 1, -h * 0.6]);
}
function cap(h, w, lit) {
  l(ink, 4, [0, 1], [1, -h]);
  l('#a4f8ce', 2, [0, 1], [1, -h]);
  o(0, -h, w + 1, w * 0.58, ink);
  o(0, -h, w, w * 0.44, lit);
  p('#126c6b', [-w, -h], [-w * 0.45, -h - w * 0.78], [w * 0.3, -h - w * 0.85], [w, -h], [1, -h - 2]);
  p('#77ffbf', [-w, -h], [-w * 0.42, -h - w * 0.76], [w * 0.3, -h - w * 0.85], [-1, -h - w * 0.43]);
  o(w * 0.3, -h - w * 0.51, 1.1, 0.8, pearl);
}
function slab(dark, face, lit) {
  p(ink, [-11, -4], [-6, -11], [7, -10], [11, -3], [8, 8], [-2, 11], [-10, 6]);
  p(face, [-9, -4], [-5, -9], [6, -8], [9, -2], [7, 7], [-2, 9], [-8, 5]);
  p(dark, [-8, 5], [-3, 2], [5, -1], [6, -8], [9, -2], [7, 7], [-2, 9]);
  p(lit, [-9, -4], [-5, -9], [6, -8], [-1, -6], [-4, -2]);
}
// Boulders on glowing sinews. Each boulder is a picture; the sinews between them are drawn.
export function paintGolem(style, t, hit, act, motion = {}) {
  beginFigure();
  const [dark, rock, lit, gem, shine] = giants[style],
    moss = style === 'spore',
    look = style + (hit ? ' struck' : ''),
    face = hit ? pearl : rock;
  const { step = 0, lift = 0, wind = act ? 0.8 : 0, strike = 0, flinch = 0 } = motion;
  const bob = Math.sin(t * 2.6) * 1.1 + Math.abs(step) * 1.8 + strike * 3 - wind * 2;
  const mass = step * 2.6 - flinch * 2.8;
  const boulder = (grown) => part('boulder ' + look, () => slab(dark, face, lit), grown);
  const legs = [-1, 1].map((s) => {
    const high = Math.max(0, lift * s) * 5;
    return [
      [s * 8 + mass, 1 + bob],
      [s * 10 + mass * 0.4 + step * 3, 6 - high * 0.6],
      [s * 9 + step * s * 4, 13 - high],
    ];
  });
  lines(ink, 11, ...legs);
  lines(dark, 8, ...legs);
  legs.forEach(([, knee, [foot, ankle]], i) => {
    at(...knee, 0.18 - 0.36 * i, 0.61, 0.44, () => part('boulder ' + style, () => slab(dark, rock, lit)));
    at(foot, ankle - 1, 0, 0.8, 0.58, () =>
      part('foot ' + style, () => {
        slab(dark, rock, lit);
        l(gem, 2, [-6, 0], [-1, 3], [6, 2]);
      }),
    );
  });
  g.translate(mass, bob);
  g.rotate(step * 0.079 - 0.09 * flinch);
  const arms = [-1, 1].map((s) => [
    [s * (19 + wind * 3), -13 - wind * 5],
    [s * (27 + strike * 6), -5 + step * s * 4 - wind * 18],
    [s * (28 + wind * 7 + strike * 3), 5 + step * s * 5 - wind * 38 + strike * 7],
  ]);
  lines(ink, 11, ...arms);
  lines(gem, 4, ...arms);
  arms.forEach(([shoulder, elbow, hand], i) => {
    const s = i ? 1 : -1;
    at(...elbow, -s * (0.25 + 0.45 * wind), 0.77, 0.73, () => boulder());
    at(...shoulder, -s * 0.27, 1.07, 1.07, () =>
      part(`shoulder ${s} ${look}`, () => {
        slab(dark, face, lit);
        at(s * 5, -5, s * 0.6, 1, 1, () => (moss ? cap(7, 6, shine) : crystal(13, 4, gem, shine)));
      }),
    );
    at(...hand, -s * (0.16 + wind * 0.49), 1.11, 1.11, () => {
      part('fist ' + look, () => {
        slab(dark, face, lit);
        l(gem, 1.4, [-9, 0], [-2, 3], [8, 1]);
        for (let j = -1; j <= 1; j++) {
          const x = j * 5;
          p(ink, [x - 2.7, 5], [x + 2.7, 5], [x + 2.1, 11], [x - 2, 12]);
          p(lit, [x - 2, 5], [x + 2, 5], [x + 1, 8], [x - 2, 9]);
        }
      });
      if (wind > 0.2) o(0, -2, 5 * wind, 4 * wind, shine);
    });
  });
  at(0, -8, step * 0.04, 1.78, 1.49, () => boulder(1.78));
  part('ribs ' + style, () => {
    for (const d of [-1, 1]) {
      p(dark, [d * 12, -16], [d * 15, -11], [d * 10, 0], [0, 5], [d * 5, -6]);
      l(lit, 1.4, [d * 14, -14], [d * 10, -7], [d * 5, -5]);
      l(gem, 1, [d * 11, -2], [d * 7, 1], [d * 3, 2]);
    }
  });
  const pulse = 1 + Math.sin(t * 3) * 0.1 + wind * 0.39;
  o(0, -7, 12 * pulse, 12 * pulse, gem + '42');
  at(0, -7, t * 0.64, pulse, pulse, () =>
    part('heart ' + style, () => {
      p(ink, [0, -9], [8, 0], [0, 9], [-8, 0]);
      p(gem, [0, -7], [6, 0], [0, 7], [-6, 0]);
      p(shine, [0, -5], [2, 0], [0, 5], [-4, 0]);
    }),
  );
  at(0, -23 + flinch * 2, step * 0.06, 1, 0.87, () => boulder());
  part('eyes ' + style, () => {
    p(ink, [-9, -25], [0, -23], [10, -25], [6, -18], [-5, -18]);
    for (const s of [-1, 1]) p(shine, [s, -21], [8 * s, -23], [5 * s, -20], [s, -19]);
  });
  // What grows on the head stretches as it winds up.
  for (let i = -1; i <= 1; i++) {
    const h = i === 0 ? 17 : i === -1 ? 10 : 12;
    at(i * 8, -29 + Math.abs(i) * 2, i * 0.43 + Math.sin(t * 2 + i) * 0.06, 1, 1 + (wind * 3) / h, () =>
      part(`growth ${i} ${style}`, () => (moss ? cap(h * 0.68, 8 - Math.abs(i) * 2, shine) : crystal(h, 5, gem, shine))),
    );
  }
}
// Two different materials, one skeleton. Flame feathers flare outward while the ice side fans into needles.
export function paintDemon(_, t, hit, act, { wind, strike, step, flinch }) {
  beginFigure();
  const up = Math.sin(t * 3) * 2 + wind * 5 - strike * 3;
  g.translate(-flinch * 3, -up);
  for (const s of [-1, 1]) {
    const side = sides[s];
    at(8 * s, -14, s * (Math.sin(t * 4) * 0.21 - 0.32 * wind + 0.4 * strike), s, 1, () => {
      part('wing of ' + side.name, () => demonWing(side));
      if (s < 0)
        for (let k = 0; k < 4; k++) {
          const x = 6 + 5 * k,
            y = -5 + 6 * k,
            h = 5 * Math.sin(t * 7 + k);
          p(side.spark, [3, y + 1], [x, y - 14], [x + 17 + h, y - 25], [x + 7, y - 13], [x + 15, y - 14], [x + 4, y - 3]);
          p(side.light, [3, y], [x, y - 14], [x + 10 + h, y - 20], [x, y - 10]);
        }
    });
    const foot = s * 9 + s * step * 5;
    const ankle = 13 + up - Math.max(0, s * step) * 5;
    l(ink, 9, [s * 4, -3], [s * 9 + step * 3, 5], [foot, ankle]);
    l(side.plate, 5, [s * 4, -3], [s * 9 + step * 3, 5], [foot, ankle]);
    p(side.light, [foot - 4, ankle + 2], [foot + 2, ankle - 3], [foot + 6, ankle + 2]);
  }
  part(hit ? 'struck demon' : 'demon', () => demonTrunk(hit));
  for (const s of [-1, 1]) {
    const { plate, spark, light, name } = sides[s],
      x = s * (21 + strike * 10 + wind * 6),
      y = -4 - wind * 18 + s * step * 2 + strike * 8;
    l(ink, 8, [s * 12, -12], [s * 17, y + 6], [x, y]);
    l(plate, 5, [s * 12, -12], [s * 17, y + 6], [x, y]);
    g.save();
    g.translate(x, y);
    part('claw of ' + name, () => {
      o(0, 0, 7, 6, ink);
      o(0, -1, 5, 5, plate);
      for (let k = -1; k <= 1; k++) p(light, [4 * k - 2, -1], [4 * k + 2, -2], [4 * k + 3 * s, 6]);
    });
    g.restore();
    o(x, y - 8, 8 + wind * 7, 8 + wind * 7, spark + '44');
    at(x, y - 6, wind * s * 0.21, 1, (8 + wind * 9 + 2 * Math.cos(t * 6)) / 12, () =>
      part('shard of ' + name, () => crystal(12, 4, spark, light)),
    );
  }
  part('demon head', demonHead);
  at(0, -7, t * 1.3, 0.8, 0.8, () => part('demon heart', () => crystal(5, 3, '#b445ca', pearl)));
}
// The left half burns, the right half is frozen.
const sides = {
  '-1': { name: 'fire', dark: '#541832', plate: '#bb3346', spark: '#ff6237', light: '#ffdc75' },
  1: { name: 'ice', dark: '#192c60', plate: '#2960a5', spark: '#53c8ff', light: '#b7ffff' },
};
function demonWing({ name, dark, spark, light }) {
  p(ink, [0, 0], [12, -19], [33, -32], [27, -12], [41, -17], [30, -4], [35, 8], [8, 13]);
  p(dark, [0, 0], [14, -18], [30, -30], [23, -10], [37, -15], [28, -3], [32, 6], [8, 12]);
  if (name === 'ice')
    for (let k = 0; k < 4; k++) at(6 + 5 * k, -5 + 6 * k, 0.76 + k * 0.09, 1, 1, () => crystal(29 - k * 3, 3.5, spark, light));
}
function demonTrunk(hit) {
  for (const s of [-1, 1]) {
    const { dark, plate, light } = sides[s];
    p(ink, [0, -20], [s * 16, -14], [s * 10, 1], [s * 5, 8], [0, 6]);
    p(hit ? pearl : plate, [0, -19], [s * 14, -14], [s * 9, -1], [s * 4, 6], [0, 4]);
    p(dark, [0, -5], [s * 14, -14], [s * 7, 1], [0, 5]);
    l(light, 1.5, [s * 11, -13], [s * 5, -8], [s, -9]);
  }
}
function demonHead() {
  for (const s of [-1, 1]) {
    const { spark, light } = sides[s];
    p(ink, [s * 4, -24], [s * 17, -30], [s * 19, -45], [s * 12, -36], [s * 3, -32]);
    p(spark, [s * 5, -25], [s * 16, -31], [s * 18, -42], [s * 12, -35], [s * 4, -32]);
    p(light, [s * 5, -30], [s * 15, -32], [s * 18, -42], [s * 12, -35]);
  }
  p(ink, [-13, -29], [-5, -34], [0, -39], [5, -34], [13, -29], [9, -17], [0, -10], [-9, -17]);
  for (const s of [-1, 1]) {
    const h = s < 0 ? '#ff7548' : '#62ceff';
    p(h, [0, -32], [s * 11, -29], [s * 5, -26], [0, -21]);
    p('#ede6d6', [s * 5, -19], [s * 8, -20], [s * 5, -13]);
    l(h, 2.1, [s * 2, -21], [s * 7, -24]);
  }
}
const shade = '#74657b',
  dark = '#242137';
export function paintWyrm(_, t, hit, act, { wind, strike, flinch }) {
  beginFigure();
  const bone = hit ? '#ffffff' : '#e4d6b3',
    state = hit ? 'struck ' : '';
  const bend = Math.sin(t * 2.7) * 2;
  g.translate(-wind * 3 + strike * 9 - flinch * 3, bend + wind * 3);
  for (const side of [-1, 1])
    at(-17, -8, Math.sin(t * 4.2) * 0.18 + side * wind * 0.22, 1, side, () => part(state + 'wyrm wing', () => wyrmWing(bone)));
  for (let i = 11; i >= 0; i--) {
    const x = -i * 9,
      y = Math.sin(t * 2.6 - i * 0.55) * (4 + i * 0.64) - 4 + Math.sin(i * 0.45) * (6 * wind - 8 * strike),
      k = 1 - i * 0.057;
    at(x, y, 0.27 * Math.cos(t * 2.6 - i * 0.55), k, k, () =>
      part(state + (i === 11 ? 'last vertebra' : 'vertebra'), () => vertebra(bone, i === 11)),
    );
  }
  const open = wind * 10 + strike * 8 + Math.sin(t * 3) * 1.2;
  at(0, 0, -wind * 0.16 + strike * 0.25, 1, 1, () => {
    p(ink, [-6, -10], [35, -3], [31, 8 + open], [6, 10], [-7, 5]);
    p('#11766f', [1, -4], [32, 1], [28, 6 + open], [4, 6]);
    p(shade, [1, 4], [31, 4 + open], [27, 9 + open], [2, 9]);
    l(bone, 2, [3, 8], [27, 9 + open], [31, 5 + open]);
    part(state + 'wyrm skull', () => wyrmSkull(bone));
    if (wind) {
      o(25, 5, 8 + wind * 4, 8 + wind * 3, jade + '55');
      o(24, 5, 6 * wind, 5 * wind, pearl);
    }
  });
}
// Sail-like membranes are pinned to three separate finger bones.
function wyrmWing(bone) {
  p(ink, [0, 0], [-11, -29.6], [-24, -39.1], [-42, -34.8], [-71, -11.3], [-54, -13.1], [-37, -7], [-28, -12.2]);
  p('#236470', [0, 0], [-12, -29.6], [-24, -37.4], [-42, -33.1], [-66, -13.1], [-54, -15.7], [-37, -8.7], [-28, -14.8]);
  p('#44aa9a', [-6, -5.2], [-24, -34.8], [-29, -16.5], [-35, -11.3], [-31, -17.4]);
  p(jade + '80', [-21, -33.9], [-41, -31.3], [-61, -15.7], [-49, -22.6]);
  for (const [x, y] of [
    [-66, -13.1],
    [-50, -14.8],
    [-36, -8.7],
  ])
    l('#bcc6b4', 1.8, [-24, -36.5], [x, y]);
  l(ink, 6, [0, 0], [-12, -28.7], [-24, -37.4], [-44, -33.1]);
  l(bone, 3.5, [0, 0], [-12, -28.7], [-24, -37.4], [-44, -33.1]);
  p(pearl, [-28, -36.5], [-34, -45.2], [-19, -37.4]);
  o(-24, -37.4, 3, 2.6, jade);
}
function vertebra(bone, last) {
  p(ink, [-11, -6], [-15, -25], [2, -13], [8, -8], [10, 7], [0, 13], [-10, 7]);
  p(shade, [-8, -6], [-12, -20], [2, -11], [6, -7], [8, 6], [0, 10], [-8, 5]);
  p(bone, [-8, -6], [-13, -22], [2, -11], [7, -8], [-3, -6], [-5, 5], [-8, 6]);
  l(jade, 2, [-5, -1], [0, -5], [6, -2]);
  p(bone, [7, -7], [10, -3], [7, 7], [1, 13], [3, 5]);
  if (last) p(jade, [0, -4], [-33, 1], [0, 6]);
}
function wyrmSkull(bone) {
  p(ink, [-10, -3], [-5, -17], [8, -22], [23, -11], [35, -8], [36, 1], [12, 2], [3, 6]);
  p(bone, [-8, -4], [-4, -16], [8, -20], [22, -10], [33, -7], [34, 0], [11, 0], [3, 4]);
  p(pearl, [-5, -14], [-23, -34], [4, -19], [11, -18], [25, -9], [8, -14]);
  p(shade, [1, -2], [8, -7], [24, -5], [32, 0], [11, 0]);
  p(dark, [2, -12], [16, -11], [11, -5], [6, -5]);
  l(jade, 2.5, [6, -10], [11, -8]);
  p(ink, [26, -5], [31, -5], [30, -2]);
  for (let j = 0; j < 5; j++) p(pearl, [11 + j * 4, -1], [12 + j * 4, 4 + (j % 2 ? 3 : 0)], [15 + j * 4, 0]);
}
