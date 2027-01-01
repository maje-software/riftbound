// Garment construction, class regalia and articulated layered shoulder pieces.
import { fieldScarf } from './roadKit.js';
import { houses, mantle, insignia } from './insignia.js';
import { breastplate, pendant, charm, plume, pinion } from './goldwork.js';
import { paintRelic } from './relicArt.js';
import { pinions } from './helixRelics.js';
import { outline } from './outlines.js';

const ink = '#140f20',
  brass = '#f7c572',
  sides = [-1, 1];
function draw(g, d, fill, stroke = ink, width = 1.12) {
  const path = outline(d);
  g.fillStyle = fill;
  g.fill(path);
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.stroke(path);
  }
}
const coarse = { rank: 0, base: '#867263', light: '#c0aa8a', shade: '#44333a', rim: '#b99a69', material: 'cloth' };

// The split panels follow the hips. They lag the upper body's rotation on a cut.
function skirts(g, b, v, c) {
  const { rig, hemo, mage, necro, stalker, fem, warrior, ranger } = v;
  const { p, ramp } = b,
    long = mage || necro;
  const length = (long ? 15 : stalker ? 8 : fem ? 11 : 8) - (v.a.mount ? 4 : 0);
  const colour = c.rank ? c.base : v.uniform;
  for (const s of sides) {
    g.save();
    g.translate(rig.hip * 0.27, -1);
    g.scale(s, 1);
    const sway = 0.05 * Math.sin(v.t * 3 + s) + rig.step * 0.16 + rig.trailing * 0.14;
    g.rotate(s * sway - 0.07 * rig.wind);
    g.scale(1 - (s > 0 ? rig.yaw * 0.11 : 0), length / 14);
    const fabric = ramp(0, 1, 18, 8, c.shade, colour, c.light, colour, c.shade);
    if (long) {
      // A flared doublet over the inner lining leaves the footfalls visible.
      draw(
        g,
        hemo
          ? 'M2 0H12Q15 9 23 13L13 12L11 16L6 10Z'
          : mage
            ? 'M0 0H11Q14 10 19 12L8 15L2 12Z'
            : 'M1 0H12L20 13L14 10L13 16L8 12L5 16Z',
        fabric,
      );
      p(v.uniform, [3, 2, 9, 4, 13, 13, 8, 11], null);
      p(c.rank ? c.rim : v.light, [7, 1, 11, 2, 15, 10, 18, 12, 13, 11], null);
      p('#100c235e', [6, 0, 10, 1, 11, 10], null);
    } else if (warrior && c.rank) {
      draw(g, fem ? 'M3 0L12 -2L18 9L10 14L5 9Z' : 'M3 0L13 -2L17 10L8 14L4 9Z', fabric);
      p(c.rim, [6, 6, 10, 9, 16, 6, 17, 9, 10, 12], ink, 0.62);
    } else {
      draw(g, fem ? 'M3 0L10 -2L18 11L10 15L5 11Z' : 'M3 -2H12L15 12L6 13L3 6Z', fabric);
      p(ranger ? v.light : v.dye, [6, 7, 11, 10, 15, 7, 16, 10, 10, 13], null);
    }
    g.restore();
  }
  g.save();
  g.translate(0, 0.2);
  g.transform(1, 0, -rig.step * 0.17 - rig.dx * rig.wind * 0.15, 1, 0, 0);
  const panel = ramp(-5, 0, 9, 4, ink, v.uniform, v.light, v.uniform);
  if (stalker || ranger) {
    const tip = -16 - rig.wind * 5 - 2 * Math.sin(v.t * 3);
    p(panel, [-6, 0, 2, 1, -7, 10, tip, 14, tip + 3, 10, tip - 3, 8, -12, 7]);
    p(v.dye, [-3, 2, -9, 8, tip, 10, -12, 9], null);
  } else {
    g.scale(fem ? 0.84 : 1, long ? 0.98 : 0.79);
    draw(g, warrior && !fem ? 'M-6 0H6L5 11L0 14L-6 11Z' : 'M-5 0H6L4 10L0 15L-5 10Z', panel);
    p(c.rank ? c.rim : v.dye, [-4, 7, 0, 10, 4, 7, 3, 10, 0, 12, -4, 10], null);
  }
  g.restore();
}

