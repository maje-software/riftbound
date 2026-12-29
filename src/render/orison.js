// ORISON keeps one face and reactor as its legs, batteries and halo unfold between modes.
import { coreLight } from './orisonLight.js';
import { muzzle } from './orisonWeapons.js';
import { motion, chamber, reactorVent, shiftFrame, swordWake } from './orisonMotion.js';
import { crown, current, sentry, singularity, dragon } from './orisonStorm.js';
import { ctx as g } from './canvas.js';
import { light, linear } from './gradients.js';
import { hash2 } from '../core/math.js';
import {
  ink,
  metal,
  edge,
  white,
  gilt,
  gold,
  ice,
  pink,
  violet,
  tau,
  at,
  pair,
  piece,
  p,
  fill,
  line,
  ray,
  dot,
  diamond,
  star,
  flare,
  joint,
  exhaust,
  arc,
  dial,
} from './helixForge.js';

const { sin, cos, PI } = Math;
const crimson = '#ff254e',
  porcelain = '#e0e9f4';
const paint = () => linear(0, -46, 0, 52, '#fffbee', '#b8c6e3', '#7485af', '#3e4567');
const blood = () => linear(0, -36, 0, 33, '#ff8670', '#d8274e', '#6f183b', '#331537');

function visor(c) {
  p(metal, 'M-30 -6L-16 -27 0 -32 16 -27 30 -6 24 21 0 36 -24 21Z', ink, 4);
  pair(() => {
    p(paint(), 'M6 -27L22 -20 51 -53 41 -15 21 3 22 13 6 30 13 5 0 -5Z');
    fill(white, 'M11 -16L19 -14 46 -45 31 -18 17 -9Z');
    fill('#616385', 'M39 -16L21 1 21 11 11 21 16 0Z');
    p(gilt, 'M1 -21L32 -39 17 -19 2 -6Z', ink, 1.6);
    line(gold, 2, 'M5 -19L26 -34');
    p(ink, 'M0 -6L27 -14 18 6 1 12Z');
    line(c, 4.5, 'M5 4L21 -6');
    line(white, 1.5, 'M7 3L17 -3');
    line(edge, 2, 'M4 17L11 10');
  });
  diamond(0, -15, 8, 28, ink);
  diamond(0, -17, 4, 17, c);
  diamond(0, 19, 4, 10, porcelain);
}
function breast(c) {
  p(metal, 'M0 -49L63 -27 64 11 43 42 23 60 -23 60 -43 42 -64 11 -63 -27Z', ink, 5);
  pair(() => {
    p(blood(), 'M0 -20L30 -27 77 -42 68 -6 43 36 0 40Z', ink, 3);
    fill('#ff7c63', 'M18 -21L72 -38 53 -21 32 -16Z');
    p(paint(), 'M24 -7L77 -32 65 -1 28 21 11 23Z');
    fill(white, 'M30 -6L73 -28 60 -16 40 -6Z');
    p(metal, 'M15 10L58 -3 44 37 25 57 16 31Z');
    p(gilt, 'M18 32L53 6 36 38 16 52Z');
    fill(gold, 'M21 32L47 13 34 29Z');
    line(edge, 2, 'M12 43L20 57M7 50L12 60');
    line(c, 3, 'M31 17L47 9');
  });
  dot(0, 14, 32, 32, ink, gilt, 3);
  arc(0, 14, 31, 3.3, 5.4, gold, 2);
  dot(0, 14, 24, 24, '#341731', c, 1.5);
}

