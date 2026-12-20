// Silhouette and motion for the small overworld enemies, independent of their hit circles and AI.
import { paintEasternGuard, paintFieldActor } from './procession.js';
import { trialEnabled } from '../ui/modelTrial.js';
import { drawFighter } from './forgeArt.js';
import { pelt as showPelt, battleKit } from './bestiary.js';
import { nearestAlive } from '../core/party.js';
import { ctx } from './canvas.js';
import { shade, glow } from './landscape.js';
import { line, oval, shape } from './horses.js';

import { boots, longbow, motion, piece, weapon, ink, ivory as bone, gold as bronze } from './foeRig.js';
// The original Starfang has an explicit rare respawn. Wild packs generate additional
// rareStalkers with their own respawnDelay but no rareRespawn identity.
export const isStarfang = (e) => e.kind === 'rareStalker' && e.rareRespawn > 0;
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
  if (e.kind === 'rareStalker' && !isStarfang(e)) return 'Gloam alpha';
  if (names[e.kind]) return names[e.kind];
  const words = String(e.kind || 'Creature')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase();
  return words[0].toUpperCase() + words.slice(1);
}
// The pelts of the homelands' beasts (world/homelands.js): dark, fur, light.
const PELTS = {
  duneProwler: ['#6a5634', '#c9ad72', '#fff0c4'],
  ashStalker: ['#1a1414', '#3e3434', '#ff8a3a'],
  moorStalker: ['#2e3036', '#6a6d76', '#cfd1d8'],
  mossStalker: ['#1c2a1a', '#4b6a38', '#b9e07a'],
  lynxProwler: ['#4a3018', '#b8783a', '#f6dcae'],
};

