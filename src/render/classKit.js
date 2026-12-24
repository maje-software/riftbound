// Small, layered weapon and cloth illustrations for the player rigs, in grip-local coordinates.
import { along } from './gradients.js';
import { outline } from './outlines.js';

const ink = '#130e25';
function shape(g, d, colour, rim = ink, width = 1.3) {
  const path = outline(d);
  g.fillStyle = colour;
  g.fill(path);
  if (rim) {
    g.strokeStyle = rim;
    g.lineWidth = width;
    g.stroke(path);
  }
}
function shine(g, x, y, size, angle) {
  if (size < 0.5) return;
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(size, size);
  shape(g, 'M-1 0Q0 0 0 -1.4Q0 0 1 0Q0 0 0 1.4Q0 0 -1 0', '#fffcec', null);
  g.restore();
}
// Some old saves and the creation preview have no main-hand item. They get the same plain tools as a new character.
export const weaponFinish = (v) =>
  v.kit?.weapon || { rank: 0, variant: 0, shade: ink, base: v.steel, light: v.glint, rim: '#a88b6f', gem: v.c };

// The forward and reverse grips share a profile and sit against opposite palms.
export function fang(g, b, v, magic, w = weaponFinish(v)) {
  const { p, ramp, jewel, oval } = b;
  const { rank, variant, rim, shade, base, light } = w;
  const gem = v.a.bloodWeapon ? '#ff3652' : w.gem || magic;
  p('#482837', [-9, -2, 6, -3, 9, 1, -9, 2]);
  if (!rank) {
    if (w.label === 'Paring Knife' || w.label === 'Work Knife') {
      const paring = w.label === 'Paring Knife';
      shape(
        g,
        paring ? 'M6 -3L31 -8Q26 3 6 4Z' : 'M6 -3L28 -10L35 -7L26 0L7 5Z',
        ramp(8, -4, 3, 9, '#fefaff', '#838da4', '#f9d594'),
      );
      p(paring ? '#be6448' : '#83623c', [-10, -3, 7, -3, 7, 3, -10, 3], ink, 1);
      oval(-6, 0, 1, 1, '#ffeeb1');
      return;
    }
    // A riveted handle and a keen but chipped kitchen edge.
    p('#9a7550', [-10, -3, 6, -3, 7, 3, -10, 3], ink, 1);
    for (const x of [-7, 3]) oval(x, 0, 1, 1, '#f2e4bd');
    shape(g, 'M5 -4L35 -15Q29 -4 20 0L18 -1L17 2L8 6Z', ramp(11, -10, 4, 12, '#ecdfc4', '#8d8a91', '#c7c2c0'));
    shape(g, 'M8 2L16 -1L17 1L9 5ZM20 -2Q29 -6 34 -14Q29 -4 20 -1Z', '#fff9e6', null);
  } else {
    const edge = ramp(10, -10, 3, 13, '#ffffff', light, base, shade);
    const guard = ramp(5, -8, 3, 16, '#fffbd9', rim, shade, rim);
    const profile = [
      'M4 -4Q22 -2 35 -16Q31 0 16 4L19 1L7 6Z',
      'M4 -3L17 -6L15 -9Q29 -8 35 -16Q30 -2 20 1L12 5L7 6Z',
      'M4 -4Q15 -3 24 -11L22 -7L35 -16Q30 -2 19 2L20 -1L7 6Z',
    ];
    shape(g, profile[variant], edge);
    shape(g, 'M8 1Q24 -2 34 -14Q28 -2 19 1L21 -2L9 5Z', '#f1f4ff', null);
    p(shade, [8, -2, 23, -5, 15, -1, 17, -3, 8, 1], null);
    if (rank >= 3) {
      p(gem, [7, -2, 20, -4, 18, -3, 28, -7, 15, -1, 16, -3, 8, 1], null);
      jewel(-7, 0, 2.7, gem);
    }
    if (rank >= 4) {
      shape(g, 'M2 -4L7 -11L9 -6L18 -12L13 -4L6 0Z', guard, ink, 1);
      if (rank === 5) p(gem, [15, 5, 24, 1, 31, -4, 27, 2, 20, 6], ink, 0.9);
    }
    p(guard, [1, -8, 10, -4, 8, 0, 12, 4, 5, 8, 4, 2, 2, -2], ink, 0.84);
    if (rank >= 2) jewel(6, -1, 3.1, gem);
  }
  shine(g, 28, -7, (rank ? 1.8 : 0) + v.rig.flash * 4, -0.6);
}

