// Hemon's second heart. A tightening double helix pulls his armour through the drain and pours it back in reverse.
import { ctx as g } from './canvas.js';
import { at, art, circle, fade, line, shine, sat, tau } from './battlePaint.js';
import { courtFigure } from './bloodRegalia.js';
const { cos, sin, pow, PI } = Math;
const ease = (u) => {
  const k = sat(u);
  return k * k * (3 - 2 * k);
};

// Two strands of ninety pieces, [near, x, y, x2, y2, width]. Far and near ones are drawn apart, with the figure between them.
function windings(t, size, returning) {
  const height = 344 * size,
    turn = returning ? -1 : 1;
  function point(u, k) {
    const a = turn * (u * 17 - t * 14) + k * PI;
    const r = (12 + 149 * pow(u, 1.52) + 8 * sin(u * 26 - t * 8)) * size;
    return [cos(a) * r + sin(u * 9 + t * 6) * 17 * u, -height * u + sin(a) * r * 0.23, sin(a)];
  }
  const pieces = [];
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 90; i++) {
      const u = i / 90,
        [x, y, z] = point(u, k),
        [a, b] = point((i + 1.16) / 90, k);
      pieces.push([z > 0, x, y, a, b, (12 + u * 37) * (1 + 0.2 * sin(27 * u - 17 * t)) * size]);
    }
  return pieces;
}
function coils(pieces, front) {
  // Around the middle of a piece and as wide as it is, so that one gradient does for all.
  const fill = front
    ? fade(0, -0.54, 0, 0.55, '#ff9a7b', '#ff1641', '#a20532', '#4a0629')
    : fade(0, -0.54, 0, 0.55, '#a20a37', '#500827', '#270d26');
  for (const [near, x, y, a, b, w] of pieces) {
    if (near !== front) continue;
    g.beginPath();
    g.moveTo(x, y - w * 0.52);
    g.lineTo(a, b - w * 0.52);
    g.lineTo(a, b + w * 0.48);
    g.lineTo(x, y + w * 0.48);
    g.closePath();
    g.save();
    g.translate(0, y);
    g.scale(1, w);
    g.fillStyle = fill;
    g.fill();
    g.restore();
    line(front ? '#ffab8687' : '#ff394679', 1.8, x, y - w * 0.39, a, b - w * 0.39);
    if (front) line('#57051d80', 2.8, x, y + w * 0.25, a, b + w * 0.25);
  }
}
// u: from 0 to 1 while it lasts, so many seconds.
export function vortex(atKing, u, seconds) {
  const t = u * seconds,
    forming = u > 0.56;
  const lift = ease(u / 0.32) * (1 - ease((u - 0.67) / 0.32));
  const waist = 1 - 0.88 * ease((u - 0.37) / 0.17) * (1 - ease((u - 0.55) / 0.18));
  const volume = lift * waist;
  const solid = 1 - ease((u - 0.06) / 0.33) + ease((u - 0.67) / 0.3);
  const e = { ...atKing, r: 58, face: PI / 2, kind: 'hemon', phase: forming ? 2 : 1 };
  at(e.x, e.y, 1, 0, () => {
    g.save();
    g.globalAlpha *= lift;
    shine(0, -40, 240, '#ff003e93', 0.7);
    circle(0, 0, 132, 47, '#32051fac', 0, '#991436', 2);
    for (let j = 0; j < 14; j++) {
      const q = (j / 14 + t * 0.83) % 1,
        k = forming ? q : 1 - q;
      const r = 8 + 177 * k;
      g.beginPath();
      g.ellipse(0, 0, r, r * 0.354, 0, j * 4 + t * 6, j * 4 + 3 + t * 6);
      g.strokeStyle = j % 3 ? '#ed0f40' : '#ff7965';
      g.lineWidth = 1 + 5 * (1 - k);
      g.stroke();
    }
    shine(0, 0, 108, '#ff513edd', 0.42);
    circle(0, -3, 50 * waist, 19 * waist, '#240921', 0, '#ff9074', 3);
    g.restore();
    const pieces = volume > 0.008 ? windings(t, volume, forming) : [];
    coils(pieces, false);
    if (solid > 0) {
      // Unravel the mantle from the feet upward, with the crown disappearing last.
      g.save();
      g.globalAlpha *= Math.min(1, solid * 2);
      g.translate(0, -(1 - solid) * 48);
      g.rotate(0.23 * sin(u * 23) * (1 - solid));
      g.scale(0.2 + 0.8 * solid, solid);
      g.beginPath();
      g.rect(-310, -390, 620, 140 + 300 * solid);
      g.clip();
      courtFigure({ ...e, x: 0, y: 0 });
      g.restore();
    }
    coils(pieces, true);
    g.save();
    g.globalAlpha *= lift;
    for (let i = 0; i < 87; i++) {
      const q = (i * 0.618 + t * (0.6 + (i % 8) * 0.04)) % 1;
      const h = forming ? q : 1 - q,
        a = i * 1.29 + t * 10;
      const r = (17 + pow(h, 1.4) * (146 + (i % 11) * 8)) * waist;
      const x = cos(a) * r,
        y = -338 * volume * h + sin(a) * r * 0.29;
      if (i % 14 === 0) at(x, y, waist, a, () => art('M0 -13L6 -1L0 15L-6 -1Z', '#b12638', '#ffdc92', 2));
      else circle(x, y, 1 + (i % 4), 3 + (i % 8), i % 7 ? '#fb173f' : '#ffc08f', a - 0.55);
    }
    const spark = 1 - waist;
    shine(0, -29, 34 + spark * 130, '#ff525dba', 1.25);
    circle(0, -35, 5 + spark * 12, 9 + spark * 19, '#ffe8b6', 0, '#f76951', 3);
    if (spark > 0.1)
      for (let i = 0; i < 9; i++) {
        const angle = (tau * i) / 9 + t;
        line('#ffa975a6', 2, 0, -32, cos(angle) * 102 * spark, -32 + sin(angle) * 94 * spark);
      }
    g.restore();
  });
}
