// Street elevations. A threshold is always at (0,0) and opens onto its existing collision-free approach.
import {
  materials,
  wash,
  line,
  shape,
  box,
  gem,
  arch,
  light,
  ledge,
  facade,
  pier,
  pennon,
  roof,
  dome,
  oval,
  sign,
} from './masonry.js';
import { offices } from '../world/states.js';
import { seal, herald } from './heraldry.js';

const active = (b) => ['keep', 'temple', 'library', 'barracks'].includes(b.kind);
function stair(g, m, w, n) {
  for (let i = n; i > 0; i--) {
    const r = w + i * 3;
    box(g, -r, i * 4 - 4, r * 2, 5, m.shade, m.joint);
    box(g, -r, i * 4 - 4, r * 2, 2, m.light);
  }
  shape(g, m.cloth, m.ink, -w * 0.54, 0, w * 0.54, 0, w * 0.66, 4 * n + 6, 0, 4 * n + 12, -w * 0.66, 4 * n + 6);
  for (const s of [-1, 1]) line(g, m.metal, 2, s * w * 0.48, 0, s * w * 0.58, 4 * n + 3, 0, 4 * n + 9);
  for (let i = 1; i <= n; i++) box(g, -w * 0.44, i * 4 - 1, w * 0.88, 1, '#140d303c');
}
function entrance(g, m, b, r, h) {
  const access = active(b),
    palace = b.kind === 'keep';
  if (access) stair(g, m, r + 13, palace ? 8 : 4);
  arch(g, 0, 0, r + 9, h + 12, m.light, m.joint);
  arch(g, 0, 0, r + 5, h + 7, m.deep, m.ink);
  arch(g, 0, 0, r, h, wash(g, 0, -h, 0, 0, m.ink, m.deep, access ? m.glass : m.joint), m.metal);
  for (const q of [-1, 1]) {
    g.save();
    g.scale(q, 1);
    if (access) {
      shape(g, m.deep, m.metal, r - 1, 0, r - 1, -h + r * 1.36, r * 0.64, -h + r, r * 0.64, -4);
      box(g, r * 0.68, -h + r * 1.54, r * 0.25, h - 1.76 * r, m.cloth);
      gem(g, r * 0.75, -h * 0.29, 2, m.white);
    }
    pier(g, m, r + 8, 1, palace ? 11 : 6, h - r);
    g.restore();
  }
  gem(g, 0, -h - 3, palace ? 10 : 5, m.metal, m.ink);

  // Keep the destination in step with the same threshold used by interactions and the map.
  const office = access && offices.find((o) => o.side === m.side && o.x === b.x && Math.abs(o.y - b.y) < 80);
  if (office?.zone) sign(g, m, 0, -h - 40, b.sign);
  const text = office ? office.name.toUpperCase() : b.sign;
  if (text) sign(g, m, 0, -h - 17, text, palace);
}
function tower(g, m, x, y, w, h, pearl = false) {
  const r = w * 0.49,
    face = h - (m.sun ? w * 0.94 : w * 0.7);
  facade(g, m, x, y, w, face);
  for (const q of [-1, 0, 1])
    light(g, m, x + q * w * 0.27, y - face + Math.min(w, 48), Math.max(3, w * 0.075), Math.min(w, 48) * 0.66, q === 0 || !m.sun);
  ledge(g, m, x, y - face + Math.min(w + 7, 54), w + 6);
  if (face > 117) pennon(g, m, x, y - face + 57, w * 0.53, Math.min(face - 72, 83));
  ledge(g, m, x, y - face + 4, w + 14);
  if (m.sun) {
    roof(g, m, x, y - face - 3, r + 5, h - face, 0);
    gem(g, x, y - h - 6, 5, m.metal, m.ink);
  } else dome(g, m, x, y - face - 5, r + 5, h - face - 7, pearl);
}
function gallery(g, m, x, y, w, h, count) {
  facade(g, m, x, y, w, h);
  for (let i = 0; i < count; i++) {
    const col = x - w * 0.5 + ((i + 0.5) * w) / count;
    light(g, m, col, y - 13, Math.min(10, (w / count) * 0.27), Math.min(51, h - 23), i % 3 !== 0);
  }
}
function gable(g, m, x, y, w, h) {
  const r = w * 0.5;
  shape(g, m.stone, m.ink, x - r, y, x, y - h, x + r, y);
  shape(g, m.deep, m.joint, x - r * 0.76, y, x, y - h * 0.78, x + r * 0.76, y);
  line(g, m.ink, 9, x - r - 4, y + 3, x, y - h - 2, x + r + 4, y + 3);
  line(g, m.metal, 4, x - r - 4, y, x, y - h - 4, x + r + 4, y);
  gem(g, x, y - h - 5, 5, m.white, m.joint);
}
// The west's glazed rose, with radial tracery and a gilt bezel.
function rose(g, m, x, y, r) {
  oval(g, x, y, r + 5, r + 5, m.metal, m.ink);
  oval(g, x, y, r, r, m.deep, m.ink);
  g.save();
  g.translate(x, y);
  for (let i = 0; i < 12; i++) {
    g.rotate(Math.PI / 6);
    gem(g, 0, -r * 0.64, r * 0.17, i % 2 ? m.glass : m.cloth, m.ink);
  }
  oval(g, 0, 0, r * 0.44, r * 0.44, m.glass, m.ink);
  oval(g, 0, 0, r * 0.33, r * 0.33, m.white);
  g.restore();
}
function citadel(g, m) {
  // The rear chapel and the two stair turrets rise behind a lower crenellated gallery.
  for (const s of [-1, 1]) {
    tower(g, m, 110 * s, -115, 58, 212);
    gallery(g, m, 117 * s, -16, 140, 125, 5);
    roof(g, m, 117 * s, -142, 82, 85, 0.62);
    for (const q of [-1, 1]) {
      gable(g, m, 117 * s + q * 25, -138, 39, 43);
      light(g, m, 117 * s + q * 25, -142, 5, 17, true);
    }
  }
  facade(g, m, 0, -66, 151, 190);
  roof(g, m, 0, -259, 90, 98, 0.5);
  for (const s of [-1, 1]) {
    tower(g, m, 166 * s, -2, 62, 272);
    for (let i = 0; i < 2; i++) light(g, m, 115 * s, -33 - i * 52, 8, 33, true);
    tower(g, m, 77 * s, -60, 34, 198);
  }
  facade(g, m, 0, 0, 177, 162);
  gable(g, m, 0, -161, 183, 125);
  rose(g, m, 0, -200, 35);
  for (const s of [-1, 1]) {
    pier(g, m, 84 * s, 2, 15, 162);
    pennon(g, m, 64 * s, -153, 27, 92);
    light(g, m, s * 64, -13, 7, 33, true);
  }
  ledge(g, m, 0, -132, 103);
  for (let j = -2; j <= 2; j++) box(g, j * 20 - 6, -148, 12, 14, m.light, m.joint);
}
function basin(g, m, x, y, r) {
  oval(g, x, y, r + 6, r * 0.43 + 5, m.shade, m.ink);
  oval(g, x, y - 3, r + 3, r * 0.43 + 4, m.light, m.joint);
  oval(g, x, y - 3, r, r * 0.43, wash(g, x, y - r * 0.42, x, y + r * 0.42, m.deep, m.tile, m.metal), m.ink);
  for (let i = 0; i < 8; i++) {
    const k = i * 2.399,
      px = x + Math.sin(k) * r * 0.72,
      py = y - 4 + Math.cos(k) * r * 0.29;
    oval(g, px, py, 5, 2, '#72bfac');
    if (i % 3 === 0) gem(g, px, py - 2, 3, '#ffc3e3');
  }
}
function waterCourt(g, m) {
  for (const s of [-1, 1]) {
    tower(g, m, 146 * s, -89, 44, 195);
    gallery(g, m, 124 * s, -50, 137, 104, 5);
    dome(g, m, 118 * s, -164, 67, 79);
  }
  gallery(g, m, 0, -114, 186, 105, 7);
  dome(g, m, 0, -236, 103, 113, true);
  facade(g, m, 0, -39, 168, 134);
  for (let i = -2; i <= 2; i++) light(g, m, i * 27, -128, 8, 33, true);
  for (const s of [-1, 1]) {
    tower(g, m, s * 181, -12, 42, 196, true);
    tower(g, m, s * 79, -6, 51, 221);
    for (let i = 0; i < 3; i++) {
      const x = (112 + 19 * i) * s;
      arch(g, x, -36, 10, 82, m.light, m.joint);
      arch(g, x, -35, 7, 77, m.deep, m.cloth);
    }
    ledge(g, m, s * 131, -41, 65);
    basin(g, m, s * 132, -21, 35);
  }
  facade(g, m, 0, 0, 111, 128);
  dome(g, m, 0, -139, 59, 42);
  oval(g, 0, -196, 35, 35, m.deep, m.metal);
  seal(g, m.side, 0, -195, 57);
}
function sanctuary(g, m) {
  if (m.sun) {
    gallery(g, m, 0, 0, 197, 130, 7);
    roof(g, m, 0, -134, 105, 93, 0.55);
    for (const q of [-1, 1]) tower(g, m, q * 98, -3, 46, 234);
    facade(g, m, 0, 0, 108, 145);
    gable(g, m, 0, -145, 116, 100);
    rose(g, m, 0, -163, 23);
  } else {
    for (const q of [-1, 1]) tower(g, m, q * 88, -25, 54, 167);
    gallery(g, m, 0, -9, 150, 124, 5);
    dome(g, m, 0, -148, 88, 102, true);
    for (const q of [-1, 1]) {
      basin(g, m, 83 * q, -9, 31);
      pier(g, m, 51 * q, 0, 14, 126);
    }
    ledge(g, m, 0, -118, 128);
    seal(g, m.side, 0, -190, 62, m.deep);
  }
}
// Which houses of a stronghold have a chimney, and so smoke (render/strongholds.js). n: the number that elevation() gets.
export const hasChimney = ({ kind }, n) => (kind === 'house' && n % 3 === 0) || kind === 'smithy' || kind === 'tavern';
function town(g, m, b, n) {
  const { w, h, kind } = b,
    civic = active(b),
    manor = kind === 'manor' || kind === 'hall',
    tall = kind === 'towerhouse',
    front = tall ? h * 0.68 : h * (0.46 + 0.045 * (n % 3)),
    bays = Math.max(1, Math.floor((w - 54) / 55)),
    wings = kind === 'barracks' || manor;
  facade(g, m, 0, 0, w - 11, front);
  for (const q of [-1, 1]) {
    const reach = w * 0.5 - 15;
    for (let i = 0; i < bays; i++) {
      const x = q * (reach - ((i + 0.5) * (reach - (civic ? 28 : 19))) / bays);
      if (kind === 'stables') {
        arch(g, x, -4, 11, 48, m.deep, m.ink);
        for (let j = 0; j <= 1; j++) line(g, m.stone, 4, x - 11, -10 - j * 12, x + 11, -10 - j * 12);
      } else light(g, m, x, -14, Math.min(7, w * 0.052), 26, n % 3 !== i);
    }
    if (m.sun && !civic) {
      box(g, q * (reach + 1) - 3, -front, 6, front, m.joint);
      line(g, m.joint, 4, q * reach, -front + 28, q * (reach - 21), -front);
    }
  }
  if (tall || kind === 'townhouse') {
    ledge(g, m, 0, -front * 0.56, w);
    for (let i = -1; i <= 1; i++) light(g, m, i * w * 0.26, -front * 0.67, 6, 17, true);
  }
  const rise = h - front - 8;
  if (!m.sun && (tall || kind === 'bank' || kind === 'library' || kind === 'alchemist' || (!b.sign && n % 3 === 1))) {
    dome(g, m, 0, -front - 8, w * 0.48, rise - 4, kind === 'library' || kind === 'bank');
  } else {
    roof(g, m, 0, -front - 3, w * 0.5 + 2, rise, wings ? 0.69 : tall ? 0.14 : 0.37 + (n % 3) * 0.12);
    if (!b.sign && n % 2 === 0) {
      const x = n % 4 ? w * 0.17 : -w * 0.17;
      gable(g, m, x, -front - 4, 39, 32);
      light(g, m, x, -front - 4, 4, 12, true);
    }
  }
  if (hasChimney(b, n)) {
    box(g, w * 0.24 - 7, -h, 14, 32, m.shade, m.ink);
    ledge(g, m, w * 0.24, -h, 19);
  }
  if (wings) {
    for (const q of [-1, 1]) {
      const x = q * (w * 0.5 - 23);
      if (m.sun && kind === 'barracks') {
        facade(g, m, x, 0, 43, h * 0.71);
        for (let i = -1; i <= 1; i++) box(g, x + i * 15 - 5, -h * 0.71 - 14, 10, 11, m.light, m.joint);
        pennon(g, m, x, -h * 0.71 + 7, 31, 69);
      } else tower(g, m, x, -1, 39, h - 13, kind === 'barracks');
    }
  } else if (kind === 'library') {
    for (const q of [-1, 1]) {
      pier(g, m, 70 * q, 0, 10, front);
      pennon(g, m, 55 * q, -front, 22, 47);
    }
  }
  if (kind === 'bank' || kind === 'tavern') for (const q of [-1, 1]) pier(g, m, (w * 0.5 - 21) * q, 0, 12, front);
  const r = civic ? 17 : b.sign ? 14 : 11;
  entrance(g, m, b, r, civic ? 51 : b.sign ? 38 : 33);
}
export function elevation(g, b, side, i) {
  const m = materials[side];
  oval(g, 6, 2, b.w * 0.58, Math.min(19, b.w * 0.11), '#1d0c255c');
  if (b.kind === 'keep') {
    if (m.sun) citadel(g, m);
    else waterCourt(g, m);
    entrance(g, m, b, 31, 91);
  } else if (b.kind === 'temple') {
    sanctuary(g, m);
    entrance(g, m, b, 22, 71);
  } else if (b.kind === 'tower') tower(g, m, 0, 0, b.w * 0.8, b.h);
  else town(g, m, b, i);
}

