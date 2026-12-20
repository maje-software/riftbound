// How Dawnhold and Veilspire look: golden sandstone and red roofs, night-blue stone and needle spires. The plan: world/strongholds.js.
import { dwelling } from './masonry.js';
import { pavement, avenuesOf } from './wardStreets.js';
import { bounds } from '../world/wards.js';
import { GRAND, drawMillSails, paintGrand } from './townhouses.js';
import { building, realmReady } from './landscape.js';
// Everything that stands still is painted once into a picture, a piece per frame while you come closer.
import { H, W, cam, ctx } from './canvas.js';
import { terrainCanvas } from './ground.js';
import { paintHorse } from './horses.js';
import { paintSight } from './sights.js';
import { brazier, flag, label } from './war.js';
import { hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { FACTIONS, HOLD_R } from '../world/front.js';
import { GATE_HALF, WALL_UP, strongholds } from '../world/strongholds.js';

const SCALE = 1.05,
  TILE = 24;
const STYLE = {
  sun: {
    ...{
      ground: '#b99a6b',
      grass: '#7d7f4c',
      pave: [196, 168, 124],
      gap: '#8d7350',
      wall: '#cfae7c',
      dark: '#97764d',
      light: '#ecd3a0',
    },
    ...{
      roofs: [
        ['#b4472f', '#86301f'],
        ['#c46a34', '#944a20'],
        ['#a83a3a', '#7a2527'],
      ],
      beam: '#6d4a2c',
      window: '#ffe2a0',
      stone: '#a98a62',
    },
    ...{ leaf: ['#6f8a3c', '#93a84e'], cloth: ['#c9482c', '#f3e0b4'], water: '#4f9fb0' },
  },
  moon: {
    ...{
      ground: '#4a4d72',
      grass: '#3c4f66',
      pave: [104, 104, 146],
      gap: '#35365a',
      wall: '#676a9c',
      dark: '#41446e',
      light: '#9a9dd0',
    },
    ...{
      roofs: [
        ['#3f3a86', '#2a2660'],
        ['#54489c', '#38306e'],
        ['#2f4a80', '#20335c'],
      ],
      beam: '#2c2c4c',
      window: '#cfc2ff',
      stone: '#5b5e8c',
    },
    ...{ leaf: ['#4a7a8a', '#7a6ab8'], cloth: ['#5b4fb0', '#dcd6ff'], water: '#5a6ac8' },
  },
};
export const poly = (g, color, points, line) => {
  g.fillStyle = color;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fill();
  if (!line) return;
  g.strokeStyle = line;
  g.lineWidth = 1.5;
  g.stroke();
};
export const oval = (g, x, y, rx, ry, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, 6.283);
  g.fill();
};
export const box = (g, x, y, w, h, color) => {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
};