function chest(g, b, v, c) {
  const { p, ramp, oval, jewel } = b;
  const { fem, back, warrior, ranger, stalker, mage, hemo } = v;
  const { shade, base, light, rim, rank, material, gem } = c;
  const coat = ramp(-15, -16, 28, 6, shade, base, light, base, shade);
  const body = fem
    ? 'M-7 -21L-15 -16Q-17 -11 -10 -6L-9 -3L-12 3Q0 7 12 3L9 -3L10 -7Q17 -13 14 -17L7 -21Z'
    : 'M-8 -21L-17 -17L-16 -9L-12 -2L-13 3Q0 6 13 3L12 -2L16 -8L17 -17L8 -21Z';
  draw(g, body, coat, ink, 1.5);
  // Shift the centre seam toward the far shoulder when turning.
  g.save();
  g.translate(back ? 0 : v.turn * 1.65 + v.side * 3.9, 0);
  g.scale(1 - v.side * 0.29, 1);
  if (!rank) {
    draw(g, 'M-9 -18L-1 -10L7 -18L4 -9L-1 -6L-7 -11Z', shade, null);
    p('#e5d3a7', [-4, -9, 3, -8, 2, -7, -4, -8], null);
    p('#e5d3a7', [-3, -6, 2, -5, 2, -4, -3, -5], null);
    p('#634636', [5, -9, 11, -7, 9, -3, 4, -5], ink, 0.6);
    p('#efcb95', [5, -8, 9, -7, 8, -6], null);
  } else if (material === 'plate') {
    draw(g, 'M-14 -15Q0 -8 14 -15L12 -8L0 -2L-12 -8Z', ramp(0, -15, 2, 12, light, base, shade));
    for (const s of sides) {
      g.save();
      g.scale(s, 1);
      p('#fcf6dc95', [0.4, -10, 13, -14, 9, -11, 1, -8], null);
      p(shade, [1, -7, 11, -10, 7, -6, 0, -3], null);
      p(rim, [0, -5, 11, -9, 9, -6, 0, -2], ink, 0.56);
      if (rank >= 4) p(light, [3, -10, 12, -15, 10, -12], null);
      g.restore();
    }
  } else if (material === 'leather' || ranger) {
    for (const y of [-13, -8]) {
      g.save();
      g.translate(0, y);
      draw(
        g,
        ranger ? 'M-12 -3L-6 0L0 -3L6 0L12 -3L10 2L6 4L0 2L-6 4L-10 2Z' : 'M-12 -4L0 -1L12 -4L10 1L0 5L-11 1Z',
        ramp(-9, -3, 18, 4, shade, base, light, shade),
        ink,
        0.78,
      );
      p(rim, [-10, -1, -6, 1, -3, 0, -6, 2], null);
      g.restore();
    }
  } else {
    for (const s of sides) {
      g.save();
      g.scale(s, 1);
      if (!mage && !hemo && v.necro) {
        for (const y of [-14, -10, -6]) {
          g.save();
          g.translate(0, y);
          draw(g, 'M0 1Q3 -2 11 -2L8 1Q4 0 0 4Z', rim, ink, 0.78);
          g.restore();
        }
      } else {
        draw(g, hemo ? 'M0 0Q2 -11 13 -17L9 -8L12 -9Q5 -6 0 0Z' : 'M0 0L4 -14L12 -17L8 -11L12 -12L6 -4Z', v.uniform);
        p(rim, [1, -3, 4, -13, 9, -15, 6, -11], null);
      }
      g.restore();
    }
  }
  const fold = ramp(-13, -16, 27, 6, ink, v.uniform, v.light, v.uniform, ink);
  if (stalker || ranger) {
    draw(g, 'M-15 -17L-6 -20L4 -16L14 -19L12 -13L3 -9Q-7 -10 -15 -14Z', fold);
    p(v.light, [-11, -15, -1, -13, 10, -15, 2, -11], null);
    const strap = ramp(-12, -12, 18, 8, '#5e352a', '#aa6940', '#472933');
    p(strap, [-14, -13, -11, -16, 11, -3, 8, 0], ink, 1);
    if (stalker) p(strap, [11, -15, 14, -12, -9, 0, -11, -3], ink, 0.94);
    p(brass, [-7, -11, -3, -9, -5, -6, -9, -8], ink, 0.74);
  } else if (warrior && c === v.kit.chest && !rank) {
    fieldScarf(g, b, v);
  } else if (warrior) {
    draw(g, 'M-15 -16L-10 -20L-2 -16L7 -18L12 -15L2 -11Q-5 -10 -15 -16Z', fold);
    oval(-8, -13, 2.7, 2.7, ink);
    oval(-8, -13, 2.08, 2.08, rank ? rim : v.dye);
  } else {
    for (const s of sides) {
      g.save();
      g.scale(s, 1);
      draw(g, hemo ? 'M0 -9L8 -19L16 -24L13 -12L0 -5Z' : 'M0 -10L9 -20L16 -18L13 -13L0 -6Z', fold);
      p(rank ? rim : v.dye, [0, -7, 12, -14, 10, -11], null);
      g.restore();
    }
  }
  if (!back) {
    if (rank >= 2) breastplate(g, c);
    if (houses[c.house]) {
      g.save();
      g.translate(0, -7);
      insignia(g, c.house, v.t, 0.68);
      g.restore();
    }
    if (v.kit.neck) {
      const link = v.kit.neck;
      draw(g, 'M-9 -14Q-5 -6 0 -6Q6 -8 9 -14L8 -10L0 -4L-7 -9Z', link.rim, ink, 0.6);
      g.save();
      g.translate(0, -7);
      g.scale(0.39, 0.39);
      pendant(g, link, v.t);
      g.restore();
    } else if (c.socket || rank >= 3) jewel(0, -8, 2.75, gem);
    else if (mage || hemo || v.necro) jewel(0, -9, 2.2, v.light);
  }
  g.restore();
}

