// The Sunfin. A gilded three-masted packet with a working dock, rigging and a hull in the building stocks.
import { ctx as g } from './canvas.js';
import { colour, swatch } from './liveries.js';
import { localSlot, player, state } from '../core/state.js';
import { hash2 } from '../core/math.js';
import { PIER } from '../world/harbours.js';
import { art, still } from './battlePaint.js';
import { shape as p, line as l, oval as o } from './horses.js';
import { plaque, glow } from './landscape.js';

const ink = '#19172a',
  dark = '#44212c',
  oak = '#95472b',
  teak = '#cc7039',
  brass = '#e79f42',
  gold = '#ffdf72',
  rope = '#6b392b',
  pale = '#fff2bb';
const box = (c, x, y, w, h) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const path = (fill, d, stroke = ink, w = 2) => art(d, fill, stroke, w);
function wind(x, y, colour, k, t = state.time) {
  const f = Math.sin(t * 2.6 + k);
  p(
    ink,
    [x, y],
    [x + 33, y - 5 * f],
    [x + 69, y + 10 * f],
    [x + 47, y + 8],
    [x + 64, y + 15 + 10 * f],
    [x + 30, y + 16 - 3 * f],
    [x, y + 18],
  );
  p(
    colour,
    [x + 1, y + 2],
    [x + 31, y + 2 - 5 * f],
    [x + 57, y + 9 * f],
    [x + 39, y + 8],
    [x + 51, y + 12 + 10 * f],
    [x + 30, y + 13 - 3 * f],
    [x + 1, y + 15],
  );
  // A stripe of gold. Filled: the ship is drawn flattened, and a flattened stroke is slow (render/canvas.js).
  p(
    gold,
    [x + 3, y + 11],
    [x + 30, y + 9 - 3 * f],
    [x + 41, y + 9 + 4 * f],
    [x + 41, y + 11 + 4 * f],
    [x + 30, y + 11 - 3 * f],
    [x + 3, y + 13],
  );
}
// It breathes with the wind; its picture stays the same.
function sail(x, y, w, h, clothColour, mark, t, style) {
  g.save();
  g.translate(x, y);
  g.scale(1, 1 + 0.021 * Math.sin(t * 2.1 + x));
  still('sail ' + x + ' ' + y + ' ' + ((style >> 3) & 63), w * 1.2 + 8, h + 18, 10, () => {
    g.scale(w / 100, h / 84);
    sailcloth(clothColour, mark, style);
  });
  g.restore();
}
function sailcloth(base, mark, style) {
  const [, main, top, shade] = colour(style, 1);
  const paint = mark ? main : swatch(style, 1) ? top : base;
  const crest = swatch(style, 2);
  const cloth = 'M-49 0Q-58 39 -44 84Q2 67 55 83Q28 40 49 0Z';
  path(paint, cloth, ink, 4);
  path(
    mark ? shade : swatch(style, 1) ? main : '#d19958',
    'M-49 0Q-58 39 -44 84Q2 67 55 83Q40 67 43 50Q-2 75 -34 62Q-46 57 -49 0',
    null,
  );
  path(mark ? '#ff7855' : '#fff6c7', 'M-49 1Q-54 15 -51 34Q-19 5 41 14L47 3Z', null);
  path(null, 'M-44 0Q-53 40 -41 79Q1 63 49 79Q24 40 43 0', mark ? gold : '#b46745', 2);
  for (let i = -3; i <= 3; i++) path(null, 'M' + i * 11 + ' 1q-12 37 0 71', '#52213537', 1.5);
  if (mark && crest) {
    const tint = colour(style, 2)[1];
    g.save();
    g.translate(-4, 37);
    o(0, 0, 30, 30, ink);
    o(0, 0, 28, 28, tint);
    o(0, 0, 26, 26, shade);
    if (crest === 1) {
      for (const d of [-1, 1]) l(pale, 4, [-20, 16 * d], [20, -14 * d]);
      o(0, -4, 17, 14, pale);
      box(pale, -9, 5, 18, 10);
      for (const d of [-1, 1]) o(7 * d, -3, 5, 5, ink);
      l(ink, 2, [0, 10], [0, 16]);
    } else if (crest === 2) {
      o(-3, 0, 20, 20, tint);
      o(4, -4, 17, 18, shade);
      p(pale, [8, -12], [11, -5], [18, -2], [11, 0], [8, 8], [5, 0], [-2, -2], [5, -5]);
    } else if (crest === 3) {
      o(0, -7, 12, 14, tint);
      for (const d of [-1, 1]) {
        o(5 * d, -5, 3, 4, ink);
        l(tint, 4, [8 * d, 1], [18 * d, 10], [20 * d, 1]);
        l(tint, 4, [5 * d, 3], [10 * d, 17], [14 * d, 14]);
      }
      l(tint, 4, [0, 1], [0, 21]);
    } else if (crest === 4) {
      p(tint, [-20, -10], [-8, -1], [0, -18], [8, -1], [20, -10], [14, 10], [-14, 10]);
      l(pale, 3, [-12, 15], [12, 15]);
    } else if (crest === 5) p(tint, [0, -20], [14, -19], [3, -3], [16, -3], [-10, 22], [-3, 4], [-16, 5]);
    else if (crest === 6) {
      l(tint, 4, [-15, -13], [-13, 0], [0, 7], [13, 0], [15, -13]);
      l(tint, 5, [0, -17], [0, 21]);
      for (let j = -1; j <= 1; j++) p(tint, [j * 15 - 6, -9], [j * 15, -20], [j * 15 + 6, -9]);
    } else path(tint, 'M18 -7Q-3 -26 -15 -11Q-21 1 4 6Q19 15 -15 13Q-4 25 13 15Q25 1 -1 -4Q-15 -12 9 -8L6 -2Z', null);
    g.restore();
  } else if (mark) {
    o(-4, 36, 17, 17, dark);
    o(-4, 36, 15, 15, gold);
    o(-1, 32, 10, 10, '#ce2939');
    p(pale, [-4, 7], [1, 30], [19, 35], [0, 39], [-4, 64], [-10, 39], [-32, 35], [-10, 31]);
    p(teak, [-4, 26], [3, 35], [-4, 44], [-11, 35]);
  }
  l(ink, 6, [-54, -1], [54, -1]);
  l(teak, 3, [-55, -2], [55, -2]);
}
const masts = [
  [-114, -51, 0.78],
  [-5, -49, 1.09],
  [125, -70, 0.74],
];
const topOf = (y, s) => y - 245 * s;
function mast([x, y, s]) {
  const top = topOf(y, s);
  for (const f of [-1, 1]) l(dark, 1.75, [x, top + 18], [x + f * 65 * s, y]);
  l(ink, 10 * s, [x, y], [x, top]);
  l(teak, 5 * s, [x - 1, y], [x - 1, top]);
  for (let j = 0; j < 8; j++) l(brass, 1, [x + 16 + j * 3, y - 86 + j * 10], [x + 29 + j * 3, y - 86 + j * 10]);
  p(ink, [x - 18, top + 35], [x + 18, top + 35], [x + 11, top + 52], [x - 11, top + 52]);
  l(gold, 3, [x - 16, top + 37], [x + 16, top + 37]);
  l(teak, 4, [x - 12, top + 43], [x + 12, top + 43]);
}
// What stands behind the sails: bowsprit, stays, jib and masts.
function rigging() {
  l(ink, 12, [-153, -48], [-286, -127]);
  l(teak, 6, [-153, -50], [-286, -129]);
  for (const [x, y] of [
    [-286, -127],
    [-257, -93],
  ]) {
    l(ink, 2, [x, y], [-122, -222]);
    l(ink, 1.6, [x, y], [-2, -315]);
  }
  p(ink, [-261, -116], [-131, -209], [-164, -97]);
  path('#ffdd8a', 'M-258 -119 L-132 -203 Q-165 -153 -160 -99 Q-196 -125 -258 -119');
  path('#ec5544', 'M-250 -122L-143 -193L-160 -167L-217 -124Z', null);
  l(ink, 2, [-229, -90], [-116, -242], [-6, -319], [119, -252], [231, -89]);
  for (const m of masts) mast(m);
}
// Raised forecastle, lower gun deck and the captain's gallery, with the windows, the rail and the lanterns.
function hull(style) {
  const [, oak, dark] = colour(style, 0);
  path(
    ink,
    'M-236 -83 L-157 -80 L-141 -64 L83 -66 L120 -87 L159 -90 L177 -123 L225 -130 L232 -35 L216 -20 L205 2 Q21 33 -163 8 Q-211 -11 -236 -83Z',
    ink,
    5,
  );
  path(
    oak,
    'M-231 -80 L-158 -76 L-141 -60 L86 -61 L125 -84 L163 -86 L176 -113 L222 -118 L227 -38 L212 -23 L198 0 Q20 26 -158 5 Q-205 -20 -231 -80Z',
  );
  path(dark, 'M-213 -45 Q-15 -2 225 -53 L199 -3 Q31 24 -157 5 Q-191 -13 -213 -45Z');
  for (let i = 0; i < 4; i++)
    path(
      null,
      'M' + (-220 + 9 * i) + ' ' + (-60 + 12 * i) + 'Q17 ' + (-28 + i * 16) + ' ' + (222 - i * 3) + ' ' + (-66 + 13 * i),
      i === 1 ? brass : '#cc6635',
      i === 1 ? 5 : 1.5,
    );
  path(null, 'M-231 -79L-161 -75L-144 -59L90 -60L126 -81L169 -85L180 -112L221 -119', gold, 4);
  path(null, 'M-180 -8 Q0 39 213 -9', '#ffb23c', 3);
  for (let j = -6; j <= 6; j++) {
    const x = j * 26,
      y = -16 - (x * x) / 1620;
    o(x, y, 8, 8, brass);
    o(x, y, 6.4, 6.4, ink);
    o(x - 2, y - 1, 3, 3, '#81d4c7');
  }
  for (let j = 0; j < 4; j++) {
    const x = 125 + 24 * j,
      y = -77 - j * 6;
    box(ink, x, y - 3, 20, 29);
    box('#fb8a30', x + 3, y, 14, 19);
    box(pale, x + 3, y, 14, 10);
    l(rope, 2, [x + 10, y], [x + 10, y + 21]);
    l(rope, 2, [x, y + 10], [x + 20, y + 10]);
  }
  l(ink, 5, [185, -120], [181, -157]);
  l(teak, 2, [185, -120], [181, -157]);
  p(ink, [156, -110], [183, -144], [213, -144], [238, -116]);
  p('#2d8493', [162, -113], [185, -140], [210, -140], [231, -118]);
  l(brass, 3, [161, -112], [232, -116]);
  for (let j = -6; j < 4; j++) {
    const x = j * 22;
    l(dark, 4, [x, -59], [x, -75]);
  }
  l(ink, 5, [-133, -74], [73, -74]);
  l(brass, 2, [-133, -76], [73, -76]);
  path('#ffd669', 'M-208 -46L-248 -65L-239 -78L-269 -99Q-240 -119 -224 -94L-214 -107L-211 -85Q-191 -52 -171 -57L-181 -42Z');
  o(-244, -96, 4, 3, ink);
  for (const x of [-155, 94, 218]) {
    l(ink, 4, [x, -67], [x, -34]);
    box(ink, x - 7, -66, 14, 19);
    box('#ffb935', x - 5, -64, 10, 13);
    glow(x, -60, 23, gold, 0.46);
  }
}
// Only the wake, the pennants and the sails move by themselves; the rest is two pictures. sailing: under way, without the
// water around her and the gangplank.
export function packet(coastal, sailing = false, t = state.time, style = localSlot?.progress?.sunfin || 0) {
  g.save();
  if (!sailing) {
    g.translate(-235, -77);
    o(-3, 2, 250, 30, '#08172da3');
    g.beginPath();
    for (let i = 0; i < 22; i++) {
      const a = hash2(i, 43) * 6.283 + t * 0.124;
      const x = 214 * Math.cos(a) - 10,
        y = 26 * Math.sin(a) + 3;
      g.moveTo(x - 22, y + 1.5);
      g.lineTo(x - 4.5, y + Math.sin(i + t) * 1.5);
      g.lineTo(x + 6, y + 1.5);
    }
    g.strokeStyle = '#bdfff488';
    g.lineWidth = 1.3;
    g.stroke();
    g.scale(0.9, 0.75);
  }
  g.translate(0, 3 * Math.sin(t * 1.25));
  g.rotate(Math.sin(t * 0.94) * 0.009);
  // One ship serves both ports. Reverse her heading on the return sailing.
  if (coastal) g.scale(-1, 1);
  still('packet rigging', 600, 300, 335, rigging);
  for (const [x, y, s] of masts) {
    const top = topOf(y, s);
    wind(x + 3, top, colour(style, 1)[1], x, t);
    o(x, top, 5, 5, ink);
    o(x - 1, top - 1, 3.6, 3.6, gold);
  }
  for (let n = 0; n < 2; n++) {
    sail(-114, -202 + n * 50, 65 + n * 25, 47 + n * 10, '#ffd590', false, t, style);
    sail(125, -212 + n * 47, 70 + n * 16, 44 + n * 9, n ? '#e74c3d' : '#fcd787', !!n, t, style);
  }
  sail(-5, -275, 81, 51, '#ffd68c', false, t, style);
  sail(-5, -222, 108, 57, '#fff0b7', false, t, style);
  sail(-5, -161, 134, 87, '#e94737', true, t, style);
  wind(181, -156, '#257d92', 1, t);
  still('packet hull' + (style & 7), 560, 210, 170, () => hull(style));
  for (let i = -3; i <= 3; i++) {
    const u = i * 42,
      y = -37 - i * i * 0.73;
    o(u, y, 13, 11, ink);
    o(u, y, 10, 8, brass);
    l(ink, 13, [u, y], [u - 7, y + 10]);
    l('#616077', 8, [u, y], [u - 7, y + 9]);
    o(u - 7, y + 10, 8, 7, gold);
    o(u - 7, y + 10, 6, 5, ink);
  }
  g.restore();
  if (sailing) return;
  // Gangplank leading up to the near rail.
  p(ink, [-130, -44], [-173, -126], [-114, -126], [-59, -44]);
  for (let i = 0; i < 11; i++) {
    const x = -169 + i * 4.65,
      y = -126 + i * 7.58;
    box(i % 2 ? teak : '#df9153', x, y, 51 + i, 7);
  }
}
function timber(x, y, w, h, c = oak) {
  box(ink, x - 1, y - 1, w + 2, h + 2);
  box(c, x, y, w, h);
  box('#f3b262', x, y, w, 2);
}
// A course up or down the screen exposes the transom or cutwater and the full breadth of the sails.
export function packetEnd(t, approach, yaw, style = 0) {
  const [, oak, dark] = colour(style, 0);
  g.save();
  g.translate(0, 12);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    l(ink, 10, [0, -152], [s * 54, -13]);
    l(brass, 3, [0, -152], [s * 54, -13]);
    for (let i = 0; i < 8; i++) {
      const u = (i / 8 + t * 1.1) % 1;
      o(s * (52 + u * 21), 20 - 93 * u, 5 + 6 * u, 4 * (1 - u), '#caffffbf');
    }
  }
  path(oak, 'M-61 -35Q-73 31 0 68Q73 31 61 -35Z', ink, 5);
  path(dark, 'M-57 -4Q0 21 57 -4Q48 48 0 65Q-48 48 -57 -4', ink, 3);
  for (const h of [0, 9, 35]) path(null, 'M-57 ' + (h - 16) + ' Q0 ' + (h + 41) + ' 57 ' + (h - 16), h === 9 ? brass : gold, 3);
  for (let i = -3; i <= 3; i++) {
    const x = i * 13,
      y = 24 - i * i * 1.76;
    o(x, y, 6, 7, ink);
    o(x, y, 3, 4, approach ? '#62b5c8' : gold);
  }
  o(0, -32, 61, 33, ink);
  o(0, -32, 56, 29, teak);
  l(ink, 11, [0, -208], [0, -7]);
  l(brass, 5, [0, -208], [0, -7]);
  wind(0, -210, colour(style, 1)[1], 3, t);
  g.save();
  g.translate(yaw * 16, 0);
  for (const [y, w, h] of [
    [-178, 82, 35],
    [-140, 114, 40],
    [-96, 147, 65],
  ]) {
    l(ink, 7, [-w * 0.58, y], [w * 0.58, y]);
    l(brass, 3, [-w * 0.58, y], [w * 0.58, y]);
    sail(0, y, w, h, h > 50 ? '#e94737' : h > 35 ? '#fff0b7' : '#ffd68c', h > 50, t, style);
  }
  g.restore();
  if (approach) {
    p(ink, [-21, 0], [0, -26], [21, 0], [0, 75]);
    p(brass, [-17, 0], [0, -21], [17, 0], [0, 64]);
    p(pale, [-10, -2], [0, -15], [8, -2], [0, 11]);
    l(ink, 7, [0, 24], [0, 94]);
    l(gold, 3, [0, 24], [0, 94]);
  } else {
    path(oak, 'M-55 1L-45 -26Q0 -45 45 -26L55 1Q0 19 -55 1Z', ink, 4);
    for (let i = -2; i <= 2; i++) {
      const x = i * 16,
        y = i * i * 2 - 25;
      box(ink, x - 6, y, 12, 19);
      box(gold, x - 4, y + 2, 8, 14);
      box(oak, x - 1, y, 2, 19);
    }
    path(null, 'M-51 0 Q0 14 51 0', gold, 3);
  }
  g.restore();
}
function bollard(x, y) {
  box(ink, x - 8, y - 16, 16, 26);
  box(teak, x - 6, y - 16, 7, 25);
  o(x, y - 17, 9, 6, ink);
  o(x, y - 18, 7, 4, brass);
  o(x, y - 18, 4, 2.6, oak);
  for (const n of [-11, -7]) l(pale, 2, [x - 8, y + n], [x + 8, y + n]);
}
// Planks with their grain, the edge of the quay and its bollards.
function quay() {
  g.translate(QUAY_X, 0);
  for (let u = PIER.left - 20; u < 160; u += 19) {
    timber(u, 5 - PIER.half, 17, 2 * PIER.half - 6 + hash2(u, 23) * 6, hash2(u, 83) > 0.46 ? '#965236' : '#b66841');
    for (let i = 0; i < 5; i++) {
      const x = u + 2 + hash2(u, i + 14) * 13,
        y = -57 + hash2(i, u) * 102;
      l('#38152164', 1.2, [x, y], [x + 1, y + 22]);
    }
    for (const y of [-51, 56]) o(u + 8, y, 2, 2, ink);
  }
  for (let j = 0; j < 4; j++) timber(-313, 67 + j * 8, 450, 7, j % 2 ? oak : '#784035');
  for (let j = 0; j < 6; j++) {
    const x = -288 + j * 82;
    bollard(x, 69);
    if (j < 5) path(null, 'M' + x + ' 59q38 23 82 0', '#ebbc70', 3);
  }
  for (const x of [-289, -214]) bollard(x, -53);
  for (const x of [56, 108]) {
    bollard(x, -57);
    bollard(x, 57);
  }
}
const QUAY_X = 75; // the quay reaches further to the left of the ferry's sign than to the right
export function landing(coastal) {
  g.save();
  g.translate(-QUAY_X, 0);
  still('ferry quay', 510, 190, 86, quay);
  g.translate(QUAY_X, 0);
  for (let j = 0; j < 3; j++) l(rope, 4, [-289 + j * 75, -65], [-336 + j * 75, -113 + Math.sin(state.time) * 2]);
  if (!player.voyage) packet(coastal);
  const x = 41;
  l(ink, 9, [x, -11], [x, -101]);
  l('#bc773b', 4, [x, -11], [x, -101]);
  l(ink, 7, [x - 45, -85], [x + 40, -85]);
  box(ink, x - 29, -78, 58, 42);
  box('#166572', x - 25, -74, 50, 34);
  p(gold, [x - 12, -67], [x + 15, -57], [x - 12, -46]);
  glow(x, -105, 27, '#ffb633', 0.56);
  o(x, -105, 8, 10, gold);
  plaque(player.voyage ? 'E · LAND' : coastal ? 'SUNFIN · SALTWIND' : 'SUNFIN · VESPERRA', -49, 46, '#b7ffec');
  g.restore();
}
export function buildingStocks() {
  for (let i = -3; i <= 3; i++) {
    const x = i * 47;
    l(ink, 17, [x - 19, 2], [x + 19, -73]);
    l(teak, 10, [x - 19, 2], [x + 19, -73]);
    l(ink, 17, [x + 19, 2], [x - 19, -73]);
    l(oak, 10, [x + 19, 2], [x - 19, -73]);
  }
  path(dark, 'M-189 -150 Q-30 -120 178 -147 L149 -68 Q4 -37 -134 -69Z', ink, 5);
  for (let i = 0; i < 12; i++) {
    const x = -181 + i * 32,
      y = -149 + 24 * Math.sin((Math.PI * i) / 11);
    path(null, 'M' + x + ' ' + y + ' q' + -x * 0.07 + ' -45 ' + -x * 0.115 + ' -56', ink, 14);
    path(null, 'M' + x + ' ' + y + ' q' + -x * 0.07 + ' -45 ' + -x * 0.115 + ' -56', teak, 8);
    l(oak, 11, [x, y], [x * 0.73, -65 + 14 * Math.sin((Math.PI * i) / 11)]);
  }
  for (let j = 0; j < 4; j++)
    path(
      null,
      'M' + (-188 + j * 8) + ' ' + (-146 + j * 20) + 'Q-12 ' + (-100 + j * 23) + ' ' + (182 - j * 8) + ' ' + (-146 + j * 20),
      brass,
      5,
    );
  l(ink, 6, [-109, -115], [-81, -37], [156, -37]);
}
