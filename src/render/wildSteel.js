// Heavy weapons, bow sights and impact animation for the travelling monsters of the wilds.
import { state } from '../core/state.js';
import { FOLLOW_THROUGH, techniques } from '../enemies/attacks.js';
import { ctx as g } from './canvas.js';
import { piece, ink, ivory, gold, gradient } from './foeRig.js';
import { oval, line } from './horses.js';
import { part } from './parts.js';
import { light } from './gradients.js';

const { sin, cos, PI } = Math;
const mist = '#81ffee',
  flame = '#ff6034';
const colors = { bandit: '#ff7552', archer: '#ffc25a', skeletonArcher: mist, demonArcher: '#d594ff' };

function maul() {
  piece(
    'M-12 -34L8 -37L14 -34L14 -19L9 -17L-12 -20L-15 -23L-15 -31Z',
    gradient(-14, -34, 5, 15, '#f5d990', '#785262', '#2e2037'),
  );
  piece('M-14 -31L-12 -34L10 -36L4 -32L-9 -30Z', '#ffedb4', 0.5);
  piece('M-4 -34V-39H2L4 -33L3 -18H-3Z', gradient(-4, -28, 7, 2, '#9a4927', gold, '#99482b'), 1.2);
  piece('M0 -32L5 -27L0 -21L-5 -27Z', ink, 0.75);
  piece('M0 -31L3 -27L0 -23L-3 -27Z', flame, 0);
  piece('M-2 -27L0 -30L1 -27L0 -26Z', ivory, 0);
  piece('M8 -37L14 -35L15 -19L9 -17L6 -21L10 -23L7 -26Z', gradient(8, -37, 6, 11, ivory, '#ae7749', '#d78d4e'), 1.25);
  piece('M-12 -30L-7 -27L-10 -26L-6 -22L-13 -26L-10 -28Z', '#ff9f57', 0);
  for (const x of [-11, 10]) oval(x, -31, 1.25, 1.16, ink);
}
function pike() {
  line(ink, 5, [0, 16], [0, -31]);
  line('#677499', 2.45, [0, 15], [0, -31]);
  piece('M-7 -25L-4 -36L1 -49L4 -36L7 -25L1 -29Z', gradient(-5, -38, 11, 0, ivory, mist, '#38658f'), 1.4);
  piece('M1 -46L1 -33L-5 -28Z', ivory, 0);
  piece('M-6 -31L0 -25L7 -31L4 -23L0 -20L-5 -23Z', '#257588', 1.1);
  piece('M0 -27L3 -24L0 -21L-3 -24Z', mist, 0.9);
  piece('M-3 13H3L0 21Z', mist, 1);
}
function scythe() {
  piece('M-6 -13L0 -28L-7 -43L0 -39Q16 -29 12 -10L8 -16L4 -11L0 -14Z', gradient(0, -42, 5, 26, '#ffcf69', '#dc364b', '#612444'));
  piece('M-5 -41Q12 -32 11 -14Q8 -29 0 -31L4 -31Z', '#fff1ac', 0);
  piece('M4 -24L-2 -19L-1 -28L2 -23L2 -31L8 -22Z', '#762337', 0);
  piece('M-10 -18L0 -13L10 -20L7 -11L1 -7L-8 -11Z', gradient(0, -17, 4, 9, '#633056', '#260e31'), 1.2);
  piece('M-4 -14L1 -16L5 -13L0 -9Z', flame, 0.7);
  oval(0, -13, 1.6, 1.8, '#ffe079');
}

export function armament(e, a) {
  const lance = e.kind === 'boneguard',
    fiend = e.kind === 'demon',
    wind = a.wind,
    strike = a.strike;
  const color = lance ? mist : fiend ? flame : gold;
  const x = 16 + strike * (lance ? 14 : 4) + (lance ? -5 : 3) * wind,
    y = -6 - wind * (lance ? 3 : 12) + strike * (lance ? 0 : 8) + 2 * a.sway;
  const arm = [
    [4, -12],
    [10, -4 - wind * 6],
    [x, y],
  ];
  line(ink, 8, ...arm);
  line(lance ? '#59778a' : fiend ? '#aa364b' : '#bc6041', 4.8, ...arm);
  g.save();
  g.translate(x, y);
  g.rotate((lance ? 0.79 + strike * 0.85 + wind * 0.45 : 0.42 - wind * 0.94 + strike * 1.64) + a.breath * 0.07);
  if (wind > 0.18 || strike > 0.05) {
    const k = Math.max(wind, strike);
    light(g, 1, -28, 12 + 21 * k, color + 'b4');
    g.save();
    g.globalAlpha *= k;
    for (let i = 0; i < 4; i++) {
      const u = (i * 0.25 + state.time * 1.25) % 1;
      oval(sin(i * 1.73) * 10, -26 - 21 * u, 1.1, 2.2, color, u * 4);
    }
    g.restore();
  }
  part('wild weapon ' + e.kind, () => {
    line(ink, 5.5, [0, 7], [0, -22]);
    line('#aa604c', 2.75, [0, 7], [0, -22]);
    if (lance) pike();
    else if (fiend) scythe();
    else maul();
    for (let i = 0; i < 3; i++) line(color, 0.97, [-1.6, -5 - i * 2], [1.6, -6 - i * 2]);
    oval(0, 0, 4.9, 4.5, ink);
    oval(0, -0.4, 3.65, 3.5, '#6d4650');
    line(color, 1.33, [-1.8, -1.8], [2, -2.5]);
  });
  if (lance) {
    g.translate(0, -19);
    g.rotate(0.45 + sin(a.tide * 5) * 0.22 + strike * 0.44);
    part('grave pennant', () => {
      piece('M0 0Q-10 6 -18 3L-13 9L-16 11L-9 9L-12 13Q-2 10 1 4Z', '#265577', 1.15);
      piece('M-14 5Q-5 6 0 2L-6 7L-10 7Z', mist, 0);
    });
  }
  g.restore();
}

