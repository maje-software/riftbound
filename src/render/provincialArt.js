// Buildings and trade details for the country districts. Local origin at the middle of the front doorstep.
import { wash, shape, box, line, gem, arch, light, ledge, facade, pennon, roof, dome, oval, sign } from './masonry.js';
import { seal } from './heraldry.js';

const beam = '#553532',
  wood = '#956348',
  woodLight = '#e2af69';

// ---- What the kept pictures share with the parts that move (workday).
const TOWER = { walls: 115, rail: 26, roof: 60, dome: 51 },
  UPPER = { foot: 56, walls: 69, dome: 40 }; // the upper house of a mill and of an observatory
const isTall = ({ type }) => type === 'post' || type === 'hall',
  isCivic = ({ type }) => type === 'inn' || type === 'post' || type === 'watch',
  wallsOf = (b) => (isTall(b) ? 107 : isCivic(b) ? 80 : 55 + (b.seed % 3) * 5),
  roofOf = (b) => (isTall(b) ? 71 : 53);
// The mouth of a building's chimney; undefined where no fire burns.
function flueOf(b) {
  const { type, w, seed } = b;
  if (['forge', 'glass', 'inn'].includes(type) || (type === 'house' && seed % 3 === 2))
    return { x: -w * 0.26, y: -wallsOf(b) - 72 };
}

function cask(g, x, y, r) {
  const h = r * 2.3;
  shape(
    g,
    wash(g, x - r, y, x + r, y, beam, woodLight, wood, beam),
    beam,
    x - r * 0.8,
    y,
    x - r,
    y - h * 0.5,
    x - r * 0.8,
    y - h,
    x + r * 0.8,
    y - h,
    x + r,
    y - h * 0.5,
    x + r * 0.8,
    y,
  );
  oval(g, x, y - h, r * 0.82, r * 0.38, woodLight, beam);
  for (const t of [0.24, 0.72]) line(g, '#392c33', 3, x - r, y - h * t, x, y - h * t + 2, x + r, y - h * t);
}

function cloth(g, m, w, y, h) {
  const count = 7;
  for (let i = 0; i < count; i++) {
    const a = w * (i / count - 0.5),
      b = a + w / count,
      c = i % 2 === 0 ? m.cloth : m.light;
    shape(g, c, m.ink, a * 0.83, y, b * 0.83, y, b, y + h, a, y + h);
    shape(g, c, m.ink, a, y + h, b, y + h, b - 2, y + h + 8, (a + b) * 0.5, y + h + 11, a + 2, y + h + 8);
    line(g, m.white + '77', 1.5, a * 0.83 + 1, y + 1, a + 1, y + h);
  }
  box(g, -w * 0.5, y + h - 5, w, 5, '#28092333');
}

