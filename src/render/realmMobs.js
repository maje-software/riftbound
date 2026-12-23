// Creatures of the sky and the caves: gale wraith, ram sentinel, cave crawler, gloom seer, crystal golem.
import { monsterPose, paintGolem } from './colossi.js';
import { shape as plate, line } from './horses.js';
import { noteColors } from '../world/caves.js';
import { clamp } from '../core/math.js';
import { countdown, gaze } from './choreography.js';
import { state } from '../core/state.js';
import { ctx } from './canvas.js';
import { linear as grad } from './gradients.js';
import { beginFigure, part } from './parts.js';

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
// Each is painted around (0, 0), looking to the right. White for a moment when it is hit: `flash(colour)`, with `state` for the
// names of the pictures that show it.
const flash = (e, c) => (e.hit > 0 ? '#ffffff' : c),
  stateOf = (e) => (e.hit > 0 ? 'struck ' : ''),
  GUSTS = [0, 1, 2, 3, 4, 5].map((i) => `rgba(200,228,255,${0.5 - i * 0.07})`),
  BEATS = 24;
const PAINT = {
  // A hooded storm spirit: a tattered cloak streaming into wind, arms of cloud, two cold lights for eyes.
  galeWraith(t, e, { wind, strike }) {
    oval(0, 26, 18, 6, '#1d315533');
    ctx.lineJoin = ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const w = Math.sin(t * 5 + i) * 6;
      ctx.strokeStyle = GUSTS[i];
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
    part('storm hood', () => {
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
      for (const s of [-1, 1]) oval(s * 3.6, -19, 2.2, 2.8, '#eaffff');
    });
    for (const s of [-1, 1]) {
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
      const lean = (step * k * 6) / 14; // the hip stays, the hoof swings out
      ctx.save();
      ctx.transform(1, 0, lean, 1, x - 6 * lean, -Math.max(0, lift * k) * 5);
      part(far ? 'far ram leg' : 'ram leg', () => ramLeg(far));
      ctx.restore();
    }
    ctx.translate(-flinch * 3, Math.sin(t * 3) * 0.84 + Math.abs(step) * 1.7);
    part(stateOf(e) + 'fleece', () => fleece(e));
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(-6, -9);
      ctx.rotate(Math.sin(4 * t + i) * 0.07);
      part('storm vane ' + i, () => vane(i));
      ctx.restore();
    }
    part('sunstone clasp', () => {
      plate(TRIM, [-11, -6], [-3, -14], [5, -6], [-3, 3]);
      plate('#276890', [-8, -6], [-3, -11], [2, -6], [-3, 0]);
      plate(STONE, [-6, -6], [-3, -10], [0, -6], [-3, -2]);
    });
    ctx.save();
    ctx.translate(23, -12 + charge * 4);
    ctx.rotate(charge * 0.4);
    part('ram head', ramHead);
    ctx.restore();
  },
  // A cave crawler: a beetle-backed centipede, eight jointed legs, glowing spots along a plated shell, pincers.
  caveCrawler(t, e, motion) {
    oval(0, 12, 26, 8, '#0007');
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const lift = Math.sin(t * 12 + i * 1.7 + s) * (1 + Math.hypot(motion.lift, motion.step) * 4),
          x = -14 + i * 9;
        ctx.moveTo(x, 0);
        ctx.lineTo(x + (i - 1.5) * 6, s * 12 - 8 + lift);
        ctx.lineTo(x + (i - 1.5) * 11, s * 10 + 10);
      }
    for (const [c, w] of [
      [ink, 5],
      ['#3a2c46', 3],
    ]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    // The spots glow one after the other, in as many steps as there are pictures of the shell.
    const beat = Math.floor(t * 0.64 * BEATS) % BEATS;
    part(`${stateOf(e)}shell ${beat}`, () => shell(e, (beat / BEATS) * 6.283));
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
    part(stateOf(e) + 'seer robe', () => seerRobe(e));
    const look = Math.sin(t * 0.7) * 2 * (1 - wind) + wind * 3;
    oval(look, -13, 6 + Math.sin(t * 3) * 0.6, 5.4 + wind * 2 - strike * 3, '#c58bff');
    oval(look, -13, 2 + wind, 3.8 + wind - strike * 2, '#fff');
    const alpha = ctx.globalAlpha;
    for (let i = 0; i < 3; i++) {
      const a = t * 1.8 + i * 2.1;
      ctx.globalAlpha = alpha * (0.6 + 0.4 * Math.sin(a));
      oval(Math.cos(a) * 26, -8 + Math.sin(a) * 12, 4, 4, '#d9a8ff', 0, 1);
    }
    ctx.globalAlpha = alpha;
  },
  // A crystal golem: boulder plates over a glowing core, heavy fists, crystals growing from its back.
  crystalGolem(t, e, motion) {
    oval(0, 31, 45, 11, '#0006');
    ctx.save();
    ctx.translate(0, 6);
    ctx.scale(1.45, 1.45);
    paintGolem('crystal', t, e.hit > 0, '', motion);
    ctx.restore();
  },
};
// ---- What sits still on a creature: one picture each -----------------------------------------------------------------
const NAVY = '#23234b',
  TRIM = '#ffd984',
  STONE = '#67fbff';