function beast(e, a) {
  const cat = /Prowler/.test(e.kind),
    pet = e.kind === 'companion',
    lynx = e.kind === 'lynxProwler';
  const [dark, fur, light] =
    PELTS[e.kind] ||
    (cat
      ? ['#7e351f', '#ed8636', '#ffce6e']
      : pet
        ? ['#493242', '#95735d', '#ffe6b4']
        : e.rare
          ? ['#44245e', '#9a57ce', '#dfacff']
          : ['#302746', '#605895', '#b1b9fa']);
  const t = a.tide,
    bite = a.strike,
    draw = a.wind,
    flash = a.hit > 0.68,
    sway = Math.sin(t * 3.8);
  const hip = -a.bob + draw * 2 - bite * 2 + a.sleep * 6 + a.stagger * 3,
    head = 4 * bite - 2 * draw - 4 * a.hit - 3 * a.sleep;
  // Diagonal pairs alternate. Hind hocks fold backwards, front wrists tip forward as the foot leaves the ground.
  function leg(front, side) {
    const phase = a.phase + (front === side ? 0 : Math.PI) + (front < 0 ? 0.19 : 0) * a.walk,
      stride = Math.sin(phase) * a.walk,
      lift = Math.max(0, Math.cos(phase)) * a.walk;
    const x = front * 10 + side * 2,
      toe = x + stride * (7 - 4 * Math.abs(a.pitch)) + (front > 0 ? bite * 5 : -bite * 3) + a.sleep * (front > 0 ? 6 : 8),
      y = 11 - 5 * lift + (side < 0 ? -2 : 0) + a.pitch * stride * 3;
    const points = [
      [x, -3 + hip],
      [x - front * 3 + stride * 3, 3 + hip - lift * 3],
      [toe - 1.6, y - 3],
      [toe + 1, y - 2],
    ];
    line(ink, 7.4, ...points);
    line(side > 0 ? fur : dark, 4.6, ...points);
    oval(toe + 1, y - 1, 4.1, 2.5, ink);
    oval(toe + 1, y - 1.7, 3.1, 1.6, side > 0 ? light : fur);
  }
  leg(-1, -1);
  leg(1, -1);
  ctx.save();
  ctx.translate(0, hip);
  ctx.save();
  ctx.translate(-11, -5);
  ctx.rotate(0.17 * sway + 0.25 * draw - 0.15 * bite - 0.54 * a.sleep - 0.14 * a.sway + (pet ? 0.25 * Math.sin(t * 12) : 0));
  if (cat) {
    if (lynx) {
      piece('M2 -2L-8 -5Q-18 -3 -10 3L-1 5Z', fur);
      piece('M-10 -5L-8 4Q-18 -1 -10 -5Z', dark, 0);
    } else {
      ctx.rotate(0.13 * sway);
      piece('M2 2C-13 12 -30 0 -22 -13Q-17 -17 -17 -12Q-23 -2 -2 -3Z', fur);
      piece('M-22 -13Q-17 -17 -17 -12L-19 -7L-24 -8Z', dark, 0);
    }
  } else {
    piece('M1 -3Q-11 0 -24 -14Q-26 -5 -21 1L-25 0Q-11 12 1 4Z', dark);
    piece('M-2 -1Q-15 0 -23 -12Q-21 -2 -12 0L-15 2Z', fur, 0);
    piece('M-24 -13L-16 -6L-20 -6L-17 -2Q-23 -4 -24 -13Z', light, 0);
  }
  ctx.restore();
  piece('M-18 -2Q-18 -12 -10 -12L1 -12L9 -16Q20 -9 11 5L1 2L-12 5Z', dark);
  piece('M-17 -3Q-16 -12 -9 -11L3 -12L5 -4Q-2 -6 -10 -1L-10 -5Z', flash ? bone : fur, 0);
  piece('M-15 -7Q-14 -12 -6 -10L-1 -10L-11 -8Z', light, 0);
  if (cat) for (const x of [-13, -8, -3]) shape(dark, [x, -10], [x + 4, -10], [x + 2, -5]);
  else piece('M-4 -11L5 -17L2 -12L10 -15L6 -3L-5 0L0 -7L-6 -5Z', fur, 0.9);
  ctx.restore();
  leg(-1, 1);
  leg(1, 1);
  ctx.save();
  ctx.translate(head, hip + a.breath - 2.5 * draw + bite * 3 + a.sleep * 4 + a.sway * 1.8);
  ctx.rotate(0.27 * a.sleep + 0.14 * a.stagger - 0.22 * a.hit + 0.08 * Math.sin(t * 1.5) * (1 - a.walk));
  if (pet) {
    line('#ba4333', 4, [4, -12], [2, -3], [9, 2]);
    oval(8, 3, 3, 3, bronze);
  }
  // Jaw pivots at the cheek. The two ears listen on slightly different beats.
  const rear = Math.max(0, Math.sin(1.6 * t)) ** 10;
  ctx.save();
  ctx.translate(17, -15);
  ctx.rotate(0.12 * sway);
  piece(cat ? 'M-5 -3Q4 -15 5 -10L3 4Z' : 'M-5 -4L5 -13L3 3Z', dark);
  ctx.restore();
  ctx.save();
  ctx.translate(13, -4);
  ctx.rotate(0.1 + 0.45 * draw + 0.18 * bite);
  piece('M-6 0Q2 6 13 1L14 4L5 7L-1 9Z', bone, 1.3);
  ctx.restore();
  piece('M-4 -17L5 -17Q12 -24 19 -16L22 -10L29 -7L27 -2L16 -2L9 5L-1 1L3 -3L-5 -5L1 -9Z', flash ? bone : fur);
  piece('M-3 -16L7 -16L2 -10L3 -13ZM3 -2L9 -13L8 -7L17 -7L18 -3L10 3Z', dark, 0);
  piece('M1 -14L14 -19L20 -15L12 -16L7 -13Z', light, 0);
  ctx.save();
  ctx.translate(8, -14);
  ctx.rotate(-0.23 * rear);
  piece(cat ? 'M-3 -2Q-10 -16 -3 -13L6 -4Z' : 'M-3 -1L-9 -15L6 -4Z', fur);
  piece('M-2 -4L-5 -10L3 -5Z', '#f59272', 0);
  ctx.restore();
  piece('M8 -2L15 -6L21 -8L28 -6L26 -3L22 -3L19 2L18 -2L12 1Z', bone, 1);
  piece('M22 -9L30 -8L27 -4L23 -5Z', ink, 0);
  piece('M7 -14L19 -11L16 -7Q12 -7 7 -14Z', ink, 0);
  if (a.sleep > 0.31) line(light, 1.5, [11, -11], [14, -9], [17, -10]);
  else if (t % 4.1 > 0.13 || draw) oval(14.5, -10.5, 2.7, 1.25, pet ? '#a6f5ff' : '#ffcb4c', 0.25);
  if (cat) {
    piece('M7 -1Q6 3 3 5L9 4L7 7L15 4L19 -3Z', light, 0.9);
    piece('M17 -3L21 -3L19 5Z', bone, 1);
    line(bone, 0.75, [19, -5], [29, -2]);
    line(bone, 0.75, [20, -4], [28, 0]);
  }
  showPelt(e.kind, t);
  ctx.restore();
}