export function quiver(e, a) {
  const color = colors[e.kind];
  if (!color) return;
  g.save();
  g.translate(-10, -12 - a.bob);
  g.rotate(-0.58 + a.sway * 0.09);
  part('wild quiver ' + e.kind, () => {
    for (let i = 0; i < 3; i++) {
      const x = i * 3 - 3,
        y = -22 + 3 * (i % 2);
      line(ink, 2, [x, -6], [x, y]);
      line(ivory, 0.9, [x, -6], [x, y]);
      g.save();
      g.translate(x, y);
      piece('M-2 3L-2 -4L0 -1L2 -4L2 3L0 6Z', color, 0.83);
      g.restore();
    }
    piece('M-5 -12H6L4 8L-4 9Z', gradient(-5, -12, 9, 5, '#492b33', '#8f4c35', '#3a2331'));
    line(color, 1.6, [-5, -10], [6, -10]);
  });
  g.restore();
}

export function warningRays(e) {
  const o = e.volleyAim;
  const f = Math.max(0, Math.min(1, 1 - (o.at - state.time) / o.wind));
  const color = colors[e.kind],
    dx = o.x - e.x,
    dy = o.y - e.y;
  const bearing = Math.atan2(dy, dx),
    range = Math.hypot(dx, dy),
    rise = (e.z || 0) - o.z;
  g.save();
  g.translate(e.x, e.y);
  for (let i = -o.pairs; i <= o.pairs; i++) {
    const a = bearing + i * o.spread,
      x = cos(a) * range,
      y = sin(a) * range + rise;
    const d = Math.hypot(x, y);
    g.save();
    g.rotate(Math.atan2(y, x));
    g.globalAlpha *= i ? 0.6 : 0.86;
    line('#1d1226b0', 3, [0, 0], [d + 28, 0]);
    line(color, 1.4, [0, 0], [d + 28, 0]);
    const k = d * f;
    line(ivory, 2, [k - 6, -4], [k, 0], [k - 6, 4]);
    if (!i) {
      for (const side of [-1, 1]) {
        const b = side * (9 + 12 * (1 - f));
        line(ink, 4, [d - 5, b], [d, b - side * 4], [d + 5, b]);
        line(color, 2, [d - 5, b], [d, b - side * 4], [d + 5, b]);
      }
    }
    g.restore();
  }
  g.restore();
}

// The projectile tip sits on the actual collision centre.
export function hostileArrow(kind, r, t) {
  const color = colors[kind];
  g.save();
  g.scale(r / 6, r / 6);
  light(g, 0, 0, 17, color + 'bb');
  piece('M-4 0L-48 -4L-38 0L-51 4Z', color + '88', 0);
  line(ink, 4, [-30, 0], [0, 0]);
  line('#ffe4bc', 1.56, [-30, 0], [0, 0]);
  piece('M-10 -6L6 0L-10 6L-6 0Z', color, 1.37);
  piece('M-4 -2L3 0L-5 1Z', ivory, 0);
  piece('M-24 0L-31 -5L-36 -5L-32 0L-36 5L-29 4Z', color, 1.1);
  if (kind !== 'archer')
    for (let i = 0; i < 3; i++) {
      const u = (i / 3 + t * 3) % 1;
      oval(-13 - 28 * u, 4 * sin(t * 8 + i * 2), 1.35, 1.3, color);
    }
  g.restore();
}