// ---- Ground ---------------------------------------------------------------------------------------------------------------
// 2 the plaza and the streets, 1 the lanes along the houses, 0 gardens and earth. Not mirrored: x is already the plan's.
function paved(x, y) {
  const d = Math.hypot(x, y);
  if (d < 250) return 2;
  if (d > HOLD_R + 60) return 0;
  if (Math.abs(y) < 62 || (Math.abs(x) < 62 && y > 0) || (Math.abs(x + y) < 78 && x > 0 && y < 0)) return 2;
  const lane = d > HOLD_R - 95 && d < HOLD_R - 25,
    market = x > 190 && x < 640 && y > 60 && y < 395,
    court = x > -300 && x < 150 && y > -420 && y < 0;
  if (market || court) return 2;
  return lane || Math.abs(Math.hypot(x, y) - 620) < 34 ? 1 : 0;
}
function paintGround(g, s, st, from, to) {
  for (let y = from; y < to; y += TILE / 2)
    for (let x = -HOLD_R - 60; x < HOLD_R + 60; x += TILE) {
      const px = x + (Math.round(y / (TILE / 2)) % 2) * (TILE / 2),
        q = paved(px * s.m, y),
        n = hash2(px + 3000, y + 3000);
      if (!q || Math.hypot(px, y) > HOLD_R + 48) continue;
      const tone = (q === 2 ? 1 : 0.84) * (0.74 + n * 0.19),
        [r, gr, b] = st.pave;
      g.fillStyle = `rgb(${r * tone},${gr * tone},${b * tone})`;
      g.beginPath();
      g.roundRect(px - TILE / 2 + 1, y - TILE / 4 + 1, TILE - 2, TILE / 2 - 2, 3);
      g.fill();
      g.fillStyle = '#fff2c930';
      g.fillRect(px - TILE / 2 + 3, y - TILE / 4 + 1, TILE - 6, 1.4);
    }
}
function paintBase(g, s, st) {
  const earth = g.createRadialGradient(0, 0, HOLD_R * 0.4, 0, 0, HOLD_R + 80);
  earth.addColorStop(0, st.gap);
  earth.addColorStop(0.5, st.ground);
  earth.addColorStop(0.94, st.ground);
  earth.addColorStop(1, st.ground + '00');
  oval(g, 0, 0, HOLD_R + 80, HOLD_R + 80, earth);
  for (let i = 0; i < 2600; i++) {
    const a = hash2(i, 11) * 6.283,
      d = Math.sqrt(hash2(i, 12)) * (HOLD_R - 20),
      x = Math.cos(a) * d,
      y = Math.sin(a) * d;
    if (paved(x * s.m, y)) continue;
    g.globalAlpha = 0.3;
    oval(g, x, y, 9 + hash2(i, 3) * 20, 6 + hash2(i, 4) * 11, st.grass);
    g.globalAlpha = 1;
    if (i % 2) continue;
    g.strokeStyle = st.leaf[i % 4 ? 0 : 1] + 'aa';
    g.lineWidth = 1.4;
    g.beginPath();
    for (const q of [-3, 0, 3]) {
      g.moveTo(x, y);
      g.lineTo(x + q, y - 7);
    }
    g.stroke();
  }
}
// The great sign in the middle of the plaza.
function paintEmblem(g, s, st) {
  const c = FACTIONS[s.side].color;
  g.save();
  g.globalAlpha = 0.55;
  g.strokeStyle = c;
  g.fillStyle = c;
  g.lineWidth = 5;
  for (const r of [128, 112, 58]) {
    g.beginPath();
    g.arc(0, 0, r, 0, 6.283);
    g.stroke();
  }
  if (s.side === 'sun')
    for (let i = 0; i < 16; i++) {
      const a = (i * 6.283) / 16;
      poly(g, i % 2 ? c : st.dark, [
        [Math.cos(a - 0.09) * 62, Math.sin(a - 0.09) * 62],
        [Math.cos(a) * (i % 2 ? 106 : 92), Math.sin(a) * (i % 2 ? 106 : 92)],
        [Math.cos(a + 0.09) * 62, Math.sin(a + 0.09) * 62],
      ]);
    }
  else {
    g.beginPath();
    g.arc(0, 0, 50, 0.6, 5.68);
    g.arc(22, 0, 38, 5.3, 0.98, true);
    g.fill();
    for (let i = 0; i < 12; i++) oval(g, Math.cos(i * 0.5236) * 86, Math.sin(i * 0.5236) * 86, i % 3 ? 4 : 8, i % 3 ? 4 : 8, c);
  }
  g.restore();
}