function marauder(e, a) {
  const undead = e.kind === 'skeletonArcher' || e.kind === 'boneguard',
    fiend = e.kind?.startsWith('demon'),
    bow = e.range || /archer/i.test(e.kind);
  const t = a.tide,
    attack = (e.ai ? e.ai.state === 'combat' : e.shotCd > 0) && !e.stun;
  const draw = bow && attack ? Math.max(0, 1 - (e.shotCd ?? 1) / 0.57) : 0,
    kick = bow && attack ? Math.max(0, 1 - ((e.kind === 'skeletonArcher' ? 2.15 : 1.75) - (e.shotCd || 0)) / 0.18) : 0;
  if (bow) {
    a.wind = draw;
    a.strike = 0;
  }
  const skin = undead ? '#b9a882' : fiend ? (bow ? '#4b78cc' : '#d84252') : bow ? '#79b542' : '#b7653e',
    high = undead ? bone : fiend ? (bow ? '#9ff7ff' : '#ff975f') : bow ? '#c6ed73' : '#ffc15e',
    cloth = e.rare ? '#bd5425' : undead ? '#287489' : bow ? '#2c6548' : '#902a42',
    eye = undead || (fiend && bow) ? '#6bffef' : '#ffdc61';
  if (fiend)
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(6 * side, -9 - a.bob);
      ctx.scale(side, 1);
      ctx.rotate(Math.sin(t * 5) * 0.25 - 0.21 * a.wind);
      piece('M-3 4L8 -18L23 -23Q17 -12 25 -2Q13 -12 13 3Q5 -5 4 6Z', bow ? '#583995' : '#7c1d43');
      piece('M1 -2L8 -18L23 -22L10 -16L19 -8L9 -13L11 -3L7 -11Z', high, 0);
      ctx.restore();
    }
  boots(a, undead ? '#64748b' : '#59343a', bronze);
  ctx.translate(
    4 * a.strike - 2 * a.wind - 4 * a.hit - kick * 3 + a.sway * 0.93,
    -a.bob - 2 * a.hit + 1.5 * a.wind + 3.4 * a.stagger,
  );
  ctx.rotate(-0.14 * a.hit - 0.075 * a.wind + 0.16 * a.strike + a.turn);
  if (!bow && !undead) ctx.scale(1.1, 1);
  piece('M-14 -12Q-7 -23 9 -15L10 -4L13 4L4 2L-5 6L-11 2Z', cloth);
  piece('M-10 -12L7 -9L-1 1L-12 2Z', '#21142b80', 0);
  piece('M-9 -14L6 -6L3 -4L-12 -10Z', '#884435', 1);
  line(ink, 4, [-9, -3], [9, -4]);
  oval(3, -3, 3, 2.4, bronze);
  piece('M-15 -10L-8 -12L-7 -1Q-11 5 -17 -1Z', skin);
  piece('M-18 -8Q-17 -20 -7 -18L-4 -11L-12 -7Z', e.hit > 0.07 ? bone : '#687597');
  piece('M-17 -10Q-14 -19 -8 -17L-11 -14Z', '#cef1fc', 0);
  if (!bow && !fiend && !undead) {
    piece('M-19 -9L-16 -17L-8 -18L-4 -10L-11 -7Z', e.rare ? '#d98a37' : '#553850');
    piece('M-18 -11L-23 -20L-13 -15ZM-13 -16L-17 -24L-8 -18Z', bone, 1.1);
    line(bronze, 1.4, [-17, -10], [-11, -9], [-6, -11]);
  }
  if (!bow) weapon(a, undead ? eye : bronze, !undead);
  ctx.save();
  ctx.translate(1 + 2 * a.strike, -21 + a.breath * 0.6);
  ctx.rotate(-0.18 * a.wind + 0.16 * a.strike - 0.42 * a.turn - 0.1 * a.hit + 0.07 * Math.sin(t * 1.8) * (1 - a.walk));
  if (!undead && !fiend) piece('M-4 0L-19 -7Q-16 4 -6 4Z', skin);
  if (fiend || e.rare) piece('M-4 -3L-15 -15L-12 -3L-6 1Z M6 -3L14 -15L12 -3L7 1Z', bronze);
  if (undead) {
    piece('M-9 2Q-14 -10 0 -11Q13 -11 10 3L8 4L8 9L-2 9L-3 5Z', skin);
    piece('M-8 1Q-11 -10 1 -9Q10 -9 10 -4L1 -1L3 7L-3 4Z', bone, 0);
    piece('M-6 -3Q-1 -2 2 0Q1 5 -5 3ZM5 -1L10 -4L9 2Q6 4 5 -1ZM2 5L4 2L5 5Z', ink, 0);
    for (let x = 0; x < 8; x += 3) line(ink, 1, [x, 6], [x, 9]);
  } else {
    piece('M-9 0Q-9 -10 1 -10Q11 -10 10 2L12 5L9 10L-1 10L-6 5Z', skin);
    piece('M-8 -2Q-5 -11 2 -9L8 -5L2 -6Z M-4 6L9 5L7 8L0 8Z', high, 0);
    piece('M-6 -3L3 0L11 -4L9 2L5 3L3 1L1 4L-5 2Z', ink, 0);
    line(ink, 1.6, [-3, 5], [9, 5]);
    if (e.kind !== 'brute' && !e.rare) piece('M-3 6L-4 2L1 6ZM6 6L11 2L9 7Z', bone, 0.8);
    if (bow && !fiend) {
      piece('M-10 4Q-17 -15 -2 -14L10 -9L12 -3L3 -6L-6 -4Z', cloth);
      piece('M-11 -5Q-9 -13 0 -13L7 -9L-2 -10Z', '#bde685', 0);
    }
  }
  const blink = !undead && (Math.cos(t * 1.66) > 0.997 || a.hit > 0.6);
  oval(-1, 0.9, 1.9, blink ? 0.16 : 1, eye, 0.15);
  oval(7.4, 0.2, 1.5, blink ? 0.16 : 1, eye, -0.32);
  battleKit(e, t, bow, undead, fiend);
  ctx.restore();
  if (bow) longbow(a, draw, kick, fiend || undead ? eye : bone, fiend ? '#6643a5' : bronze);
}