function plumage(c) {
  p(metal, 'M-6 11L-4 -11 81 -30 183 -36 149 -14 116 -5 75 9 32 13Z', ink, 3);
  p(paint(), 'M-4 -8L77 -29 181 -35 140 -16 106 -16 70 -5 24 6Z', ink, 2);
  fill(white, 'M7 -9L79 -27 170 -34 112 -23 78 -22Z');
  p(gilt, 'M26 7L76 -19 115 -18 88 -8 61 2Z', ink, 1.7);
  fill(gold, 'M46 0L77 -17 105 -16Z');
  fill(c, 'M70 5L113 -9 149 -12 122 -3 98 -2Z');
  fill(white, 'M121 -7L145 -11 131 -6Z');
  line(edge, 2, 'M13 10L52 7M78 -27L74 -20');
  diamond(37, -10, 14, 5, c, ink, 1.5);
}
function seraph({ t, k, e }, amount, trinity, c) {
  if (amount < 0.01) return;
  g.save();
  g.globalAlpha *= amount;
  light(g, 0, -62, 183, c + '55');
  pair((s) => {
    for (let i = 4; i >= 0; i--) {
      const f = motion(e, 2, i * 0.041 + (s === (e.pinion?.side || 1) ? 0 : 0.07));
      const spread = (i - 2) * 0.1;
      const beat = e.motorAt == null ? 0.058 : 0.15;
      const fold = [-0.39, -0.72, -0.4, -0.67, -0.62, -0.54][f.pattern];
      const a =
        -0.79 +
        i * 0.365 +
        beat * sin(3.6 * t + i * 0.77) +
        (fold - spread) * f.wind +
        (0.58 + spread) * f.drive +
        0.12 * k -
        0.54 * (1 - amount);
      const scale = (1.46 - 0.085 * i + 0.33 * trinity + 0.17 * f.wind + 0.19 * f.recoil) * amount;
      at(42 + 25 * trinity + f.drive * 34, -22 + 15 * i - 12 * sin(i) - f.wind * 24, a, scale, 1.16, () => {
        if (i === 2) muzzle(2, s, 174, -34);
        const tone = i % 2 && trinity > 0.1 ? ice : c;
        light(g, 117, -15, 83, tone + '75', 0.27);
        piece('quill' + tone, () => plumage(tone));
        if (i % 2 === 0) current(t, 52, -4, 179, -34, tone, s * 11 + i, 0.75 + k * 0.35);
        if (f.power > 0.08) {
          ray(52, -12, 178, -35, white + 'bb', f.power * 3.2);
          flare(177, -35, 5 + f.power * 9, ice);
          if (f.pulse > 0) at(178, -35, PI / 2, f.pulse, f.pulse, () => exhaust(0, 0, 1.84, ice, t, 1));
        }
        if (i % 2 === 0) star(177, -34, 5 + 4 * sin(5 * t + i + s), white, t);
      });
    }
  });
  g.restore();
}
function leg({ t, k, step, lift, e }, siege, fly, split, c, s) {
  const stance = motion(e, 1);
  const blade = motion(e, 0);
  const x =
    23 * stance.power + s * blade.recoil * 16 + 63 + 19 * (e.seated || 0) + siege * 31 + split * 40 + step * s * (1 - fly) * 7;
  const y =
    126 -
    19 * stance.recoil -
    26 * blade.wind * Math.max(s * blade.side, 0) -
    11 * (e.seated || 0) -
    siege * 35 +
    fly * 14 -
    11 * Math.max(lift * s, 0) * (1 - fly) +
    3 * sin(3 * t);
  ray(18, 29, x, y, ink, 34);
  ray(18, 29, x, y, metal, 25);
  at(x, y, -0.18 + fly * 0.44 - siege * 0.16, 1.36 + siege * 0.35, 1.14 - 0.33 * siege, () => {
    if (fly > 0.05) at(1, 41, PI, fly, fly, () => exhaust(0, 0, 0.73, c, t + s, k));
    piece('orison-boot' + c, () => {
      p(metal, 'M-24 -25L14 -26 26 -6 16 18 34 43 -12 48 -21 29Z', ink, 3);
      p(paint(), 'M-24 -6L-16 -28 20 -36 18 0 6 31 -10 20Z');
      fill('#707c9e', 'M17 -31L14 0 5 25 -1 11Z');
      p('#90304c', 'M-17 27L10 15 33 34 29 42 -11 42Z');
      line(gold, 2, 'M-11 33L11 22 23 32');
      diamond(-2, -8, 10, 22, metal, ink);
      diamond(-2, -8, 5, 13, c);
      line(white, 2, 'M-19 -11L-13 -23 7 -29');
    });
  });
}
function crest(c) {
  pair(() => {
    p(metal, 'M13 -9L12 -34 29 -46 58 -49 85 -89 81 -58 63 -23 39 -10 18 16Z', ink, 4);
    p(gilt, 'M22 -26L56 -38 82 -81 68 -41 49 -22 27 -15Z');
    fill(gold, 'M33 -25L56 -36 80 -75 60 -32Z');
    line(c, 3, 'M37 0L66 -17 78 -32');
    p('#201c36', 'M13 -1L30 -17 31 0 8 33 5 20Z');
    line(c, 2.5, 'M9 22L23 1');
  });
  diamond(0, -35, 12, 46, ink, gilt);
  diamond(0, -48, 5, 28, c);
  star(0, -48, 8, white);
}
function armor(c) {
  p(metal, 'M-20 -81L3 -72 18 -27 18 56 33 109 1 88 -22 53 -28 2Z', ink, 4);
  p(blood(), 'M-16 -45L-3 -55 15 -6 13 44 30 103 0 77 -19 30Z');
  p(paint(), 'M-22 -41L4 -29 12 27 -3 12 -11 -22 -27 -11Z');
  line(gold, 3, 'M-10 4L-4 32 12 58 11 35');
  fill(c, 'M0 31L1 12 10 29 9 45Z');
  line('#ffb492', 2, 'M10 59L24 90 4 73');
  joint(-5, -14, 10, c);
}
function limb(pose, fly, siege, c, s) {
  const { t, k } = pose;
  const x = 66 + 34 * siege,
    y = 92 - 28 * siege;
  at(x, y, 0.12 + 0.055 * sin(t * 3 - s), 1, 1, () => piece('skirt' + c, () => armor(c)));
  for (let j = 0; j < 3; j++) {
    const a = 34 + j * 13,
      b = 54 + 12 * j;
    ray(7, b, a, b + 14, ink, 9);
    ray(7, b, a, b + 14, j === 1 ? gilt : edge, 4);
  }
  at(37, 95 - siege * 13, 0.08 + 0.085 * sin(t * 2 + s) + k * 0.24, 1, 1, () => {
    p(metal, 'M-34 -39L-5 -17 25 -39 17 25 0 66 -14 34Z', ink, 4);
    p(gilt, 'M-20 -20L0 -10 18 -17 2 25Z');
    fill(gold, 'M-8 -10L0 -5 13 -12 2 18Z');
    diamond(1, 32, 4, 18, c);
    if (fly > 0.3) at(0, 54, PI, fly, fly, () => exhaust(0, 0, 0.6, c, t, 0));
  });
}
function rail(c) {
  p(metal, 'M-23 27L-44 -17 -41 -120 -18 -142 19 -142 41 -120 44 -17 21 27Z', ink, 5);
  p('#484364', 'M-38 -21L-36 -104 36 -103 38 -21 0 17Z');
  pair(() => {
    p(paint(), 'M12 -107L33 -119 47 -81 38 -65 44 -31 30 -13 26 -72 10 -80Z');
    fill(white, 'M22 -108L32 -113 40 -84 33 -93Z');
    p(gilt, 'M16 -75L31 -66 34 -21 19 -41Z');
    line(c, 3, 'M23 -67L27 -42M7 -36L8 -18');
    line(ink, 3, 'M35 -49L43 -54M33 -40L41 -44');
  });
  p(gilt, 'M-43 -111L-40 -134 -31 -145 32 -145 41 -130 43 -111 30 -95 -30 -95Z', ink, 4);
  dot(0, -134, 41, 18, metal, ink, 4);
  dot(0, -134, 31, 13, darkSteel, c, 4);
  dot(0, -134, 22, 9, c);
  dot(0, -134, 16, 4, white);
  line(gold, 3, 'M-39 -118L-22 -105 22 -105 39 -118');
  diamond(0, -63, 10, 26, c, ink, 3);
  diamond(0, -63, 4, 19, white);
}
const darkSteel = '#130d2a';
function battery({ t, k, e }, amount, split, c, s) {
  if (amount < 0.01) return;
  const heat = amount * amount;
  const f = motion(e, 1, e.battery?.side === s ? 0 : 0.128);
  const open = [0.38, 0.62, 0.92, 1.24, 0.77, 0.37][f.pattern];
  const x = 142 + 34 * split + 43 * f.wind - 22 * f.drive,
    y = -61 + 18 * k + sin(t * 3 + s) * 6 - 37 * f.wind + 33 * f.recoil;
  ray(38, -23, x, y, ink, 28 * amount);
  ray(38, -23, x, y, gilt, 13 * amount);
  at(
    x,
    y,
    0.32 + 0.055 * sin(t * 2 + s) + open * f.wind + 0.35 * f.drive,
    amount,
    amount * (1 + 0.27 * f.wind - 0.18 * f.drive),
    () => {
      muzzle(1, s, 0, -134);
      chamber(f, t, c);
      piece('crucible-rail' + c, () => rail(c));
      for (let j = 0; j < 4; j++) {
        const u = (t * 1.9 + j * 0.25) % 1;
        dot(0, -141 - 62 * u, 26 - u * 12, 8 - u * 4, null, gold + '77', 3 * (1 - u));
      }
      light(g, 0, -135, 73 + 42 * k, c + 'c7');
      star(0, -134, 19 + 21 * k, white, t);
      if (k > 0.07) at(0, -134, 0, 2 * k, 2.2 * k, () => exhaust(0, 0, 1, c, t, k));
      if (heat > 0.4) current(t, -33, -109, 29, -136, c, 12 + s, 0.79);
    },
  );
}
function vambrace(c) {
  p(metal, 'M-21 52L-42 20 -36 -24 -48 -51 -17 -48 2 -79 36 -58 44 -18 35 9 17 47Z', ink, 4);
  p(paint(), 'M-32 12L-37 -40 -12 -27 6 -65 32 -53 36 -24 2 7 -4 24Z');
  fill(white, 'M-32 -34L-11 -22 9 -60 27 -52 11 -49 -5 -8Z');
  fill(edge, 'M5 -8L31 -38 30 -23 4 1Z');
  p(blood(), 'M-35 8L-5 20 29 -7 26 21 0 45Z');
  line(gold, 3, 'M-30 13L-4 28 23 5');
  diamond(0, -11, 13, 23, ink, gilt);
  diamond(0, -11, 6, 15, c);
  pair(() => line(edge, 3, 'M11 28L18 34 13 45'));
}
function saber(c) {
  p(metal, 'M-9 -92L9 -92 8 -13 33 54 16 101 4 188 -16 125 -29 53 -9 -5Z', ink, 4);
  p(gilt, 'M-43 -12L-6 12 48 -13 34 17 2 38 -32 21Z');
  fill(gold, 'M-34 -3L-5 18 42 -7 31 5 0 28Z');
  p(c, 'M-16 41L4 30 26 46 6 116 4 184 -9 127Z', ink, 2);
  fill(white, 'M-8 54L0 34 6 58 3 178 -6 116Z');
  line(c, 4, 'M-28 35L-25 82 -12 135M21 112L33 58 31 33');
  diamond(0, -76, 14, 25, gilt, ink);
  diamond(0, -76, 7, 18, c);
}
function fists({ k, t, e }, power, split, fly, c, s) {
  // Separate wrist drives let a second slash land while the first blade recovers.
  const f = motion(e, 0, s === e.saber?.side ? 0 : [0.12, 0.31, 0.09, 0, 0.17, 0.28][e.saber?.pattern] || 0);
  const salvo = motion(e, 1);
  const feather = motion(e, 2);
  const cross = [0.6, 0.95, 0.4, 0.31, 0.91, 0.82][f.pattern];
  const pull = f.wind,
    thrust = f.drive;
  const x = 115 + 36 * power + 44 * split + 13 * fly + 41 * pull - 75 * cross * thrust + 41 * feather.wind - 27 * salvo.wind;
  const y = 41 + sin(2.6 * t + s) * 9 - 20 * fly - 18 * k - 108 * pull + 24 * thrust - 90 * feather.wind + 35 * salvo.drive;
  const elbow = x - 21 + 54 * thrust;
  const ey = -16 - 55 * pull + 22 * thrust - 37 * feather.wind;
  ray(42, -30, elbow, ey, ink, 42);
  ray(42, -30, elbow, ey, edge, 31);
  joint(elbow, ey, 20, c);
  ray(elbow, ey, x, y, ink, 32);
  ray(elbow, ey, x, y, metal, 21);
  at(x, y, -0.22 + 0.08 * sin(t * 2 + s) - 0.55 * pull + 0.38 * thrust - 0.5 * feather.wind, 1, 1, () => {
    if (power > 0.04 && (!e.seated || e.unfold))
      at(
        4,
        29,
        -0.55 + 0.115 * sin(t * 2 + s) - 1.69 * pull + (0.76 + cross) * thrust - (e.motorAt == null ? 1.41 * k : 0),
        1,
        power,
        () => {
          muzzle(0, s, 4, 178);
          swordWake(f, 186, c, t);
          piece('starblade' + c, () => saber(c));
          const flareTone = fly > 0.45 ? ice : c;
          current(t, 13, 35, 3, 180, flareTone, 8 + s, 0.92 + k * 0.5);
          star(3, 180, 8 + 7 * k, white, t);
          light(g, 5, 104, 100, flareTone + '66');
        },
      );
    piece('storm-claw' + c, () => vambrace(c));
    if (k > 0.02) flare(0, -10, 12, c, k);
  });
  at(
    84 + split * 24 + 16 * pull,
    -48 + sin(t * 3 + s) * 3 - 20 * pull,
    -0.13 * k - 0.41 * pull + 0.18 * thrust,
    1.15,
    1.14,
    () => {
      piece('sabre-guard' + c, () => {
        p(metal, 'M-37 -10L-22 -47 34 -54 78 -78 65 -34 89 -12 37 21 12 12 -33 16Z', ink, 4);
        p(blood(), 'M-31 -18L-17 -43 28 -48 74 -70 54 -28 30 -11 13 -23 -24 5Z');
        p(paint(), 'M-20 -23L-8 -39 31 -39 64 -59 36 -22 6 -27 -23 3Z');
        fill(white, 'M-9 -34L27 -34 53 -48 36 -34 7 -32 -12 -22Z');
        p(gilt, 'M28 -4L58 -24 78 -13 40 8Z');
        line(gold, 3, 'M34 -4L58 -19 68 -15');
        joint(14, -8, 16, c);
      });
      light(g, 14, -8, 35, c + 'c8');
    },
  );
}
function glitch(t, power) {
  g.save();
  g.globalAlpha *= power;
  const frame = Math.floor(t * 17);
  for (let i = 0; i < 24; i++) {
    const x = (hash2(i, frame) - 0.5) * 340,
      y = (hash2(frame, i) - 0.5) * 216;
    ray(x, y, x + 6 + hash2(i, 2) * 53, y, [ice, pink, white][i % 3], 1 + 3 * hash2(i, 3));
    if (i % 5 === 0) star(x, y, 8, white, t);
  }
  g.restore();
}
export function orison(pose) {
  const { e, t, look } = pose;
  const blade = motion(e, 0),
    gun = motion(e, 1),
    wing = motion(e, 2),
    core = motion(e, 3);
  const k = Math.max(pose.k, blade.power, gun.power, wing.power, core.power, (e.charge || 0) * 0.57);
  const live = e.motorAt != null;
  pose = { ...pose, k };
  const phase = e.phase || 0,
    morph = e.morph > 0 ? Math.min(1, e.morph / (e.morphDuration || 3)) : 0;
  const split = sin(PI * morph);
  const next = 0.5 + 0.5 * cos(PI * morph);
  const mode = (values) => values[Math.max(phase - 1, 0)] * (1 - next) + values[phase] * next;
  const assault = mode([1, 0, 0, 1]),
    siege = mode([0, 1, 0, 1]),
    fly = mode([0, 0, 1, 1]),
    trinity = mode([0, 0, 0, 1]);
  const c = [crimson, '#ff9732', violet, pink][phase];
  const tilt = blade.side * (blade.wind * 0.19 - blade.drive * 0.23) - wing.side * wing.wind * 0.08;
  const swivel = blade.side * (blade.drive * 41 - blade.wind * 18);
  const rise = -38 * wing.wind + 37 * wing.recoil + 21 * gun.drive - 9 * gun.wind - 24 * blade.wind + 19 * blade.drive;
  const y =
    -174 + 9 * (e.seated || 0) + 48 * siege * (1 - fly) - 34 * fly + (live ? 10 + fly * 10 : 5) * sin(t * 3) - 16 * split + rise;
  const arms = { ...pose, k: live ? blade.power : k },
    rails = { ...pose, k: live ? gun.power : k },
    quills = { ...pose, k: live ? wing.power : k };
  const glow = live ? Math.max(k, coreLight) : k;
  const boost = e.critical ? 1 : glow;
  // Once the last restraints break the chassis sheds its weight in separate pieces.
  const rupture = e.rupture || 0;
  at(swivel, y, tilt, 1, 1, () => {
    if (live) shiftFrame(t, morph, split, c);
    if (rupture) {
      g.save();
      g.translate(0, -460 * rupture);
      g.rotate(-rupture * 1.42);
    }
    crown(t, siege, fly, trinity, split, boost, c);
    if (rupture) {
      g.restore();
      g.save();
      g.translate(0, 790 * rupture * rupture);
      g.rotate(rupture * 1.3);
    }
    seraph(quills, fly, trinity, c);
    if (rupture) g.restore();
    pair((s) => {
      if (rupture) {
        g.translate((390 + s * 66) * rupture, 530 * rupture ** 2 - (220 + s * 80) * rupture);
        g.rotate(rupture * (1.62 + s * 0.36));
      }
      battery(rails, siege, split, trinity > 0.2 ? gold : c, s);
      leg(pose, siege * (1 - 0.74 * fly), fly, split, c, s);
      limb(pose, fly, siege, c, s);
      if (trinity > 0.05) sentry(t, live ? wing.power : k, trinity, s, e.critical);
      dragon(t, live ? gun.power : k, trinity, s, e.critical);
      fists(arms, assault * (e.unfold ?? 1), split, fly, c, s);
      if (siege > 0.25 || split > 0.1 || k > 0.4) {
        current(t, 29, 7, 101 + split * 21, -56, s < 0 ? ice : c, s * 7, 0.9 + split * 0.5);
      }
    });
    at(0, -5, 0, 1.24 + 0.14 * siege, 1.33, () => piece('thorax' + c, () => breast(c)));
    singularity(t, glow, c, trinity, split, e.critical);
    muzzle(3, -1, 0, 13);
    muzzle(3, 1, 0, 13);
    reactorVent(core, t);
    at(
      look * 10,
      -79 + rupture * 29 + 11 * (e.seated || 0) - 23 * split - 4 * sin(2 * t) + k * 5,
      look * 0.055 - rupture * 0.58,
      1.15,
      1.15,
      () => {
        piece('storm-crest' + c, () => crest(c));
        piece('visor' + c, () => visor(c));
        light(g, 0, 0, 51 + 28 * k, c + '7f', 0.42);
        if (trinity > 0.1 || split > 0.1) {
          pair((s) => {
            const x = 71 + sin(6 * t + s) * 9;
            current(t, 13, 0, x, -18 + sin(t * 7) * 6, ice, s * 26, 0.76);
            flare(14, 0, 5, ice, 1.25);
          });
        }
      },
    );
    if (split > 0.01 || trinity > 0.01) glitch(t, split + 0.22 * trinity);
  });
}
