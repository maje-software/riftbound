// Silhouette and motion for the small overworld enemies, independent of their hit circles and AI.
import { frontierSites } from '../encounters/frontier.js';
import { ROSTER } from '../enemies/roster.js';
import { armament, healthStrip, quiver } from './wildSteel.js';
import { wounds } from './gore.js';
import { reeks, STENCH_RADIUS } from '../enemies/stench.js';
import { battleKit, plume } from './bestiary.js';
import { drawAmbush, drawBandit, drawSignal } from './skirmish.js';
import { beast } from './wildFur.js';
import { heightOf } from '../combat/altitude.js';
import { nearestAlive } from '../core/party.js';
import { player, state } from '../core/state.js';
import { ctx, inView } from './canvas.js';
import { shade, glow } from './landscape.js';
import { line, oval } from './horses.js';
import { part } from './parts.js';

import { gradient, boots, longbow, motion, piece, weapon, ink, ivory as bone, gold as bronze } from './foeRig.js';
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
  bellguard: 'Bell guard',
  covenantTrash: 'Covenant beast',
  ...Object.fromEntries(frontierSites.map((s) => ['frontier_' + s.id, s.mob])),
};
// A creature's name for people to read: its own name, a known kind, or the kind written out ("bellGuard" -> "Bell guard").
export function creatureName(e) {
  if (e.name) return e.name;
  if (e.kind === 'elite' && ROSTER[e.type]) return ROSTER[e.type].name;
  if (names[e.kind]) return names[e.kind];
  const words = String(e.kind || 'Creature')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replaceAll('_', ' ')
    .toLowerCase();
  return words[0].toUpperCase() + words.slice(1);
}
// A lost trail belongs to the last bearing the enemy knew. Looking up the
// nearest player during this beat would let the head track them through cover.
function searchPose(e) {
  const { at, until, face, family } = e.search;
  const age = state.time - at;
  if (
    !(e.hp > 0) ||
    e.stun > 0 ||
    e.roost ||
    e.blow ||
    e.volleyAim ||
    age < 0 ||
    state.time >= until ||
    !inView(e.x, e.y - heightOf(e), 0) ||
    // Guests have no host sight list (enemies/rest.js). Respect its range even in a wide camera.
    Math.max(Math.abs(e.x - player.x), Math.abs(e.y - player.y)) >= 2200
  )
    return;
  const fade = Math.min(1, age / 0.14, (until - state.time) / 0.23);
  // Stagger the heads of a pack losing sight in the same tick.
  const phase = (e.homeX || 0) * 0.31;
  const sweep = Math.sin(age * (family === 'marksman' ? 5.4 : 3.8) + phase) * fade;
  const sniff = family === 'pack' ? fade * (0.6 + 0.22 * Math.sin(7 * age + phase) + 0.18 * Math.sin(16 * age)) : 0;
  return { face, fade, sweep, sniff };
}

// A small searching eye beside the health bar. No ground shape or aim ray.
function glance(e, search, y, r) {
  const { fade, sweep } = search;
  ctx.save();
  ctx.translate(e.x - Math.max(16, r) - 11, y + 2);
  ctx.globalAlpha *= fade;
  ctx.scale(1, 0.2 + 0.8 * fade);
  piece('M-8 0Q0 -9 8 0Q0 9 -8 0Z', '#e6ffff', 1.65);
  oval(3 * sweep, 0, 2.8, 3, '#257a87');
  oval(3 * sweep, 0, 1.4, 2.3, ink);
  oval(3 * sweep - 0.95, -1.4, 0.8, 0.8, '#fff');
  ctx.restore();
}