export function focusStaff(g, b, v, magic, w = weaponFinish(v), necro = v.necro) {
  const { ramp, oval, p, jewel } = b;
  const { rig, t } = v;
  const { base, shade, light, rim, gem, rank, variant } = w;
  const metal = ramp(0, -15, 4, 25, '#fffada', rim, base, shade, rim);
  const haft = rank ? ramp(15, -5, 2, 9, light, base, shade) : ramp(15, -5, 2, 9, '#f1b66c', '#70403b', ink);
  p(haft, [-14, 6, 32, -9, 33, -4, -13, 11]);
  p(rank ? rim : '#b38d64', [-15, 5, -10, 4, -8, 10, -13, 13], ink, 1);
  p(rank ? rim : '#b38d64', [-5, 3, 34, -8, 34, -7, -5, 5], null);
  for (const i of [0, 1, 2]) {
    p(rank ? rim : '#b89877', [18 + 3 * i, -5 - i, 20 + 3 * i, -6 - i, 22 + 3 * i, 1 - i, 20 + 3 * i, 2 - i], ink, 0.55);
  }
  if (rank >= 2) jewel(-12, 8, 3.4, gem || magic);
  g.translate(39, -8);
  if (!rank) {
    if (necro) {
      shape(
        g,
        'M-12 -3Q-15 -13 2 -13L-6 -9L-6 -6L8 -11L3 -5L-3 0L2 4L10 0Q4 10 -7 6L-14 1Z',
        ramp(-10, -10, 5, 15, '#b9835f', '#754432', '#382030'),
      );
      shape(g, 'M-11 0Q-11 -7 -3 -10L-8 -4L-8 1L0 6Z', '#da9c6d', null);
      oval(0, -1, 4.3, 4.6, ink);
      oval(0.4, -1, 2.7, 3, '#8fe5a2');
    } else {
      shape(g, 'M-12 -5L1 -9L8 -5L8 2L1 5L-11 4Z', ramp(-4, -9, 2, 14, '#ffffe2', '#cdc5ae', '#777080'));
      p('#514450', [-11, -6, -7, -7, -5, 5, -9, 5], ink, 0.8);
      p('#fffbde', [-7, -5, 1, -8, 7, -5, -2, -4], null);
      jewel(1, -2, 3.8, '#58cbe1');
    }
    shine(g, 1, -3, 1.2 + 3 * rig.focus, t);
    return;
  }
  if (necro) {
    for (const s of [1, -1]) {
      g.save();
      g.scale(1, s);
      shape(g, 'M-10 0Q-17 -6 -10 -15L-9 -11L6 -17Q-5 -7 -4 1Z', metal);
      if (rank >= 3) p(gem, [-10, -7, -7, -10, 0, -13, -7, -7], null);
      g.restore();
    }
    g.rotate(0.29 - rig.angle);
    if (rank >= 4) {
      for (const s of [-1, 1]) {
        g.save();
        g.scale(s, 1);
        shape(g, 'M3 -7Q16 -7 11 -19Q21 -6 7 1Z', metal);
        p(rim, [9, -5, 13, -9, 13, -13, 14, -9], null);
        g.restore();
      }
    }
    shape(g, 'M-8 -3Q-7 -11 1 -10Q10 -9 9 -1L8 4L5 5L4 9L-4 9L-5 5L-9 3Z', ramp(1, -7, -5, 19, '#fffbbd', '#e8e1bd', '#7c5985'));
    p('#9b796a', [-3, -9, -1, -6, -3, -5, -1, -2, -1, -5, 0, -6], null);
    for (const s of [1, -1]) {
      g.save();
      g.scale(s, 1);
      p(ink, [1, 0, 7, -4, 6, 2, 2, 3], null);
      oval(4, 0, 1.4, 1.55, '#65ff92');
      p(ink, [0.4, 9, 1.8, 5, 2, 9], null);
      const wisp = 11 + (1 + s) * 2 + 2 * Math.sin(t * 5 + s) + rig.focus * 6;
      p(rank === 5 ? gem : '#5effa8', [3, -11, 6, -wisp - 6, 8, -wisp, 6, -10], null);
      g.restore();
    }
    p(ink, [0, 2, 1.6, 5, -1.6, 5], null);
    if (rank >= 2) jewel(0, -7, 2 + variant * 0.39, gem);
    if (rank === 5) p(rim, [-6, -8, -9, -14, -3, -12, 0, -18, 4, -12, 8, -14, 6, -9, 0, -11], ink, 1);
  } else {
    shape(g, 'M-14 -4Q-7 -21 9 -14Q-7 -13 -8 -2Q-5 10 10 9Q-6 18 -14 1Z', metal);
    p('#fffbd4', [-13, -4, -6, -12, 6, -14, -6, -10], null);
    p(ink, [-10, -1, 0, -8, 9, -2, 2, 7], null);
    if (rank >= 4) {
      shape(g, 'M6 -11Q22 -4 9 11Q16 -4 6 -11Z', metal, ink, 1);
      if (rank === 5) jewel(16, -1, 3.3, gem);
    }
    g.rotate(t * 0.9);
    jewel(0, -1, 6.3 + 0.52 * Math.sin(t * 5), rank >= 2 ? gem : '#3cdafa');
    const count = 2 + variant;
    for (let j = 0; j < count; j++) {
      g.rotate((Math.PI * 2) / count);
      jewel(0, 12 + 3 * rig.focus, rank >= 3 ? 2.9 : 2, j % 2 ? gem : '#aedcff');
    }
    shine(g, 2, -4, 3 + 4 * rig.focus, t);
  }
}
// A tapered pair of ribbons with a delayed travelling wave. Stitching follows
// the same cubic, avoiding detached highlights at the extremes of the stride.
const ribbons = {}; // the class's light colour -> its shades along the ribbon
export function streamers(g, v) {
  const { rig, t, ranger, run, light } = v;
  const dyes = (ribbons[light] ??= [light, ranger ? '#314728' : '#301450', light]);
  const wave = t * 4.8;
  for (const i of [1, 0]) {
    const wind = run + 0.62 * rig.focus,
      length = 24 + i * 8 + wind * 13,
      y = 5 + i * 8 + Math.sin(wave + i) * 5 - wind * 11,
      bend = -10 + Math.sin(wave + 2.8 + i) * 5,
      fold = 11 + Math.sin(wave + 1 + i) * 5,
      tip = ranger ? 6 : 9;
    g.save();
    g.translate(-10 + rig.x, -19 + rig.y);
    g.rotate(-Math.min(0.48, 0.19 * wind) + rig.lean * 0.35);
    g.beginPath();
    g.moveTo(4, -4);
    g.bezierCurveTo(-11, bend, -length + 12, fold, -length, y);
    g.lineTo(-length + 6, y + tip * 0.5);
    g.lineTo(-length + 1, y + tip);
    g.bezierCurveTo(-length + 15, fold + tip, -11, bend + tip, 2, 4);
    g.closePath();
    along(g, -length, y, 0, 0, dyes);
    g.strokeStyle = ink;
    g.lineWidth = 1.3;
    g.stroke();
    g.beginPath();
    g.moveTo(4, -2);
    g.bezierCurveTo(-11, bend + 2, -length + 12, fold + 2, -length + 4, y + 2);
    g.strokeStyle = i ? '#08051c80' : v.trim;
    g.lineWidth = 1.2;
    g.stroke();
    g.restore();
  }
}
export function bladeTrail(g, v, magic) {
  const { rig, stalker, a } = v;
  if (rig.flash < 0.04) return;
  const direction = stalker ? 1 : rig.chop ? rig.dir : a.swingSide || 1;
  const radius = stalker ? 51 : 53;
  g.save();
  g.scale(1, direction);
  g.rotate(-0.24 * direction);
  g.globalAlpha *= rig.flash;
  for (let pass = 0; pass < 3; pass++) {
    const r = radius + (pass === 0 ? 2 : pass === 1 ? 0 : -10),
      length = (pass === 0 ? 1.88 : pass === 1 ? 1.32 : 0.91) * rig.flash,
      w = pass === 0 ? 15 : pass === 1 ? 4 : 2;
    g.beginPath();
    g.arc(0, 0, r, -length, 0);
    g.lineTo(r - w, 0);
    for (let j = 1; j <= 12; j++) {
      const f = j / 12;
      g.lineTo((r - w * (1 - f)) * Math.cos(f * length), -(r - w * (1 - f)) * Math.sin(f * length));
    }
    g.fillStyle = pass === 0 ? magic : '#fff8e2';
    g.fill();
  }
  shine(g, radius, -1, 8 * rig.flash, 0.2);
  g.restore();
}
// A jointed, three-feather fan, with the outer blades settling after the inner pair.
export function bloodMantle(g, b, v) {
  const { p, ramp, jewel } = b,
    { rig, t } = v;
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.translate(12 + rig.x * side, -10 + rig.y);
    for (let i = 2; i >= 0; i--) {
      g.save();
      const f = i * 0.82;
      g.rotate(-0.58 + i * 0.82 + 0.09 * Math.sin(t * 2.7 - f) - rig.lean * 0.25 * side - 0.24 * rig.focus * Math.cos(f));
      g.translate(1, 2 * i);
      g.scale(1 - i * 0.115, 1 - i * 0.08);
      shape(
        g,
        'M-8 -1 Q6 3 17 -2L14 -5 Q27 -6 38 -16Q31 -2 25 3L27 4Q17 12 -2 9Z',
        ramp(8, -6, 2, 17, '#ed1946', '#70072f', '#31122e'),
      );
      p('#f64861', [5, 4, 23, -2, 35, -13, 24, 0], null);
      p('#ffb689', [4, 8, 22, 3, 28, -2, 23, 4, 9, 9], null);
      g.restore();
    }
    jewel(9, 0, 4.7, '#ff244f');
    g.restore();
  }
}
// The weapon shaft sits between the thumb and fingers, even at full draw.
export function fingers(g, b, v, colour, grip = v.bow?.grip ?? 15) {
  const { p, ramp } = b;
  g.save();
  g.translate(grip, 0);
  g.scale(v.fem ? 0.87 : 1, v.fem ? 0.87 : 1);
  const glove = v.kit?.hands;
  const hide = ramp(-1, -4, 2, 7, glove?.light || '#e7c18c', glove?.base || colour, glove?.shade || ink);
  p(hide, [-4, -3, -1, -4, 2, -3, 3, 2, 0, 4, -4, 3], ink, 0.9);
  p('#160d316e', [-3, 1, 2, 0, 2, 1, -3, 2], null);
  p(hide, [1, -3, 3, -4, 4, -2, 3, 1, 1, 0], ink, 0.72);
  if (glove?.rank >= 2) p(glove.rim, [-4, -2, -3, -3, -2, 3, -3, 3], null);
  if (v.kit.ring2 && grip === (v.bow?.grip ?? 15)) b.jewel(-2, 0, 1.7, v.kit.ring2.gem);
  else if (glove?.rank >= 4) b.oval(-2, 0, 1, 1, glove.gem);
  p('#ffe8c997', [-3, -2, -1, -3, 1, -2, 0, -1], null);
  g.restore();
}
