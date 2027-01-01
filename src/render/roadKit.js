// Worn layers on the starting clothes. Each garment follows its own rig joint and can be replaced independently.
import { outline } from './outlines.js';

const ink = '#211425',
  edge = '#ffd595';
function patch(g, path, fill, width = 1) {
  const shape = outline(path);
  g.fillStyle = fill;
  g.fill(shape);
  if (width) {
    g.strokeStyle = ink;
    g.lineWidth = width;
    g.stroke(shape);
  }
}

// The warrior has repurposed a torn standard as a thick, asymmetric collar.
export function fieldScarf(g, b, v) {
  const { ramp, p, oval } = b;
  const red = ramp(-13, -20, 24, 6, '#4a1832', v.uniform, '#e64639', v.uniform, '#430d28');
  patch(g, 'M-18 -13L-12 -20Q-3 -17 3 -19L12 -21L16 -15L11 -13L3 -6L-7 -9Z', red, 1.32);
  patch(g, 'M-12 -16Q-4 -11 11 -16Q6 -12 -2 -12L4 -10L7 -11L2 -7L-7 -11Z', '#570f2d', 0);
  patch(g, 'M-8 -15Q2 -13 13 -18Q9 -14 2 -14L7 -13L0 -12Z', '#ff9d65', 0);
  // Two leather loops and a hammered pin.
  p('#593033', [-14, -14, -9, -14, 5, -2, -2, -1], ink, 0.95);
  p('#e9a965', [-9, -12, 3, -2, -1, -3, -10, -10], null);
  oval(-9.8, -12.3, 3.7, 3.35, ink);
  oval(-9.8, -12.6, 2.85, 2.48, ramp(-10, -15, 1, 5, edge, v.dye, '#874031'));
  p(ink, [-11.5, -12.6, -9.2, -14.2, -8.6, -11.3, -10.2, -12], null);
}

export function sleeveFold(g, b, v, s) {
  if (!v.warrior) return workingSleeve(g, b, v, s);
  const { p, ramp } = b;
  // Folded linen and repair stitching are part of the sleeve, even with no shoulder gear.
  const linen = ramp(-6, -2, 11, 6, '#423039', '#a66a46', '#e8bd80', '#77412e');
  g.save();
  g.scale(s, 1);
  patch(g, 'M-5 -2Q-1 -8 5 -4L8 1L6 6L1 4L-5 6Z', linen, 1.3);
  patch(g, 'M-4 1L2 -1L6 2L8 0L7 5L2 3L-5 5Z', '#65372e', 0);
  p('#ffe1a2', [-4, 0, 1, -4, 5, -2, 2, -2], null);
  if (s < 0) {
    p(v.uniform, [-3, -1, 3, -3, 6, 0, 4, 4, -2, 3], ink, 0.7);
    p('#faaf67', [-2, 0, 4, -1, 2, 1, 5, 2, -1, 2], null);
  }
  g.restore();
}

// The back of the standard has frayed into two pennants. Keep the roadcloak's own patch and lining.
export function standard(g, b, v) {
  if (!v.warrior) return collar(g, b, v);
  const { p, ramp } = b;
  const { rig, t } = v;
  const edgeLift = Math.sin(3.23 * t + 0.4) * 1.13 + rig.step * 1.7;
  const drift = rig.northbound ? 0 : -5.2 * rig.dx * rig.wind + 2 * rig.trailing;
  g.save();
  g.translate(-7, -14);
  g.transform(1, 0, drift / 18, 1, 0, 0);
  const red = ramp(-4, 1, 8, 20, '#fa5c40', v.uniform, '#75152c', '#3d1433');
  p(red, [-6, 0, 6, -2, 8, 9, 12, 18 + edgeLift, 3, 14, 2, 17, -6, 22 - edgeLift, -4, 17, -10, 17, -7, 7], ink, 1.15);
  p('#ffb666', [-5, 8, -4, 14, 1, 12, -4, 17, -7, 15], null);
  p('#46142b', [-3, 1, 5, 6, 6, 13, 2, 10, -1, 14, 0, 6], null);
  p(v.light, [-1, 2, 2, 3, 4, 10, 1, 6], null);
  g.restore();
  patch(
    g,
    'M-16 -17Q-8 -24 3 -19L13 -21L15 -15L6 -11L-7 -7L-17 -11Z',
    ramp(-9, -20, 21, 8, '#76152a', '#e34537', '#871834', '#3a142a'),
    1.3,
  );
  patch(g, 'M-14 -16L-6 -12L9 -16L-4 -10L-11 -11Z', '#ff9561', 0);
}