function ramLeg(far) {
  poly(
    far ? '#3a3846' : '#4c4a58',
    [
      [-3, 6],
      [3, 6],
      [3, 20],
      [-3, 20],
    ],
    1.3,
  );
  poly(
    '#1e1c26',
    [
      [-3.5, 18],
      [3.5, 18],
      [4, 23],
      [-4, 23],
    ],
    1,
  );
}
// The curls, under a storm harness.
function fleece(e) {
  oval(0, -4, 26, 15, flash(e, '#dfe6f6'), 0, 2);
  for (let i = 0; i < 11; i++) {
    const x = -20 + (i % 6) * 8,
      y = -12 + Math.floor(i / 6) * 10;
    oval(x, y, 6.5, 5.5, flash(e, i % 2 ? '#f4f7ff' : '#d3dcf0'), 0, 0.9);
  }
  plate(NAVY, [-11, -21], [7, -21], [12, -8], [4, 9], [-9, 8], [-15, -8]);
  plate('#39588a', [-9, -19], [5, -19], [9, -8], [3, 7], [-6, 6], [-13, -7]);
  line(TRIM, 1.5, [-12, -14], [-13, -8], [-6, 5], [3, 7], [8, -3]);
}
// Paired swept-back flight vanes, around their root on the harness.
function vane(i) {
  const x = -28 + i * 5,
    y = -21 + i * 8;
  plate(NAVY, [2, 4], [x + 6, y + 12], [x, y], [-2, -5]);
  plate('#a3f4ff', [-1, 2], [x + 7, y + 9], [x + 2, y + 3], [-3, -3]);
  line(TRIM, 1, [x + 4, y + 4], [0, 0]);
}
// An engraved ram's helm.
function ramHead() {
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
  plate(NAVY, [-6, -9], [4, -14], [12, -8], [16, 2], [11, 3], [7, -4], [3, -5]);
  plate(TRIM, [1, -10], [4, -13], [11, -7], [14, 1], [8, -6]);
  plate(STONE, [6, -10], [11, -17], [10, -9]);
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
}
// A crawler from above, its head included. phase: how far the glow has run along it.
function shell(e, phase) {
  for (let i = 0; i < 4; i++) {
    const x = -18 + i * 9;
    oval(x, -2, 9, 10 - i * 0.6, flash(e, i % 2 ? '#4a3658' : '#3f2d4e'), 0, 1.5);
    oval(x - 1, -5, 2.4, 2.4, `hsl(165 85% ${60 + Math.sin(phase + i) * 12}%)`);
  }
  oval(16, 0, 9, 8, flash(e, '#5a4468'), 0, 1.6);
  for (const y of [-4, 0, 4]) oval(20, y - 1, 1.8, 1.8, '#9effe4');
}
function seerRobe(e) {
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
}
// What circles a wraith or a seer, around (0, 0).
function mote(color) {
  oval(0, 0, 6, 6, color + '38');
  poly(
    color,
    [
      [-2, 0],
      [0, -5],
      [2, 0],
      [0, 4],
    ],
    0.8,
  );
}
function wardBell(glow) {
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
// Returns false when this creature is not one of them.
export function drawRealmMob(e) {
  const paint = PAINT[e.kind];
  if (!paint) return false;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.save();
  if ((e.blow ? Math.cos(e.blow.face) : gaze(e)[0]) < 0) ctx.scale(-1, 1);
  if (e.rare) {
    ctx.strokeStyle = '#ffd36d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, e.r, e.r * 1.3, e.r * 0.5, 0, 0, 6.283);
    ctx.stroke();
  }
  const t = state.time + (e.seed ?? (e.eid || 0) * 0.79);
  const cast = e.ai?.state === 'combat' && e.range && e.shotCd <= 0.49 ? Math.max(0.001, countdown(e, 'shotCd')) : 0;
  const motion = e.blow ? monsterPose(e, Math.max(0, e.blow.at - state.time), e.blow.wind) : monsterPose(e, cast, 0.49);
  ctx.lineCap = ctx.lineJoin = 'round';
  beginFigure();
  if (e.kind !== 'crystalGolem' && e.kind !== 'ramSentinel')
    ctx.translate(motion.strike * 5 - motion.flinch * 3, -motion.wind * 5);
  paint(t, e, motion);
  if (e.kind === 'galeWraith' || e.kind === 'gloomSeer') {
    const cold = e.kind === 'galeWraith',
      color = cold ? '#69f4ff' : '#ec79ff';
    for (let i = 0; i < 4; i++) {
      const ang = t * 1.6 + i * 1.571 + motion.wind * 1.9,
        radius = 1 - motion.wind * 0.69 + motion.strike * 0.34,
        x = Math.cos(ang) * 22 * radius + motion.wind * 14,
        y = -9 + 17 * radius * Math.sin(ang);
      ctx.save();
      ctx.translate(x, y);
      part('mote ' + color, () => mote(color));
      ctx.restore();
    }
  }
  if (e.bellNote != null) {
    // A swinging bell in the ward's colour marks the survivors of each pack.
    const glow = noteColors[e.bellNote];
    ctx.translate(-3, -14);
    ctx.rotate(Math.sin(t * 3.4) * 0.29);
    part('ward bell ' + glow, () => wardBell(glow));
  }
  ctx.restore();
  ctx.fillStyle = '#12101bcc';
  const top = e.kind === 'crystalGolem' ? -77 : -e.r - 33;
  ctx.fillRect(-e.r, top, e.r * 2, 4);
  ctx.fillStyle = '#ff7f8f';
  ctx.fillRect(-e.r, top, e.r * 2 * clamp(e.hp / e.max, 0, 1), 4);
  ctx.restore();
  return true;
}
