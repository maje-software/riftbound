// The Blood God Amathis and its mirrors, animated: beating wings, writhing tendrils, a heart behind the ribs, a crown.
import { poly } from '../render/battlePaint.js';
import { ctx, liveCanvas, onSurface } from '../render/canvas.js';
import { linear, orb } from '../render/gradients.js';
import { state } from '../core/state.js';

const ink = '#12030a';
const BONES = [
  [150, -150],
  [205, -70],
  [190, 20],
  [130, 80],
];
const HEART = [
    [0.043, '#fff0d0'],
    [0.283, '#ff3a5c'],
    [1, '#ff3a5c00'],
  ],
  EYE = [
    [0, '#ffd0dc'],
    [1, '#ff3a5c00'],
  ],
  EYE_RAGE = [
    [0, '#ffffff'],
    [1, '#ff3a5c00'],
  ];
const path = (points, fill, edge = ink, width = 2) => poly(points, fill, edge, width);
// One torn wing, its root at (0, 0), spreading to the right; open: 0 folded to 1 spread.
function wing(t, open, pale) {
  ctx.save();
  ctx.rotate(-0.5 + open * 0.55);
  // Membrane between the bones, torn at the edge.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let i = 0; i < BONES.length; i++) {
    const [x, y] = BONES[i];
    ctx.lineTo(x, y);
    if (i < BONES.length - 1) ctx.lineTo((x + BONES[i + 1][0]) / 2 - 22 + Math.sin(t * 3 + i) * 5, (y + BONES[i + 1][1]) / 2 - 6);
  }
  ctx.lineTo(40, 40);
  ctx.closePath();
  ctx.fillStyle = linear(0, -150, 200, 80, pale ? '#ff9ab688' : '#7a0f2ccc', pale ? '#c2406a55' : '#3a0716ee');
  ctx.fill();
  ctx.strokeStyle = '#5c0a22';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Bones of the wing.
  ctx.lineCap = 'round';
  for (const [x, y] of BONES) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(x * 0.45, y * 0.6 - 20, x, y);
    ctx.stroke();
    ctx.strokeStyle = pale ? '#ffd6e2' : '#d9b8a0';
    ctx.lineWidth = 3.4;
    ctx.stroke();
    path(
      [
        [x - 4, y],
        [x + 10, y - 16],
        [x + 6, y + 2],
      ],
      '#f2e2cc',
      ink,
      1.2,
    ); // a hooked claw at the tip
  }
  ctx.restore();
}
// pale: a mirror (lighter, see-through), rage: 0..1 when it is about to strike.
export function paintAmathis(t, { pale = false, rage = 0 } = {}) {
  const beat = Math.sin(t * 1.3),
    pulse = 1 + Math.max(0, Math.sin(t * 4.2)) ** 6 * 0.25;
  // Tendrils of blood instead of legs, writhing and dripping.
  for (let i = 0; i < 9; i++) {
    const x0 = (i - 4) * 9,
      sway = Math.sin(t * 2.1 + i * 1.3) * 26,
      len = 110 + (i % 3) * 24;
    ctx.lineCap = 'round';
    for (const [c, w] of [
      [ink, 15 - Math.abs(i - 4) * 1.2],
      [pale ? '#e8608a' : '#8e0f2e', 10 - Math.abs(i - 4)],
      [pale ? '#ffb3c8' : '#d8284e', 3],
    ]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x0, 40);
      ctx.bezierCurveTo(x0 + sway * 0.3, 40 + len * 0.4, x0 - sway, 40 + len * 0.7, x0 + sway * 0.6 + (i - 4) * 10, 40 + len);
      ctx.stroke();
    }
    const drip = (t * 0.9 + i * 0.37) % 1;
    ctx.fillStyle = pale ? '#ff9ab6' : '#c4183e';
    ctx.beginPath();
    ctx.ellipse(x0 + sway * 0.6 + (i - 4) * 10, 40 + len + drip * 40, 3, 4.5, 0, 0, 6.283);
    ctx.fill();
  }
  // Wings, the far one darker; they beat slowly and flare when it rages.
  const open = 0.55 + beat * 0.35 + rage * 0.3;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 26, -70);
    ctx.scale(s, 1);
    wing(t + (s > 0 ? 0 : 0.4), open, pale);
    ctx.restore();
  }
  // The body: a gaunt robe of skin and shadow, ribs over a beating heart.
  path(
    [
      [-40, -100],
      [-58, -40],
      [-46, 20],
      [-30, 52],
      [30, 52],
      [46, 20],
      [58, -40],
      [40, -100],
      [0, -118],
    ],
    linear(0, -118, 0, 52, pale ? '#ffc2d2' : '#5a1428', pale ? '#c24a72' : '#2a0a16', pale ? '#7a1a3a' : '#12030a'),
    ink,
    2.4,
  );
  orb(ctx, 0, -48, 46 * pulse, HEART);
  ctx.save();
  ctx.translate(0, -48);
  ctx.scale(pulse, pulse);
  path(
    [
      [0, 12],
      [-14, -2],
      [-12, -12],
      [-4, -14],
      [0, -8],
      [4, -14],
      [12, -12],
      [14, -2],
    ],
    '#e0163e',
    '#5a0010',
    1.6,
  );
  ctx.restore();
  ctx.strokeStyle = pale ? '#ffe8ee' : '#e6d0bc';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const y = -82 + i * 15;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 4, y);
      ctx.quadraticCurveTo(s * 34, y - 4 + i * 2, s * 40, y + 12);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = pale ? '#ffe8ee' : '#e6d0bc';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -94);
  ctx.lineTo(0, -10);
  ctx.stroke();
  // Arms: long, jointed, with sickle claws; they rise when it rages.
  for (const s of [-1, 1]) {
    const lift = rage * 0.9 + Math.sin(t * 1.7 + s) * 0.15;
    ctx.save();
    ctx.translate(s * 44, -92);
    ctx.scale(s, 1);
    ctx.rotate(0.6 - lift);
    for (const [c, w] of [
      [ink, 11],
      [pale ? '#d8708e' : '#4a1020', 7],
    ]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(34, 46);
      ctx.lineTo(30, 104);
      ctx.stroke();
    }
    for (let k = -1; k <= 1; k++)
      path(
        [
          [28, 102],
          [44 + k * 10, 128 + Math.abs(k) * 4],
          [34 + k * 8, 136],
          [24 + k * 4, 110],
        ],
        '#f0e2c8',
        ink,
        1.4,
      );
    ctx.restore();
  }
  // The head: a long skull mask under a crown of horns, eyes burning, a halo of blood drops.
  ctx.save();
  ctx.translate(0, -132 + Math.sin(t * 1.1) * 2);
  for (let i = -2; i <= 2; i++) {
    const h = 44 - Math.abs(i) * 8 + rage * 10;
    path(
      [
        [i * 11 - 6, -16],
        [i * 15 + i * 4, -16 - h],
        [i * 11 + 6, -16],
      ],
      linear(0, -60, 0, -16, '#fff4dc', pale ? '#ffc0d0' : '#b8203e'),
      ink,
      1.6,
    );
  }
  path(
    [
      [-20, -20],
      [20, -20],
      [24, 4],
      [12, 28],
      [0, 34],
      [-12, 28],
      [-24, 4],
    ],
    linear(0, -20, 0, 34, '#f4e6d0', pale ? '#e8b4c4' : '#b89a84'),
    ink,
    2,
  );
  for (const s of [-1, 1]) {
    path(
      [
        [s * 5, -6],
        [s * 18, -10],
        [s * 16, 2],
        [s * 6, 2],
      ],
      ink,
      null,
    );
    orb(ctx, s * 11, -4, 14, rage > 0.5 ? EYE_RAGE : EYE);
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 3.2, 20);
    ctx.lineTo(i * 3.2, 27);
    ctx.stroke();
  }
  ctx.restore();
  for (let i = 0; i < 10; i++) {
    const a = t * 0.8 + (i / 10) * 6.283;
    ctx.fillStyle = pale ? '#ffb0c4' : '#e01c44';
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 46, -150 + Math.sin(a) * 10, 3, 4, 0, 0, 6.283);
    ctx.fill();
  }
}
// Up to twelve mirrors fly at once, and they look alike. So the pale figure is painted at most three times a frame, each time
// at another moment of its dance, and every mirror shows one of these.
const DANCERS = 3,
  FIGURE = { x: 272, y: 294, w: 544, h: 546, scale: 0.75 }, // its middle on the sheet, the size of the sheet, pixels per unit
  sheets = [];
export function stampMirror(n, rage) {
  const i = n % DANCERS,
    { x, y, w, h, scale } = FIGURE;
  const sheet = (sheets[i] ??= { canvas: liveCanvas(Math.ceil(w * scale), Math.ceil(h * scale)), at: -1 });
  if (sheet.at !== state.time) {
    sheet.at = state.time;
    const g = sheet.canvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, sheet.canvas.width, sheet.canvas.height);
    g.setTransform(scale, 0, 0, scale, x * scale, y * scale);
    onSurface(g, () => paintAmathis(state.time + i * 2.1, { pale: true, rage }));
  }
  ctx.drawImage(sheet.canvas, -x, -y, w, h);
}
