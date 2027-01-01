// Road pilgrims, dispatch runners, pack-mule trains and the traders at both kinds of wagon.
import { ctx as g } from './canvas.js';
import { light } from './gradients.js';
import { line, lines, oval, shape } from './horses.js';
import { beginFigure, part } from './parts.js';
import { boots, piece, ink, gold, ivory } from './foeRig.js';
import { player, state } from '../core/state.js';
import { terrainSmooth } from '../core/math.js';

const leather = '#804334',
  warm = '#ffc48b',
  hide = '#b28259';
function arm(from, elbow, to, c, skin = warm) {
  line(ink, 7, from, elbow, to);
  line(c, 4.6, from, elbow, to);
  oval(...to, 3.65, 3.65, ink);
  oval(...to, 2.55, 2.55, skin);
}
const satchel = (c) =>
  part('satchel ' + c, () => {
    piece('M-7 -5L6 -6L7 4L-5 6L-8 3Z', leather);
    piece('M-7 -6L6 -6L5 -1L-2 2L-7 0Z', c, 1.2);
    oval(-1, 0, 1.6, 2, gold);
  });
function mule(t, f, c) {
  // Diagonal foot pairs alternate. The near hind hoof reaches under the belly between the forefeet.
  g.save();
  g.translate(-61, 0);
  oval(0, 11, 26, 5, '#11092366');
  const bob = 0.95 * Math.cos(f * 2);
  const leg = (x, j) => {
    const step = Math.sin(f + j),
      lift = Math.max(0, Math.cos(f + j));
    const hoof = x + step * 5.7,
      ankle = 9 - 4.1 * lift;
    return [
      [x, -5 + bob],
      [x + step * 2 + Math.sign(x) * 2.8, 3 - 3 * lift],
      [hoof, ankle],
    ];
  };
  const pair = (color, hind, fore) => {
    lines(ink, 6, hind, fore);
    lines(color, 3.6, hind, fore);
    const hoof = ([, , [x, y]]) => [
      [x - 1, y + 2],
      [x + 2, y + 2],
    ];
    lines(ink, 3.5, hoof(hind), hoof(fore));
  };
  pair('#664347', leg(-10, Math.PI), leg(14, 0));
  g.save();
  g.translate(0, bob);
  g.save();
  g.translate(-17, -7);
  g.rotate(0.38 * Math.sin(t * 4.5));
  part('mule tail', () => piece('M0 -3Q-7 0 -7 7L-10 16L-4 14L-4 18Q-1 14 -3 5L2 2Z', '#5a3934'));
  g.restore();
  part('mule body', () => {
    piece('M-18 0Q-25 -15 -8 -15L10 -16Q21 -16 21 -6L17 3Q8 0 1 5L-11 2L-14 5Z', hide);
    piece('M-16 -1Q-3 4 15 -3L14 0Q0 7 -16 -1Z', '#eec68f', 0);
  });
  g.save();
  g.translate(13, -8);
  const pitch = 0.1 * Math.sin(f * 2 + 0.5);
  g.rotate(pitch);
  part('mule neck', () => {
    piece('M0 6Q-5 -6 1 -14L6 -20L6 -14L13 -16L11 -9L7 -1L4 6Z', '#573939');
    piece('M0 4Q-1 -11 10 -15L18 -10L12 -4L7 -1L5 7Z', hide);
  });
  g.translate(12, -12);
  for (const s of [-1, 1]) {
    g.save();
    g.translate(s * 2, -3);
    g.rotate(0.42 * s + 0.2 * Math.sin(t * 5 + s));
    part('mule ear', () => {
      piece('M-2 2Q-6 -9 -2 -14Q3 -9 1 2Z', hide, 1.2);
      line('#7c3d37', 1.3, [-1, -2], [-2, -9]);
    });
    g.restore();
  }
  const shut = Math.sin(t * 2) > 0.99;
  part(shut ? 'blinking mule' : 'mule', () => {
    piece('M-6 0Q-6 -8 2 -6L11 4L9 9L-1 8L-4 4Z', hide);
    piece('M5 1L11 4L9 9L2 8Z', '#ffe4b2', 0.8);
    oval(8, 5, 1, 1.4, ink);
    line(leather, 2, [-4, 0], [4, 0], [1, 8]);
    oval(0.6, -1, 1.6, shut ? 0.26 : 2.1, ink);
  });
  g.restore();
  g.restore();
  pair(hide, leg(-14, 0), leg(10, Math.PI));
  g.translate(0, bob);
  piece('M-15 -16L7 -17L10 -1L-1 3L-13 1Z', c);
  g.rotate(0.09 * Math.sin(f + 0.43));
  part('mule load', () => {
    piece('M-16 -12L-14 -23L3 -22L9 -13Z', leather);
    line(ink, 10, [-12, -21], [3, -21]);
    line('#eeb861', 7.8, [-12, -21], [3, -21]);
    for (const x of [-10, 0]) line('#64373a', 2, [x, -25], [x, -17]);
  });
  g.translate(-3, -10);
  g.scale(1.32, 1.26);
  satchel('#cc8146');
  g.restore();
  // Project the moving bridle ring into the handler's coordinates.
  return [-48 + 14 * Math.cos(pitch) + 6 * Math.sin(pitch), -8 + bob + 14 * Math.sin(pitch) - 6 * Math.cos(pitch)];
}

