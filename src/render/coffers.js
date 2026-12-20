// Treasure cut from local materials. Lids swing on the back rail, with only the two resting poses cached.
import { stillCanvas } from './canvas.js';
import { chestTier } from '../world/chests.js';
import { rarityColors } from '../items/gear.js';

const stock = [
  // width, depth, height, roof profile (fraction of depth, height), plank, shadow, lip, metal, dark metal
  {
    w: 32,
    d: 17,
    h: 13,
    roof: [
      [0, 4],
      [1, 4],
    ],
    timber: '#b97036',
    dark: '#512d20',
    light: '#f1b75e',
    rim: '#a7a59a',
    edge: '#424247',
  },
  {
    w: 36,
    d: 19,
    h: 14,
    roof: [
      [0, 3],
      [0.17, 7],
      [0.45, 9],
      [0.72, 8],
      [0.91, 5],
      [1, 3],
    ],
    timber: '#964427',
    dark: '#3e1e21',
    light: '#e98842',
    rim: '#b4c0c3',
    edge: '#324054',
  },
  {
    w: 41,
    d: 20,
    h: 16,
    roof: [
      [0, 4],
      [0.24, 10],
      [0.72, 10],
      [1, 4],
    ],
    timber: '#336970',
    dark: '#112d36',
    light: '#78c9b9',
    rim: '#ebae4f',
    edge: '#74392b',
  },
  {
    w: 40,
    d: 22,
    h: 17,
    roof: [
      [0, 3],
      [0.4, 13],
      [0.57, 13],
      [1, 3],
    ],
    timber: '#464697',
    dark: '#151637',
    light: '#9f98ed',
    rim: '#c6ecff',
    edge: '#486587',
  },
  {
    w: 45,
    d: 23,
    h: 18,
    roof: [
      [0, 5],
      [0.22, 9],
      [0.34, 14],
      [0.68, 14],
      [0.84, 8],
      [1, 5],
    ],
    timber: '#842552',
    dark: '#280e28',
    light: '#ec5571',
    rim: '#ffce62',
    edge: '#833f28',
  },
];
const ink = '#211622',
  brass = '#f0b348',
  sun = '#fff0ad';
const resting = new Map(),
  hinges = new WeakMap();
