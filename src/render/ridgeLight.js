// Grade the regional sheets on decode. Only the hot fissures animate while playing.
import { hash2 } from '../core/math.js';
import { stillCanvas } from './canvas.js';

const tileWidth = 784;
const tileHeight = 384;
let scratch;
function remap(g, image, x, y, width, height) {
  scratch ??= stillCanvas(tileWidth, tileHeight).getContext(`2d`, { willReadFrequently: true });
  let o = Math.min(width, tileWidth),
    s = Math.min(height, tileHeight);
  scratch.clearRect(0, 0, tileWidth, tileHeight);
  scratch.imageSmoothingQuality = `high`;
  scratch.drawImage(image, x, y, width, height, 0, 0, o, s);
  let c = scratch.getImageData(0, 0, o, s),
    l = c.data,
    u = o * 4;
  for (let e = 0; e < s; e++)
    for (let t = 0, n = e * u; t < o; t++, n += 4) {
      if (
        t === 0 ||
        t === o - 1 ||
        e === 0 ||
        e === s - 1 ||
        l[n + 3] < 250 ||
        l[n - 1] < 250 ||
        l[n + 7] < 250 ||
        l[n - u + 3] < 250 ||
        l[n + u + 3] < 250
      ) {
        l[n] = 0;
        continue;
      }
      let r = l[n + 1],
        i = (l[n - 3] + l[n + 5] + l[n + 1 - u] + l[n + 1 + u]) * 0.25;
      l[n] = 128 + Math.min(34, Math.max(-30, (r - i) * 1.1));
    }
  for (let e = 0; e < l.length; e += 4) l[e] ? (l[e + 1] = l[e + 2] = l[e]) : (l[e + 3] = 0);
  scratch.putImageData(c, 0, 0);
  g.globalCompositeOperation = `overlay`;
  g.drawImage(scratch.canvas, 0, 0, o, s, 0, 0, width, height);
}
export function enhance(g, pad, width, height) {
  let i = g.getImageData(pad, pad, width, height),
    a = i.data;
  for (let e = 0; e < height; e++) {
    let t = Math.max(0, e / height - 0.58) / 0.42,
      i = 1 - 0.57 * t * t,
      o = Math.max(0, 1 - (1.55 * e) / height);
    for (let t = e * width * 4, r = t + width * 4; t < r; t += 4) {
      if (!a[t + 3]) continue;
      let e = a[t],
        n = a[t + 1],
        r = a[t + 2],
        s = Math.max(0, Math.min(1, (r - e - 5) / 65)),
        c = s * s * (3 - 2 * s),
        l = Math.max(0, Math.min(1, (n - e - 27) / 58)),
        u = (e + 2 * n + r) * 0.25,
        d = Math.max(0, u - 221) * (1 + 0.93 * o),
        f = 1 - c;
      a[t] = (11 + u * (0.54 + 0.31 * f) - 28 * l + 0.57 * d) * i;
      a[t + 1] = (u * (0.28 + 0.28 * c + 0.37 * l) + d * 1.84) * i;
      a[t + 2] = (14 + u * (0.4 + 0.61 * c) + d * 1.3 + 14 * l) * i;
    }
  }
  g.putImageData(i, pad, pad);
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
function traceLight(g, lines, widths) {
  g.globalCompositeOperation = `lighter`;
  g.lineJoin = `round`;
  g.lineCap = `round`;
  for (let [r, i] of [
    [6, `#f61d0912`],
    [3, `#ff300a21`],
    [1.4, `#e4270940`],
    [0.72, `#ff690f82`],
    [0.35, `#ffbc327d`],
  ]) {
    g.strokeStyle = i;
    for (let i = 0; i < lines.length; i++) {
      let a = lines[i],
        o = widths[i];
      if (r > 1) {
        g.beginPath();
        g.lineWidth = r * o;
        g.moveTo(a[0], a[1]);
        for (let t = 2; t < a.length; t += 2) g.lineTo(a[t], a[t + 1]);
        g.stroke();
      } else
        for (let t = 2; t < a.length; t += 2)
          ((g.lineWidth = r * o * (0.5 + hash2(i + 1, t) * 1.15)),
            g.beginPath(),
            g.moveTo(a[t - 2], a[t - 1]),
            g.lineTo(a[t], a[t + 1]),
            g.stroke());
    }
  }
}
export function stampSheet(g, image, x, y, width, height, face) {
  g.save();
  remap(g, image, x, y, width, height);
  g.globalCompositeOperation = `source-atop`;
  let s = [`basalt`, `spire`, `notch`, `columns`].includes(face);
  if (s || face === `alpine` || face === `slate`) {
    let t = g.createLinearGradient(0, 0, 0, height);
    t.addColorStop(0, s ? `#18134551` : `#26204925`);
    t.addColorStop(0.55, s ? `#08042069` : `#0d0a2739`);
    t.addColorStop(1, s ? `#05011884` : `#0d091d58`);
    g.fillStyle = t;
    g.fillRect(0, 0, width, height);
  } else if (face === `fire` || face === `cone`) {
    let t = g.createLinearGradient(0, 0, 0, height);
    t.addColorStop(0, `#aa270614`);
    t.addColorStop(0.5, `#710e031f`);
    t.addColorStop(1, `#27051a34`);
    g.fillStyle = t;
    g.fillRect(0, 0, width, height);
    face === `fire` ? traceLight(g, magmaFissures, [10, 6, 4.2, 2.6]) : traceLight(g, shadowFissures, [3, 5.2, 3, 1.8]);
  }
  g.restore();
}
export function seams(g, face, time) {
  let r = face === `fire`,
    i = r ? magmaFissures : shadowFissures,
    a = g.globalAlpha;
  g.fillStyle = `#fff0a3`;
  for (let t = 0; t < i.length; t++) {
    let r = i[t],
      o = (time * (t === 2 ? 0.11 : 0.21) + t * 0.374) % 1,
      s = o * (r.length / 2 - 1),
      c = Math.floor(s) * 2,
      l = s - c * 0.5,
      u = r[c] * (1 - l) + r[c + 2] * l,
      d = r[c + 1] * (1 - l) + r[c + 3] * l;
    g.globalAlpha = a * 0.87 * Math.sin(o * Math.PI);
    g.fillRect(u - 1.5, d - 1.7, 3, 3.4);
  }
  for (let t = 0; t < (r ? 10 : 5); t++) {
    let i = (time * (0.37 + (t % 4) * 0.025) + t * 0.468) % 1,
      o = (r ? 924 : 347) + (r ? 144 : 47) * (hash2(4, t) - 0.5) + 7 * Math.sin(time * 2.3 + t) * i,
      s = (r ? 95 : 101) - i * (64 + hash2(6, t) * 44);
    g.globalAlpha = a * (1 - i) * 0.94;
    g.fillStyle = t % 3 == 1 ? `#fff6a8` : `#ff9316`;
    g.fillRect(o, s, 1.6 + (t % 2), 3.7 - 1.4 * i);
  }
  g.globalAlpha = a;
}
export function grade(g, pad, width, height) {
  let i = g.getImageData(pad, pad, width, height),
    a = i.data;
  for (let e = 0; e < a.length; e += 4) {
    if (!a[e + 3]) continue;
    let t = a[e] * 0.28 + a[e + 1] * 0.59 + a[e + 2] * 0.13,
      n = Math.min(1, Math.max(0, (a[e + 1] - a[e + 2] - 5) / 39)),
      r = Math.max(0, t - 146);
    a[e] = 3 + t * (0.47 - 0.24 * n) + r * 0.52;
    a[e + 1] = 7 + t * (0.69 + 0.24 * n) + r * 0.49;
    a[e + 2] = 13 + t * (0.78 - 0.14 * n) + r * 0.22;
  }
  g.putImageData(i, pad, pad);
}