// What a stall sells. A delivery puts the same in front of it (render/fair.js).
export const stockOf = (seed) => ['bottles', 'silk', 'fruit'][seed % 3];
function shop(g, m, w, seed) {
  const r = w / 2,
    wares = stockOf(seed);
  for (const s of [-1, 1]) box(g, s * r * 0.8 - 3, -77, 6, 76, wood, beam);
  box(g, -r + 2, -25, w - 4, 25, wash(g, 0, -25, 0, 0, woodLight, wood, beam), m.ink);
  for (let i = 0; i < w - 4; i += 18) line(g, beam, 2, -r + i + 3, -23, -r + i + 3, 0);
  for (const j of [-1, 0, 1]) {
    const x = j * w * 0.28;
    box(g, x - w * 0.12, -32, w * 0.24, 13, woodLight, beam);
    if (wares === 'bottles') {
      for (let i = 0; i < 3; i++) {
        const u = x + (i - 1) * 7,
          h = -36 - (i % 2) * 3;
        box(g, u - 1, h - 8, 3, 6, m.light, m.ink);
        oval(g, u, h, 4, 5, ['#588daf', '#efaa5b', '#63c8ba'][i], m.ink);
        oval(g, u - 1, h - 1, 1.5, 2, m.white);
      }
      continue;
    }
    if (wares === 'silk') {
      for (let i = 0; i < 3; i++) {
        const y = -34 - 5 * i;
        box(g, x - 10, y - 5, 22, 6, i % 2 ? m.lip : m.light, m.ink);
        box(g, x - 2, y - 5, 4, 6, m.cloth);
      }
      continue;
    }
    const fruit = ['#d85439', '#f5af35', '#83ae50', '#a280c4', '#4abab7'][(seed + j + 5) % 5];
    for (let i = 0; i < 7; i++) {
      const u = x + ((i % 4) - 1.5) * 6 + (i > 3 ? 3 : 0),
        v = -32 - Math.floor(i / 4) * 5;
      oval(g, u, v, 4, 4, fruit, beam);
      oval(g, u - 1, v - 2, 1.7, 1, m.white);
    }
  }
  cloth(g, m, w, -91, 33);
  if (seed % 2) cask(g, r - 8, 3, 10);
}
function plot(g, m, b, trade) {
  const { w, d, seed } = b,
    l = -w / 2;
  box(g, l, -d, w, d, '#513331', beam);
  for (let j = 0; j < 3; j++) {
    const y = -8 - j * 17;
    box(g, l + 3, y - 5, w - 6, 10, '#774e39');
    for (let i = 0; i < 7; i++) {
      const x = l + 10 + 16 * i + Math.sin(i + j + seed) * 2;
      if (trade === 'garden' && !m.sun) {
        box(g, x - 1, y - 10, 3, 12, m.white);
        oval(g, x, y - 8, 6, 5, i % 2 ? '#38afac' : '#6a72af', m.ink);
        oval(g, x - 1, y - 9, 2.4, 1.5, m.white);
      } else {
        for (const s of [-1, 1])
          shape(g, s === 1 ? '#b2be59' : '#669040', '#394536', x, y, x + s * 7, y - 7, x + s * 5, y - 12, x, y - 7);
        oval(g, x, y - 9, 3, 3, m.sun ? '#ffb641' : '#e0afdd');
      }
    }
  }
  box(g, l, -2, w, 4, wood, beam);
}
function watchtower(g, m, b) {
  const { w, type } = b,
    high = type === 'tower',
    h = high ? TOWER.walls : 57,
    r = w * 0.46;
  facade(g, m, 0, 0, 2 * r, h);
  ledge(g, m, 0, -h + 28, 2 * r + 9);
  light(g, m, 0, -h + 22, 6, 20, true);
  pennon(g, m, 0, -h + 33, Math.min(26, r), high ? 47 : 29);
  if (high) {
    box(g, -r, -h - 27, 2 * r, 27, m.ink);
    for (let i = -2; i <= 2; i++) box(g, i * r * 0.45 - 2, -h - 27, 5, 28, i === -2 ? m.white : m.metal);
    if (m.sun) roof(g, m, 0, -h - TOWER.rail, r + 12, TOWER.roof, 0.04);
    else dome(g, m, 0, -h - TOWER.rail, r + 9, TOWER.dome, true);
  } else {
    for (const s of [-1, 0, 1]) box(g, s * (r - 5) - 6, -h - 16, 12, 17, m.stone, m.ink);
    ledge(g, m, 0, -h, 2 * r + 10);
  }
}
function barrier(g, m, b) {
  const { w, d, type } = b,
    r = w / 2;
  if (type === 'fence') {
    for (const y of [-9, -19]) box(g, -r, y, w, 5, wood, beam);
    for (let i = 0; i <= 5; i++) box(g, -r + (i * w) / 5 - 3, -24, 7, 26, woodLight, beam);
  } else if (type === 'rampart') {
    facade(g, m, 0, 0, w + 5, 43);
    ledge(g, m, 0, -42, w + 9);
    gem(g, 0, -22, 6, m.metal, m.ink);
    box(g, -r - 2, -d - 45, w + 4, d + 3, m.shade, m.ink);
    for (let y = -d - 43; y < -45; y += 12) {
      box(g, -r + 3, y, w - 6, 10, m.stone);
      box(g, -r + 4, y, w - 9, 2, m.light);
    }
    for (const s of [-1, 1]) {
      box(g, s * r - 3, -d - 46, 6, d + 6, m.metal, m.ink);
      for (let y = -d - 50; y < -38; y += 20) {
        box(g, s * r - 5, y, 10, 13, m.stone, m.ink);
        box(g, s * r - 4, y, 8, 4, m.white);
      }
    }
  } else {
    facade(g, m, 0, 0, w, 43);
    ledge(g, m, 0, -43, w + 3);
    for (const s of [-1, 1]) {
      box(g, s * (r - 7) - 7, -53, 14, 55, m.shade, m.ink);
      box(g, s * (r - 7) - 8, -56, 16, 6, m.light, m.ink);
      gem(g, s * (r - 7), -28, 5, m.metal, m.ink);
    }
    const n = Math.round(w / 28),
      step = w / n;
    for (let i = 0; i < n; i++) {
      const x = -r + i * step;
      box(g, x, -61, step * 0.57, 16, m.stone, m.ink);
      box(g, x, -62, step * 0.57, 4, m.light);
    }
  }
}
function bivouac(g, m, b) {
  const r = b.w / 2;
  if (b.type === 'supply') {
    for (let i = 0; i < 3; i++) {
      const x = 6 - 14 * i,
        y = -3 - 17 * i;
      box(g, x, y - 23, 33, 25, wood, beam);
      line(g, woodLight, 4, x + 2, y - 21, x + 31, y);
      line(g, woodLight, 4, x + 31, y - 21, x + 2, y);
    }
    cask(g, -r + 11, 1, 12);
    cask(g, 6, 3, 10);
    return;
  }
  shape(
    g,
    wash(g, -r, 0, r, 0, m.light, m.white, m.light, m.shade, m.deep),
    m.ink,
    -r,
    -7,
    -11,
    -94,
    16,
    -94,
    r,
    -7,
    r * 0.4,
    0,
    -r * 0.5,
    0,
  );
  shape(g, m.deep, m.ink, 0, -63, 25, 0, -25, 0);
  for (const s of [-1, 1]) {
    line(g, m.cloth, 5, 12 * s, -93, (r - 4) * s, -6);
    line(g, beam, 2, 13 * s, -93, r * s, 0);
  }
  line(g, wood, 6, -21, -95, 23, -95);
  pennon(g, m, -32, -50, 20, 30);
}