function belt(g, b, v, c) {
  const { ramp, p, jewel, oval } = b;
  const { fem, back, dye, kit } = v;
  const edge = c.rank ? c.rim : '#cf9e65';
  g.save();
  g.translate(0, fem ? -1.55 : 0.2);
  g.scale(fem ? 0.88 : 1.04, 1);
  const leather = ramp(-12, -4, 18, 4, '#261927', '#7e492d', '#472536');
  draw(g, fem ? 'M-12 -5L0 -2L12 -5L11 0L0 3L-11 0Z' : 'M-13 -3Q-3 -1 13 -3L13 2Q2 4 -13 2Z', leather);
  p(dye, [-11, -3, 0, -1, 11, -3, 10, -1, 0, 0.8, -10, -1], null);
  g.translate(5 * v.side, 0);
  if (fem) jewel(0, 0, 2.8, edge);
  else {
    p(edge, [-3.5, -2.6, 3.5, -2.6, 3.5, 2.6, -3.5, 2.6], ink, 0.88);
    p('#522c27', [-1.9, -1.2, 2.1, -1.2, 2.1, 1, -1.9, 1], null);
  }
  if (!back) {
    for (const side of sides) {
      const trinket = side < 0 ? kit.trinket : kit.trinket2;
      if (!trinket) continue;
      g.save();
      g.translate(side * 8, 4);
      g.rotate(0.14 * Math.sin(v.t * 3 + side) + v.rig.step * 0.18);
      g.scale(0.32, 0.32);
      charm(g, trinket, v.t);
      g.restore();
    }
    if (!kit.trinket && v.hemo) {
      draw(g, 'M-9 -1L-5 0L-6 2L-4 5Q-5 9 -10 7L-11 4L-9 2Z', brass);
      oval(-7.6, 5, 2.1, 2.15, '#d72047');
      oval(-8.3, 4, 0.65, 0.7, '#fffbe2');
    } else if (!kit.trinket) {
      draw(g, 'M-11 -2L-6 -1L-6 4Q-10 6 -12 3Z', '#835036', ink, 0.9);
      p('#b87b52', [-12, -1, -6, 0, -9, 2, -12, 1], null);
    }
  }
  g.restore();
}
export function outfit(g, b, v) {
  const c = v.kit.chest || coarse;
  skirts(g, b, v, c);
  chest(g, b, v, c);
  belt(g, b, v, c);
}

