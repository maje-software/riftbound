// Enclosed headgear. Front, rear and icon share the same shell. Only the slit fires and shadow wisps move.
import { linear } from './gradients.js';
import { path, disk, star, ink, white, ivory } from './enamel.js';

const furnace = ['#ff3813', '#ffac19', '#fffcd2'];
const soul = ['#00a4db', '#34ffea', '#d7ffff'];
const dusk = ['#952cff', '#eb78ff', '#fff9ff'];
const moon = ['#4444f4', '#70caff', '#e3ffff'];
const steel = () => linear(-17, -14, 16, -1, '#31344a', '#a1b2c7', '#4b5c7c', '#22233c', '#7385a6');
const gilt = () => linear(-9, -12, 4, 11, '#af5533', '#ffca5a', '#fff0a7', '#ac5327', '#6a2a22', '#f9ab49');
const ash = () => linear(-15, -8, 17, 10, '#472333', '#a74324', '#381725', '#1c1325', '#743123');
const iron = () => linear(-15, -18, 9, 10, '#4a4370', '#1e1a38', '#070b21', '#39315a');
function pair(g, paint) {
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    paint();
    g.restore();
  }
}
function plate(g, metal) {
  path(g, 'M-16 8L-19 -6Q-18 -20 0 -21Q18 -20 19 -6L16 8L6 15L0 18L-6 15Z', metal, 3.4);
  path(g, 'M-16 -9Q-12 -19 0 -19Q-10 -17 -16 -9Z', '#fff9d580');
}
function nape(g, metal, rim) {
  for (let i = 0; i < 3; i++) {
    g.save();
    g.translate(0, 6 - i * 6);
    path(g, 'M-16 -3L0 0L16 -3L18 5L0 10L-18 5Z', metal, 2);
    path(g, 'M-17 3L0 8L17 3L18 5L0 10L-18 5Z', rim);
    g.restore();
  }
  path(g, 'M-4 -18L0 -20L4 -18L3 3L0 7L-3 3Z', rim, 1.8);
  disk(g, 0, 1, 1.5, ink);
}
function visor(g, metal, rim) {
  path(g, 'M-17 -6L0 -3L17 -6L14 4L0 8L-14 4Z', '#080514', 2);
  pair(g, () => {
    path(g, 'M0 -9L10 -11L19 -14L18 -5L5 -1L0 -2Z', metal, 2);
    path(g, 'M0 -4L17 -9L18 -6L3 -2Z', rim);
    path(g, 'M15 0L21 -5L17 9L7 13L8 7Z', metal, 1.8);
    path(g, 'M17 1L20 -4L16 8L10 10Z', rim);
  });
  path(g, 'M0 1L13 5L11 12L0 18L-11 12L-13 5Z', metal, 2.3);
  path(g, 'M0 2L12 6L9 10L0 16Z', '#08062071');
  pair(g, () => {
    for (const x of [3, 7]) path(g, 'M' + x + ' 6l2 1 -1 5 -1 1Z', ink);
  });
}
function siege(g, back, layer) {
  const metal = steel(),
    rim = gilt();
  if (layer !== 'detail') {
    plate(g, metal);
    // Swept brass wings and a segmented red horsehair crest.
    path(g, 'M-5 -15L-8 -25L-2 -23L0 -30L5 -25L9 -26L5 -15Z', '#8c152c', 2.4);
    path(g, 'M-4 -17L-6 -23L-2 -20L0 -29L2 -19L7 -25L4 -17Z', '#ff5530');
    pair(g, () => {
      path(g, 'M12 -3L19 -10L27 -19L26 -9L22 -6L25 -7L20 0L15 2Z', rim, 2.4);
      path(g, 'M17 -5L26 -17L24 -10Z', ivory);
      path(g, 'M16 0L23 -8L20 -2Z', '#9f5237');
    });
    if (layer === 'shell') return;
  }
  if (back) return nape(g, metal, rim);
  visor(g, metal, rim);
  path(g, 'M-5 -17L0 -23L5 -17L2 -4L0 5L-2 -4Z', rim, 2);
  path(g, 'M-3 -17L0 -21V1Z', ivory);
  for (const s of [-1, 1]) disk(g, 12 * s, -13, 1.4, ivory);
}
function inferno(g, back, layer) {
  const metal = ash(),
    rim = gilt();
  if (layer !== 'detail') {
    plate(g, metal);
    pair(g, () => {
      path(g, 'M10 -12L19 -16L25 -27L26 -16L23 -9L14 -4Z', rim, 2.7);
      path(g, 'M12 -10L21 -16L25 -26L24 -15L20 -10Z', ivory);
      path(g, 'M13 -12L18 -19L19 -13L22 -9L12 -5Z', metal, 1.6);
      path(g, 'M15 3L24 -3L19 6L23 5L12 15L8 10Z', metal, 2.6);
      path(g, 'M14 7L22 0L18 7L20 7L12 13Z', '#f57121');
    });
    if (layer === 'shell') return;
  }
  if (back) return nape(g, metal, rim);
  visor(g, metal, rim);
  path(g, 'M-10 -15L-5 -15L0 -27L5 -15L10 -15L0 1Z', rim, 2);
  path(g, 'M-5 -14L0 -22L5 -14L0 -6Z', '#da220c', 1.7);
  path(g, 'M-2 -13L0 -20L2 -12L0 -9Z', '#ffeb6d');
  pair(g, () => {
    path(g, 'M1 5L15 1L11 13L8 8L3 15Z', rim, 1.6);
    path(g, 'M4 7L13 3L9 7L5 12Z', ivory);
  });
}
function revenant(g, back, layer) {
  const metal = iron(),
    rim = steel();
  if (layer !== 'detail') {
    plate(g, metal);
    pair(g, () => {
      path(g, 'M3 -12L11 -28L14 -16L22 -23L20 -9L16 -4Z', metal, 2.5);
      path(g, 'M7 -14L11 -27L10 -14L20 -20L16 -11Z', rim);
      path(g, 'M12 -5L24 -12L19 3L22 2L13 14L6 9Z', metal, 2.4);
      path(g, 'M16 2L22 -9L17 6L20 4L14 10Z', '#52c0cf');
    });
    if (layer === 'shell') return;
  }
  if (back) return nape(g, metal, rim);
  path(
    g,
    'M-16 -4L-12 -12L0 -10L12 -12L16 -4L10 2L12 6L7 8L6 16L0 18L-6 16L-7 8L-12 6L-10 2Z',
    linear(-13, -7, 12, 7, '#8390ac', '#f2fff5', '#bbcdd9', '#7a84a1'),
    2,
  );
  pair(g, () => {
    path(g, 'M1 -2L16 -7L14 2L6 6L2 4Z', ink, 1.8);
    path(g, 'M9 5L15 2L11 7L8 8L6 15L6 6Z', '#445375');
    path(g, 'M2 9L4 8L4 17L2 15Z', ink);
  });
  path(g, 'M0 3L3 8L0 7L-3 8Z', ink);
  path(g, 'M-16 -11L-6 -12L0 -26L6 -12L16 -11L0 -4Z', metal, 2);
  path(g, 'M-3 -12L0 -21L3 -12L0 -8Z', soul[1], 1.2);
}
function shroud(g, back, layer) {
  const silk = linear(-19, -18, 16, 10, '#9160e5', '#382567', '#17142d', '#0d0b21', '#54419e');
  const rim = linear(-8, -13, 13, 7, '#c590ef', '#f1d8ff', '#8f6dc8', '#48237a');
  if (layer !== 'detail') {
    path(g, 'M-20 9L-19 -6Q-18 -19 -6 -22L2 -26L16 -19L20 -7L19 3L23 13L14 11L12 17L0 14L-15 17L-14 12L-23 14Z', silk, 3.3);
    path(g, 'M-19 5L-16 -10L-10 -17L2 -24L10 -20L0 -18L-8 -14Z', '#b99aff86');
    if (layer === 'shell') return;
  }
  if (back) {
    path(g, 'M-19 10L-7 0L-4 -12L-1 -2L9 -10L4 2L20 10L0 17Z', silk, 2);
    path(g, 'M-12 9L0 13L14 8L0 17Z', rim);
    return;
  }
  path(g, 'M-17 4L-13 -5L0 -15L13 -5L17 4L10 11L0 16L-10 11Z', ink, 3, rim);
  pair(g, () => {
    path(g, 'M0 6L14 2L10 10L0 17Z', silk, 2);
    path(g, 'M3 8L13 4L8 8L4 13Z', rim);
    path(g, 'M10 -9L19 -15L17 -6L20 0L14 -3Z', silk, 1.5);
  });
  path(g, 'M-4 -14L0 -21L4 -14L0 -8Z', rim, 1.8);
  path(g, 'M-2 -14L0 -18L2 -14L0 -11Z', dusk[0]);
}
function stranger(g, back, layer) {
  const metal = iron(),
    rim = steel();
  if (layer !== 'detail') {
    plate(g, metal);
    pair(g, () => {
      path(g, 'M4 -13L10 -16L21 -26L17 -12L21 -8L15 6L11 -2Z', metal, 2.4);
      path(g, 'M10 -12L20 -24L15 -10L18 -8L14 -3Z', '#8e8fff');
    });
    if (layer === 'shell') return;
  }
  if (back) return nape(g, metal, rim);
  // A split porcelain mask bound to an indigo cowl.
  path(
    g,
    'M0 -12L13 -15L17 -3L12 9L0 17L-12 9L-17 -3L-13 -15Z',
    linear(-12, -10, 12, 9, '#8179c6', '#faf8ff', '#bcbce2', '#695fa4'),
    2,
  );
  pair(g, () => {
    path(g, 'M1 -1L16 -7L15 2L6 7L2 4Z', ink, 2);
    path(g, 'M5 9L14 3L10 10L2 14Z', '#423780');
    path(g, 'M3 -6L8 -12L13 -13L9 -8Z', '#655298');
  });
  path(g, 'M0 -21L4 -12L0 1L-4 -12Z', metal, 1.6);
  path(g, 'M0 -17L2 -11L0 -8L-2 -11Z', moon[1]);
  path(g, 'M-4 8L0 4L4 8L0 15Z', metal);
}
function unburnt(g, back, layer) {
  const metal = iron(),
    rim = gilt();
  if (layer !== 'detail') {
    plate(g, metal);
    pair(g, () => {
      path(g, 'M8 -13L15 -27L17 -16L25 -20L20 -7L12 0Z', rim, 2.6);
      path(g, 'M13 -9L15 -23L16 -13L23 -18L19 -9Z', metal);
      path(g, 'M12 -6L17 -12L21 -13L16 -6Z', '#ff5924');
    });
    if (layer === 'shell') return;
  }
  if (back) return nape(g, metal, rim);
  path(g, 'M-16 -9L0 -5L16 -9L12 6L0 14L-12 6Z', ink);
  pair(g, () => {
    path(g, 'M0 -7L17 -15L14 -5L2 -2Z', rim, 1.6);
    path(g, 'M0 9L14 1L21 0L15 6L18 6L0 18Z', rim, 2);
    path(g, 'M2 10L13 5L14 7L1 15Z', metal);
    path(g, 'M6 10L12 6L8 11Z', '#ff711c');
  });
  path(g, 'M0 -31L7 -15L0 -1L-7 -15Z', rim, 2);
  path(g, 'M0 -27L4 -15L0 -8L-4 -15Z', '#ff6025', 1.8);
  star(g, 0, -16, 5, white);
}
function eyeFire(g, t, flash, colors) {
  const [flame, hot, core] = colors;
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    const beat = Math.sin(t * 9 + s) * 0.6;
    path(g, 'M2 -1Q9 -1 15 -5L12 2L6 4Z', flame);
    path(g, 'M3 0L13 -3L10 1L6 2Z', core);
    // A tongue of flame licks up the temple from each outer corner.
    g.translate(10, 1);
    g.scale(1.12, 1.08 + 0.33 * beat + flash * 0.41);
    g.transform(1, 0, Math.sin(t * 10 + s) * 0.19, 1, 0, 0);
    path(g, 'M0 0Q4 -2 3 -6L5 -5Q9 -8 7 -12Q12 -8 8 -4L10 -6Q8 0 0 0Z', flame + 'd9');
    path(g, 'M0 0Q5 -2 5 -5L6 -4L9 -8Q7 -1 0 0Z', hot);
    path(g, 'M0 -1L6 -4L3 -1Z', core);
    const f = (t * 2 + s * 0.21 + 1) % 1;
    star(g, 6 + f * 4, -7 - f * 10, Math.sin(f * Math.PI) * 1.7, hot);
    g.restore();
  }
}
function helm(paint, colors, scale, shadow = false) {
  const frame = { x: 0, y: -5 };
  return {
    ...frame,
    scale,
    angle: 0,
    light: colors[0],
    shadow,
    paint: (g) => paint(g, false),
    casing: { ...frame, paint: (g) => paint(g, false, 'shell') },
    neck: { ...frame, paint: (g) => paint(g, true, 'detail') },
    visor: { ...frame, paint: (g) => paint(g, false, 'detail'), motion: (g, t, flash) => eyeFire(g, t, flash, colors) },
    motion: (g, t, flash) => eyeFire(g, t, flash, colors),
    rear: { ...frame, paint: (g) => paint(g, true) },
  };
}
export const greatHelms = new Map([
  ['Siege Helm', helm(siege, furnace, 1.06)],
  ['Horn-Crowned Helm', helm(inferno, furnace, 1.08)],
  ['Helm of the Last Rank', helm(revenant, soul, 1.1, true)],
  ['Veil of the Hollow', { ...helm(shroud, dusk, 1.25, true), epicOnly: true }],
  ['Mask of a Stranger', helm(stranger, moon, 1.21, true)],
  ['Crown of the Unburnt', helm(unburnt, furnace, 1.07, true)],
]);
export function helmShadow(g, v, low) {
  const { rig, kit, t } = v;
  const light = kit.head.design.light;
  g.save();
  g.translate(rig.x, rig.y);
  // Follow the shoulder line in a small wake, never covering a weapon or the ground telegraph.
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    g.translate(16, -11);
    g.transform(1, 0, 0.14 * rig.dx * rig.run * s, 1, 0, 0);
    for (let i = 0; i < (low ? 1 : 3); i++) {
      const f = (t * 0.64 + i / 3 + 0.19 * s + 1) % 1;
      g.save();
      g.globalAlpha *= Math.sin(Math.PI * f) * 0.84;
      g.translate(f * 5, 6 - f * 12);
      g.scale(0.86 + f * 0.28, 0.85 + 0.2 * Math.sin(t * 5 + i));
      path(g, 'M-4 14Q20 12 11 -6Q12 -3 17 0Q10 -15 18 -22Q7 -20 8 -10Q3 -17 6 -22Q-7 -13 -4 14Z', '#0b061f');
      path(g, 'M4 8Q13 2 9 -9L12 -5Q10 -16 16 -20Q12 -14 14 -2L11 -3Q11 5 4 8Z', light + '89');
      star(g, 16, -15 - f * 14, 2, light);
      g.restore();
    }
    g.restore();
  }
  g.restore();
}