export function drawCompanionWolf(m, at, a) {
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, m.life * 1.2));
  shade(at.x, at.y + 9, 21, 7.5);
  ctx.translate(at.x + a.facing * 3 * a.strike, at.y);
  if (paintFieldActor(ctx, a, 'companion', a, m.face, 1, 9)) {
    ctx.restore();
    return;
  }
  ctx.scale(a.facing * 0.9, 0.9);
  ctx.lineJoin = ctx.lineCap = 'round';
  beast({ kind: 'companion' }, a);
  ctx.restore();
}
export function drawWildling(e) {
  const r = e.r || 16,
    s = r / 16,
    target = nearestAlive(e).avatar;
  const a = motion(e, (target.x - e.x) / (Math.hypot(target.x - e.x, target.y - e.y) || 1), target);
  const animal = /stalker|prowler/i.test(e.kind);
  shade(e.x, e.y + r * 0.56, r * 1.32, r * 0.47);
  const guardian = trialEnabled && isStarfang(e);
  if (e.rare && !guardian) glow(e.x, e.y - r * 0.4, r * 2.5, '#ffac32', 0.5 + 0.16 * Math.sin(a.tide * 4));
  ctx.save();
  ctx.translate(e.x, e.y);
  const eastHeight = guardian ? 0 : paintEasternGuard(ctx, e, a, target);
  const wolf =
    guardian &&
    !paintFieldActor(
      ctx,
      e,
      'starfang',
      a,
      e.ai?.state === 'combat'
        ? Math.atan2(target.y - e.y, target.x - e.x)
        : Math.atan2(a.pitch, a.facing * Math.sqrt(Math.max(0, 1 - a.pitch ** 2))),
      s,
      11 * s,
    );
  if (wolf) {
    // Follow the chase in combat and the patrol tangent on return.
    const face =
      e.ai?.state === 'combat'
        ? Math.atan2(target.y - e.y, target.x - e.x)
        : Math.atan2(a.pitch, a.facing * Math.sqrt(Math.max(0, 1 - a.pitch ** 2)));
    ctx.translate(0, 11 * s);
    const size = s * 0.84;
    ctx.scale(size, size);
    drawFighter(ctx, 'wolf', {
      time: a.tide,
      face,
      phase: a.phase,
      run: a.walk,
      wind: a.wind,
      snap: a.strike,
      hit: a.hit,
      down: a.sleep,
    });
  } else if (!eastHeight && !guardian) {
    ctx.scale(s * a.facing, s);
    ctx.translate(0, a.sleep * 2.55);
    ctx.scale(1 + 0.085 * a.sleep, 1 - 0.23 * a.sleep);
    ctx.lineJoin = ctx.lineCap = 'round';
    if (animal) beast(e, a);
    else marauder(e, a);
  }
  ctx.restore();
  if (a.sleep > 0.04) {
    ctx.save();
    ctx.lineJoin = 'round';
    for (let i = 0; i < 2; i++) {
      const phase = (a.tide * 0.55 + i * 0.5) % 1;
      const tx = e.x + a.facing * (r + 8 + 5 * Math.sin(phase * 3));
      const ty = e.y - 17 - phase * 16;
      const w = 3 + 1.5 * phase;
      ctx.globalAlpha = a.sleep * Math.sin(phase * Math.PI);
      const points = [
        [tx - w, ty - w],
        [tx + w, ty - w],
        [tx - w, ty + w],
        [tx + w, ty + w],
      ];
      line(ink, 3.8, ...points);
      line('#f6fcff', 1.85, ...points);
    }
    ctx.restore();
  }
  const y = e.y - (eastHeight || r * (guardian ? 4.34 : animal ? 2.72 : 2.8)),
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