const carrierCoats = { local: '#23746c', watch: '#80448d', home: '#c66a42' };
function dispatchBag(load) {
  if (load === 'watch') {
    part('post provision roll', () => {
      piece('M-17 -1L-21 -13L-9 -17L-4 -3L-9 1Z', leather);
      piece('M-20 -8L-18 -1L-6 -4L-9 -11Z', '#a46138', 1.2);
      line(gold, 1.7, [-17, -12], [-14, -1]);
      line(ink, 9, [-19, -12], [-10, -15]);
      line('#779cb8', 6, [-19, -12], [-10, -15]);
      line(ivory, 1.2, [-17, -15], [-16, -10]);
      oval(-20, -12, 2.7, 2.7, ink);
      oval(-20, -12, 1.6, 1.6, gold);
    });
  }
}
// A pilgrim carries a folded letter. The watch runner reads a tied dispatch with
// a roll of winter cloth on his back. Both hand in their mail at either end.
function carryLetter(hand, load, reach, stride) {
  g.save();
  g.translate(hand[0] - 3, hand[1] - 4);
  g.rotate(-0.23 - 0.18 * stride + 0.52 * reach);
  if (load === 'home')
    part('post sealed letter', () => {
      piece('M-7 -4L7 -4L7 5L-7 5Z', ivory, 1.3);
      line('#954833', 1.2, [-6, -3], [0, 1], [6, -3]);
      oval(0, 1, 2.2, 2.2, '#bc2430');
      oval(-0.5, 0.4, 0.8, 0.8, '#ff9966');
    });
  else
    part('post wrapped orders', () => {
      piece('M-3 -8L4 -9L4 5L-3 5Z', ivory, 1.2);
      line('#8a342a', 2.4, [-3, -2], [4, -2]);
      oval(0.4, -2, 1.3, 1.3, gold);
    });
  g.restore();
}