// ---- Buildings --------------------------------------------------------------------------------------------------------------
function windowAt(g, st, x, y, w = 14, h = 18) {
  g.fillStyle = st.beam;
  g.beginPath();
  g.roundRect(x - w / 2 - 2, y - h - 2, w + 4, h + 4, [w / 2, w / 2, 2, 2]);
  g.fill();
  g.fillStyle = st.window;
  g.beginPath();
  g.roundRect(x - w / 2, y - h, w, h, [w / 2, w / 2, 0, 0]);
  g.fill();
  box(g, x - 0.8, y - h, 1.6, h, st.beam);
}
function doorAt(g, st, x, w = 24, h = 38) {
  g.fillStyle = st.beam;
  g.beginPath();
  g.roundRect(x - w / 2 - 3, -h - 3, w + 6, h + 3, [w / 2, w / 2, 0, 0]);
  g.fill();
  g.fillStyle = '#2a1b18';
  g.beginPath();
  g.roundRect(x - w / 2, -h, w, h, [w / 2, w / 2, 0, 0]);
  g.fill();
  box(g, x - w / 2 + 2, -h * 0.62, w - 4, 2, st.light);
}
function stones(g, st, x, y, w, h, seed) {
  for (let i = 0; i < (w * h) / 300; i++) {
    g.globalAlpha = 0.3;
    box(g, x + hash2(i, seed) * (w - 12), y + Math.floor(hash2(i, seed + 1) * (h / 8)) * 8, 11, 6, i % 2 ? st.dark : st.light);
  }
  g.globalAlpha = 1;
}
function roof(g, st, side, w, front, h, [lit, shade], n) {
  if (side === 'moon') {
    // Steep, with a needle.
    const peak = -h - 6;
    poly(
      g,
      lit,
      [
        [-w / 2 - 5, -front + 8],
        [-w * 0.2, peak + 12],
        [0, peak],
        [0, -front + 8],
      ],
      '#1a1836',
    );
    poly(
      g,
      shade,
      [
        [0, -front + 8],
        [0, peak],
        [w * 0.2, peak + 12],
        [w / 2 + 5, -front + 8],
      ],
      '#1a1836',
    );
    g.strokeStyle = '#00000030';
    g.lineWidth = 1.2;
    for (let k = 1; k < 8; k++) {
      const q = k / 8,
        y = -front + 8 + (peak + front - 8) * q,
        half = (w / 2 + 5) * (1 - q * 0.8);
      g.beginPath();
      g.moveTo(-half, y);
      g.lineTo(half, y);
      g.stroke();
    }
    box(g, -1.5, peak - 20, 3, 22, st.light);
    oval(g, 0, peak - 21, 3.4, 3.4, '#e6deff');
    return;
  }
  const ridge = -front - (h - front) * 0.6;
  poly(
    g,
    shade,
    [
      [-w / 2 + 8, ridge],
      [-w / 2 + 16, -h],
      [w / 2 - 16, -h],
      [w / 2 - 8, ridge],
    ],
    '#3a1c14',
  );
  poly(
    g,
    lit,
    [
      [-w / 2 - 4, -front + 9],
      [-w / 2 + 8, ridge],
      [w / 2 - 8, ridge],
      [w / 2 + 4, -front + 9],
    ],
    '#3a1c14',
  );
  g.strokeStyle = shade;
  g.lineWidth = 2;
  for (let x = -w / 2 + 8; x < w / 2 - 6; x += 9) {
    g.beginPath();
    g.moveTo(x, ridge);
    g.lineTo(x * 1.06, -front + 9);
    g.stroke();
  }
  box(g, -w / 2 + 9, ridge - 1, w - 18, 4, '#ffffff30');
  box(g, w * (n % 2 ? 0.22 : -0.3), -h - 4, 15, 24, st.dark);
}
function shadow(g, w) {
  oval(g, 8, 1, w * 0.56, 14, '#0005');
}
function paintHouse(g, b, st, side, n) {
  const { w, h } = b,
    front = Math.min(64, h * 0.46),
    tone = n % 3 === 0 ? st.light : st.wall;
  shadow(g, w);
  box(g, -w / 2 + 6, -front, w - 12, front, tone);
  stones(g, st, -w / 2 + 6, -front, w - 12, front, n);
  g.fillStyle = st.beam;
  for (const x of [-w / 2 + 6, w / 2 - 11, n % 2 ? -w / 6 : w / 6]) g.fillRect(x, -front, 5, front);
  box(g, -w / 2 + 5, -6, w - 10, 6, st.dark);
  doorAt(g, st, n % 2 ? w * 0.12 : -w * 0.12);
  for (const q of [-1, 1]) windowAt(g, st, q * w * 0.33, -front * 0.36);
  roof(g, st, side, w, front, h, st.roofs[n % 3], n);
  if (n % 4 === 1) {
    // A flower box, or a lantern.
    box(g, w * 0.33 - 12, -front * 0.36 + 2, 24, 5, st.beam);
    for (let i = 0; i < 5; i++) oval(g, w * 0.33 - 10 + i * 5, -front * 0.36, 3, 3, ['#e86a7a', '#ffd76a', '#b98aff'][i % 3]);
  }
}
function paintSign(g, b, st, front) {
  if (!b.sign) return;
  const w = b.sign.length * 8 + 20;
  box(g, -w / 2, -front - 8, w, 20, st.beam);
  g.strokeStyle = st.light;
  g.lineWidth = 1.5;
  g.strokeRect(-w / 2 + 2, -front - 6, w - 4, 16);
  g.fillStyle = st.light;
  g.font = 'bold 11px Georgia';
  g.textAlign = 'center';
  g.fillText(b.sign, 0, -front + 6);
}
function paintGreatHouse(g, b, st, side, n) {
  const { w, h, kind } = b,
    front = Math.min(78, h * 0.5);
  shadow(g, w);
  box(g, -w / 2 + 5, -front, w - 10, front, st.wall);
  stones(g, st, -w / 2 + 5, -front, w - 10, front, n + 40);
  for (let x = -w / 2 + 5; x < w / 2; x += (w - 18) / 4) box(g, x, -front, 8, front, st.dark);
  doorAt(g, st, 0, kind === 'stables' ? 54 : 34, 46);
  for (const q of [-0.37, -0.2, 0.2, 0.37])
    if (kind !== 'stables' || Math.abs(q) > 0.3) windowAt(g, st, q * w, -front * 0.34, 13, 20);
  roof(g, st, side, w, front, h, st.roofs[(n + 1) % 3], n);
  paintSign(g, b, st, front);
  if (kind === 'smithy') {
    oval(g, w / 2 - 26, 4, 15, 8, '#2a2226');
    box(g, w / 2 - 42, -14, 30, 9, '#565b66');
    box(g, w / 2 - 32, -6, 10, 12, '#3b3f48');
    box(g, -w / 2 + 12, -30, 26, 30, '#2a1512');
    oval(g, -w / 2 + 25, -10, 9, 10, '#ff8a2c');
    oval(g, -w / 2 + 25, -7, 5, 6, '#ffe08a');
  }
  if (kind === 'library')
    for (let i = 0; i < 9; i++)
      box(g, -w / 2 + 14 + i * 5, -8 - (i % 3) * 2, 4, 8 + (i % 3) * 2, ['#a8443a', '#4a6a8a', '#c9a24e'][i % 3]);
  if (kind === 'alchemist')
    for (let i = 0; i < 5; i++) {
      oval(g, -w / 2 + 16 + i * 9, -5, 4, 5, ['#8aff9a', '#ff8ab8', '#8ad0ff', '#ffe07a', '#c89aff'][i]);
      box(g, -w / 2 + 14.5 + i * 9, -13, 3, 5, '#e8f0f0');
    }
  if (kind === 'tavern')
    for (const q of [-0.42, 0.42]) {
      oval(g, w * q, -9, 11, 11, '#7a4c28');
      oval(g, w * q, -9, 7, 8, '#a06a3a');
    }
  if (kind === 'bank') for (const q of [-0.28, 0.28]) box(g, w * q - 6, -front, 12, front, st.light);
  if (kind === 'stables')
    for (const q of [-0.36, 0.36])
      poly(g, '#d8b45a', [
        [w * q - 18, 2],
        [w * q - 12, -13],
        [w * q + 12, -13],
        [w * q + 18, 2],
      ]);
}
function paintSpire(g, b, st, side) {
  const { w, h } = b,
    up = h - 46;
  shadow(g, w);
  const stone = g.createLinearGradient(-w / 2, 0, w / 2, 0);
  stone.addColorStop(0, st.light);
  stone.addColorStop(0.5, st.wall);
  stone.addColorStop(1, st.dark);
  box(g, -w / 2 + 10, -up, w - 20, up + 3, stone);
  stones(g, st, -w / 2 + 10, -up, w - 20, up, 77);
  doorAt(g, st, 0, 20, 32);
  for (const q of [0.4, 0.62, 0.84]) windowAt(g, st, 0, -up * q, 12, 17);
  topOf(g, st, side, 0, -up, w - 12);
}
// The top of a tower: battlements for the Legion, a needle for the Court.
function topOf(g, st, side, x, y, w) {
  if (side === 'sun') {
    box(g, x - w / 2 - 5, y - 10, w + 10, 14, st.light);
    for (let k = 0; k < 5; k++) box(g, x - w / 2 - 5 + (k * (w + 10)) / 4.6, y - 22, (w + 10) / 8, 13, st.light);
    box(g, x - w / 2 - 5, y + 2, w + 10, 3, st.dark);
    return;
  }
  poly(
    g,
    st.roofs[1][0],
    [
      [x - w / 2 - 8, y + 2],
      [x, y - w * 1.25],
      [x, y + 8],
    ],
    '#1a1836',
  );
  poly(
    g,
    st.roofs[1][1],
    [
      [x, y + 8],
      [x, y - w * 1.25],
      [x + w / 2 + 8, y + 2],
    ],
    '#1a1836',
  );
  oval(g, x, y - w * 1.25, 4, 4, '#efeaff');
}
function paintStall(g, b, st, n) {
  const { w, h } = b;
  shadow(g, w);
  box(g, -w / 2 + 5, -h + 12, w - 10, h - 14, '#241a1c');
  box(g, -w / 2 + 2, -24, w - 4, 24, st.beam);
  box(g, -w / 2 + 2, -28, w - 4, 6, st.stone);
  for (let i = 0; i < 13; i++)
    oval(
      g,
      -w / 2 + 10 + i * ((w - 20) / 12),
      -31,
      4.4,
      4,
      [
        ['#e2a13f', '#b6d36b', '#c8506a'],
        ['#8fd1ff', '#d88aff', '#8affc8'],
        ['#c9a06a', '#e8d0a0', '#a8643a'],
      ][n % 3][i % 3],
    );
  const sw = w / 8;
  for (let i = 0; i < 8; i++) {
    const a = -w / 2 + i * sw;
    const fabric = g.createLinearGradient(a, -h, a, -h + 32);
    fabric.addColorStop(0, st.cloth[i % 2]);
    fabric.addColorStop(0.6, i % 2 ? '#ffe2a8' : n % 3 === 2 ? '#a03766' : st.cloth[0]);
    fabric.addColorStop(0.85, i % 2 ? '#b69b7d' : '#5e2841');
    fabric.addColorStop(1, st.cloth[i % 2]);
    poly(g, fabric, [
      [a * 0.94, -h],
      [(a + sw) * 0.94, -h],
      [a + sw, -h + 26],
      [a, -h + 26],
    ]);
    g.beginPath();
    g.arc(a + sw / 2, -h + 26, sw / 2, 0, Math.PI);
    g.fill();
  }
}
function paintTemple(g, b, st, side) {
  const { w, h } = b;
  shadow(g, w);
  box(g, -w / 2, -14, w, 16, st.light);
  box(g, -w / 2 + 8, -26, w - 16, 14, st.wall);
  box(g, -w / 2 + 14, -112, w - 28, 88, st.dark);
  doorAt(g, st, 0, 46, 78);
  for (let i = 0; i < 6; i++) {
    const x = -w / 2 + 22 + (i * (w - 44)) / 5;
    box(g, x - 8, -112, 16, 88, st.light);
    box(g, x + 2, -112, 6, 88, st.stone);
    box(g, x - 11, -116, 22, 7, st.wall);
  }
  poly(
    g,
    st.wall,
    [
      [-w / 2 + 4, -116],
      [0, -176],
      [w / 2 - 4, -116],
    ],
    st.beam,
  );
  if (side === 'sun') {
    // A dome with an open eye, where the Ember burns.
    oval(g, 0, -h + 84, 66, 60, '#e2a63c');
    oval(g, -14, -h + 70, 34, 34, '#f6cf74');
    box(g, -66, -h + 84, 132, 34, st.wall);
    box(g, -70, -h + 80, 140, 8, st.light);
    oval(g, 0, -h + 26, 13, 12, '#fff0b0');
  } else {
    for (const [x, t] of [
      [-78, 0.72],
      [78, 0.72],
      [0, 1],
    ]) {
      box(g, x - 17, -h * t + 46, 34, h * t - 110, st.wall);
      windowAt(g, st, x, -h * t + 92, 13, 24);
      topOf(g, st, side, x, -h * t + 46, 32);
    }
  }
  oval(g, 0, -141, 13, 13, FACTIONS[side].color);
}
function paintKeep(g, b, st, side) {
  const { w, h } = b;
  oval(g, 6, 2, w * 0.56, 24, '#0006');
  const tower = (x, tw, up) => {
    const stone = g.createLinearGradient(x - tw / 2, 0, x + tw / 2, 0);
    stone.addColorStop(0, st.light);
    stone.addColorStop(0.55, st.wall);
    stone.addColorStop(1, st.dark);
    box(g, x - tw / 2, -up, tw, up + 2, stone);
    stones(g, st, x - tw / 2, -up, tw, up, Math.round(x) + 500);
    for (let y = 60; y < up - 20; y += 52) windowAt(g, st, x, -y, 12, 22);
    topOf(g, st, side, x, -up, tw);
  };
  const tall = h - (side === 'sun' ? 30 : 96);
  tower(-60, 70, tall - 20);
  tower(60, 70, tall - 20);
  tower(0, 86, tall);
  box(g, -w / 2 + 40, -156, w - 80, 158, st.wall);
  stones(g, st, -w / 2 + 40, -156, w - 80, 156, 900);
  box(g, -w / 2 + 40, -162, w - 80, 10, st.light);
  for (let x = -w / 2 + 44; x < w / 2 - 44; x += 26) box(g, x, -174, 14, 13, st.light);
  for (const x of [-108, -70, 70, 108]) windowAt(g, st, x, -70, 18, 38);
  for (const x of [-w / 2 + 34, w / 2 - 34]) tower(x, 66, 212);
  // The great door and its stairs.
  for (let i = 0; i < 4; i++) box(g, -46 - i * 6, -4 + i * 5, 92 + i * 12, 6, i % 2 ? st.light : st.wall);
  doorAt(g, st, 0, 56, 88);
  const c = FACTIONS[side];
  for (const x of [-52, 52]) {
    poly(
      g,
      c.cloth,
      [
        [x - 13, -148],
        [x + 13, -148],
        [x + 13, -66],
        [x, -54],
        [x - 13, -66],
      ],
      c.color,
    );
    oval(g, x, -108, 8, 8, c.color);
  }
}
const PAINTERS = { keep: paintKeep, temple: paintTemple, tower: paintSpire, stall: paintStall, house: paintHouse };
for (const kind of GRAND) PAINTERS[kind] = (g, b, st, side, n) => paintGrand(g, { ...b, x: 0, y: 0 }, n);
function paintBuilding(g, s, st, b, n) {
  g.save();
  g.translate(b.x - s.x, b.y - s.y);
  const paint = PAINTERS[b.kind] || paintGreatHouse;
  if (((b.kind==='house' || b.kind==='tavern') && dwelling(g,b.w,b.h,n,s.side==='moon'?[0,1,0,3][n%4]:[4,2,5,4][n%4])) || building(g, b, s.side, n)) paintSign(g, b, st, b.h * 0.57);
  else if (b.kind === 'stall') paint(g, b, st, n);
  else paint(g, b, st, s.side, n);
  g.restore();
}