// What walks upright. The trunk with its near shoulder and the head with its headgear are one picture each.
function marauder(e, a, search) {
  const undead = e.kind === 'skeletonArcher' || e.kind === 'boneguard',
    fiend = e.kind?.startsWith('demon'),
    bow = !!e.range || /archer/i.test(e.kind),
    type = e.kind + (bow ? ' bow' : '') + (e.rare ? ' rare' : '');
  const t = a.tide,
    attack = !search && (e.ai ? e.ai.state === 'combat' : e.shotCd > 0) && !e.stun;
  const draw = e.volleyAim
      ? Math.max(0, Math.min(1, 1 - (e.volleyAim.at - state.time) / e.volleyAim.wind))
      : bow && attack
        ? Math.max(0, 1 - (e.shotCd ?? 1) / 0.57)
        : 0,
    since = state.time - (e.shotAt ?? -9), // the last arrow
    kick = bow && attack && since >= 0 ? Math.max(0, 1 - since / 0.18) : 0;
  if (bow && !e.blow) {
    a.wind = draw;
    a.strike = 0;
  }
  const skin = undead ? '#b9a882' : fiend ? (bow ? '#4b78cc' : '#d84252') : bow ? '#79b542' : '#b7653e',
    high = undead ? bone : fiend ? (bow ? '#9ff7ff' : '#ff975f') : bow ? '#c6ed73' : '#ffc15e',
    cloth = e.rare ? '#bd5425' : undead ? '#287489' : bow ? '#2c6548' : '#902a42',
    eye = undead || (fiend && bow) ? '#6bffef' : '#ffdc61';
  const armor = undead ? '#4d7b90' : fiend ? '#632f69' : bow ? '#547249' : '#684152';
  const flesh = () => gradient(-5, -10, 6, 22, high, skin, undead ? '#6d5670' : fiend ? '#471e46' : bow ? '#34483b' : '#6a2d35');
  boots(a, undead ? '#64748b' : '#59343a', bronze);
  if (bow) quiver(e, a);
  if (fiend)
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(6 * side, -9 - a.bob);
      ctx.scale(side, 1);
      const wing = Math.sin(t * 5 + side * 0.21);
      ctx.rotate(wing * 0.16 - 0.27 * a.wind);
      ctx.scale(0.96 - 0.12 * wing, 0.85 + 0.21 * wing);
      part('wing ' + high, () => {
        piece(
          'M-3 4L8 -15Q14 -21 26 -26Q21 -19 27 -10Q21 -16 17 -7Q12 -13 9 -3L7 -6L4 6Z',
          gradient(10, -22, 7, 17, high, bow ? '#583995' : '#7c1d43', '#271737'),
        );
        piece('M1 -2L8 -18L15 -25L15 -21L26 -26L13 -17L23 -14L12 -15L16 -10L10 -13L7 -7Z', high, 0.8);
        piece('M2 -5L11 -19L18 -21L10 -16Z', bone, 0);
      });
      ctx.restore();
    }
  ctx.translate(
    4 * a.strike - 2 * a.wind - 4 * a.hit - kick * 3 + a.sway * 0.93,
    -a.bob - 2 * a.hit + 1.5 * a.wind + 3.4 * a.stagger,
  );
  ctx.rotate(-0.14 * a.hit - 0.075 * a.wind + 0.16 * a.strike + a.turn);
  if (!bow && !undead) ctx.scale(1.1, 1);
  const struck = e.hit > 0.07;
  part((struck ? 'struck trunk ' : 'trunk ') + type, () => {
    piece('M-14 -12Q-7 -23 9 -15L10 -4L13 4L4 2L-5 6L-11 2Z', gradient(-8, -11, 7, 18, cloth, '#231a30', cloth));
    piece('M-9 -7L-5 -8L6 1L8 3L0 2L-4 5L-6 4L-1 1Z', armor, 0);
    piece('M-10 -12L7 -9L-1 1L-12 2Z', '#21142b80', 0);
    piece('M-9 -14L6 -6L3 -4L-12 -10Z', '#884435', 1);
    line(ink, 4, [-9, -3], [9, -4]);
    oval(3, -3, 3, 2.4, bronze);
    piece('M-15 -10L-8 -12L-7 -1Q-11 5 -17 -1Z', flesh());
    piece('M-17 -6L-9 -8L-8 -4L-14 -2Z', armor, 0.81);
    piece('M-19 -6L-16 -15L-10 -18L-5 -15L-4 -9L-14 -6Z', struck ? bone : gradient(-14, -16, 5, 10, '#c3e5e4', armor, '#1a192c'));
    piece('M-17 -9L-15 -14L-10 -17L-11 -14Z', '#eafacf', 0);
    line(undead ? eye : bronze, 0.94, [-18, -7], [-10, -9], [-6, -12]);
    if (!bow && !fiend && !undead) {
      piece('M-19 -9L-16 -17L-8 -18L-4 -10L-11 -7Z', e.rare ? '#d98a37' : '#553850');
      piece('M-18 -11L-23 -20L-13 -15ZM-13 -16L-17 -24L-8 -18Z', bone, 1.1);
      line(bronze, 1.4, [-17, -10], [-11, -9], [-6, -11]);
    }
  });
  if (!bow) {
    if (undead || fiend || e.kind === 'brute' || e.kind === 'rareBrute') armament(e, a);
    else weapon(a, bronze, true);
  }
  ctx.save();
  ctx.translate(1 + 2 * a.strike, -21 + a.breath * 0.6);
  ctx.rotate(-0.18 * a.wind + 0.16 * a.strike - 0.42 * a.turn - 0.1 * a.hit + 0.07 * Math.sin(t * 1.8) * (1 - a.walk));
  if (search) {
    ctx.translate(2.4 * search.sweep, -1.8 * search.fade);
    ctx.rotate(0.19 * search.sweep + 0.13 * Math.sin(search.face) * search.fade);
  }
  if (undead && !bow) plume(a, true);
  const blink = !undead && (Math.cos(t * 1.66) > 0.997 || a.hit > 0.6);
  part((blink ? 'blinking head ' : 'head ') + type, () => {
    if (!undead && !fiend) {
      piece('M-4 0L-19 -7Q-16 4 -6 4Z', flesh());
      piece('M-9 -1L-17 -5L-12 1Z', '#723543', 0);
      oval(-12, 2, 1.3, 1.6, bronze);
      oval(-12, 1.7, 0.46, 0.75, ink);
    }
    if (e.rare && !fiend) piece('M-4 -3L-15 -15L-12 -3L-6 1Z M6 -3L14 -15L12 -3L7 1Z', bronze);
    if (undead) {
      piece('M-9 2Q-14 -10 0 -11Q13 -11 10 3L8 4L8 9L-2 9L-3 5Z', flesh());
      piece('M-8 1Q-11 -10 1 -9Q10 -9 10 -4L1 -1L3 7L-3 4Z', bone, 0);
      piece('M-6 -3Q-1 -2 2 0Q1 5 -5 3ZM5 -1L10 -4L9 2Q6 4 5 -1ZM2 5L4 2L5 5Z', ink, 0);
      for (let x = 0; x < 8; x += 3) line(ink, 1, [x, 6], [x, 9]);
    } else {
      piece('M-9 0Q-9 -10 1 -10Q11 -10 10 2L12 5L9 10L-1 10L-6 5Z', flesh());
      piece('M-8 -2Q-5 -11 2 -9L8 -5L2 -6Z M-4 6L9 5L7 8L0 8Z', high, 0);
      piece('M-6 -3L3 0L11 -4L9 2L5 3L3 1L1 4L-5 2Z', ink, 0);
      line(ink, 1.6, [-3, 5], [9, 5]);
      if (e.kind !== 'brute' && !e.rare) piece('M-3 6L-4 2L1 6ZM6 6L11 2L9 7Z', bone, 0.8);
      if (bow && !fiend) {
        piece('M-10 4Q-17 -15 -2 -14L10 -9L12 -3L3 -6L-6 -4Z', gradient(-8, -14, 2, 13, '#9abb55', cloth, '#1c2a37'));
        piece('M-11 -5Q-9 -13 0 -13L7 -9L-2 -10Z', '#bde685', 0);
      }
      piece('M-5 4L-3 2L1 4L5 3L5 1L9 3L7 5L-3 5Z', high, 0);
      piece('M1 3L5 1L8 4L4 5Z', skin, 0.72);
      piece('M-7 2L-3 5L-6 5L-8 3Z', '#462339', 0);
    }
    oval(-1, 0.9, 1.9, blink ? 0.16 : 1, eye, 0.15);
    oval(7.4, 0.2, 1.5, blink ? 0.16 : 1, eye, -0.32);
    battleKit(e, bow, undead, fiend);
  });
  if (bow && !undead && !fiend && e.kind !== 'cityPatrol') plume(a, false);
  ctx.restore();
  ctx.save();
  ctx.translate(-7, -7);
  wounds(e);
  ctx.restore();
  if (bow) {
    const target = e.volleyAim || (e.duty === 'flank' ? e.order : null);
    if (search) {
      ctx.translate(0, -11);
      ctx.rotate(0.49 * search.fade + 0.06 * search.sweep);
      ctx.translate(0, 11);
    } else if (target) {
      const pitch = Math.atan2(target.y - e.y + (e.z || 0) - (target.z || 0), Math.abs(target.x - e.x));
      ctx.translate(0, -11);
      ctx.rotate(pitch * draw);
      ctx.translate(0, 11);
    }
    longbow(a, e.blow ? 0 : draw, kick, fiend || undead ? eye : bone, fiend ? '#6643a5' : bronze);
  }
}