export function traveller({ x, y, dir, kind, phase: f, i, walking = 1, delivery, exchange = 0 }) {
  const t = state.time + i,
    runner = kind === 'messenger',
    pilgrim = kind === 'pilgrim',
    coat = carrierCoats[delivery] || (runner ? '#457aa2' : pilgrim ? '#d8b880' : i % 2 ? '#a53c36' : '#28796c'),
    accent = runner ? '#e35238' : pilgrim ? '#246069' : '#693048',
    stride = Math.sin(f) * walking,
    bob = 0.55 + 1.4 * stride ** 2 + (1 - walking) * 0.57 * Math.sin(3.8 * t),
    near = 1 - terrainSmooth(36, 140, Math.hypot(player.x - x, player.y - y));
  g.save();
  g.translate(x, y);
  g.scale(dir, 1);
  g.lineJoin = g.lineCap = 'round';
  beginFigure();
  oval(0, 11, 15, 5, '#11092366');
  const lead = kind === 'mule' && mule(t, f + 0.51, coat);
  boots({ wind: 0, phase: f, bob, walk: walking * (runner ? 1 : 0.8) }, leather, gold);
  if (lead) {
    const hand = [-12, -4 - bob + stride * 2];
    const rope = [lead, [-28, -4 + stride], [-20, -1 + stride], hand];
    line(ink, 2.6, ...rope);
    line('#ffca85', 1, ...rope);
    arm([-6, -11 - bob], [-11, -10 - bob], hand, coat);
  }
  if (pilgrim) {
    const hand = [13 + 3.2 * stride, -6 - bob];
    // The foot of the staff stays on the ground through each downbeat.
    g.save();
    g.translate(...hand);
    g.rotate(-0.21 * stride);
    line(ink, 4, [0, 17 + bob], [0, -23]);
    line('#97532c', 2, [0, 17 + bob], [0, -23]);
    part('staff star', () => {
      piece('M0 -16L-5 -24L0 -31L5 -24Z', gold);
      piece('M0 -18L-3 -23L0 -28L2 -24Z', ivory, 0);
    });
    g.restore();
    arm([6, -12 - bob], [9, -6 - bob], hand, accent);
  }
  if (lead) arm([6, -10 - bob], [10, -6 - bob], [11 + 3 * stride, -1 - bob - near * 4], coat);
  if (runner) arm([5, -10 - bob], [8 + stride * 5, -6 - bob], [10 + stride * 7, -9 - bob - stride * 4], coat);
  g.translate(0.7 * stride, -bob);
  g.rotate((runner ? 0.18 : 0.02) * walking + 0.058 * Math.cos(f) * walking + 0.15 * exchange);
  g.save();
  g.translate(-4, -10);
  g.rotate(0.16 * Math.cos(f - 0.65));
  part('scarf ' + accent, () =>
    piece(runner ? 'M3 0Q-18 -13 -27 -4L-23 -3L-27 0Q-20 -4 -6 4Z' : 'M0 -4L-7 -5L-18 14L-5 10L3 12Z', accent),
  );
  g.restore();
  if (delivery) dispatchBag(delivery);
  part(`wayfarer ${kind} ${coat}`, () => {
    piece('M-8 -11Q-4 -18 6 -13L10 4L3 6L-11 4Z', coat);
    piece('M-7 -10L-8 2L2 4L-4 -7Z', '#34132966', 0);
    line(ink, 3, [-8, -2], [8, -2]);
    line(gold, 2, [2, -2], [5, -2]);
    if (!pilgrim) line(leather, 3, [-8, -1], [5, -12]);
  });
  if (!pilgrim) {
    g.save();
    g.translate(-10, 1);
    g.rotate(0.21 * stride);
    if (runner)
      part('letters', () => {
        piece('M-5 -2L-5 -10L4 -10L5 -3Z', ivory, 1);
        line('#ac383a', 1.3, [-5, -7], [4, -7]);
      });
    satchel('#a95936');
    g.restore();
  }
  g.save();
  g.translate(2, -18 + 0.56 * Math.sin(f * 2 - 0.3));
  g.rotate(near * dir * Math.sign(player.x - x) * 0.11 - 0.05 + 0.067 * Math.sin(f));
  const shut = Math.cos(t * 2) > 0.993;
  part(`${shut ? 'blinking' : 'head of'} ${kind} ${coat}`, () => {
    piece('M-7 3L-7 -5L0 -9L7 -6L8 1L10 3L7 7L2 8L-3 6Z', warm);
    piece('M-5 0L-1 4L6 7L2 7L-4 5Z', '#cf7552', 0);
    line('#924136', 1, [4, 4], [7, 4]);
    if (pilgrim) {
      piece('M-11 5Q-11 -12 2 -13L9 -6L2 -3L-2 9L-11 12Z', accent);
      piece('M-8 7L-6 -5L1 -10L-4 -4Z', '#61aca3', 0);
      piece('M0 3L5 5L9 4L6 12L1 9Z', ivory, 1);
    } else {
      piece('M-9 -2Q-9 -11 3 -9L8 -5L1 -4L-3 4L-6 6Z', ink);
      piece(
        runner ? 'M-9 -4Q-8 -16 3 -11L9 -5L13 -4L3 -3Z' : 'M-14 -3L-6 -7L-5 -13L6 -11L8 -6L14 -4Q10 -1 -14 -3Z',
        runner ? coat : '#854732',
      );
      line(gold, 1.9, [-7, -6], [7, -5]);
    }
    oval(5, 0.1, 1.45, shut ? 0.19 : 1.8, ink);
  });
  if (runner) {
    g.translate(-5, -6);
    g.rotate(0.25 * Math.sin(f * 2));
    part('feather', () => piece('M1 -1L-8 -9L-16 -8L-11 -6L-14 -4L-6 -4Z', ivory, 1.2));
  }
  g.restore();
  if (delivery) {
    const hand = [-8 - stride * 4 + 27 * exchange, -4 + 2 * stride - 4 * exchange];
    arm([-6, -11], [-12 + 14 * exchange, -3 + stride], hand, coat);
    if (delivery !== 'local') carryLetter(hand, delivery, exchange, stride);
  } else if (!lead) {
    const wave = near * (0.5 + 0.5 * Math.sin(t * 8)),
      dx = runner ? 6 : 4;
    const hand = [-4 - stride * dx - 6 * near, -3 + 3 * stride - 7 * wave];
    arm([-6, -11], [-9 - stride * 4, -5 + stride], hand, coat);
  }
  g.restore();
}