function chimney(g, m, { x, y }) {
  facade(g, m, x, y + 69, 24, 62);
  ledge(g, m, x, y + 7, 30, m.light);
  box(g, x - 12, y, 24, 7, m.ink);
}

function workshop(g, m, b) {
  const { type, w, seed } = b;
  const tall = isTall(b),
    civic = isCivic(b),
    h = wallsOf(b),
    r = w / 2,
    fired = type === 'forge' || type === 'glass',
    flue = flueOf(b);
  if (flue) chimney(g, m, flue);
  facade(g, m, 0, 0, w, h);
  // The country style uses heavy timber and shuttered casements in place of the capital's arcades.
  for (const side of [-1, 1]) {
    if (m.sun) {
      box(g, side * (r - 8) - 3, -h, 6, h, beam);
      if (!civic) line(g, beam, 4, side * (r - 11), -10, side * r * 0.43, -h);
    }
    const u = side * r * 0.61;
    light(g, m, u, -17, Math.min(11, r * 0.14), 31, side === 1 || seed % 3 !== 1);
    if (!fired && w > 110) box(g, u - 15, -17, 30, 5, woodLight, beam);
    if (civic) pennon(g, m, side * (r - 10), -h + 8, 17, 38);
    if (tall) {
      light(g, m, u, -69, 9, 26, true);
      light(g, m, u * 0.5, -69, 9, 26, false);
    }
  }
  if (tall) ledge(g, m, 0, -57, w + 8);
  if (type === 'hall') {
    for (let j = -2; j <= 2; j++) box(g, j * r * 0.28 - 2, -83, 4, 21, m.metal, m.ink);
    box(g, -r * 0.76, -84, r * 1.52, 5, m.light, m.ink);
    pennon(g, m, 0, -89, 25, 36);
  }
  if (fired) {
    arch(g, 0, -3, 22, 45, m.joint, m.ink);
    arch(g, 0, -4, 17, 39, wash(g, 0, -40, 0, 0, '#271e27', '#8c2b31', '#ff692c', '#fff6a1'), m.ink);
    for (let i = -2; i <= 2; i++) line(g, m.ink, 2, 7 * i, -20, 7 * i, -4);
  } else {
    const a = civic ? 19 : 13;
    arch(g, 0, 0, a + 5, 52, m.light, m.joint);
    arch(g, 0, 0, a, 47, civic ? wash(g, 0, -47, 0, 0, m.ink, m.deep, m.glass) : beam, m.ink);
    if (!civic) {
      line(g, woodLight, 1, 0, 0, 0, -40);
      oval(g, 7, -15, 1.9, 2, m.metal);
    } else {
      for (const s of [-1, 1]) line(g, m.metal, 2, s * 15, -1, s * 15, -25, 0, -42);
      for (let i = 2; i >= 0; i--) box(g, -30 - i * 4, i * 4, 60 + i * 8, 5, m.stone, m.joint);
      shape(g, m.cloth, m.metal, -16, 1, 16, 1, 20, 19, 0, 24, -20, 19);
      seal(g, m.side, 0, 11, 19);
    }
  }
  if (!m.sun && (['hall', 'post', 'lens', 'glass'].includes(type) || (type === 'house' && seed % 3 === 1)))
    dome(g, m, 0, -h - 6, r + 1, tall ? 85 : 55, type !== 'glass');
  else roof(g, m, 0, -h - 4, r + 8, roofOf(b), seed % 2 ? 0.56 : 0.34);
  if (civic) {
    const label = { post: 'POST', inn: 'INN', watch: 'WATCH' }[type];
    if (m.sun) {
      facade(g, m, 0, -h + 9, 54, 37);
      roof(g, m, 0, -h - 25, 34, 30, 0);
    } else {
      oval(g, 0, -h - 10, 22, 22, m.deep, m.metal);
    }
    seal(g, m.side, 0, -h - 10, 30, m.sun ? m.cloth : m.white);
    sign(g, m, 0, -55, label);
  }
  if (type === 'inn' || type === 'cider' || type === 'forge') cask(g, r - 12, 3, 12);
  if (type === 'house') {
    // Different households have their own sideline. Keep every prop tight to its doorway.
    if (seed % 3 === 0) {
      facade(g, m, -r * 0.27, -h - 1, 37, 22);
      roof(g, m, -r * 0.27, -h - 21, 25, 21, 0.12);
      light(g, m, -r * 0.27, -h - 3, 6, 16, true);
      cask(g, r - 12, 2, 10);
      cask(g, r - 28, 4, 7);
    } else if (seed % 3 === 1) {
      for (let i = 0; i < 8; i++) {
        const x = -r * 0.62 + Math.sin(4.3 * i) * 13,
          y = -18 - (i % 4);
        oval(g, x, y, 4, 4, '#567445', beam);
        oval(g, x - 1, y - 1, 2.2, 2.4, i % 2 ? m.white : m.lip);
      }
      gem(g, 0, -h - 20, 8, m.metal, m.ink);
      gem(g, 0, -h - 20, 4, m.glass);
    } else {
      for (let i = 0; i < 6; i++) {
        const x = r - 14 - 9 * (i % 3) + (i < 3 ? 0 : 4),
          y = i < 3 ? -3 : -10;
        box(g, x - 14, y - 4, 15, 8, wood, beam);
        oval(g, x, y, 4.4, 4.4, woodLight, beam);
      }
      line(g, m.ink, 3, -r, -h + 13, -r - 9, -h + 13, -r - 9, -h + 23);
      oval(g, -r - 9, -h + 29, 5, 7, m.glass, m.ink);
      oval(g, -r - 10, -h + 29, 2, 5, m.white);
    }
  }
  if (type === 'post') {
    const u = -r * 0.46;
    oval(g, u, -7, 20, 8, m.shade, m.joint);
    for (let i = 0; i < 3; i++) {
      const x = u + i * 4 - 15,
        y = -10 - i * 6;
      box(g, x, y, 27, 14, m.white, m.ink);
      line(g, m.joint, 1.5, x, y, x + 14, y + 9, x + 27, y);
      oval(g, x + 14, y + 8, 3, 3, m.cloth);
    }
  }
  if (type === 'watch') {
    for (let i = -1; i <= 1; i++) {
      const x = -r * 0.55 + i * 6;
      line(g, beam, 2, x, -3, x, -46);
      gem(g, x, -48, 4, m.white, m.ink);
    }
    box(g, -r * 0.55 - 12, -23, 24, 5, wood, beam);
  }
  if (type === 'glass')
    for (let i = 0; i < 3; i++) {
      const x = r - 11 - i * 11,
        y = -6 - Math.sin(i) * 3;
      box(g, x - 3, y - 14, 6, 9, m.lip, m.ink);
      oval(g, x, y, 7, 7, m.tile, m.ink);
      oval(g, x - 2, y - 2, 2, 3, m.white);
    }
  if (type === 'loom' || type === 'cider') cloth(g, m, w * 0.78, -56, 23);
  if (type === 'mill' || type === 'lens') {
    const top = -UPPER.foot - UPPER.walls;
    facade(g, m, 0, -UPPER.foot, w * 0.54, UPPER.walls);
    if (type === 'mill') roof(g, m, 0, top + 2, r * 0.68, 41, 0.1);
    else dome(g, m, 0, top + 3, r * 0.7, UPPER.dome, true);
    light(g, m, 0, -71, 8, 24, true);
  }
  if (type === 'garden')
    for (const s of [-1, 1])
      for (let j = 0; j < 7; j++) {
        const x = s * (r - 6 + Math.sin(j) * 4);
        oval(g, x, -56 + j * 8, 6, 7, '#597445', beam);
        if (j % 2) oval(g, x + 1, -55 + j * 8, 4, 4, m.sun ? '#f2b24e' : '#c29bdb');
      }
}