// ---- Walls -------------------------------------------------------------------------------------------------------------------
function paintWall(g, s, st, p) {
  const [x, y, x2, y2] = [p.x - s.x, p.y - s.y, p.x2 - s.x, p.y2 - s.y],
    d = Math.hypot(x2 - x, y2 - y),
    nx = (-(y2 - y) / d) * 15,
    ny = ((x2 - x) / d) * 15,
    q = ny > 0 ? 1 : -1,
    [fx, fy, fx2, fy2] = [x + nx * q, y + ny * q, x2 + nx * q, y2 + ny * q];
  poly(
    g,
    st.stone,
    [
      [fx, fy],
      [fx2, fy2],
      [fx2, fy2 - WALL_UP],
      [fx, fy - WALL_UP],
    ],
    st.beam,
  );
  g.strokeStyle = st.dark;
  g.lineWidth = 1.1;
  for (let row = 1; row < 6; row++) {
    const h = (row * WALL_UP) / 6;
    g.beginPath();
    g.moveTo(fx, fy - h);
    g.lineTo(fx2, fy2 - h);
    for (let i = 0; i < 5; i++) {
      const t = (i + (row % 2) * 0.5) / 5;
      g.moveTo(fx + (fx2 - fx) * t, fy + (fy2 - fy) * t - h);
      g.lineTo(fx + (fx2 - fx) * t, fy + (fy2 - fy) * t - h + WALL_UP / 6);
    }
    g.stroke();
  }
  poly(
    g,
    st.light,
    [
      [x + nx, y + ny - WALL_UP],
      [x2 + nx, y2 + ny - WALL_UP],
      [x2 - nx, y2 - ny - WALL_UP],
      [x - nx, y - ny - WALL_UP],
    ],
    st.dark,
  );
  for (let i = 0; i < 5; i++)
    for (const e of [-1, 1]) {
      const t = (i + 0.5) / 5,
        bx = x + (x2 - x) * t + nx * e,
        by = y + (y2 - y) * t + ny * e - WALL_UP;
      if (s.side === 'sun') {
        box(g, bx - 6, by - 12, 12, 13, st.wall);
        box(g, bx - 6, by - 14, 12, 4, st.light);
      } else
        poly(
          g,
          st.wall,
          [
            [bx - 6, by],
            [bx, by - 20],
            [bx + 6, by],
          ],
          st.dark,
        );
    }
}
function paintWallTower(g, s, st, t) {
  g.save();
  g.translate(t.x - s.x, t.y - s.y);
  const w = t.gate ? 62 : 52,
    up = t.gate ? 108 : 94;
  oval(g, 5, 10, w * 0.62, 14, '#0005');
  const stone = g.createLinearGradient(-w / 2, 0, w / 2, 0);
  stone.addColorStop(0, st.light);
  stone.addColorStop(0.6, st.stone);
  stone.addColorStop(1, st.dark);
  g.fillStyle = stone;
  g.beginPath();
  g.moveTo(-w / 2, -up);
  g.lineTo(-w / 2, 8);
  g.quadraticCurveTo(0, 21, w / 2, 8);
  g.lineTo(w / 2, -up);
  g.fill();
  stones(g, st, -w / 2, -up, w, up, Math.round(t.x));
  windowAt(g, st, 0, -up * 0.52, 9, 22);
  topOf(g, st, s.side, 0, -up, w);
  g.restore();
}