export function traderAtCart(x, y, kind) {
  const t = state.time + 0.3 * x,
    red = kind === 'MARLO' || kind === 'mending',
    coat = red ? '#ab383f' : '#61418c',
    shadow = red ? '#661f33' : '#332448',
    near = 1 - terrainSmooth(44, 147, Math.hypot(x - player.x, y - player.y)),
    turn = Math.tanh((player.x - x) / 34) * near,
    f = (((t * 0.57) % 1) + 1) % 1,
    toss = Math.min(1, f / 0.51),
    bob = Math.sin(t * 2.9),
    flick = red ? Math.sin(toss * Math.PI) : 0.4 + 0.43 * Math.sin(t * 2.6),
    wrist = [14 + Math.sin(t * 3) * 1.6, -6 + bob - 5 * flick - 5 * near];
  g.save();
  g.lineJoin = g.lineCap = 'round';
  beginFigure();
  part('robe ' + coat, () => {
    oval(0, 10, 15, 5, '#160c2380');
    for (const s of [-1, 1]) oval(s * 6, 9, 5.2, 3.9, ink);
    piece('M-9 -13L7 -14L13 8Q0 13 -14 8Z', coat);
    piece('M-11 -3L1 -6L-4 9L-13 8Z', shadow, 0);
    line(gold, 1.4, [-12, 6], [-2, 8], [11, 6]);
    piece('M-6 -7L0 -8 6 -7 4 6 0 9 -5 6Z', shadow, 1, gold);
    piece('M-2 4L0 1 2 4 0 7Z', gold, 0);
    line(ink, 4, [-10, -1], [9, -1]);
    line('#a05935', 2, [-10, -1], [9, -1]);
  });
  g.translate(0, bob);
  g.rotate(0.054 * Math.sin(t * 1.5) + 0.06 * turn);
  arm([-7, -11], [-12, -4], [-9 + 4 * near, 0], shadow);
  g.save();
  g.translate(-9 + 4 * near, 2);
  g.rotate(-0.11 * turn + 0.09 * bob);
  satchel('#c88748');
  g.restore();
  g.save();
  g.translate(turn, -19 + flick);
  g.rotate(0.08 * bob + 0.19 * flick + 0.12 * turn);
  part('trader ' + coat, () => {
    if (!red) {
      piece('M-13 6Q-14 -9 -3 -12L8 -18L6 -10Q15 -2 10 7L0 11Z', coat);
      piece('M-10 4Q-11 -4 0 -8Q9 -4 8 5L0 9Z', ink, 1, gold);
      piece('M-9 -6L-2 -11L5 -15L-4 -7Z', '#ae87dd', 0);
      piece('M-1 -9L5 -14 4 -9 10 -4 3 -7Z', '#b58aed', 0);
      line('#d8affc', 1, [-12, 4], [-11, -2], [-8, -7]);
      piece('M-4 -9L0 -14 4 -9 0 -5Z', gold, 1);
      piece('M-2 -9L0 -12 2 -9 0 -7Z', '#72fede', 0);
      for (const k of [-1, 1]) {
        line(gold, 1.1, [k * 10, -2], [k * 11, 2]);
        piece(k < 0 ? 'M-13 4L-11 1 -9 4 -11 8Z' : 'M13 4L11 1 9 4 11 8Z', '#82efff', 0.85);
      }
    } else {
      piece('M-9 3Q-13 -11 0 -11Q12 -11 9 0L11 3L7 8L0 10L-8 6Z', warm);
      piece('M-12 -4Q-9 -15 0 -14L9 -8L11 -3L1 -6L-9 -1Z', coat);
      line(gold, 2, [-9, -4], [1, -8], [8, -6]);
      piece('M-9 -4Q-5 -8 4 -9L9 -6 2 -6Z', '#de6950', 0);
      piece('M-5 -8Q-10 -16 -5 -19L0 -9Z', '#68b8b5', 1);
      piece('M-7 -8L-4 -12 -1 -8 -4 -5Z', gold, 1);
      piece('M-11 2Q-8 7 -3 3L1 3Q9 7 10 1Q13 9 4 8L1 6Q-11 12 -11 2Z', '#643340', 1);
      line('#ab7454', 1.1, [-8, 6], [-5, 6], [-3, 5]);
      oval(-3, 0, 4.1, 4, ink);
      oval(-3, 0, 3.4, 3.3, gold);
      oval(-3, 0, 2.7, 2.7, '#75b9b8');
      line('#ffe49f', 1, [-7, 0], [-10, -1]);
      oval(-9, 4, 1.5, 2.8, gold);
    }
  });
  for (const s of [-1, 1])
    oval(
      3.15 * s + 0.68 * turn + 0.67 * flick,
      -0.55 - flick * 0.81,
      1.27,
      Math.cos(t * 1.62) > 0.993 ? 0.23 : 1.9,
      red ? ink : gold,
    );
  g.restore();
  part('collar', () => {
    piece('M-11 -11L0 -6L10 -12L5 -5L0 -3L-8 -6Z', gold, 1);
    oval(0, -6, 2.3, 2.3, '#42cdae');
  });
  arm([8, -10], [12, -5], wrist, coat);
  if (!red) {
    // Vesper appraises a suspended stone. The outer stars turn on an ellipse around its equator.
    g.translate(wrist[0] + 3 + 2 * near, wrist[1] - 11 - 2 * Math.sin(t * 2.1));
    light(g, 0, 0, 20, '#4dbdff8c');
    g.rotate(0.24 * Math.sin(t * 3));
    part('vesper crystal', () => {
      piece('M0 -8L5 -1 0 7 -5 -1Z', '#52eadd', 1.4);
      piece('M0 -8L-5 -1 0 1Z', '#e5fff0', 0);
      piece('M0 1L5 -1 0 7Z', '#4051bc', 0);
      line('#98fdf8', 1, [-3, -1], [0, 1], [4, -1]);
    });
    for (let i = 0; i < 3; i++) {
      const a = t * 3 + i * 2.094;
      oval(Math.cos(a) * 8, Math.sin(a) * 4, 1, 1.2, ivory);
    }
    g.restore();
    return;
  }
  // Toss and catch at the same wrist anchor. The coin turns edge-on in the air.
  g.translate(...wrist);
  g.translate(5 * flick, -6 - 4 * toss * (1 - toss) * (21 + near * 4));
  g.scale(0.16 + 0.84 * Math.abs(Math.cos(3 * Math.PI * toss)), 1);
  part('coin', () => {
    oval(0, 0, 4, 4.5, ink);
    oval(0, 0, 3.1, 3.7, gold);
    oval(0, 0, 1.6, 2, '#bd6528');
    line(ivory, 1.2, [-2, 0], [-1, -2], [1, -2]);
  });
  const gleam = flick ** 9;
  if (gleam > 0.1) {
    g.scale(gleam, gleam);
    shape(ivory, [-2, -9], [-1, -4], [3, -3], [-1, -2], [-2, 3], [-3, -2], [-7, -3], [-3, -4]);
  }
  g.restore();
}