export function provincialBuilding(g, m, b, trade) {
  g.lineJoin = 'round';
  switch (b.type) {
    case 'wall':
    case 'fence':
    case 'rampart':
      return barrier(g, m, b);
    case 'tent':
    case 'supply':
      return bivouac(g, m, b);
    case 'tower':
    case 'bastion':
      return watchtower(g, m, b);
    case 'stall':
      return shop(g, m, b.w, b.seed);
    case 'gardenPlot':
      return plot(g, m, b, trade);
    default:
      return workshop(g, m, b);
  }
}

// Only these moving parts are painted each frame.
export function workday(g, m, b, t) {
  const flue = flueOf(b);
  if (b.type === 'mill') {
    g.save();
    g.translate(0, -UPPER.foot - UPPER.walls + 15);
    g.rotate(t * 0.52 + b.seed);
    const l = Math.min(77, b.w * 0.54);
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI * 0.5);
      line(g, beam, 5, 0, 0, 0, -l);
      shape(g, m.white, beam, -1, -l, 16, -l, 12, -17, -1, -17);
      for (let j = 1; j <= 4; j++) line(g, wood, 1.5, 0, -l + j * 12, 16 - j, -l + j * 12);
      box(g, 0, -l, 16, 7, m.cloth);
    }
    oval(g, 0, 0, 9, 9, m.metal, m.ink);
    g.restore();
  } else if (b.type === 'lens') {
    g.save();
    g.translate(0, -UPPER.foot - UPPER.walls + 3 - UPPER.dome); // on top of the dome
    for (let i = 0; i < 3; i++) {
      g.rotate(t * 0.21 + i);
      g.beginPath();
      g.ellipse(0, 0, 28, 10, 0, 0, Math.PI * 2);
      g.lineWidth = 2;
      g.strokeStyle = m.metal;
      g.stroke();
    }
    gem(g, 0, 0, 6, m.white, m.ink);
    g.restore();
  } else if (b.type === 'loom') {
    for (let i = 0; i < 6; i++) {
      const x = -24 + i * 10,
        w = 3 * Math.sin(t * 2.8 + i * 1.4);
      shape(g, [m.cloth, m.metal, m.light][i % 3], m.ink, x, -25, x + 8, -25, x + 8 + w, -7, x + w, -7);
    }
  } else if (flue) {
    g.save();
    const visibility = g.globalAlpha;
    for (let i = 0; i < 5; i++) {
      const age = (i * 0.2 + t * 0.35 + b.seed) % 1;
      g.globalAlpha = visibility * (1 - age);
      oval(g, flue.x + age * 17 + Math.sin(5 * age + t) * 4, flue.y + 4 - 50 * age, 3 + age * 11, 5 + age * 10, '#d1c3b966');
    }
    g.restore();
  } else if (b.type === 'tower' || b.type === 'watch') {
    // The pole stands on the tip of the roof.
    const x = 0,
      tip = -TOWER.walls - TOWER.rail - (m.sun ? TOWER.roof : TOWER.dome),
      y = b.type === 'watch' ? -wallsOf(b) - 1 - roofOf(b) : m.sun ? tip + 3 : tip - 2;
    line(g, m.ink, 4, x, y, x, y - 52);
    gem(g, x, y - 52, 3, m.metal, m.ink);
    const a = Math.sin(t * 3.7 + b.seed) * 4;
    shape(
      g,
      m.cloth,
      m.ink,
      x,
      y - 47,
      x + 23,
      y - 45 + a,
      x + 45,
      y - 47 - a,
      x + 37,
      y - 36,
      x + 43,
      y - 22 - a,
      x + 23,
      y - 22 + a,
      x,
      y - 24,
    );
    seal(g, m.side, x + 14, y - 35 + a * 0.5, 20);
  }
}
