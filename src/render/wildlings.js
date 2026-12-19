// Silhouette and motion for the small overworld enemies, independent of their hit circles and AI.
import { pelt as showPelt, battleKit } from './bestiary.js';
import { state } from '../core/state.js';
import { nearestAlive } from '../core/party.js';
import { ctx } from './canvas.js';
import { shade, glow } from './landscape.js';
import { line, oval, shape } from './horses.js';

const poses = new WeakMap(),
  ink = '#1d1427',
  bone = '#fff1c7',
  bronze = '#edac4d';
const names = {
  stalker: 'Gloam wolf',
  rareStalker: 'Starfang',
  prairieProwler: 'Prairie prowler',
  duneProwler: 'Dune prowler',
  ashStalker: 'Ash hound',
  moorStalker: 'Moor wolf',
  mossStalker: 'Thornwood wolf',
  lynxProwler: 'Autumn lynx',
  brute: 'Hill brute',
  rareBrute: 'Ironjaw',
  archer: 'Briar archer',
  boneguard: 'Boneguard',
  skeletonArcher: 'Bone archer',
  demon: 'Rift fiend',
  demonArcher: 'Rift weaver',
  cityPatrol: 'Patrol',
};
// A creature's name for people to read: its own name, a known kind, or the kind written out ("bellGuard" -> "Bell guard").
export function creatureName(e) {
  if (e.name) return e.name;
  if (names[e.kind]) return names[e.kind];
  const words = String(e.kind || 'Creature')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase();
  return words[0].toUpperCase() + words.slice(1);
}
function plate(fill, ...points) {
  shape(fill, ...points);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.45;
  ctx.stroke();
}
// The pelts of the homelands' beasts (world/homelands.js): dark, fur, light.
const PELTS = {
  duneProwler: ['#6a5634', '#c9ad72', '#fff0c4'],
  ashStalker: ['#1a1414', '#3e3434', '#ff8a3a'],
  moorStalker: ['#2e3036', '#6a6d76', '#cfd1d8'],
  mossStalker: ['#1c2a1a', '#4b6a38', '#b9e07a'],
  lynxProwler: ['#4a3018', '#b8783a', '#f6dcae'],
};
function beast(e, gait, bob, t, bite) {
  const cat = e.kind === 'prairieProwler',
    pet = e.kind === 'companion', // the ranger's wolf: grey-brown, like a real one
    pelt = !e.rare && PELTS[e.kind];
  const dark = pelt ? pelt[0] : cat ? '#693022' : pet ? '#3a3128' : e.rare ? '#2f1856' : '#252445';
  const fur = pelt ? pelt[1] : cat ? '#ce6b2f' : pet ? '#8a7a64' : e.rare ? '#8d57a4' : '#57558c';
  const light = pelt ? pelt[2] : cat ? '#ffbd54' : pet ? '#e2d6bd' : e.rare ? '#e19aff' : '#a9a7e3';
  const tail = Math.sin(t * 4) * 5;
  ctx.save();
  ctx.translate(0, -bob);
  plate(dark, [-10, 1], [-24, 3], [-33, -5 + tail], [-35, -17 + tail], [-26, -10 + tail], [-16, -7]);
  shape(fur, [-15, -3], [-28, -5 + tail], [-34, -15 + tail], [-24, -8 + tail]);
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      const x = s * 10 + d * 3,
        stride = gait * d * s,
        y = 11 + bob - Math.max(0, stride * 4);
      line(ink, 6, [x, 0], [x + stride * 5 - 1, y - 1], [x + stride * 5 + 2, y - 1]);
      line(d === 1 ? fur : dark, 3.8, [x, 0], [x + stride * 5 - 1, y - 2], [x + stride * 5 + 2, y - 2]);
    }
  }
  plate(dark, [-18, -3], [-13, -10], [-3, -9], [10, -16], [16, -6], [11, 5], [0, 3], [-14, 5]);
  shape(fur, [-17, -4], [-13, -9], [8, -10], [0, -1], [-8, -2], [-14, 2]);
  shape(light, [-14, -7], [-8, -9], [0, -8], [-7, -6]);
  for (let x = -11; x < 1; x += 5) shape(dark, [x, -9], [x + 4, -9], [x + 2, -4]);
  ctx.translate(3 * bite, Math.sin(t * 3.5) - 2 * bite);
  plate(
    fur,
    [-4, -15],
    [7, -15],
    [2, -26],
    [14, -18],
    [21, -24],
    [21, -13],
    [27, -7],
    [25, 0],
    [18, 1],
    [13, 7],
    [4, 3],
    [-2, -4],
    [3, -5],
  );
  shape(light, [0, -14], [9, -15], [5, -23], [14, -16], [17, -15], [9, -12], [5, -9]);
  shape(dark, [7, -19], [12, -16], [9, -15]);
  shape(dark, [4, -10], [19, -9], [22, -5], [12, 4], [1, -3], [8, -3]);
  shape(bone, [13, -6], [19, -8], [26, -6], [23, -1], [17, -1], [13, 3], [8, -1]);
  shape(ink, [22, -8], [28, -8], [26, -4], [23, -4]);
  plate('#fff1c7', [19, -3], [22, -3], [19, 2 + 3 * bite]);
  shape('#ff553b', [9, -13], [17, -10], [14, -7], [11, -8]);
  oval(14, -10, 1.7, 1, '#fff985');
  showPelt(e.kind, t, bite);
  ctx.restore();
}
function marauder(e, gait, bob, t, bite) {
  const undead = e.kind === 'skeletonArcher' || e.kind === 'boneguard',
    fiend = e.kind?.startsWith('demon'),
    bow = e.range || /archer/i.test(e.kind);
  const skin = undead ? '#c9b888' : fiend ? (bow ? '#4572bf' : '#c13e4d') : bow ? '#77ac52' : '#a96237';
  const high = undead ? bone : fiend ? (bow ? '#8ee8ff' : '#ff8565') : bow ? '#b7e76a' : '#e4a255';
  const cloth = e.rare ? '#e4963d' : undead ? '#348d94' : bow ? '#386944' : '#963143';
  const eye = undead || (fiend && bow) ? '#81ffff' : '#ffde6a';
  for (const s of [-1, 1]) {
    let x = 6 * s + s * gait * 5,
      y = 10 - Math.max(0, s * gait * 5);
    line(ink, 8, [4 * s, 0], [x, y - 2], [x + 2, y - 2]);
    line('#78503b', 4, [4 * s, 1], [x, y - 4]);
    line(bronze, 1.4, [x - 2, y - 5], [x + 3, y - 5]);
  }
  ctx.translate(bite * 2, -bob);
  if (fiend) {
    for (const s of [1, -1]) {
      const lift = Math.sin(t * 7) * 7;
      plate(cloth, [s * 6, -5], [s * 14, -26 + lift], [s * 29, -30 + lift], [s * 23, -5 + lift], [s * 17, -10], [s * 15, -1]);
      line(high, 1.5, [s * 11, -12], [s * 15, -25 + lift], [s * 26, -28 + lift]);
    }
  }
  plate(cloth, [-14, -12], [-5, -19], [10, -15], [8, -4], [11, 5], [2, 2], [-5, 5], [-11, 2]);
  shape('#140f28aa', [-11, -11], [8, -10], [-1, 1], [-11, 2]);
  line(ink, 4, [-9, -3], [8, -4]);
  oval(3, -3, 3, 2.5, bronze);
  plate(skin, [-15, -9], [-8, -12], [-7, -1], [-12, 2], [-17, -1]);
  plate('#657284', [-18, -9], [-14, -17], [-7, -18], [-4, -11], [-12, -7]);
  shape('#c2d5d3', [-16, -11], [-13, -16], [-8, -16], [-10, -14]);
  line(ink, 6, [6, -10], [13, -6]);
  ctx.save();
  ctx.translate(14, -6);
  if (bow) {
    const draw = e.shotCd > 0 ? Math.max(0, 1 - e.shotCd * 1.65) : 0;
    ctx.rotate(0.18 + 0.1 * Math.sin(t * 3));
    line('#fff3c4', 1, [-3, -17], [-4 - 9 * draw, 0], [-3, 17]);
    for (const [c, w] of [
      [ink, 5],
      [bronze, 2.5],
    ])
      line(c, w, [-3, -17], [5, -10], [6, 9], [-3, 17]);
    line(bone, 1.6, [-3 - 9 * draw, 0], [14 - draw * 9, 0]);
    shape('#e5fbff', [13 - 9 * draw, -3], [20 - 9 * draw, 0], [13 - 9 * draw, 3]);
  } else {
    ctx.rotate(0.28 + 1.56 * bite + 0.09 * Math.sin(3 * t));
    line(ink, 5, [0, 7], [0, -19]);
    line('#b8793c', 2, [0, 7], [0, -19]);
    plate('#71839c', [-4, -20], [3, -19], [10, -23], [14, -16], [11, -9], [4, -13], [-4, -13]);
    shape('#e4f7ff', [10, -22], [13, -16], [11, -10], [8, -12], [10, -16]);
  }
  oval(0, 0, 4.5, 4.5, ink);
  oval(0, -1, 3.5, 3, skin);
  ctx.restore();
  ctx.translate(1 + bite, -19 + Math.sin(t * 3) * 0.65);
  if (!undead && !fiend) plate(skin, [-5, 0], [-17, -7], [-12, 1], [-6, 4]);
  if (fiend || e.rare) for (const s of [-1, 1]) plate(bronze, [4 * s, -4], [13 * s, -14], [11 * s, -3], [7 * s, 1]);
  plate(skin, [-9, 0], [-7, -7], [1, -10], [9, -6], [10, 2], [7, 9], [-3, 8], [-6, 4]);
  shape(high, [-8, -2], [-6, -6], [1, -9], [8, -5], [2, -5], [-2, -2]);
  if (undead) for (let x = 0; x < 8; x += 3) line(ink, 1, [x, 6], [x, 9]);
  else {
    line(ink, 1.7, [-3, 5], [8, 6]);
    shape(bone, [-3, 6], [-4, 1], [1, 6]);
    shape(bone, [6, 6], [10, 2], [9, 7]);
  }
  shape(ink, [-6, -2], [3, 0], [10, -3], [9, 2], [6, 3], [3, 1], [1, 3], [-4, 2]);
  oval(-0.5, 0.9, 1.7, 0.9, eye, 0.15);
  oval(7.5, 0.2, 1.4, 0.9, eye, -0.32);
  if (bow && !fiend && !undead) {
    plate(cloth, [-10, 4], [-12, -5], [-8, -11], [0, -13], [10, -8], [11, -3], [3, -6], [-6, -4]);
    shape('#b4d5a6', [-10, -6], [-6, -10], [1, -12], [6, -9], [-1, -10]);
  }
  battleKit(e, t, bow, undead, fiend);
}
// The ranger's wolf (a minion, player/minions.js): the same animated beast, at the minion's place, biting when it strikes.
export function drawCompanionWolf(m, flip) {
  const t = state.time + m.id,
    gait = Math.sin(m.walk * 1.4),
    bob = Math.abs(gait) * 3 + Math.sin(t * 3) * 1.1,
    bite = m.swing > 0 ? Math.sin((m.swing / 0.22) * Math.PI) : 0;
  shade(m.x, m.y + 9, 21, 7.5);
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.scale(flip * 0.9, 0.9);
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.globalAlpha = Math.min(1, m.life * 1.2);
  beast({ kind: 'companion' }, gait, bob, t, bite);
  ctx.restore();
}
export function drawWildling(e) {
  const now = state.time,
    r = e.r || 16,
    s = r / 16;
  let a = poses.get(e);
  if (!a) poses.set(e, (a = { x: e.x, y: e.y, phase: e.x, walk: 0 }));
  const moved = Math.hypot(e.x - a.x, e.y - a.y);
  a.phase += Math.min(moved, 18) * 0.155;
  a.walk += ((moved > 0.02 ? 1 : 0) - a.walk) * 0.35;
  const target = nearestAlive(e).avatar,
    facing = (moved > 0.1 && Math.abs(e.x - a.x) > 0.1 ? e.x - a.x : target.x - e.x) < 0 ? -1 : 1;
  a.x = e.x;
  a.y = e.y;
  const near = Math.hypot(target.x - e.x, target.y - e.y) < r + target.r + 11;
  const t = now + (e.seed || 0),
    gait = Math.sin(a.phase) * a.walk,
    bob = Math.abs(gait) * 3 + Math.sin(t * 3) * 1.1,
    bite = near ? Math.max(0, Math.cos(t * 8)) ** 4 : 0;
  const animal = /stalker|prowler/i.test(e.kind);
  shade(e.x, e.y + r * 0.56, r * 1.32, r * 0.47);
  if (e.rare) glow(e.x, e.y - r * 0.4, r * 2.5, '#ffac32', 0.5 + 0.16 * Math.sin(t * 4));
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(s * facing, s);
  ctx.lineJoin = ctx.lineCap = 'round';
  if (e.hit > 0) {
    ctx.rotate(-e.hit * 1.2);
    ctx.translate(-3, -3);
    ctx.globalAlpha = 0.79;
  }
  if (animal) beast(e, gait, bob, t, bite);
  else marauder(e, gait, bob, t, bite);
  ctx.restore();
  const y = e.y - r * (animal ? 2.7 : 2.65),
    bar = e.rare ? '#ecad44' : '#e44c55';
  ctx.fillStyle = '#190e1c';
  ctx.fillRect(e.x - r - 1, y - 1, 2 * r + 2, 5);
  ctx.fillStyle = bar;
  ctx.fillRect(e.x - r, y, 2 * r * Math.min(1, e.hp / e.max), 3);
  if (e.rare) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '700 13px Barlow, sans-serif';
    const text = creatureName(e);
    ctx.lineWidth = 3.3;
    ctx.strokeStyle = ink;
    ctx.fillStyle = e.rare ? '#ffdf83' : '#fff0d6';
    ctx.strokeText(text, e.x, y - 6);
    ctx.fillText(text, e.x, y - 6);
    ctx.restore();
  }
}
