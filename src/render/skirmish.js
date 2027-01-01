// Ground strikes, forest bandit costumes, concealment and the signal for help.
import { player, state } from '../core/state.js';
import { FOLLOW_THROUGH, HALF_SWING } from '../enemies/attacks.js';
import { ctx as g } from './canvas.js';
import { boots, gradient, ink, ivory, longbow, piece } from './foeRig.js';
import { line, oval } from './horses.js';
import { part } from './parts.js';

export function drawSwing(e) {
  const { at, face, reach, wind } = e.blow;
  const age = state.time - at;
  if (age > FOLLOW_THROUGH || age < -wind - 0.02) return;
  const t = Math.max(0, Math.min(1, age / wind + 1));
  g.save();
  g.translate(e.x, e.y);
  g.rotate(face);
  g.lineCap = 'round';
  if (age < 0) {
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, reach, -HALF_SWING, HALF_SWING);
    g.closePath();
    g.fillStyle = '#ef402625';
    g.fill();
    g.lineWidth = 1.3;
    g.strokeStyle = '#f36e469e';
    g.stroke();
    // A bright band on the outside closes toward the centre as the weapon comes up.
    for (const side of [-1, 1]) {
      g.beginPath();
      g.arc(0, 0, reach, side * HALF_SWING, side * HALF_SWING * (1 - t), side > 0);
      g.strokeStyle = '#571831';
      g.lineWidth = 4.1;
      g.stroke();
      g.strokeStyle = t < 0.75 ? '#ff9c52' : '#ffe890';
      g.lineWidth = 2.25;
      g.stroke();
    }
  } else {
    const u = age / FOLLOW_THROUGH;
    g.globalAlpha *= (1 - u) ** 1.4;
    g.scale(reach, reach);
    g.rotate((u - 0.2) * 0.6);
    piece('M.44 -.9A1 1 0 0 1 .44 .9Q1.24 -.01 .44 -.9Z', '#ff7840', 0);
    piece('M.61 -.8A1 1 0 0 1 .44 .9Q1.39 0 .61 -.8Z', '#fff2ab', 0);
  }
  g.restore();
}

// A glint at scouting distance. Arrows and ground effects can still smoke out a hidden ambusher.
export function drawAmbush(e) {
  const d = Math.hypot(player.x - e.x, player.y - e.y);
  if (d > 214) return;
  const t = state.time + e.x * 0.1,
    flicker = (0.5 + Math.sin(t * 5) * 0.5) ** 4;
  g.save();
  g.translate(e.x, e.y + Math.sin(3 * t));
  g.scale(player.x < e.x ? -1 : 1, 1);
  g.globalAlpha *= Math.min(1, (214 - d) / 88) * (0.52 + 0.44 * flicker);
  oval(0, 7, 13, 4, '#15112973');
  piece('M-17 5Q-8 -5 -11 -19Q-13 -31 2 -32L10 -26Q14 -15 10 -9L16 8L5 4L0 9L-4 5Z', '#17202f73', 0);
  piece('M-10 -7L-8 -22L2 -30L10 -21L2 -26L-6 -21Z', '#c2ffdf68', 0);
  piece('M-3 -19L2 -18L1 -16L-2 -17ZM5 -18L9 -20L8 -17L6 -16Z', '#ffda77', 0);
  if (flicker > 0.2) {
    g.translate(16, -11);
    g.scale(flicker, flicker);
    piece('M0 -6L1 -1L5 0L1 1L0 5L-1 1L-5 0L-1 -1Z', '#cbfbfa', 0);
  }
  g.restore();
}

