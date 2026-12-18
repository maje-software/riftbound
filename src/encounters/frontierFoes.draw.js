// The creatures of the frontier expeditions: sporelings, glass moths and cinder imps (drawn by encounters/frontier.draw.js).
import { ctx } from '../render/canvas.js';

// ---- The three kinds of frontier creature, drawn about 16 px in radius and scaled ----
const fInk = '#140d1c';
function fPath(points, fill, width = 1.6) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (width) {
    ctx.strokeStyle = fInk;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
function fOval(x, y, rx, ry, fill, width = 1.6, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, 6.283);
  ctx.fillStyle = fill;
  ctx.fill();
  if (width) {
    ctx.strokeStyle = fInk;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
// A walking mushroom: stubby legs, a spotted cap that puffs up before it bursts, glowing gills, drifting spores.
export function paintSporeling(t, walk, charging) {
  const puff = charging ? 1 + Math.sin(t * 30) * 0.06 + 0.12 : 1 + Math.sin(t * 2) * 0.03;
  for (const s of [-1, 1])
    fPath(
      [
        [s * 5 - 3, 8],
        [s * 5 + 3, 8],
        [s * 5 + 3 + walk * s * 2, 18],
        [s * 5 - 4 + walk * s * 2, 18],
      ],
      '#c9c0a2',
      1.4,
    );
  fPath(
    [
      [-9, -2],
      [9, -2],
      [11, 10],
      [-11, 10],
    ],
    '#e6dcc0',
    1.6,
  );
  for (const s of [-1, 1])
    fPath(
      [
        [s * 9, 1],
        [s * 16, 5 - walk * s * 3],
        [s * 15, 8 - walk * s * 3],
        [s * 9, 5],
      ],
      '#d9cfb0',
      1.3,
    );
  fOval(-3.5, 3, 1.8, 2.4, '#14261f', 0);
  fOval(3.5, 3, 1.8, 2.4, '#14261f', 0);
  fOval(-3.1, 2.4, 0.7, 0.8, '#9fffcf', 0);
  fOval(3.9, 2.4, 0.7, 0.8, '#9fffcf', 0);
  ctx.save();
  ctx.scale(puff, puff);
  // Gills glow under the cap.
  fOval(0, -3, 19, 5, '#5fe0a2', 1.4);
  fPath(
    [
      [-22, -3],
      [-18, -14],
      [-8, -22],
      [8, -22],
      [18, -14],
      [22, -3],
      [12, -1],
      [0, 0],
      [-12, -1],
    ],
    '#2f8f6b',
    2,
  );
  for (const [x, y, rr] of [
    [-11, -10, 3.6],
    [2, -16, 3],
    [12, -8, 3.2],
    [-3, -7, 2],
  ])
    fOval(x, y, rr, rr * 0.8, '#bff5d6', 0);
  fPath(
    [
      [-14, -18],
      [-4, -22],
      [-8, -19],
    ],
    '#7fdcae',
    0,
  );
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    const q = (t * 0.5 + i / 5) % 1;
    ctx.globalAlpha *= 1;
    ctx.fillStyle = `rgba(160,255,200,${(1 - q) * 0.7})`;
    ctx.beginPath();
    ctx.arc(Math.sin(i * 2.3 + t) * 14, -20 - q * 26, 1.6 + q * 1.4, 0, 6.283);
    ctx.fill();
  }
}
// A moth of living glass: faceted wings beating, a segmented body, a warm core, feathered antennae.
export function paintGlassMoth(t, charging) {
  const beat = Math.sin(t * (charging ? 22 : 11)),
    open = 0.55 + 0.45 * Math.abs(beat);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.scale(s * open, 1);
    fPath(
      [
        [2, -4],
        [14, -20],
        [28, -18],
        [30, -6],
        [18, 2],
      ],
      'rgba(214,196,240,0.82)',
      1.4,
    );
    fPath(
      [
        [2, 0],
        [18, 4],
        [24, 14],
        [12, 18],
        [4, 8],
      ],
      'rgba(190,168,226,0.82)',
      1.4,
    );
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(4, -3);
    ctx.lineTo(26, -14);
    ctx.moveTo(6, 2);
    ctx.lineTo(20, 12);
    ctx.stroke();
    fOval(21, -11, 3, 3, '#ffcf8a', 1);
    ctx.restore();
  }
  for (let i = 0; i < 4; i++) fOval(0, -8 + i * 6, 4.4 - i * 0.6, 3.6, i ? '#4a3d63' : '#5c4c7a', 1.3);
  fOval(0, -1, 3, 3, charging ? '#fff2c0' : '#ffcf8a', 0);
  ctx.strokeStyle = fInk;
  ctx.lineWidth = 1.2;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 1.5, -11);
    ctx.quadraticCurveTo(s * 6, -20, s * 10, -22 + Math.sin(t * 3 + s) * 2);
    ctx.stroke();
  }
  fOval(-1.6, -9, 1, 1, '#ffe7a8', 0);
  fOval(1.6, -9, 1, 1, '#ffe7a8', 0);
  // Glass dust falling from the wings.
  for (let i = 0; i < 4; i++) {
    const q = (t * 0.8 + i / 4) % 1;
    ctx.fillStyle = `rgba(230,215,255,${1 - q})`;
    ctx.fillRect(Math.sin(i * 3.1) * 20 - 1, 6 + q * 22, 2, 2);
  }
}
// A cinder imp: horns, a body of cooling rock with molten cracks, a flame on its head, a whip of a tail.
export function paintCinderImp(t, walk, charging) {
  const heat = charging ? '#fff0a0' : '#ff9a3c',
    tail = Math.sin(t * 4) * 4;
  ctx.strokeStyle = fInk;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-7, 6);
  ctx.quadraticCurveTo(-18, 10 + tail, -22, -2 + tail);
  ctx.stroke();
  ctx.strokeStyle = '#4a2a28';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  fPath(
    [
      [-24, -2 + tail],
      [-20, -7 + tail],
      [-19, 0 + tail],
    ],
    heat,
    1,
  );
  for (const s of [-1, 1])
    fPath(
      [
        [s * 5 - 3, 6],
        [s * 5 + 3, 6],
        [s * 6 + 2 + walk * s * 2, 17],
        [s * 6 - 4 + walk * s * 2, 17],
      ],
      '#3b2525',
      1.4,
    );
  fPath(
    [
      [-10, -10],
      [10, -10],
      [12, 4],
      [6, 10],
      [-6, 10],
      [-12, 4],
    ],
    '#4a2c2c',
    1.8,
  );
  ctx.strokeStyle = heat;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.lineTo(-1, -2);
  ctx.lineTo(-5, 3);
  ctx.moveTo(5, -6);
  ctx.lineTo(2, 0);
  ctx.lineTo(6, 6);
  ctx.stroke();
  // Arms raised when it is about to erupt.
  const lift = charging ? -8 : walk * 2;
  for (const s of [-1, 1])
    fPath(
      [
        [s * 10, -7],
        [s * 17, -2 + lift],
        [s * 19, 1 + lift],
        [s * 11, -2],
      ],
      '#3b2525',
      1.3,
    );
  fPath(
    [
      [-9, -10],
      [-11, -22],
      [-3, -18],
      [3, -18],
      [11, -22],
      [9, -10],
      [0, -6],
    ],
    '#553232',
    1.8,
  );
  fPath(
    [
      [-8, -19],
      [-15, -28],
      [-6, -21],
    ],
    '#e8d8b8',
    1.2,
  );
  fPath(
    [
      [8, -19],
      [15, -28],
      [6, -21],
    ],
    '#e8d8b8',
    1.2,
  );
  fOval(-3.6, -13, 2, 1.5, heat, 0);
  fOval(3.6, -13, 2, 1.5, heat, 0);
  // Flame on the head.
  for (let i = 0; i < 3; i++) {
    const f = Math.sin(t * 12 + i * 2) * 2;
    ctx.fillStyle = ['#ff5a2a', '#ff9a3c', '#ffe08a'][i];
    ctx.beginPath();
    ctx.moveTo(-5 + i * 1.6, -19);
    ctx.quadraticCurveTo(0 + f, -36 + i * 4, 5 - i * 1.6, -19);
    ctx.fill();
  }
}