export function drawTechnique(e) {
  const move = techniques[e.kind],
    { face, at, reach: r } = e.blow,
    age = state.time - at;
  if (!move || age > FOLLOW_THROUGH) return;
  const { half } = move;
  const lance = e.kind === 'boneguard',
    fiend = e.kind === 'demon',
    leap = move === techniques.lynxProwler;
  const color = lance ? mist : fiend ? flame : e.kind === 'crystalGolem' ? '#c896ff' : '#ffae56';
  g.save();
  g.translate(e.x, e.y);
  g.rotate(face);
  g.lineCap = 'round';
  if (age < 0) {
    const u = Math.max(0, 1 + age / move.wind);
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, r, -half, half);
    g.closePath();
    g.fillStyle = '#c81d3836';
    g.fill();
    g.strokeStyle = '#4e1e33';
    g.lineWidth = 3.4;
    g.stroke();
    g.strokeStyle = '#ff7d55';
    g.lineWidth = 1.75;
    g.stroke();
    g.beginPath();
    g.arc(0, 0, Math.max(0.1, r * u), -half, half);
    g.lineWidth = 4;
    g.strokeStyle = u > 0.8 ? ivory : color;
    g.stroke();
    for (let i = -2; i <= 2; i++) {
      g.save();
      g.rotate(i * half * 0.425);
      g.translate(r - 2, 0);
      piece('M-8 -3L2 0L-8 3Z', color, 0.85);
      g.restore();
    }
  } else {
    const u = age / FOLLOW_THROUGH;
    g.globalAlpha *= (1 - u) ** 1.3;
    if (lance || leap) {
      for (let i = -1; i <= 1; i++) {
        g.save();
        g.rotate(i * half * 0.5);
        g.translate(r * (0.87 + u * 0.15), 0);
        g.scale(lance ? 1.42 : 0.89, 1 - u * 0.85);
        piece('M-70 0L-18 -5L1 0L-18 5Z', color, 0);
        piece('M-45 0L-14 -2L1 0L-14 2Z', ivory, 0);
        g.restore();
      }
    } else if (fiend) {
      g.rotate((u - 0.1) * 0.52);
      for (const k of [1, 0.74]) {
        g.scale(k, k);
        g.beginPath();
        g.arc(0, 0, r, -half, half);
        g.arc(0, 0, r - 13, half, -half, true);
        g.fillStyle = '#fe372c';
        g.fill();
        g.lineWidth = 2;
        g.strokeStyle = '#ffda7c';
        g.stroke();
      }
    } else {
      for (let i = -3; i <= 3; i++) {
        g.save();
        g.rotate(i * 0.403);
        line(ink, 5, [14, 0], [48, 5], [65, -4], [r, 2]);
        line(color, 2, [14, 0], [48, 5], [65, -4], [r, 2]);
        g.translate(r * (0.68 + 0.3 * u), 0);
        g.rotate(PI * u * 1.1 + i);
        piece('M-6 -7L3 -9L8 0L1 6L-6 3Z', '#684d49');
        piece('M-6 -7L3 -9L6 -4L-3 -2Z', color, 0);
        g.restore();
      }
    }
  }
  g.restore();
}

// Briefly show the exact sliver removed by a hit. Only store the last visible value per creature.
const woundsTaken = new WeakMap();
export function healthStrip(e, y, r) {
  if (e.friend) return;
  const decorated = e.rare || e.sami,
    width = Math.max(32, 2 * r) + (decorated ? 8 : 0);
  const amount = Math.max(0, Math.min(1, e.hp / e.max));
  const now = state.time;
  let last = woundsTaken.get(e);
  if (!last || last.hp !== e.hp) {
    const peak = last && e.hp < last.hp && now - last.at < 0.35 ? last.peak : (last?.hp ?? e.hp);
    last = { hp: e.hp, peak: Math.max(e.hp, peak), at: now };
    woundsTaken.set(e, last);
  }
  const trailing = amount + (last.peak / e.max - amount) * Math.max(0, Math.min(1, 1.65 - (now - last.at) * 3.25));
  const left = e.x - width * 0.5;
  g.save();
  g.translate(left, y);
  g.fillStyle = '#150f21';
  g.fillRect(-1, -1, width + 2, 6);
  g.fillStyle = '#442332';
  g.fillRect(0, 0, width, 4);
  if (trailing > amount) {
    g.fillStyle = '#fff3bf';
    g.fillRect(0, 0, width * trailing, 4);
  }
  g.fillStyle = decorated ? '#c76b30' : '#cb2643';
  g.fillRect(0, 0, width * amount, 4);
  g.fillStyle = decorated ? '#ffd565' : '#ff7865';
  g.fillRect(0, 0, width * amount, 1.55);
  if (decorated)
    for (const x of [0, width]) {
      g.save();
      g.translate(x, 2);
      piece('M-3 0L0 -4L3 0L0 4Z', gold, 1.3);
      g.restore();
    }
  g.restore();
}