// Build the cap around the moving shoulder, then add the class silhouette and
// an item-specific outer edge. A bare shoulder never grows a decorative plate.
export function pauldron(g, b, v, s, x) {
  const a = v.kit.shoulders;
  if (!a) return;
  const { fem, stalker, rig } = v;
  const { rank } = a;
  const scale = (fem ? 0.86 : 1) * (stalker ? 0.9 : 1) * (0.8 + 0.05 * rank);
  g.save();
  g.translate(x, -14.7 + rig.step * s * 0.65 - s * 2.1 * v.side);
  g.rotate(s * ((fem ? -0.23 : 0.015) + rig.focus * 0.13) + rig.trailing * 0.12);
  g.scale(s * scale, scale);
  if (a.design) {
    paintRelic(g, a.design, v.t, rig.flash, s);
    if (a.socket) b.jewel(4, 6, 2.35, a.gem);
  } else if (a.label === 'Kestrel’s Pinions') pinions(g, v.t, a.gem);
  else if (a.family === 'hollow') pinion(g, a);
  else if (a.family === 'unburnt') plume(g, a);
  else if (houses[a.house]) mantle(g, a, v.t);
  else classPauldron(g, b, v, a);
  if (rank === 5 || a.enchant) {
    const glint = Math.sin(v.t * 2.1 + s) ** 8;
    const r = glint * (2 + a.enchant * 0.6);
    b.p('#fffbe3', [4, -7 - r, 4.6, -7.5, 4 + r, -7, 4.5, -6.6, 4, -7 + r, 3.5, -6.5, 4 - r, -7, 3.5, -7.6], null);
  }
  g.restore();
}
function classPauldron(g, b, v, a) {
  const { ramp, p, oval, jewel } = b,
    { fem, warrior, mage, hemo, necro, stalker, ranger } = v;
  const { rank, base, light, rim, shade, gem, family } = a;
  const plate = ramp(-2, -9, 7, 19, light, base, shade);
  const rimFill = ramp(-6, -6, 18, 7, '#fff0c8', rim, '#7d503d');
  // A raised rear articulation, visible around the head rather than across it.
  if (family === 'ram') {
    draw(g, 'M-2 -3Q-1 -15 12 -11L18 -5L13 0L14 -6L8 -6L6 2Z', rimFill);
    p(shade, [4, -6, 5, -11, 7, -11], null);
  } else if (family === 'sea') {
    draw(g, 'M-3 0L-1 -15L5 -8L10 -16L12 -6L17 -12L15 -2Z', plate);
    p(rim, [1, -4, 10, -13, 7, -4], null);
  } else if (family === 'cairn') {
    p(plate, [-6, -4, -2, -13, 4, -16, 7, -8, 11, -12, 16, -4, 9, 1]);
    p(light, [-4, -5, -2, -12, 4, -16, 1, -6], null);
  } else if (rank >= 3 && warrior) {
    draw(g, 'M0 -2L3 -12Q9 -8 16 -12L12 2Z', rimFill);
    p(shade, [1, -2, 6, -9, 14, -10, 9, -2], null);
  } else if (rank >= 3 && necro && !hemo) {
    draw(g, 'M0 0L3 -9L8 -16L9 -7L17 -12L12 0Z', rimFill);
  }
  if (rank >= 2) {
    const under = ramp(1, -2, 4, 14, base, light, shade);
    draw(g, fem ? 'M-3 -2L11 -3L14 6L4 13L-3 8Z' : 'M-5 -2L12 -1L14 8L7 12L-3 10Z', under);
    p(rim, [-2, 6, 6, 9, 13, 5, 13, 7, 6, 11, -2, 8], null);
  }
  if (warrior) {
    draw(g, fem ? 'M-6 2Q-4 -12 7 -9L16 -12L12 2L5 7L-4 5Z' : 'M-7 2L-5 -6Q-3 -11 5 -10L12 -6L15 2L7 7L-4 5Z', plate);
    p(rimFill, [-6, 0, 5, 3, 13, -1, 14, 2, 6, 7, -5, 4], ink, 0.83);
    p(light, [-4, -6, 1, -9, 9, -6, 1, -7], null);
  } else if (ranger) {
    draw(g, 'M-5 -2Q1 -10 15 -11L13 -5L18 -6Q14 5 3 8L-4 5Z', plate);
    p(rim, [0, -1, 15, -10, 8, -3, 13, -3, 0, 4], ink, 0.75);
    p(v.uniform, [4, 5, 14, -1, 9, 5, 4, 7], null);
  } else if (stalker) {
    draw(g, 'M-6 -1L-1 -8L15 -10L11 -5L17 -6L12 3L4 8L-5 5Z', plate);
    p(rim, [0, -3, 14, -9, 9, -4, 3, -1, 14, -4, 4, 3, -3, 1], ink, 0.74);
    p(v.light, [2, 6, 12, 0, 8, 5], null);
  } else if (mage) {
    draw(g, 'M-6 5Q-3 -10 4 -10Q14 -9 15 4L6 9Z', plate);
    draw(g, 'M-6 2L3 5L16 0L15 5L5 9L-6 5Z', rimFill);
    draw(g, 'M10 -14Q10 -4 16 -4Q12 2 6 0L5 -6Z', rimFill);
    p(v.uniform, [6, -4, 10, -10, 10, -6], null);
  } else if (hemo) {
    draw(g, 'M-5 4L0 -8L8 -14L9 -6L17 -10L13 2L6 9Z', plate);
    draw(g, 'M-5 -1L4 3L11 -1L18 -9L14 1L5 8Z', rimFill);
    p(v.light, [0, -5, 7, -12, 6, -6, 2, -1], null);
  } else {
    draw(g, 'M-6 1Q-6 -11 5 -10Q16 -8 13 1L9 3L8 8L4 6L0 9L-1 4Z', rimFill);
    p(shade, [-4, -4, 1, -3, 3, 0, 8, -4, 12, -5, 9, 0, 3, 2, -2, 0], null);
    for (const k of [-1, 1]) oval(3.1 + 4 * k, -1.22, 1.45, 1.24, gem);
  }
  if (family === 'death') {
    draw(g, 'M9 -2L15 -5L16 1L12 6L8 4Z', shade);
    p(rim, [10, 1, 15, -2, 13, 2, 12, 4], null);
  }
  if (!necro || hemo || a.socket) {
    if (rank >= 3 || a.socket) jewel(3, -2, rank >= 4 ? 3.45 : 2.7, gem);
    else for (const xx of [1, 6]) oval(xx, -1, 1, 1, rim);
  }
}
