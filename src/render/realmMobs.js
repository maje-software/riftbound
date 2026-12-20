// Creatures of the sky and the caves: gale wraith, ram sentinel, cave crawler, gloom seer, crystal golem.
import { paintRealm } from './procession.js';
import { monsterPose, paintGolem } from './colossi.js';
import { shape as plate, line } from './horses.js';
import { noteColors } from '../world/caves.js';
import { clamp } from '../core/math.js';
import { countdown, gaze } from './choreography.js';
import { state } from '../core/state.js';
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
  galeWraith(t, e, { wind, strike }) {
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
      const palmX = s * (32 - wind * 16) + wind * 11 + strike * 17,
        palmY = -wind * 19 + Math.sin(t * 4 + s) * 3;
      ctx.quadraticCurveTo(s * 28, -22 + Math.sin(t * 5 + s) * 8 + strike * 8, palmX, palmY);
      ctx.stroke();
      // Little sparks of lightning at the fingertips.
      oval(palmX, palmY, 3 + wind * 3, 3 + wind * 3, '#bbfbff');
      if (wind > 0.6 || strike > 0 || (t * 3 + s) % 1 < 0.2) {
        ctx.strokeStyle = '#fff6a8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(palmX, palmY);
        ctx.lineTo(palmX + s * 4, palmY + 6);
        ctx.lineTo(palmX + s, palmY + 9);
        ctx.lineTo(palmX + s * 7 + strike * 10, palmY + 15);
        ctx.stroke();
      }
    }
  },
  // A sky ram: thick fleece in layered curls, hooves, a dark face and great golden spiral horns.
  ramSentinel(t, e, { step, lift, flinch }) {
    const charge = e.ai?.state === 'combat' ? Math.min(1, Math.hypot(step, lift) + 0.35) : 0;
    oval(0, 22, 28, 8, '#1d315544');
    for (const [x, k, far] of [
      [-15, 1, 1],
      [9, -1, 1],
      [-8, -1, 0],
      [16, 1, 0],
    ]) {
      const sw = step * k * 6;
      ctx.save();
      ctx.translate(0, -Math.max(0, lift * k) * 5);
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
      ctx.restore();
    }
    ctx.translate(-flinch * 3, Math.sin(t * 3) * 0.84 + Math.abs(step) * 1.7);
    oval(0, -4, 26, 15, flash(e, '#dfe6f6'), 0, 2);
    for (let i = 0; i < 11; i++) {
      const x = -20 + (i % 6) * 8,
        y = -12 + Math.floor(i / 6) * 10;
      oval(x, y, 6.5, 5.5, flash(e, i % 2 ? '#f4f7ff' : '#d3dcf0'), 0, 0.9);
    }
    // A storm harness with a sunstone clasp, paired swept-back flight vanes and an engraved ram's helm.
    const navy = '#23234b',
      trim = '#ffd984',
      stone = '#67fbff';
    plate(navy, [-11, -21], [7, -21], [12, -8], [4, 9], [-9, 8], [-15, -8]);
    plate('#39588a', [-9, -19], [5, -19], [9, -8], [3, 7], [-6, 6], [-13, -7]);
    line(trim, 1.5, [-12, -14], [-13, -8], [-6, 5], [3, 7], [8, -3]);
    for (let i = 0; i < 3; i++) {
      const x = -34 + i * 5,
        y = -30 + i * 8 + Math.sin(4 * t + i) * 2;
      plate(navy, [-4, -5], [x + 6, y + 12], [x, y], [-8, -14]);
      plate('#a3f4ff', [-7, -7], [x + 7, y + 9], [x + 2, y + 3], [-9, -12]);
      line(trim, 1, [x + 4, y + 4], [-6, -9]);
    }
    plate(trim, [-11, -6], [-3, -14], [5, -6], [-3, 3]);
    plate('#276890', [-8, -6], [-3, -11], [2, -6], [-3, 0]);
    plate(stone, [-6, -6], [-3, -10], [0, -6], [-3, -2]);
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
    plate(navy, [-6, -9], [4, -14], [12, -8], [16, 2], [11, 3], [7, -4], [3, -5]);
    plate(trim, [1, -10], [4, -13], [11, -7], [14, 1], [8, -6]);
    plate(stone, [6, -10], [11, -17], [10, -9]);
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
  caveCrawler(t, e, motion) {
    oval(0, 12, 26, 8, '#0007');
    ctx.lineCap = 'round';
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const lift = Math.sin(t * 12 + i * 1.7 + s) * (1 + Math.hypot(motion.lift, motion.step) * 4),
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
    const nip = Math.sin(t * 6) * 0.15 + motion.step * 0.27 - motion.flinch * 0.22;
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
  gloomSeer(t, e, { wind, strike }) {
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
    const look = Math.sin(t * 0.7) * 2 * (1 - wind) + wind * 3;
    oval(look, -13, 6 + Math.sin(t * 3) * 0.6, 5.4 + wind * 2 - strike * 3, '#c58bff');
    oval(look, -13, 2 + wind, 3.8 + wind - strike * 2, '#fff');
    for (let i = 0; i < 3; i++) {
      const a = t * 1.8 + i * 2.1;
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(a);
      oval(Math.cos(a) * 26, -8 + Math.sin(a) * 12, 4, 4, '#d9a8ff', 0, 1);
      ctx.globalAlpha = 1;
    }
  },
  // A crystal golem: boulder plates over a glowing core, heavy fists, crystals growing from its back.
  crystalGolem(t, e, motion) {
    oval(0, 31, 45, 11, '#0006');
    ctx.save();
    ctx.translate(0, 6);
    ctx.scale(1.44, 1.46);
    paintGolem('crystal', t, e.hit > 0, '', motion);
    ctx.restore();
  },
};
// Returns false when this creature is not one of them.
export function drawRealmMob(e) {
  const paint = PAINT[e.kind];
  if (!paint) return false;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.save();
  const [dx, dy] = gaze(e);
  if (e.rare) {
    ctx.strokeStyle = '#ffd36d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, e.r, e.r * 1.3, e.r * 0.5, 0, 0, 6.283);
    ctx.stroke();
  }
  const t = state.time + (e.seed ?? (e.eid || 0) * 0.79);
  const cast = e.ai?.state === 'combat' && e.range && e.shotCd <= 0.49 ? Math.max(0.001, countdown(e, 'shotCd')) : 0;
  const motion = monsterPose(e, cast, 0.49);
  ctx.lineCap = ctx.lineJoin = 'round';
  const lit = paintRealm(ctx, e, Math.atan2(dy, dx), t, motion);
  if (dx < 0) ctx.scale(-1, 1);
  if (!lit && e.kind !== 'crystalGolem' && e.kind !== 'ramSentinel')
    ctx.translate(motion.strike * 5 - motion.flinch * 3, -motion.wind * 5);
  if (!lit) paint(t, e, motion);
  if (e.kind === 'galeWraith' || e.kind === 'gloomSeer') {
    const cold = e.kind === 'galeWraith',
      color = cold ? '#69f4ff' : '#ec79ff';
    for (let i = 0; i < 4; i++) {
      const ang = t * 1.6 + i * 1.571 + motion.wind * 1.9,
        radius = 1 - motion.wind * 0.69 + motion.strike * 0.34,
        x = Math.cos(ang) * 22 * radius + motion.wind * 14,
        y = -9 + 17 * radius * Math.sin(ang);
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
  const top = lit ? -lit : e.kind === 'crystalGolem' ? -77 : -e.r - 33;
  ctx.fillRect(-e.r, top, e.r * 2, 4);
  ctx.fillStyle = '#ff7f8f';
  ctx.fillRect(-e.r, top, e.r * 2 * clamp(e.hp / e.max, 0, 1), 4);
  ctx.restore();
  return true;
}
