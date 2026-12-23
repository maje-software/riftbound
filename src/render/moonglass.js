// The creatures, star dial and roadside lanterns of Moonglass Reach. Local drawing coordinates face east.
import { ctx as g, inView } from './canvas.js';
import { still } from './battlePaint.js';
import { light } from './gradients.js';
import { herald } from './heraldry.js';
import { line, oval, shape } from './horses.js';
import { freeSpot } from '../world/collision.js';
import { reach } from '../world/relief.js';
const night = '#201b39',
  teal = '#74ede2',
  brass = '#f3bb65',
  sky = '#d4ffff';
function gem(x, y, r, c) {
  shape(night, [x - r - 1, y], [x, y - r * 1.6 - 1], [x + r + 1, y], [x, y + r * 1.4]);
  shape(c, [x - r, y], [x, y - r * 1.6], [x + r, y], [x, y + r]);
  shape(sky, [x - r * 0.6, y], [x, y - r * 1.4], [x, y + r * 0.58]);
}
function wings(t, span, active) {
  for (const d of [-1, 1]) {
    g.save();
    g.rotate(d * 0.27 - 0.18);
    g.scale(d * span * (0.72 + 0.24 * Math.sin(t * (active ? 15 : 8))), span);
    shape(night, [0, 0], [9, -29], [31, -40], [40, -41], [31, -11], [24, -6], [30, 7], [22, 23], [8, 10]);
    shape('#8678cf', [2, 0], [11, -27], [36, -38], [28, -12], [18, -4], [26, 7], [22, 19], [9, 7]);
    shape(teal, [9, -11], [12, -25], [34, -36], [23, -24]);
    shape('#bbf7ec', [3, 0], [21, -5], [25, 6], [14, 2], [21, 15]);
    line(night, 1.8, [3, -2], [15, -17], [31, -31]);
    gem(22, -14, 4, brass);
    gem(18, 8, 2, night);
    g.restore();
  }
}
export function moth(_, t, hit, act) {
  g.translate(0, -10 + Math.sin(t * 3) * 4);
  wings(t, 0.92, !!act);
  oval(0, 0, 8, 19, night);
  oval(0, 0, 5, 15, hit ? '#fff' : '#af8cff');
  for (const d of [-1, 1]) line(brass, 1.4, [0, -14], [d * 9, -25], [d * 13, -24]);
  oval(1, -11, 10, 8, night);
  oval(6, -12, 4, 2, teal);
  light(g, 0, 7, 17, teal + '99');
  gem(0, 7, 5, teal);
}
export function mirrorback(_, t, hit, act) {
  for (let i = 0; i < 6; i++) {
    const x = ((i % 3) - 1) * 12,
      y = 12 + Math.cos(t * 6 + i * 3) * 3;
    line(night, 5, [x, 0], [x * 1.6, y - 5], [x * 1.7, y]);
  }
  oval(0, -3, 25, 15, night);
  oval(-1, -7, 24, 14, hit ? sky : '#367679');
  for (let i = 0; i < 5; i++) {
    const x = i * 8 - 17;
    gem(x, -13 - Math.sin(i * 0.9) * 6, 6 + Math.cos(t * 3 + i), i % 2 ? '#b0c7fa' : teal);
  }
  oval(20, 0, 10, 9, night);
  oval(24, -2, 4, 2, act ? '#ff9073' : brass);
  line(sky, 3, [20, 4], [31, 6], [35, -2]);
}
export function orris(_, t, hit, act) {
  const lit = act ? '#ff9752' : teal;
  g.translate(0, -13 + Math.cos(t * 3) * 3);
  for (const d of [-1, 1]) {
    g.save();
    g.rotate(t * d * 0.8);
    g.strokeStyle = d < 0 ? brass : '#7dded3';
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(0, -1, 27, 19, 0, 0, 6.29);
    g.stroke();
    gem(27, 0, 4, lit);
    gem(-27, 0, 3, brass);
    g.restore();
  }
  for (const d of [-1, 1]) {
    const y = Math.sin(t * 4 + d) * 3;
    shape(night, [d * 3, -3], [d * 18, -4], [d * 13, 14], [d * 21, 28 + y], [d * 2, 22]);
    shape('#734b8a', [d * 5, -2], [d * 16, 2], [d * 10, 13], [d * 17, 24 + y], [d * 6, 17]);
    shape(brass, [d * 8, -12], [d * 24, -18 + y], [d * 20, -3], [d * 12, 2]);
    gem(24 * d, 6 - y, 6, lit);
  }
  oval(0, -12, 14, 16, night);
  oval(0, -13, 11, 12, brass);
  oval(0, -13, 9, 10, '#234755');
  light(g, 1, -13, 23, lit + '99');
  oval(1, -13, 8, 8, hit ? 'white' : lit);
  oval(3, -13, 2.4, 7, night);
  shape(brass, [-10, -23], [-12, -35], [-5, -30], [0, -42], [6, -30], [13, -35], [10, -23]);
  gem(0, 5, 6, lit);
}
// A tusker carries its weight across the withers. The cat and silkmoth
// lead with their shoulders and flex their toes on the recovery stride.
function bristleback(t, gait, coat) {
  herald(
    g,
    'M-16 2Q-14 -12 -25 -22L-14 -18L-15 -24L-3 -19L-4 -25L6 -18L23 -7L19 3Q9 17 -6 14L-5 18L-19 12L-14 10L-22 7Z',
    '#542d33',
    night,
  );
  herald(g, 'M-18 -17L-9 -12L-13 -19L1 -12L-3 -18L13 -9L15 8L1 13L-7 8L-9 12L-13 4L-17 7L-13 -3Z', coat);
  herald(g, 'M4 10Q18 17 23 5L24 -1Q19 1 18 4Q18 8 7 6Z', '#e5c29c', night, 1.2);
  herald(g, 'M-9 -8L5 -12L15 -3L22 0L21 8L11 12L2 10L-9 5L-6 4L-14 -1Z', coat, night, 1.4);
  herald(g, 'M-8 1L1 3L4 1L8 5L20 5L18 9L5 10L-4 8Z', '#774133');
  herald(g, 'M10 3Q18 -3 24 -1L26 4L22 9L14 8Z', '#553337', night, 1.4);
  herald(g, 'M13 2L22 -1L24 1L17 4Z', '#e79570');
  oval(21, 4, 1.5, 2.4, night, 0.36);
  line('#391e27', 1.5, [19, 8], [11, 10], [4, 8]);
  herald(g, 'M0 4Q12 14 15 -6Q19 5 12 11Q5 14 -1 9Z', '#fff1c7', night, 1.45);
  herald(g, 'M1 7Q11 12 15 3Q12 13 3 10Z', '#c68d59');
  herald(g, 'M-8 -4L0 -6L9 -2L7 2L1 1Z', night);
  oval(4, -1, 2.5, 1.35, '#ffb842', 0.25);
  oval(4, -1, 0.75, 1.25, night);
  herald(g, 'M-18 -9L0 -17L7 -14L14 -5L10 -4L5 -7L-8 -6L-15 6Z', '#3c455a', night, 1.55);
  herald(g, 'M-16 -8L1 -16L6 -13L-6 -10L-13 -4Z', '#8792a7');
  line(brass, 1.5, [-15, 3], [-9, -7], [5, -9], [12, -5]);
  g.save();
  g.translate(-9, -9);
  g.rotate(0.13 * Math.sin(t * 4) + gait * 0.12);
  herald(g, 'M-3 4Q-10 -1 -12 -10Q-1 -9 4 -3Z', '#83452f', night);
  shape('#efad74', [-8, -7], [-3, 0], [1, -3]);
  g.restore();
  gem(-10, -4, 3.3, teal);
}
function silkpaw(lynx, t, coat) {
  const dark = lynx ? '#302c52' : '#193754',
    light = lynx ? '#bbb3e7' : '#8fffe9';
  herald(g, 'M4 -5L13 -23L12 -10L9 -3ZM-10 -5L-16 -24L-6 -15L0 -7Z', dark, night);
  herald(g, 'M-16 -4L-8 -12L5 -13L13 -6L14 0L21 5L17 11L6 13L-2 16L-12 11L-17 11L-14 6L-21 4Z', coat, night);
  herald(g, 'M-3 0L5 5L13 2L20 6L16 10L6 11L0 15L-10 9L-5 9L-13 3L-5 5Z', light);
  herald(g, 'M-5 -7L2 -6L11 0L6 1L2 -2Z M1 -11L9 -9L10 -6Z M-16 -2L-10 -4L-6 0Z', dark);
  shape(night, [14, 4], [21, 4], [19, 8], [15, 8]);
  line(night, 1, [18, 8], [13, 10], [10, 9]);
  oval(7, -2, 4, 2.8, night, 0.38);
  oval(7, -2, 2.9, 1.55, lynx ? teal : '#e7ff84', 0.38);
  oval(7, -2, 0.7, 1.5, night);
  for (const d of [-1, 1]) line('#f4fbffab', 0.85, [10, 7 + d], [20, 8 + 3 * d], [26, 8 + 5 * d]);
  herald(g, 'M-12 -10L-2 -16L6 -13L2 -10L-2 -8L-4 4L-9 7Z', dark, brass, 1.25);
  gem(-5, -6, 3.2, lynx ? '#cc8cff' : brass);
  if (!lynx)
    for (const d of [-1, 1]) {
      const end = 6 + d * 11 + Math.sin(t * 3 + d) * 2;
      line(night, 2, [1, -11], [5 + d * 4, -20], [end, -28]);
      oval(end, -28, 2, 3, teal, d * 0.6);
    }
}
export function exotic(kind, t, gait, hit, stride, ride) {
  const boar = kind === 'boar',
    lynx = kind === 'lynx',
    wing = kind === 'glasswing';
  const coat = hit ? sky : boar ? '#ac5a32' : lynx ? '#746daa' : '#35889a',
    dark = boar ? '#523037' : lynx ? '#393155' : '#204462',
    light = boar ? '#ed9f53' : lynx ? '#aca4db' : '#88f3dc';
  const f = stride ?? t * 10,
    bob = (1 - Math.cos(f)) * (boar ? 1.5 : 2.15) * gait + Math.sin(t * 2.6) * (1 - gait) * 0.78 - (ride?.land || 0) * 2.3;
  g.translate(0, -bob);
  g.save();
  g.translate(-28, -9);
  g.rotate(0.19 * Math.sin(t * 4) + gait * 0.38);
  if (boar) {
    herald(g, 'M0 3Q-10 -11 -16 -4L-20 3L-16 1L-15 5L-12 -1Q-9 -5 0 5Z', dark, night, 1.2);
  } else {
    herald(g, 'M2 0C-22 1 -8 -23 -28 -21Q-13 -28 -10 -13Q-9 -7 2 -8Z', coat, night);
    herald(g, 'M-29 -21Q-25 -25 -19 -23L-15 -18L-18 -16Q-21 -21 -29 -21Z', light);
    line(dark, 4, [-15, -12], [-9, -15]);
    line(dark, 3, [-12, -5], [-7, -10]);
  }
  g.restore();
  if (wing) {
    g.save();
    g.translate(-16, -9);
    g.rotate(-0.62);
    wings(t, 1.04, true);
    g.restore();
  }
  function legs(far) {
    for (const front of [false, true]) {
      const x = (front ? 1 : -1) * (far ? 14 : 21),
        a = f + (front ? 2.8 : 0) + (far ? 0.94 : 0),
        reach = Math.sin(a) * (boar ? 8 : 13) * gait - (ride?.spring || 0) * (front ? 4 : 8),
        up = Math.max(0, Math.cos(a)) * gait + (ride?.spring || 0),
        foot = 18 + bob - (far ? 2 : 0) - up * (boar ? 6 : 9),
        knee = [x + reach * 0.53 + (front ? 1 : -1) * (3 + up * 4), 8 - 4 * up],
        ankle = [x + reach, foot - 3],
        toe = [x + reach + 2, foot],
        fur = far ? dark : coat;
      const chain = [[x, -1], knee, ankle, toe];
      line(night, 8.6, ...chain);
      line(fur, 5.8, ...chain);
      if (!far) line(light, 1.35, [knee[0] + 2, knee[1]], [ankle[0] + 2, ankle[1]]);
      g.save();
      g.translate(...toe);
      g.rotate(up * 0.5);
      herald(g, boar ? 'M-5 1L-4 -3L1 -4L5 0L5 2H-5Z' : 'M-5 0Q-4 -6 3 -4Q7 -4 7 1H-5Z', boar ? '#473037' : fur, night, 1.25);
      if (!far) {
        line(brass, 1.7, [-6, -5], [1, -6]);
        line(boar ? '#bf8361' : light, 1, [1, 0], [2, -2]);
      }
      g.restore();
    }
  }
  legs(true);
  herald(
    g,
    'M-33 -4Q-34 -18 -24 -19Q-14 -21 -5 -16L11 -17Q23 -26 33 -17L38 -5L30 5L22 9L10 6Q-4 10 -13 4Q-29 12 -33 -4Z',
    coat,
    night,
    1.8,
  );
  herald(g, 'M-31 -3Q-17 -13 -7 -7L17 -9L28 -1L22 7L9 4Q-4 8 -14 1L-22 6Z', dark);
  herald(g, 'M-31 -10Q-24 -21 -11 -15L-15 -10L-24 -12L-28 -7Z', light);
  legs(false);
  herald(g, 'M-29 -7Q-21 -14 -14 -5L-18 3L-23 10L-28 4L-32 -4Z', coat);
  herald(g, 'M-30 -5L-26 1L-19 -4L-21 2L-25 6Z', dark);
  if (boar) herald(g, 'M-26 -16L-33 -24L-21 -21L-24 -27L-6 -20L19 -23L11 -29L30 -23L19 -12L-10 -13Z', dark, night, 1.4);
  else
    for (const [x, y] of [
      [-26, -9],
      [-21, -5],
      [-27, -1],
      [-20, -12],
      [18, -2],
      [24, -9],
    ])
      oval(x, y, 1.8, 2.6, dark, 0.55);
  // Embroidered saddle cloth, cantle and breast strap.
  herald(g, 'M-17 -17L9 -20L16 -14L12 2L4 10L-12 5Z', boar ? '#214150' : lynx ? '#452352' : '#195f68', night, 1.7);
  line(brass, 1.5, [-15, -14], [-10, 3], [4, 8], [10, 1], [12, -14]);
  herald(g, 'M-15 -20Q-2 -17 11 -22L14 -17Q1 -12 -14 -15Z', '#6c3731', night);
  line('#301f2f', 6, [17, -19], [14, -4], [21, 6], [30, 0]);
  line(brass, 1.9, [17, -19], [14, -4], [21, 6], [30, 0]);
  gem(1, 1, 4, brass);
  gem(18, -4, 4.6, teal);
  g.save();
  const headY = -10 + Math.sin(t * 3) * 0.9 + Math.sin(f - 0.52) * 2 * gait;
  if (ride) {
    ride.bitX = 31;
    ride.bitY = headY + 5;
  }
  g.translate(34, headY);
  g.rotate(0.065 * Math.sin(t * 2) - 0.09 * Math.sin(f) * gait);
  if (boar) bristleback(t, gait, coat);
  else silkpaw(lynx, t, coat);
  g.restore();
  return bob;
}
function dial() {
  g.scale(1, 0.63);
  for (const r of [186, 178, 125, 50]) {
    g.strokeStyle = r === 178 ? '#ffdc8eaa' : '#41335d99';
    g.lineWidth = r === 178 ? 2 : 9;
    g.beginPath();
    g.arc(0, 0, r, 0, 6.29);
    g.stroke();
  }
  for (let i = 0; i < 32; i++) {
    g.rotate(Math.PI / 16);
    line(brass, 2, [132, 0], [i % 4 ? 142 : 170, 0]);
    if (i % 4 === 0) gem(152, 0, 8, teal);
  }
}
function lantern() {
  oval(0, 0, 25, 8, '#131a2f6e');
  shape(night, [-16, 0], [-9, -12], [-5, -48], [6, -48], [9, -12], [16, 0]);
  line(brass, 3, [-9, -12], [9, -12]);
  for (const d of [-1, 1]) line(brass, 3, [0, -36], [d * 14, -52], [d * 14, -69]);
}
// The lantern road leads east through the Reach, from Tavi (quests/cast/wanderers.js) to the dial where Orris waits
// (quests/book/expeditions.js). Each lantern stands on the nearest open ground.
let road;
const lanterns = () =>
  (road ??= [-2560, -2080, -1400, -520, 320, 1160, 1980, 2880].map((x, i) =>
    freeSpot(reach.x + x, reach.y - 60 + 136 * Math.sin(i * 2.3), 24),
  ));
export function observatory(t) {
  const x = reach.x + 2620,
    y = reach.y + 220;
  if (inView(x, y, 200)) {
    g.save();
    g.translate(x, y);
    still('star dial', 390, 250, 125, dial);
    g.scale(1, 0.63);
    g.rotate(t * 0.16);
    for (let i = 0; i < 8; i++) {
      g.rotate(Math.PI / 4);
      shape('#a7fdf68a', [0, 17], [104, 0], [0, -17]);
    }
    g.restore();
  }
  if (!inView(reach.x, reach.y, 3000, 300)) return;
  for (const post of lanterns()) {
    if (!inView(post.x, post.y, 90)) continue;
    const bob = -58 + Math.sin(t * 2 + post.x) * 4;
    g.save();
    g.translate(post.x, post.y);
    still('road lantern', 56, 92, 78, lantern);
    light(g, 0, bob, 27, teal + 'aa');
    gem(0, bob, 9, teal);
    g.restore();
  }
}