export function drawCompanionWolf(m, at, a) {
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, m.life * 1.2));
  shade(at.x, at.y + 9, 21, 7.5);
  ctx.translate(at.x + a.facing * 3 * a.strike, at.y);
  ctx.scale(a.facing * 0.9, 0.9);
  ctx.lineJoin = ctx.lineCap = 'round';
  beast({ kind: 'companion' }, a);
  ctx.restore();
}
export function drawWildling(e) {
  if (e.hidden) return drawAmbush(e);
  if (e.sami && reeks(e)) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const fog = ctx.createRadialGradient(0, 0, 0, 0, 0, STENCH_RADIUS);
    fog.addColorStop(0, '#96ce2844');
    fog.addColorStop(0.78, '#91ce2426');
    fog.addColorStop(1, '#bded5259');
    ctx.fillStyle = fog;
    ctx.strokeStyle = '#c7f55ebf';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, STENCH_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.setLineDash([9, 4]);
    ctx.lineDashOffset = -state.time * 12;
    ctx.stroke();
    ctx.restore();
  }
  const r = e.r || 16,
    s = r / 16,
    search = e.search && searchPose(e),
    target = search ? null : nearestAlive(e).avatar;
  const a = search
    ? motion(e, Math.cos(search.face))
    : motion(e, (target.x - e.x) / (Math.hypot(target.x - e.x, target.y - e.y) || 1), target);
  const animal = /stalker|prowler/i.test(e.kind);
  shade(e.x, e.y + r * 0.56, r * 1.32, r * 0.47);
  if (e.rare || e.sami) glow(e.x, e.y - r * 0.4, r * 2.1, '#ffac32', 0.29 + 0.11 * Math.sin(a.tide * 4));
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(s * a.facing, s);
  if (animal && e.blow?.signature) {
    const leap = Math.max(0, (a.wind - 0.66) / 0.34),
      push = Math.max(leap, a.strike);
    ctx.translate(
      (push * 19 - a.wind * 4) * Math.abs(Math.cos(e.blow.face)),
      push * 14 * Math.sin(e.blow.face) - Math.sin(leap * Math.PI) * 10,
    );
    ctx.rotate(-0.12 * a.wind + 0.23 * a.strike);
  }
  ctx.translate(0, a.sleep * 2.55);
  ctx.scale(1 + 0.085 * a.sleep, 1 - 0.23 * a.sleep);
  ctx.lineJoin = ctx.lineCap = 'round';
  if (animal) beast(e, a, search?.sniff);
  else if (e.kind === 'bandit') {
    drawBandit(e, a);
    ctx.translate(-5, -5);
    wounds(e);
  } else marauder(e, a, search);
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
  const y = e.y - r * (animal ? 2.75 : e.kind?.startsWith('demon') ? 3.54 : 3.23);
  healthStrip(e, y, r);
  if (search) glance(e, search, y, r);
  if (e.kind === 'bandit') drawSignal(e, y);
  if (e.rare || e.sami) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '700 13px Barlow, sans-serif';
    const text = e.sami
      ? e.rageUntil > state.time
        ? 'RAGEBAIT · ' + (Math.ceil((e.rageUntil - state.time) * 10) / 10).toFixed(1) + 's'
        : e.name
      : creatureName(e);
    ctx.lineWidth = 3.3;
    ctx.strokeStyle = ink;
    ctx.fillStyle = '#ffdf83';
    ctx.strokeText(text, e.x, y - 6);
    ctx.fillText(text, e.x, y - 6);
    ctx.restore();
  }
}
