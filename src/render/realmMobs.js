// Creatures of the sky and the caves: gale wraith, ram sentinel, cave crawler, gloom seer, crystal golem.
import { noteColors } from '../world/caves.js';
import { clamp } from '../core/math.js';
import { player, state } from '../core/state.js';
import { ctx } from './canvas.js';

const ink = '#141020';
const oval = (x, y, rx, ry, color, rot = 0, edge = 0) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, 6.283);
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = edge;
    ctx.stroke();
  }
};
const poly = (color, pts, edge = 1.6) => {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = edge;
    ctx.stroke();
  }
};
const grad = (x0, y0, x1, y1, ...cs) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c));
  return g;
};
const flash = (e, c) => (e.hit > 0 ? '#ffffff' : c);
// Each is painted around (0, 0), looking to the right.
const PAINT = {
  // A hooded storm spirit: a tattered cloak streaming into wind, arms of cloud, two cold lights for eyes.
  galeWraith(t, e) {
    oval(0, 26, 18, 6, '#1d315533');
    ctx.lineJoin = ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const w = Math.sin(t * 5 + i) * 6;
      ctx.strokeStyle = `rgba(200,228,255,${0.5 - i * 0.07})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6 + i * 2, 8 + i * 2);
      ctx.quadraticCurveTo(-20 - i * 4, 14 + w, -34 - i * 5, 4 + w * 1.5);
      ctx.stroke();
    }
    const sway = Math.sin(t * 3) * 3;
    poly(
      flash(e, grad(0, -34, 0, 24, '#dff0ff', '#7fa8e6', '#2c4d8c00')),
      [
        [-14, -20],
        [0, -36],
        [14, -20],
        [16, 4],
        [10 + sway, 22],
        [4, 12],
        [-2 + sway, 24],
        [-8, 12],
        [-14 + sway, 20],
        [-16, 2],
      ],
      1.4,
    );
    poly(
      '#1a2340',
      [
        [-9, -22],
        [0, -30],
        [9, -22],
        [8, -10],
        [-8, -10],
      ],
      0,
    );
    for (const s of [-1, 1]) {
      oval(s * 3.6, -19, 2.2, 2.8, '#eaffff');
      ctx.strokeStyle = '#cfe6ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(s * 12, -10);
      ctx.quadraticCurveTo(s * 28, -22 + Math.sin(t * 5 + s) * 8, s * 32, 0);
      ctx.stroke();
      // Little sparks of lightning at the fingertips.
      if ((t * 3 + s) % 1 < 0.2) {
        ctx.strokeStyle = '#fff6a8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(s * 32, 0);
        ctx.lineTo(s * 36, 6);
        ctx.lineTo(s * 33, 9);
        ctx.lineTo(s * 38, 15);
        ctx.stroke();
      }
    }
  },
  // A sky ram: thick fleece in layered curls, hooves, a dark face and great golden spiral horns.
  ramSentinel(t, e) {
    const step = Math.sin(t * 7),
      charge = e.ai?.state === 'combat' ? 1 : 0;
    oval(0, 22, 28, 8, '#1d315544');
    for (const [x, k, far] of [
      [-15, 1, 1],
      [9, -1, 1],
      [-8, -1, 0],
      [16, 1, 0],
    ]) {
      const sw = step * k * 4;
      poly(
        far ? '#3a3846' : '#4c4a58',
        [
          [x - 3, 6],
          [x + 3, 6],
          [x + 3 + sw, 20],
          [x - 3 + sw, 20],
        ],
        1.3,
      );
      poly(
        '#1e1c26',
        [
          [x - 3.5 + sw, 18],
          [x + 3.5 + sw, 18],
          [x + 4 + sw, 23],
          [x - 4 + sw, 23],
        ],
        1,
      );
    }
    oval(0, -4, 26, 15, flash(e, '#dfe6f6'), 0, 2);
    for (let i = 0; i < 11; i++) {
      const x = -20 + (i % 6) * 8,
        y = -12 + Math.floor(i / 6) * 10;
      oval(x, y, 6.5, 5.5, flash(e, i % 2 ? '#f4f7ff' : '#d3dcf0'), 0, 0.9);
    }
    ctx.save();
    ctx.translate(23, -12 + charge * 4);
    ctx.rotate(charge * 0.4);
    poly(
      '#4e4a5e',
      [
        [-6, -8],
        [8, -6],
        [15, 3],
        [12, 9],
        [0, 9],
        [-6, 2],
      ],
      1.6,
    );
    oval(5, -2, 2, 2.3, '#ffd75e');
    oval(5.5, -2, 0.9, 1.4, '#1c120c');
    poly(
      '#2e2a38',
      [
        [12, 6],
        [15, 4],
        [15, 8],
      ],
      0,
    );
    // Spiral horn: thick at the root, ridged.
    ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      ctx.strokeStyle = i ? '#f0c86a' : ink;
      ctx.lineWidth = i ? 5 : 8;
      ctx.beginPath();
      ctx.arc(-3, -3, 9, -1.2, 3.6);
      ctx.stroke();
    }
    ctx.strokeStyle = '#a87c30';
    ctx.lineWidth = 1.2;
    for (let a = -1; a < 3.5; a += 0.6) {
      ctx.beginPath();
      ctx.moveTo(-3 + Math.cos(a) * 6.5, -3 + Math.sin(a) * 6.5);
      ctx.lineTo(-3 + Math.cos(a) * 11.5, -3 + Math.sin(a) * 11.5);
      ctx.stroke();
    }
    ctx.restore();
  },
  // A cave crawler: a beetle-backed centipede, eight jointed legs, glowing spots along a plated shell, pincers.
  caveCrawler(t, e) {
    oval(0, 12, 26, 8, '#0007');
    ctx.lineCap = 'round';
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const lift = Math.sin(t * 12 + i * 1.7 + s) * 4,
          x = -14 + i * 9;
        for (const [c, w] of [
          [ink, 5],
          ['#3a2c46', 3],
        ]) {
          ctx.strokeStyle = c;
          ctx.lineWidth = w;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x + (i - 1.5) * 6, s * 12 - 8 + lift);
          ctx.lineTo(x + (i - 1.5) * 11, s * 10 + 10);
          ctx.stroke();
        }
      }
    for (let i = 0; i < 4; i++) {
      const x = -18 + i * 9;
      oval(x, -2, 9, 10 - i * 0.6, flash(e, i % 2 ? '#4a3658' : '#3f2d4e'), 0, 1.5);
      oval(x - 1, -5, 2.4, 2.4, `hsl(165 85% ${60 + Math.sin(t * 4 + i) * 12}%)`);
    }
    oval(16, 0, 9, 8, flash(e, '#5a4468'), 0, 1.6);
    for (const y of [-4, 0, 4]) oval(20, y - 1, 1.8, 1.8, '#9effe4');
    const nip = Math.sin(t * 6) * 0.3;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(23, s * 4);
      ctx.rotate(s * (0.3 + nip));
      poly(
        '#cdb88a',
        [
          [0, -1.5],
          [9, -3 * s],
          [11, 0],
          [2, 2],
        ],
        1.2,
      );
      ctx.restore();
    }
  },
  // A gloom seer: a hooded robe hanging over nothing, one great eye where a face should be, orbiting motes.
  gloomSeer(t, e) {
    oval(0, 22, 16, 6, '#0007');
    const hover = Math.sin(t * 2) * 3;
    ctx.translate(0, hover);
    poly(
      flash(e, grad(0, -32, 0, 22, '#5a4785', '#3a2c57', '#1a1230')),
      [
        [-16, 20],
        [-14, -8],
        [-8, -26],
        [0, -32],
        [8, -26],
        [14, -8],
        [16, 20],
        [10, 14],
        [4, 20],
        [-2, 13],
        [-8, 20],
        [-12, 14],
      ],
      1.8,
    );
    poly(
      '#a98ad8',
      [
        [-16, 20],
        [-12, 14],
        [-8, 20],
        [-2, 13],
        [4, 20],
        [10, 14],
        [16, 20],
        [14, 17],
        [-14, 17],
      ],
      0,
    );
    oval(0, -13, 9, 10, '#0d0916', 0, 1.4);
    const look = Math.sin(t * 0.7) * 2;
    oval(look, -13, 6 + Math.sin(t * 3) * 0.6, 5.4, '#c58bff');
    oval(look, -13, 2, 3.8, '#fff');
    for (let i = 0; i < 3; i++) {
      const a = t * 1.8 + i * 2.1;
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(a);
      oval(Math.cos(a) * 26, -8 + Math.sin(a) * 12, 4, 4, '#d9a8ff', 0, 1);
      ctx.globalAlpha = 1;
    }
  },
  // A crystal golem: boulder plates over a glowing core, heavy fists, crystals growing from its back.
  crystalGolem(t, e) {
    const swing = Math.sin(t * 3) * 5,
      glow = 62 + Math.sin(t * 2) * 8;
    oval(0, 34, 40, 12, '#0008');
    for (const s of [-1, 1])
      poly(
        '#3f3a4c',
        [
          [s * 8, 14],
          [s * 22, 14],
          [s * 22, 34],
          [s * 6, 34],
        ],
        1.8,
      );
    for (const s of [-1, 1]) {
      poly(
        '#5a526a',
        [
          [s * 22, -12],
          [s * 42, -2 + swing * s],
          [s * 40, 16 + swing * s],
          [s * 26, 8],
        ],
        1.8,
      );
      poly(
        flash(e, '#6b627d'),
        [
          [s * 30, 12 + swing * s],
          [s * 48, 14 + swing * s],
          [s * 46, 32 + swing * s],
          [s * 30, 30 + swing * s],
        ],
        1.8,
      );
      poly(
        `hsl(195 85% ${glow}%)`,
        [
          [s * 36, 14 + swing * s],
          [s * 42, 6 + swing * s],
          [s * 44, 16 + swing * s],
        ],
        1,
      );
    }
    poly(
      flash(e, grad(0, -30, 0, 30, '#7a7090', '#564d66', '#3a3448')),
      [
        [-28, -16],
        [-14, -30],
        [14, -30],
        [28, -16],
        [30, 10],
        [18, 24],
        [-18, 24],
        [-30, 10],
      ],
      2,
    );
    // A heart of light shows through a crack in the chest.
    poly(
      `hsl(190 90% ${glow + 10}%)`,
      [
        [-4, -4],
        [2, -10],
        [6, 0],
        [1, 8],
        [-5, 4],
      ],
      1.2,
    );
    ctx.strokeStyle = '#2a2436';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-20, -8);
    ctx.lineTo(-10, 2);
    ctx.moveTo(18, -12);
    ctx.lineTo(10, 6);
    ctx.stroke();
    for (const [x, y, h, hue] of [
      [-18, -22, 26, 190],
      [-2, -28, 36, 205],
      [14, -24, 24, 180],
      [24, -14, 14, 210],
    ]) {
      poly(
        `hsl(${hue} 80% ${glow}%)`,
        [
          [x - 7, y + 4],
          [x + x * 0.2, y - h],
          [x + 7, y + 4],
        ],
        1.4,
      );
      poly(
        '#ffffffaa',
        [
          [x - 2, y],
          [x + x * 0.2, y - h + 6],
          [x, y],
        ],
        0,
      );
    }
    for (const s of [-1, 1]) oval(s * 8, -16, 3.4, 2.4, '#ffe27a', 0, 1);
  },
};
// Returns false when this creature is not one of them.
export function drawRealmMob(e) {
  const paint = PAINT[e.kind];
  if (!paint) return false;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.save();
  if (player.x < e.x) ctx.scale(-1, 1);
  if (e.rare) {
    ctx.strokeStyle = '#ffd36d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, e.r, e.r * 1.3, e.r * 0.5, 0, 0, 6.283);
    ctx.stroke();
  }
  const t = state.time + (e.homeX || 0);
  paint(t, e);
  if (e.kind === 'caveCrawler') {
    for (const s of [-1, 1]) {
      const gap = 5 + Math.sin(t * 7) * 2;
      poly(
        '#f6cb98',
        [
          [14, -8 + s * 5],
          [23, -8 + s * gap],
          [26, -8],
          [21, -8 + s * 2],
          [14, -8 + s * 2],
        ],
        1,
      );
    }
  } else if (e.kind === 'galeWraith' || e.kind === 'gloomSeer') {
    const cold = e.kind === 'galeWraith',
      color = cold ? '#69f4ff' : '#ec79ff';
    for (let i = 0; i < 4; i++) {
      const ang = t * 1.6 + i * 1.571,
        x = Math.cos(ang) * 22,
        y = -9 + 17 * Math.sin(ang);
      oval(x, y, 6, 6, color + '38');
      poly(
        color,
        [
          [x - 2, y],
          [x, y - 5],
          [x + 2, y],
          [x, y + 4],
        ],
        0.8,
      );
    }
  } else if (e.kind === 'crystalGolem' || e.kind === 'ramSentinel') {
    const light = e.kind === 'crystalGolem' ? '#64edff' : '#ffcb69',
      v = Math.sin(t * 3) * 2;
    for (const s of [-1, 1]) {
      poly(
        '#554550',
        [
          [s * 8, -11],
          [s * 16, -24 - v],
          [s * 21, -12],
          [s * 15, -6],
        ],
        1.35,
      );
      poly(
        light,
        [
          [s * 11, -11],
          [s * 16, -22 - v],
          [s * 18, -12],
          [s * 15, -9],
        ],
        0.65,
      );
      oval(s * 15, -14, 1, 3, '#fff');
    }
  }
  if (e.bellNote != null) {
    // A swinging bell in the ward's colour marks the survivors of each pack.
    const glow = noteColors[e.bellNote];
    ctx.translate(-3, -14);
    ctx.rotate(Math.sin(t * 3.4) * 0.29);
    oval(0, -6, 12, 11, glow + '46');
    oval(0, -10, 3, 4, '#ffa851', 0, 1);
    oval(0, 2, 3, 3, glow, 0, 1);
    poly(
      '#c0703b',
      [
        [-8, 1],
        [-5, -5],
        [-4, -9],
        [0, -11],
        [4, -9],
        [5, -5],
        [8, 1],
      ],
      1.4,
    );
    poly(
      glow,
      [
        [-6, -2],
        [-3, -9],
        [0, -10],
        [2, -9],
        [2, -2],
      ],
      0.6,
    );
    oval(0, 0, 8, 1.5, '#ffda93', 0, 1);
  }
  ctx.restore();
  ctx.fillStyle = '#12101bcc';
  ctx.fillRect(-e.r, -e.r - 26, e.r * 2, 4);
  ctx.fillStyle = '#ff7f8f';
  ctx.fillRect(-e.r, -e.r - 26, e.r * 2 * clamp(e.hp / e.max, 0, 1), 4);
  ctx.restore();
  return true;
}
