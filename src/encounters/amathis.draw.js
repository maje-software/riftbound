// The Blood God Amathis and its mirrors, animated: beating wings, writhing tendrils, a heart behind the ribs, a crown.
import { ctx } from '../render/canvas.js';

const ink = '#12030a';
function path(pts, fill, edge = ink, width = 2) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
function lin(x0, y0, x1, y1, ...cs) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c));
  return g;
}
// One torn wing, its root at (0, 0), spreading to the right; open: 0 folded to 1 spread.
function wing(t, open, pale) {
  const bones = [
    [150, -150],
    [205, -70],
    [190, 20],
    [130, 80],
  ];
  ctx.save();
  ctx.rotate(-0.5 + open * 0.55);
  // Membrane between the bones, torn at the edge.
  const pts = [[0, 0]];
  bones.forEach(([x, y], i) => {
    pts.push([x, y]);
    if (i < bones.length - 1) {
      const [nx, ny] = bones[i + 1];
      pts.push([(x + nx) / 2 - 22 + Math.sin(t * 3 + i) * 5, (y + ny) / 2 - 6]);
    }
  });
  pts.push([40, 40]);
  path(pts, lin(0, -150, 200, 80, pale ? '#ff9ab688' : '#7a0f2ccc', pale ? '#c2406a55' : '#3a0716ee'), '#5c0a22', 1.6);
  // Bones of the wing.
  ctx.lineCap = 'round';
  for (const [x, y] of bones) {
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
// q: size, pale: a mirror (lighter, see-through), rage: 0..1 when it is about to strike.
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
    ctx.globalAlpha *= 1;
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
    lin(0, -118, 0, 52, pale ? '#ffc2d2' : '#5a1428', pale ? '#c24a72' : '#2a0a16', pale ? '#7a1a3a' : '#12030a'),
    ink,
    2.4,
  );
  const heart = ctx.createRadialGradient(0, -48, 2, 0, -48, 46 * pulse);
  heart.addColorStop(0, '#fff0d0');
  heart.addColorStop(0.25, '#ff3a5c');
  heart.addColorStop(1, '#ff3a5c00');
  ctx.fillStyle = heart;
  ctx.fillRect(-60, -110, 120, 120);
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
      lin(0, -60, 0, -16, '#fff4dc', pale ? '#ffc0d0' : '#b8203e'),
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
    lin(0, -20, 0, 34, '#f4e6d0', pale ? '#e8b4c4' : '#b89a84'),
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
    const glow = ctx.createRadialGradient(s * 11, -4, 0, s * 11, -4, 14);
    glow.addColorStop(0, rage > 0.5 ? '#ffffff' : '#ffd0dc');
    glow.addColorStop(1, '#ff3a5c00');
    ctx.fillStyle = glow;
    ctx.fillRect(s * 11 - 14, -18, 28, 28);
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