function poly(p, points, fill, stroke = null, width = 1) {
  p.beginPath();
  for (const [x, y] of points) p.lineTo(x, y);
  p.closePath();
  p.fillStyle = fill;
  p.fill();
  if (stroke) {
    p.strokeStyle = stroke;
    p.lineWidth = width;
    p.stroke();
  }
}
function oval(p, x, y, rx, ry, color) {
  p.fillStyle = color;
  p.beginPath();
  p.ellipse(x, y, rx, ry, 0, 0, 6.284);
  p.fill();
}
function fade(p, x, y, u, v, ...colors) {
  const g = p.createLinearGradient(x, y, u, v);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  return g;
}
function jewel(p, x, y, r, color, gold) {
  const a = [x, y - r * 1.3],
    b = [x + r, y],
    d = [x - r, y],
    m = [x, y + 0.2],
    e = [x, y + r * 1.3];
  poly(p, [a, b, e, d], color, ink, 3);
  poly(p, [a, b, e, d], color, gold, 1.4);
  poly(p, [a, d, m], '#ffffffaa');
  poly(p, [m, b, e], '#170d40a8');
  poly(p, [m, e, d], '#2b0d3750');
}
function model(p, t, rarity, lifted) {
  const { w, d, h, roof, timber, dark, light, rim, edge } = stock[t],
    a = w / 2,
    b = d / 2,
    metal = fade(p, -a, -h, a, -h + 7, edge, rim, '#ffffdc', rim, edge, rim),
    grain = fade(p, 0, 3 - h, 0, 6, dark, timber, timber, dark),
    gem = rarity === 'Common' ? (t === 4 ? '#ed474a' : t === 3 ? '#48ede2' : '#ffab28') : rarityColors[rarity],
    at = (x, y, z) => [x - 0.35 * y, 0.12 * x + 0.52 * y - z],
    face = (x, z) => at(x, b, z),
    front = (l, r, lo, hi) => [face(l, lo), face(l, hi), face(r, hi), face(r, lo)],
    side = (lo, hi) => [at(a, b, lo), at(a, -b, lo), at(a, -b, hi), at(a, b, hi)],
    top = (inset, z) =>
      [
        [-a + inset, -b + inset],
        [a - inset, -b + inset],
        [a - inset, b - inset],
        [-a + inset, b - inset],
      ].map(([x, y]) => at(x, y, z));
  p.lineJoin = 'round';
  oval(p, 0, 2, a + 5, b + 2, '#100b1840');
  oval(p, 1, 2, a + 2, b, '#10091677');
  poly(p, top(-1, -0.4), '#170b1a99');

  // Iron shoes, raised stave walls and bolted straps.
  poly(p, side(0, h), dark, ink, 1.9);
  poly(p, front(-a, a, 0, h), grain, ink, 1.9);
  for (let z = 4; z < h; z += 4.5) {
    poly(p, front(-a, a, z, z + 0.8), '#25112389');
    poly(p, front(-a, a, z - 0.6, z), light + '74');
    poly(p, side(z, z + 0.8), '#140b1d75');
    poly(p, [face(-a + 2, z + 2), face(-a / 2, z + 2.6), face(-a / 3, z + 2.4)], light + '80');
  }
  const rails = t === 0 ? [a - 4] : t === 4 ? [a - 1, a - 6] : [a - 2];
  for (const sign of [-1, 1]) {
    for (const rail of rails) {
      const x = sign * rail,
        width = t === 0 ? 1 : 1.9;
      poly(p, front(x - width, x + width, 0.35, h), edge, ink, 0.9);
      poly(p, front(x - width + 0.1, x + width - 0.8, 1.6, h), rim);
      for (const z of [3.8, h - 3.1]) oval(p, ...face(x, z), 0.73, 0.85, ink);
    }
    if (t >= 2) {
      const x = sign * (a - 1);
      poly(p, [face(x, 9), face(x + 3 * sign, -1), face(x - 4 * sign, -1), face(x - 8 * sign, 3)], metal, ink);
      poly(p, [face(x, 6), face(x, 0), face(x - 5 * sign, 2)], edge);
      // Cross braces, star rays and carved feather scrolls.
      const n = t - 1;
      for (let i = 0; i < n; i++) {
        const reach = sign * (a - 5 - i * 2),
          z = h - 3.5 - i * 3;
        poly(
          p,
          [face(sign * 2, h - 7 - i), face(reach, z), face(reach - sign, z - 2), face(sign * 4, h - 10 - i)],
          rim,
          edge,
          0.65,
        );
      }
    }
  }
  if (t > 0) {
    poly(p, side(0.3, 2.6), edge, ink, 0.7);
    poly(p, front(-a, a, 0.3, 2.6), metal, ink, 0.7);
    const [sx, sy] = at(a, 0, h - 5);
    oval(p, sx, sy, 2.6, 3.4, rim);
    oval(p, sx, sy - 0.4, 1.65, 2.1, ink);
  }
  // The hollow remains after the treasure is taken.
  poly(p, top(0, h), t ? metal : light, ink, 1.6);
  poly(p, top(2, h), fade(p, 0, -h - b * 0.5, 0, -h + b * 0.5, dark, '#100b1d', '#2e1028'), ink);

  // Project the hinged lid and draw just the roof panels visible to the camera.
  const angle = lifted * 1.86,
    cos = Math.cos(angle),
    sin = Math.sin(angle),
    hinge = (x, u, z) => at(x, -b + u * d * cos - z * sin, h + u * d * sin + z * cos),
    strip = (l, r, q, e) => [hinge(l, ...q), hinge(r, ...q), hinge(r, ...e), hinge(l, ...e)],
    profile = [[0, 0], ...roof, [1, 0]];
  if (angle > 0.51) {
    poly(p, strip(-a, a, [0, 0], [1, 0]), dark, ink, 1.5);
    poly(p, strip(2 - a, a - 2, [0.12, 0], [0.89, 0]), fade(p, 0, -h - d, 0, -h, timber, dark), edge, 0.9);
    for (const sign of [-1, 1]) {
      const x = sign * a * 0.68;
      poly(p, strip(x - 1, x + 1, [0, 0], [1, 0]), edge, ink, 0.55);
      oval(p, ...hinge(x, 0.8, 0), 0.92, 0.9, rim);
    }
  }
  poly(
    p,
    profile.map((q) => hinge(a, ...q)),
    dark,
    ink,
    1.5,
  );
  for (let i = 1; i < profile.length; i++) {
    const q = profile[i - 1],
      e = profile[i],
      [x1, y1] = hinge(0, ...q),
      [x2, y2] = hinge(0, ...e);
    if (y2 - y1 <= 0.12 * (x2 - x1)) continue;
    const panel = i === profile.length - 1 ? edge : fade(p, 0, y1, 0, y2, light, timber, dark);
    poly(p, strip(-a, a, q, e), panel, ink, 0.95);
    if (!t && i === 2) {
      for (const u of [0.28, 0.61]) poly(p, strip(-a, a, [u, 4], [u + 0.07, 4]), dark);
    }
    for (const sign of [-1, 1]) {
      for (const rail of rails) {
        const x = rail * sign,
          v = t ? 1.85 : 1;
        poly(p, strip(x - v, x + v, q, e), i === profile.length - 1 ? edge : rim, ink, 0.5);
        poly(p, strip(x - v, x - v + 0.6, q, e), '#fff9cfb0');
      }
    }
    if (t >= 2) poly(p, strip(-2.3, 2.3, q, e), metal, edge, 0.7);
  }
  // Silver wing feathers mark a star vault. Crown reliquaries have a gold diadem above the lock.
  if (t >= 3 && angle < 1.25) {
    for (const sign of [-1, 1]) {
      const fin = (x, z) => hinge(sign * x, 0.57, z);
      if (t === 3) {
        for (let i = 0; i < 3; i++) {
          const root = fin(8 + 2 * i, 5),
            edgePoint = fin(26 - i, 11 + 3.8 * i),
            inner = fin(16, 6 + 3 * i);
          poly(p, [root, fin(22, 5 + i * 3), edgePoint, inner], rim, ink, 1.1);
          poly(p, [root, fin(22, 5 + i * 3), edgePoint], edge);
        }
      } else {
        poly(p, [fin(0, 6), fin(16, 6), fin(21, 23), fin(13, 14), fin(9, 20), fin(5, 13), fin(0, 19)], rim, ink, 1.25);
        poly(p, [fin(16, 6), fin(21, 23), fin(13, 14), fin(9, 20), fin(10, 9)], edge);
        poly(p, [fin(7, 12), fin(9, 16), fin(13, 13)], gem);
        oval(p, ...fin(21, 23), 1.5, 1.5, ink);
        oval(p, ...fin(21, 23), 0.95, 0.95, sun);
      }
    }
    jewel(p, ...hinge(0, 0.53, t === 4 ? 20 : 15), t === 4 ? 5.5 : 4.4, gem, rim);
  }
  if (angle < 0.8) {
    const [x, y] = hinge(0, 1, 0);
    if (t < 2 && rarity === 'Common') {
      poly(
        p,
        [
          [x - 3, y - 3],
          [x + 3, y - 3],
          [x + 3, y + 2],
          [x, y + 5],
          [x - 3, y + 2],
        ],
        brass,
        ink,
        1.4,
      );
      oval(p, x, y, 0.95, 1.25, ink);
      poly(
        p,
        [
          [x, y],
          [x - 1, y + 2.3],
          [x + 1, y + 2.3],
        ],
        ink,
      );
    } else jewel(p, x, y, t < 2 ? 3.6 : 4.75, gem, rim);
  }
}
function gleam(p, x, y, size, color) {
  poly(
    p,
    [
      [x, y - size],
      [x + 0.19 * size, y - 0.15 * size],
      [x + 0.74 * size, y],
      [x + 0.15 * size, y + 0.14 * size],
      [x, y + size],
      [x - 0.16 * size, y + 0.15 * size],
      [x - 0.74 * size, y],
      [x - 0.16 * size, y - 0.14 * size],
    ],
    color,
  );
}
// The opening comes from an observed closed → opened transition, so loading or revisiting a chest never replays it.
export function drawCoffer(p, c, opened, guards, time) {
  const t = chestTier(c),
    { rarity } = c,
    { h, w } = stock[t];
  let view = hinges.get(c);
  if (!view) {
    view = { open: opened, at: -100 };
    hinges.set(c, view);
  }
  if (opened !== view.open) {
    view.open = opened;
    view.at = opened ? time : -100;
  }
  const age = time - view.at,
    color = rarity === 'Common' ? sun : rarityColors[rarity];
  p.save();
  p.translate(0, 4);
  if (opened && age >= 0 && age < 0.47) {
    const k = age / 0.47,
      lift = 1 - (1 - k) ** 3 + Math.sin(k * Math.PI) * 0.055;
    model(p, t, rarity, lift);
  } else {
    const key = t + (opened ? 'empty' : rarity);
    let image = resting.get(key);
    if (!image) {
      // Render at double density, including the full sweep of the lid on the tallest reliquary.
      image = stillCanvas(176, 168);
      const g = image.getContext('2d');
      g.scale(2, 2);
      g.translate(44, 64);
      model(g, t, rarity, opened ? 1 : 0);
      resting.set(key, image);
    }
    p.drawImage(image, -44, -64, 88, 84);
  }
  if (opened && age >= 0 && age < 0.8) {
    const k = age / 0.8,
      fadeOut = Math.sin(Math.PI * k);
    p.globalAlpha *= fadeOut;
    const glow = p.createRadialGradient(0, -h, 0, 0, -h, 28);
    glow.addColorStop(0, color + 'cf');
    glow.addColorStop(1, color + '00');
    oval(p, 0, -h, 27, 26, glow);
    for (let i = -3; i <= 3; i++) {
      const f = k * (1 + 0.05 * Math.abs(i)),
        x = i * (2 + f * 7),
        y = -h - (i % 2 ? 36 : 47) * f + k * k * 20;
      gleam(p, x, y, (i % 2 ? 3 : 5) * fadeOut, color);
    }
  }
  if (!opened) {
    const top = [-22, -27, -30, -42, -46][t];
    if (guards) {
      p.font = 'bold 10px system-ui';
      p.textAlign = 'center';
      const text = 'SEALED · ' + guards;
      p.lineWidth = 3;
      p.lineJoin = 'round';
      p.strokeStyle = '#190f19ec';
      p.strokeText(text, 0, top - 6);
      p.fillStyle = '#ffe1ae';
      p.fillText(text, 0, top - 6);
    }
    const u = (time * 0.52 + c.legacyId * 0.095) % 1;
    if (u < 0.57) {
      const q = Math.sin((Math.PI * u) / 0.57);
      gleam(p, -w * 0.32, top + 5 - u * 8, (t > 1 ? 6 : 4) * q, color);
    }
  }
  p.restore();
}