// The first field coat tells each trade apart without borrowing a silhouette from high-tier armour.
function workingSleeve(g, b, v, s) {
  const { p, ramp, oval } = b;
  const cloth = ramp(-5, -3, 10, 6, ink, v.uniform, v.light, v.uniform, ink);
  g.save();
  g.scale(s, 1);
  if (v.ranger) {
    // Oak leaves sewn to the rolled cuff, a second sprig on the bow arm.
    patch(g, 'M-4 -2Q-1 -6 5 -3L8 -1L6 1L9 4L4 3L4 7L-4 3Z', cloth, 1.2);
    p('#d2dd79', [-2, -2, 3, -3, 6, 0, 3, -1, 4, 2], null);
    if (s > 0) p('#79994b', [-1, 1, 5, 2, 8, 8, 4, 5, 1, 7], ink, 0.8);
    oval(-2, 1, 1.45, 1.45, '#efc46f');
  } else if (v.stalker) {
    patch(g, 'M-5 -2L0 -6L8 -6L5 0L8 1L4 6L0 3L-4 4Z', cloth, 1.2);
    p('#c6b6f5', [-4, 0, 6, -5, 1, 0, 6, 0, 4, 2, 1, 1], null);
    p(ink, [-5, 5, 4, 3, 6, 6, -4, 8], null);
  } else if (v.mage) {
    // Split blue cuffs, edged with a single gold star.
    patch(g, 'M-5 -3L0 -5L5 -3L7 2L5 5L9 13L2 9L-5 10L-3 3Z', cloth, 1.25);
    p('#ffc673', [-4, 7, 2, 6, 7, 9, 2, 8, -4, 9], null);
    p('#fff6be', [1, -3, 2, 0, 5, 1, 2, 2, 1, 5, 0, 2, -3, 1, 0, 0], null);
  } else if (v.hemo) {
    patch(g, 'M-6 -2Q4 -8 8 -1L5 1L8 5L5 5L2 11L-2 6L-5 7Z', cloth, 1.2);
    p('#fb9c82', [-5, 1, 1, 3, 6, 1, 1, 5], null);
    p('#760e30', [0, 2, 3, -3, 5, 2, 3, 5], ink, 0.72);
  } else {
    patch(g, 'M-5 -1L-1 -4L4 -4L8 -1L5 4L7 9L0 7L-4 10Z', cloth, 1.2);
    patch(g, 'M-3 -1Q1 -6 6 -3L7 0L1 5L2 1L-4 4Z', ramp(0, -4, 2, 8, '#fff6bf', '#9c8c86'), 0.86);
    oval(3, -1, 1.7, 1.6, ink);
    oval(3, -1, 0.9, 0.8, '#87f7b2');
  }
  g.restore();
}
function collar(g, b, v) {
  const { p, ramp, oval } = b;
  const cloth = ramp(-14, -15, 26, 6, ink, v.uniform, v.light, v.uniform, ink);
  const sway = 1.7 * Math.sin(v.t * 3.4) + v.rig.step * 2.3;
  g.save();
  g.translate(-9, -13);
  g.rotate(0.1 * v.rig.step + 0.08 * v.rig.trailing);
  if (v.ranger) {
    patch(g, 'M-9 2L-3 -6L5 -7L13 3L5 4L6 11L1 9L-3 16L-4 10L-11 12L-8 6L-13 7Z', cloth, 1.1);
    p('#afdb6c', [-6, 2, 5, 1, -2, 5, -6, 11, -5, 6, -9, 6], null);
    p('#ffd384', [-2, 0, 0, -1, 2, 9, -1, 7], null);
  } else if (v.stalker) {
    patch(g, 'M-5 -5L6 -9L22 -4L17 4L10 12L4 8L-1 6Z', cloth, 1.3);
    p('#c89dff', [-2, 1, 9, 6, 19, 1, 11, 8, 6, 7], null);
    p(ink, [4, 1, 10, 4, 15, 1, 11, 6], null);
  } else if (v.mage) {
    patch(g, 'M-5 -6L14 -3L9 3L11 13L5 21L-1 14L-4 11L-2 7Z', cloth, 1.3);
    p('#f9cc72', [-2, 10, 4, 15, 11, 11, 5, 18], null);
    b.jewel(4, 7 + sway * 0.2, 3, '#95ecff');
  } else if (v.hemo) {
    patch(g, 'M-11 -7L3 -2L9 3L20 -6L16 6L12 9L10 21L3 12L-5 10L-1 4Z', cloth, 1.2);
    p('#ffa276', [-4, -1, 10, 6, 17, 0, 11, 11], null);
    b.jewel(10, 10 + sway, 2.6, '#f73166');
  } else {
    patch(g, 'M-5 -3Q4 -8 19 -3L12 5L5 12L-6 6Z', cloth, 1.2);
    for (let i = 0; i < 4; i++) {
      const x = 4 * i - 3,
        y = Math.sin(i * 1.1) * 4;
      p('#d1bd95', [x, y, x + 5, y - 1, x + 3, y + 7 + sway * 0.5, x + 1, y + 4], ink, 0.84);
    }
    oval(5, 6, 1.8, 2, '#66e2a8');
  }
  g.restore();
}