// The western dial catches the sun. In the east the suspended moon overlooks two cascades.
function dial(g, t) {
  g.save();
  g.translate(0, -200);
  g.rotate(t * 0.1);
  for (let j = 0; j < 12; j++) {
    g.rotate(Math.PI / 6);
    gem(g, 0, 22, 2.6, '#fff8be');
  }
  g.restore();
}
function cascades(g, t) {
  for (const q of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = (112 + 19 * i) * q;
      g.beginPath();
      g.moveTo(x - 4, -39);
      g.lineTo(x + 4, -39);
      g.quadraticCurveTo(x + 4, -30, x + 7, -24);
      g.lineTo(x - 7, -24);
      g.quadraticCurveTo(x - 4, -30, x - 4, -39);
      g.fillStyle = '#8df6ff9e';
      g.fill();
      for (let j = 0; j < 5; j++) {
        const phase = (t * 1.7 + j * 0.21 + i * 0.27) % 1;
        oval(g, x + j * 2 - 4, -40 + phase * phase * 17, 1, 2, '#e5ffffa0');
      }
      oval(g, x, -24, 6 + Math.sin(t * 5 + i), 1.5, '#b6f5ffbf');
    }
  }
  g.save();
  g.translate(0, -376 + Math.sin(t * 1.4) * 4);
  herald(g, 'M-16 -13C-26 16 15 28 21 -4C28 32 -30 27 -16 -13Z', '#d8ffff', '#133d68');
  gem(g, 3, -3, 4, '#f3fffe', '#2d8399');
  g.restore();
}
export function awake(g, b, side, t) {
  if (!active(b)) return;
  const m = materials[side],
    palace = b.kind === 'keep',
    r = palace ? 25 : 14;
  g.save();
  g.translate(b.x, b.y);
  if (palace) {
    if (m.sun) dial(g, t);
    else cascades(g, t);
  } else if (b.kind === 'temple' && m.sun) {
    for (let i = 0; i < 3; i++) gem(g, Math.sin(t + i * 4) * 15, -164 + Math.cos(t + i * 4) * 15, 2.5, m.white);
  }
  g.globalAlpha = 0.5 + 0.1 * Math.sin(t * 2);
  shape(g, m.glass, null, -r * 0.6, -7, r * 0.6, -7, r * 1.3, r, -r * 1.3, r);
  for (let k = 0; k < 8; k++) {
    const f = (k * 0.29 + t * 0.39) % 1;
    g.globalAlpha = Math.sin(f * Math.PI);
    gem(g, Math.sin(k * 3.99 + t * 0.56) * r * 0.69, -f * r * 2.2, 1.7, m.white);
  }
  g.globalAlpha = 1;
  const y = -22 + Math.sin(t * 3 + b.y) * 2.3;
  for (const [col, n] of [
    [m.ink, 6],
    [m.white, 3],
  ])
    line(g, col, n, -7, y, 0, y + 5, 7, y);
  g.restore();
}
