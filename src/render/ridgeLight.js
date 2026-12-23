// Grade the regional sheets on decode. Only the hot fissures animate while playing.
import { hash2 } from '../core/math.js';
import { stillCanvas } from './canvas.js';

const sat = (v) => Math.max(0, Math.min(1, v));
const tileWidth = 784;
const tileHeight = 384;
let scratch;
// Lays the picture's own relief over it, in grey: brighter where a pixel stands out from the four around it, darker where it
// lies below them. Nothing along its outline.
function remap(g, image, x, y, width, height) {
  scratch ??= stillCanvas(tileWidth, tileHeight).getContext('2d', { willReadFrequently: true });
  const w = Math.min(width, tileWidth),
    h = Math.min(height, tileHeight);
  scratch.clearRect(0, 0, tileWidth, tileHeight);
  scratch.imageSmoothingQuality = 'high';
  scratch.drawImage(image, x, y, width, height, 0, 0, w, h);
  const picture = scratch.getImageData(0, 0, w, h),
    { data } = picture,
    row = w * 4,
    solid = (pixel) => data[pixel + 3] >= 250;
  // The result goes into the red channel: the green of the pixels around is still needed.
  for (let j = 0; j < h; j++)
    for (let i = 0, at = j * row; i < w; i++, at += 4) {
      const inside = i > 0 && i < w - 1 && j > 0 && j < h - 1;
      if (!inside || !solid(at) || !solid(at - 4) || !solid(at + 4) || !solid(at - row) || !solid(at + row)) {
        data[at] = 0;
        continue;
      }
      const around = (data[at - 3] + data[at + 5] + data[at + 1 - row] + data[at + 1 + row]) * 0.25;
      data[at] = 128 + Math.min(34, Math.max(-30, (data[at + 1] - around) * 1.1));
    }
  for (let at = 0; at < data.length; at += 4) {
    if (data[at]) data[at + 1] = data[at + 2] = data[at];
    else data[at + 3] = 0;
  }
  scratch.putImageData(picture, 0, 0);
  g.globalCompositeOperation = 'overlay';
  g.drawImage(scratch.canvas, 0, 0, w, h, 0, 0, width, height);
}
// Violet rock under bright rime: the hues of the sheet are replaced, its light and shade kept.
export function enhance(g, pad, width, height) {
  const picture = g.getImageData(pad, pad, width, height),
    { data } = picture;
  for (let j = 0; j < height; j++) {
    const foot = Math.max(0, j / height - 0.58) / 0.42, // 0 down to three fifths of the height, 1 at the bottom
      dim = 1 - 0.57 * foot * foot,
      crown = Math.max(0, 1 - (1.55 * j) / height);
    for (let at = j * width * 4, end = at + width * 4; at < end; at += 4) {
      if (!data[at + 3]) continue;
      const red = data[at],
        green = data[at + 1],
        blue = data[at + 2],
        cold = sat((blue - red - 5) / 65),
        ice = cold * cold * (3 - 2 * cold),
        moss = sat((green - red - 27) / 58),
        grey = (red + 2 * green + blue) * 0.25,
        glare = Math.max(0, grey - 221) * (1 + 0.93 * crown);
      data[at] = (11 + grey * (0.54 + 0.31 * (1 - ice)) - 28 * moss + 0.57 * glare) * dim;
      data[at + 1] = (grey * (0.28 + 0.28 * ice + 0.37 * moss) + glare * 1.84) * dim;
      data[at + 2] = (14 + grey * (0.4 + 0.61 * ice) + glare * 1.3 + 14 * moss) * dim;
    }
  }
  g.putImageData(picture, pad, pad);
}
// The wet grey-green of the Drowned Hollow.
export function grade(g, pad, width, height) {
  const picture = g.getImageData(pad, pad, width, height),
    { data } = picture;
  for (let at = 0; at < data.length; at += 4) {
    if (!data[at + 3]) continue;
    const grey = data[at] * 0.28 + data[at + 1] * 0.59 + data[at + 2] * 0.13,
      moss = sat((data[at + 1] - data[at + 2] - 5) / 39),
      glare = Math.max(0, grey - 146);
    data[at] = 3 + grey * (0.47 - 0.24 * moss) + glare * 0.52;
    data[at + 1] = 7 + grey * (0.69 + 0.24 * moss) + glare * 0.49;
    data[at + 2] = 13 + grey * (0.78 - 0.14 * moss) + glare * 0.22;
  }
  g.putImageData(picture, pad, pad);
}
const magmaFissures = [
  [858, 90, 874, 96, 889, 96, 901, 103, 916, 108, 932, 106, 943, 114, 955, 109, 970, 108, 984, 100, 995, 91],
  [943, 116, 938, 130, 929, 138, 916, 145, 912, 161, 911, 167, 892, 175],
  [
    802, 239, 786, 245, 766, 253, 752, 262, 750, 279, 739, 291, 727, 301, 722, 314, 736, 322, 761, 331, 777, 340, 756, 354, 738,
    363, 731, 374, 718, 379, 709, 392, 686, 405,
  ],
  [742, 166, 733, 183, 734, 200, 741, 220],
];
const shadowFissures = [
  [376, 87, 353, 110, 339, 115, 319, 126],
  [
    401, 210, 409, 223, 425, 257, 449, 269, 475, 279, 467, 320, 489, 332, 512, 357, 521, 384, 535, 394, 540, 403, 558, 411, 579,
    428,
  ],
  [280, 340, 308, 349, 339, 362, 348, 368, 365, 370, 382, 375, 393, 399],
  [332, 60, 327, 75, 316, 84],
];
// The faces with fire in them: their fissures, in pixels of the picture, and the sparks over the crater around x, from y up.
const FIRES = {
  fire: { fissures: magmaFissures, widths: [10, 6, 4.2, 2.6], sparks: 10, x: 924, spread: 144, y: 95 },
  cone: { fissures: shadowFissures, widths: [3, 5.2, 3, 1.8], sparks: 5, x: 347, spread: 47, y: 101 },
};
export const burns = (face) => face in FIRES;
function traceLight(g, { fissures, widths }) {
  g.globalCompositeOperation = 'lighter';
  g.lineJoin = 'round';
  g.lineCap = 'round';
  for (const [width, colour] of [
    [6, '#f61d0912'],
    [3, '#ff300a21'],
    [1.4, '#e4270940'],
    [0.72, '#ff690f82'],
    [0.35, '#ffbc327d'],
  ]) {
    g.strokeStyle = colour;
    for (const [n, line] of fissures.entries()) {
      if (width > 1) {
        g.lineWidth = width * widths[n];
        g.beginPath();
        for (let i = 0; i < line.length; i += 2) g.lineTo(line[i], line[i + 1]);
        g.stroke();
        continue;
      }
      // The hot core is thicker in some places than in others.
      for (let i = 2; i < line.length; i += 2) {
        g.lineWidth = width * widths[n] * (0.5 + hash2(n + 1, i) * 1.15);
        g.beginPath();
        g.moveTo(line[i - 2], line[i - 1]);
        g.lineTo(line[i], line[i + 1]);
        g.stroke();
      }
    }
  }
}
// The relief, then the wash of its stone (stops from top to bottom, see ridgeArt.js) and its fissures.
export function stampSheet(g, image, x, y, width, height, wash, face) {
  g.save();
  remap(g, image, x, y, width, height);
  g.globalCompositeOperation = 'source-atop';
  if (wash) {
    const fall = g.createLinearGradient(0, 0, 0, height);
    for (const [at, colour] of wash) fall.addColorStop(at, colour);
    g.fillStyle = fall;
    g.fillRect(0, 0, width, height);
  }
  if (burns(face)) traceLight(g, FIRES[face]);
  g.restore();
}
// A light that runs down each fissure, and the sparks.
export function seams(g, face, time) {
  const { fissures, sparks, x, spread, y } = FIRES[face],
    alpha = g.globalAlpha;
  g.fillStyle = '#fff0a3';
  for (const [n, line] of fissures.entries()) {
    const age = (time * (n === 2 ? 0.11 : 0.21) + n * 0.374) % 1,
      along = age * (line.length / 2 - 1),
      i = Math.floor(along) * 2,
      k = along - i * 0.5,
      u = line[i] * (1 - k) + line[i + 2] * k,
      v = line[i + 1] * (1 - k) + line[i + 3] * k;
    g.globalAlpha = alpha * 0.87 * Math.sin(age * Math.PI);
    g.fillRect(u - 1.5, v - 1.7, 3, 3.4);
  }
  for (let n = 0; n < sparks; n++) {
    const age = (time * (0.37 + (n % 4) * 0.025) + n * 0.468) % 1,
      u = x + spread * (hash2(4, n) - 0.5) + 7 * Math.sin(time * 2.3 + n) * age,
      v = y - age * (64 + hash2(6, n) * 44);
    g.globalAlpha = alpha * (1 - age) * 0.94;
    g.fillStyle = n % 3 === 1 ? '#fff6a8' : '#ff9316';
    g.fillRect(u, v, 1.6 + (n % 2), 3.7 - 1.4 * age);
  }
  g.globalAlpha = alpha;
}