const pictures = new Map(); // stronghold -> { canvas, jobs }
function startPicture(s) {
  const st = STYLE[s.side],
    { x0, x1, y0, y1 } = bounds[s.side],
    w = x1 - x0 + 200,
    h = y1 - y0 + 324,
    c = terrainCanvas(Math.ceil(w * SCALE), Math.ceil(h * SCALE)),
    g = c.getContext('2d');
  g.scale(SCALE, SCALE);
  g.translate(100 - x0, 224 - y0);
  g.lineJoin = 'round';
  const jobs = [
    () => {
      pavement(g, s.side);
      paintBase(g, s, st);
    },
  ];
  for (let y = -HOLD_R - 48; y < HOLD_R + 48; y += 24 * 12) jobs.push(() => paintGround(g, s, st, y, y + 24 * 12));
  jobs.push(
    () => avenuesOf(g, s.side, s),
    () => paintEmblem(g, s, st),
  );
  for (const o of s.sights) if (o.r === 0 || o.kind === 'pond') jobs.push(() => paintSight(g, s, st, o));
  // From north to south, so that what stands in front covers what is behind.
  const things = [
    ...s.buildings.filter((b) => !b.ward).map((b, n) => [b.y, () => paintBuilding(g, s, st, b, n)]),
    ...s.walls.map((w) => [(w.y + w.y2) / 2 + 8, () => paintWall(g, s, st, w)]),
    ...s.towers.map((t) => [t.y + 12, () => paintWallTower(g, s, st, t)]),
    ...s.sights.filter((o) => o.r && o.kind !== 'pond').map((o) => [o.y, () => paintSight(g, s, st, o)]),
  ].sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < things.length; i += 8) jobs.push(() => things.slice(i, i + 8).forEach(([, paint]) => paint()));
  return { canvas: c, jobs, w, h, x: s.x + x0 - 100, y: s.y + y0 - 224 };
}
const away = (s) => {
  const { x0, x1, y0, y1 } = bounds[s.side];
  return Math.max(s.x + x0 - cam.x - W - 100, cam.x - s.x - x1 - 100, s.y + y0 - cam.y - H - 224, cam.y - s.y - y1 - 100);
};
export function drawStrongholds(inView) {
  for (const s of strongholds) {
    const far = away(s);
    if (far > 900) {
      // Big pictures: forget them when far away.
      if (far > 6000) pictures.delete(s);
      continue;
    }
    let p = pictures.get(s);
    if (!p || p.ready !== realmReady) pictures.set(s, (p = { ...startPicture(s), ready: realmReady }));
    for (let n = far < 60 ? p.jobs.length : 1; n > 0 && p.jobs.length; n--) p.jobs.shift()();
    if (far > 60) continue;
    ctx.drawImage(p.canvas, p.x, p.y, p.w, p.h);
    drawAlive(s, inView);
  }
}
// What moves: fire, water, flags, smoke, ducks, Biscuit.
function drawAlive(s, inView) {
  const t = state.time,
    f = FACTIONS[s.side],
    st = STYLE[s.side];
  for (const [x, y] of [
    [-190, -350],
    [50, -350],
    [-230, 90],
    [230, 90],
    [-100, 250],
    [110, 250],
    [700, 100],
    [-700, 100],
    [80, 700],
    [-80, 800],
  ]) {
    const p = s.at(x, y);
    if (inView(p.x, p.y, 90)) brazier(p.x, p.y, s.side === 'sun' ? '#ff9a3c' : '#9a8aff');
  }
  for (const [i, b] of s.buildings.entries()) {
    if (!inView(b.x, b.y - b.h / 2, b.h)) continue;
    if (b.kind === 'windmill') drawMillSails(b);
    if (b.kind === 'keep') {
      flag(b.x + 1, b.y - b.h - 78, 70, 40, f, 1);
      box(ctx, b.x - 2, b.y - b.h - 80, 3.5, 78, '#4b3a30');
    }
    if (b.kind === 'temple') {
      const g = ctx.createRadialGradient(b.x, b.y - b.h + 26, 4, b.x, b.y - b.h + 26, 90 + Math.sin(t * 3) * 12);
      g.addColorStop(0, f.color + '99');
      g.addColorStop(1, f.color + '00');
      ctx.fillStyle = g;
      ctx.fillRect(b.x - 110, b.y - b.h - 84, 220, 220);
    }
    if ((b.kind === 'house' && i % 3 === 0) || b.kind === 'smithy' || b.kind === 'tavern')
      for (let k = 0; k < 4; k++) {
        const age = (t * 0.2 + k / 4 + i * 0.13) % 1;
        ctx.fillStyle = `rgba(${s.side === 'sun' ? '220,210,196' : '160,160,206'},${0.24 * (1 - age)})`;
        ctx.beginPath();
        ctx.arc(b.x + b.w * 0.24 + Math.sin(age * 5 + i) * 7 + age * 16, b.y - b.h - 8 - age * 58, 4 + age * 12, 0, 6.283);
        ctx.fill();
      }
  }
  for (const [i, w] of s.towers.entries())
    if (w.gate && inView(w.x, w.y - 150, 70)) {
      const y = w.y - (s.side === 'sun' ? 168 : 206);
      box(ctx, w.x - 1.5, y, 3, 44, '#4b3a30');
      flag(w.x + 1, y, 34, 19, f, i);
    }
  for (const o of s.sights) {
    if (!inView(o.x, o.y, 130)) continue;
    if (o.kind === 'fountain') {
      ctx.strokeStyle = s.side === 'sun' ? '#d9f6fb' : '#d8ccff';
      ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.283,
          far = 28 + 3 * Math.sin(t * 6 + i);
        ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 9 + i * 2);
        ctx.beginPath();
        ctx.moveTo(o.x, o.y - 48);
        ctx.quadraticCurveTo(o.x + Math.cos(a) * far * 0.6, o.y - 76, o.x + Math.cos(a) * far, o.y - 4 + Math.sin(a) * far * 0.6);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (o.kind === 'pond')
      for (let i = 0; i < 4; i++) {
        const a = t * (0.12 + i * 0.03) + i * 1.7,
          x = o.x + Math.cos(a) * (34 + i * 10),
          y = o.y - 4 + Math.sin(a) * (22 + i * 7),
          q = -Math.sin(a) < 0 ? -1 : 1;
        ctx.fillStyle = i === 2 ? '#c9a24e' : '#f4efe0';
        ctx.beginPath();
        ctx.ellipse(x, y, 8, 5, 0, 0, 6.283);
        ctx.arc(x + q * 7, y - 6, 4, 0, 6.283);
        ctx.fill();
        ctx.fillStyle = '#e8862c';
        ctx.fillRect(x + q * 10 - 2, y - 7, 5, 2);
      }
    if (o.kind === 'paddock') {
      ctx.save();
      ctx.translate(o.x + Math.sin(t * 0.3) * 30, o.y - 14);
      ctx.scale(Math.cos(t * 0.3) < 0 ? -0.95 : 0.95, 0.95);
      ctx.lineCap = 'round';
      paintHorse(s.side === 'sun' ? 'courser' : 'veil', t, 0.3, false);
      ctx.restore();
    }
    if (o.kind === 'graves') {
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 4);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = '#ffe9a0';
        ctx.beginPath();
        ctx.arc(o.x - 78 + i * 39, o.y + 70 - (i % 2) * 46, 3, 0, 6.283);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  label(s.name, s.x, s.y + bounds[s.side].y0 - 150, f.color, 30);
  for (const g of s.gates)
    if (inView(g.x, g.y, GATE_HALF + 90)) label(s.name, g.x, g.y - (Math.abs(Math.sin(g.a)) > 0.9 ? 130 : 170), st.light, 13);
}