const brass = '#f2b55d';
function cutlass(a) {
  const x = 11 + 8 * a.strike - 3 * a.wind,
    y = -6 + 2 * a.sway - 7 * a.wind;
  line(ink, 8, [-6, -12], [-3, -5], [x, y]);
  line('#955044', 4.8, [-6, -12], [-3, -5], [x, y]);
  line('#ebad65', 1.1, [-6, -13], [-3, -7], [x, y - 2]);
  g.save();
  g.translate(x, y);
  g.rotate(0.96 - a.wind * 0.87 + a.strike * 0.94 + a.sway * 0.12);
  if (a.strike > 0.12) {
    g.save();
    g.globalAlpha *= a.strike;
    piece('M-6 -24Q-24 -21 -28 5Q-19 -14 -4 -19Z', '#ffedbdc9', 0);
    g.restore();
  }
  part('greenwood cutlass', () => {
    piece('M-2 -4Q0 -17 -7 -25Q5 -20 3 -5Z', gradient(-4, -22, 7, 16, '#e4ffff', '#86b6be', '#435473'));
    piece('M-6 -24Q3 -17 0 -6L2 -6Q5 -16 -6 -24Z', ivory, 0);
    piece('M-5 -6Q1 -4 6 -8L6 -4Q7 4 2 5L-2 5L-2 -3L-6 -3Z', brass, 1.25);
    oval(0, 0, 4.2, 3.9, ink);
    oval(-0.3, -0.65, 3.2, 2.7, '#915144');
    line('#ffbd6e', 1.1, [-2, -2], [1, -2.5]);
  });
  g.restore();
}
// The cutthroat holds a forward dirk and a shorter knife in reverse grip. Hand and blade rotate together.
function dirk(a, near) {
  const x = near ? -8 + 17 * a.strike - 4 * a.wind + 2 * a.sway : 13 + 3 * a.strike - 3 * a.wind,
    y = near ? -4 - 5 * a.wind + 1.4 * a.sway : -7 - 4 * a.wind - a.sway;
  const elbow = [near ? -11 : 10, -6 - a.wind * 2];
  const arm = [[near ? -7 : 6, -11], elbow, [x, y]];
  line(ink, 7.8, ...arm);
  line(near ? '#db895b' : '#a85a47', 4.8, ...arm);
  line('#ffc787', 1.2, [elbow[0] - 1, elbow[1] - 2], [x, y - 2]);
  g.save();
  g.translate(x, y);
  g.rotate((near ? -1.77 + a.wind * 0.65 - 1.45 * a.strike : 1.03 - 0.72 * a.wind + a.strike) + 0.11 * a.sway);
  if (near) g.scale(-0.88, 0.9);
  part('greenwood dirk', () => {
    piece('M-2 -5L-3 -14L0 -22L3 -13L2 -5Z', gradient(-2, -18, 5, 10, '#f7fffc', '#859fb9', '#596082'), 1.35);
    piece('M0 -19L2 -13L1 -7L0 -7Z', ivory, 0);
    piece('M-5 -7L0 -5L5 -7L4 -3L1 -3L1 4H-1V-3H-4Z', brass, 1);
    oval(0, 4.7, 2.3, 1.6, ink);
    oval(0, 4.7, 1.4, 1, brass);
    oval(0, 0, 4.25, 4.05, ink);
    oval(0, -0.6, 3.25, 3, '#514052');
    line('#bc8371', 1.2, [-2, -2], [2, -2]);
  });
  g.restore();
}
function redMask(a) {
  g.save();
  g.translate(1 + a.sway * 0.55, -23 - 0.43 * a.breath + a.wind);
  g.rotate(0.05 * a.breath - 0.12 * a.hit);
  g.save();
  g.translate(-8, 3);
  g.rotate(-0.16 + 0.09 * Math.sin(a.tide * 6) + 0.29 * a.walk);
  part('cutthroat knot', () => {
    piece('M2 1Q-6 -3 -9 -2L-16 2L-12 3L-15 6Q-9 5 -5 3L-3 3L-10 10L-5 10L1 5Z', '#b21a2f', 1.25);
    piece('M-12 1L-9 -1L-3 0L-6 1Z', '#ff5843', 0);
  });
  g.restore();
  part('cutthroat mask', () => {
    piece('M-9 2L-9 -8L3 -11L10 -6L11 4L7 8L-3 8Z', gradient(-7, -4, 15, 8, '#aa5140', '#f5af6b', '#dd7954'));
    piece('M-9 -3L-14 -2L-12 2L-7 4Z', '#ea9164', 1.25);
    piece(
      'M-10 3L-12 -5L-15 -5L-11 -9L-15 -13L-7 -12L-10 -17L-2 -14L1 -17L4 -14Q10 -15 13 -9L9 -10L11 -6L4 -8L0 -6L2 -9L-5 -6L-7 1Z',
      gradient(-5, -16, 3, 15, '#90513a', '#4b282b', '#211828'),
    );
    piece('M-11 -12L-4 -10L-7 -14L1 -11L-5 -10L-9 -7Z M2 -14L8 -12L4 -12Z', '#b06a42', 0);
    piece('M-7 -4L-4 -5L4 -1L11 -5L10 1L6 2L4 0L1 2L-5 1Z', ink, 0);
    piece('M-4 -2L2 0L1 1L-3 0ZM6 0L10 -2L9 0L7 1Z', ivory, 0);
    line('#8a392e', 1, [-1, -6], [-2, -4]);
    piece('M-10 0L-3 3L5 0L12 2L10 9L2 12L-6 9Z', gradient(0, 1, -1, 11, '#ff4035', '#c8182a', '#720f2b'), 1.45);
    piece('M-8 3L2 6L10 3L2 8Z M-3 8L3 9L7 8L3 10Z', '#8c1128', 0);
    line('#ff9a69', 1, [-4, 4], [5, 1.4], [10, 2.6]);
    oval(-10, 2, 2, 2, ink);
    oval(-10, 2, 1.25, 1.25, brass);
  });
  g.restore();
}
function cutthroat(a) {
  dirk(a, false);
  part('cutthroat vest', () => {
    piece('M-9 -15L7 -16L10 -10L8 -3L10 3L2 2L0 5L-9 2L-8 -6L-11 -9Z', gradient(-9, -11, 17, 9, '#604451', '#242134', '#403443'));
    piece('M-5 -14L-2 -14L8 -7L7 -4Z M-7 -6L6 -14L8 -13L-4 -5Z', '#935039', 0.65);
    piece('M-9 -5L8 -6L9 -2L-9 -1Z', '#693729', 0.9);
    piece('M0 -5L5 -6L6 -2L1 -1Z', brass, 0.9);
    piece('M2 -4L4 -4L4 -3L2 -3Z', ink, 0);
  });
  dirk(a, true);
  part('cutthroat shoulder', () => {
    piece('M-13 -10Q-13 -17 -6 -16L-2 -11L-8 -8Z', gradient(-9, -16, 2, 8, '#776479', '#272333'), 1.3);
    line('#c0824e', 1.3, [-12, -11], [-8, -10], [-4, -12]);
    oval(-10, -13, 0.85, 0.85, ivory);
  });
  redMask(a);
}
function filthyThroat(a) {
  const t = state.time;
  g.save();
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1,
      f = (t * 0.57 + i * 0.317) % 1;
    const x = side * (16 + f * 10 + 4 * Math.sin(7 * f + i)),
      y = 3 - 43 * f;
    g.globalAlpha = 0.43 * Math.sin(f * Math.PI);
    oval(x, y, 7 + 5 * f, 6 + 4 * f, '#79bf27');
    oval(x + side * 5, y - 3, 5, 5, '#c9ee49');
    g.globalAlpha *= 2;
    oval(x + side * 8, y - 7, 1.2, 1.2, '#dafe50');
  }
  g.restore();
  piece('M-9 -19L-23 -12L-29 8L-19 4L-12 9L0 -7Z', '#9c1628');
  g.save();
  g.translate(8, -3);
  cutlass(a);
  g.restore();
  g.save();
  g.translate(0, -0.7 * a.breath);
  part('Sami belly', () => {
    piece('M-18 -8Q-22 -25 2 -22Q19 -23 19 -4L16 5L-16 5Z', gradient(-13, -20, 9, 24, '#b73937', '#54182b', '#311b2c'));
    piece('M-12 -10Q-8 -21 10 -16C23 -13 25 4 9 5Q-12 6 -12 -10Z', gradient(4, -12, 0, 17, '#ffbd76', '#d57c4e', '#8a3e39'));
    line('#853d33', 1.2, [8, -2], [9, -1], [11, -2]);
    piece('M-16 -3Q1 6 18 1L16 6Q2 11 -16 3Z', '#573136');
    piece('M0 2L10 3L9 9L-1 8Z', brass, 1);
    piece('M2 4L8 5L7 7L2 6Z', ink, 0);
    piece('M-22 -13L-17 -24L-13 -18L-7 -21L-6 -12L-15 -8Z', brass);
    oval(-16, -7, 6, 6, ink);
    oval(-16, -8, 5, 4.8, '#b46341');
    piece('M-22 -7L-11 -9L-9 -3L-20 0Z', '#753437', 1);
    oval(-16, -4, 1.5, 1.5, brass);
  });
  g.translate(2 + a.sway, -25 + a.wind);
  g.rotate(-0.1 - 0.12 * a.hit);
  part('Sami sneer', () => {
    piece(
      'M-12 -4Q-12 -15 1 -14Q13 -14 12 -2C19 9 9 14 0 13Q-14 12 -12 4Q-20 -4 -12 -4Z',
      gradient(0, -12, 0, 24, '#ffd58a', '#d98854', '#974339'),
    );
    piece('M-12 -4L-19 -12L-16 -4L-23 0L-12 1Z M-13 -9Q0 -15 12 -10L13 -6Q3 -8 -12 -4Z', '#ca2738', 1);
    line('#ff7943', 1, [-11, -9], [-1, -11], [7, -10]);
    piece('M-12 -2L-7 4L-5 1L-3 6L9 5L13 1L12 8L5 13L-3 11L-4 14L-10 9Z', '#492835', 0.8);
    piece('M-8 -5L2 -2L-2 1L-7 0Z M5 -2L12 -5L10 0L6 0Z', '#ffe878', 1.3);
    oval(-2.5, -1.4, 1, 1, ink);
    oval(8, -1.7, 0.8, 0.9, ink);
    piece('M-4 4Q3 6 11 2Q10 10 1 9Z', ink, 0);
    piece('M-2 5L2 5L1 8Z M6 4L9 3L8 6L6 6Z', '#f6dc83', 0);
    piece('M1 -2Q6 -4 8 1Q7 5 1 3Q-2 1 1 -2Z', '#d04b3a', 1);
    oval(3, 0, 1.4, 0.8, '#ffad6d');
    oval(-8, 1, 1.3, 1.3, '#724036');
    oval(-12, 4, 2, 2, brass);
  });
  g.restore();
  for (let i = 0; i < 3; i++) {
    const x = 29 * Math.cos(t * 3 + i * 2.1),
      y = -22 + 13 * Math.sin(t * 5 + i * 2.1);
    oval(x + 1, y - 1.6, 1.6, 0.9, ivory);
    oval(x, y, 1.6, 1.3, ink);
  }
}
export function drawBandit(e, a) {
  const hood = e.ambusher ? '#475c7b' : '#537054',
    edge = e.ambusher ? '#98cde1' : '#aabb79',
    scarf = e.ambusher ? '#41779a' : '#bd3a35',
    key = 'greenwood ' + hood;
  boots(a, e.cutthroat ? '#362736' : '#653533', brass);
  g.translate(5 * a.strike - 3 * a.wind - 3 * a.hit, -a.bob + 2 * a.stagger);
  g.rotate(a.turn + 0.12 * a.strike - 0.1 * a.wind + (e.fleeing ? 0.22 : 0));
  if (e.sami) return filthyThroat(a);
  if (e.cutthroat) return cutthroat(a);
  g.save();
  g.translate(-6, -15);
  g.rotate(0.09 * Math.sin(a.tide * 6) + a.walk * (0.95 + a.sway * 0.17));
  part(key + ' tails', () => {
    piece('M1 0L-7 5L-10 13L-7 12L-9 18L-2 15L5 17L5 4Z', gradient(-7, 0, 4, 16, hood, '#272136'));
    piece('M1 -1L-5 9L-7 6L-8 14L-12 13L-10 4L-4 -1Z', scarf, 1);
    line(brass, 1, [-10, 9], [-8, 9.5]);
  });
  g.restore();
  part(key + ' coat', () => {
    piece('M-7 -16L8 -16L10 -9L7 -3L9 3L1 2L-1 5L-9 2L-7 -6L-10 -10Z', gradient(-3, -13, 2, 16, '#98504a', '#42253a', '#281c32'));
    piece('M-8 -14L-5 -16L9 -4L6 0Z', '#d58a49', 1);
    piece('M-10 -5L8 -5L9 -1L-8 0Z', '#512e2a', 1);
    piece('M0 -4L5 -4L5 -1L0 -1Z', brass, 0.6);
    piece('M-11 -4L-5 -4L-5 2L-10 3Z', '#9e6248', 1);
    oval(-8, -2, 1, 1, brass);
    piece('M-12 -9Q-12 -16 -6 -16L-1 -13L-5 -9Z', '#725049', 1.2);
    line(brass, 1, [-10, -11], [-5, -12]);
  });
  g.save();
  g.translate(1 + a.sway * 0.55, -22 - 0.45 * a.breath + a.wind);
  g.rotate(0.04 * a.breath - 0.13 * a.hit);
  part(key + ' mask', () => {
    piece(
      'M-13 9Q-9 4 -13 -3L-11 -13L-13 -17Q-1 -15 5 -13Q14 -10 13 3L10 10L2 8L-5 11Z',
      gradient(-8, -14, 7, 24, edge, hood, '#242638'),
    );
    piece('M-11 -15L0 -10L-6 -7L-8 -3L-10 -9L-7 -8Z', hood, 0);
    piece('M-8 2Q-4 -6 4 -8Q12 -6 12 2L9 8L-2 8Z', '#201d31', 1.35);
    piece('M-9 1Q-5 -9 4 -11L11 -7L4 -9Q-4 -5 -9 1Z', edge, 0);
    piece('M-6 -1L-2 -4L3 -5L10 -4L11 0L9 4L0 6L-5 3Z', '#a56b4c', 0);
    piece('M-6 -3L4 0L12 -4L10 2L4 3L-3 2Z', ink, 0);
    piece('M-4 -1L2 0L1 1.7L-2 1ZM6 0L10 -2L9 1L7 1.2Z', '#ffe28e', 0);
    piece('M-8 2L4 1L11 2L9 9L-1 12L-7 9Z', gradient(0, 2, -2, 9, scarf, '#421b33'), 1.1);
    line(scarf, 1.6, [-7, 5], [1, 8], [8, 5]);
    line('#ffdb99', 0.85, [-6, 3], [1, 3], [5, 2]);
    piece('M-8 3L-5 6L-8 9L-11 6Z', brass, 0.9);
    oval(-8, 6, 1.1, 1.1, ink);
    line(brass, 1.2, [-11, -6], [-9, -5]);
    line(brass, 1.2, [-11, -3], [-9, -2]);
  });
  g.restore();
  if (!e.range || e.blow) return cutlass(a);
  const aim = e.volleyAim;
  const draw = aim ? Math.min(1, Math.max(0, 1 - (aim.at - state.time) / aim.wind)) : 0;
  const kick = Math.max(0, 1 - (state.time - (e.shotAt ?? -9)) / 0.18);
  g.save();
  g.translate(0, -11);
  if (aim) g.rotate(draw * Math.atan2(aim.y - e.y + (e.z || 0) - aim.z, Math.abs(aim.x - e.x)));
  longbow(a, draw, kick, '#ff6547', brass);
  g.restore();
}
export function drawSignal(e, y) {
  const since = e.alarmAt == null ? Infinity : state.time - e.alarmAt;
  if (since >= 1 && (!e.fleeing || e.ai?.state !== 'combat')) return;
  g.save();
  g.translate(e.x, y - 10 + 1.3 * Math.sin(state.time * 8));
  if (since < 1) {
    g.globalAlpha *= Math.min(1, (1 - since) * 3);
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      g.beginPath();
      g.arc(0, 0, 7 + since * 12, -0.73, 0.73);
      g.strokeStyle = '#ffbf52';
      g.lineWidth = 2;
      g.stroke();
      g.restore();
    }
    piece('M-2 -7H2L1 1H-1Z M-1.5 3H1.5V6H-1.5Z', '#ffe68c', 1.2);
  } else {
    piece('M-6 -1L0 -6L6 -1L4 1L0 -2L-4 1Z M-6 4L0 -1L6 4L4 6L0 3L-4 6Z', brass, 1.15);
  }
  g.restore();
}
