// The Black Court's formations, footwork and dodgeable strikes. Only the host decides which attack comes next.
import { shape, clearShapes } from '../combat/shapes.js';
import { canReach, spaceDistance } from '../combat/altitude.js';
import { burst, gameSfx, shakeAtLeast } from '../core/events.js';
import { player, state } from '../core/state.js';
import { arena, enemies } from '../world/map.js';
import { ahead } from './predict.js';

// Whoever fights in the ring. The list of enemies is long, so it is searched once per tick.
let ring = [],
  lookedAt = -1;
export function fighters() {
  if (lookedAt !== state.time) {
    ring = enemies.filter((e) => e.arenaMob);
    lookedAt = state.time;
  }
  return ring;
}
export const KNIGHT = 5;
export const arenaTypes = [
  { kind: 'Marrow Jackal', color: '#85ffbf', school: 'thorn', hp: 50, speed: 165, r: 17, dmg: 12, reach: 180, cool: 1.36 },
  { kind: 'Toll Widow', color: '#e59aff', school: 'void', hp: 68, speed: 105, r: 21, dmg: 15, reach: 490, cool: 2.66 },
  { kind: 'Wick Reaper', color: '#ffb166', school: 'lantern', hp: 112, speed: 137, r: 22, dmg: 18, reach: 127, cool: 1.85 },
  { kind: 'The Kiln Gaoler', color: '#ff7756', school: 'kiln', hp: 205, speed: 84, r: 31, dmg: 24, reach: 330, cool: 2.66 },
  { kind: 'Ivory Arbalist', color: '#fbdf97', school: 'dawn', hp: 85, speed: 110, r: 18, dmg: 16, reach: 515, cool: 2.35 },
  { kind: 'Sir Veyr, Death Knight', color: '#92faff', school: 'winter', hp: 501, speed: 158, r: 19, dmg: 25, cool: 1.58 },
];

// Each act tests a different dodge. Later cycles mix in the tools learned on previous floors.
const acts = [
  ['The hunt', [0, 0, 0, 1]],
  ['Firing line', [4, 0, 4, 0, 1]],
  ['Harvest', [2, 1, 0, 2, 0]],
  ['The kiln', [3, 0, 2, 4, 1]],
  ['Death Knight', [KNIGHT]],
];
// The last act of every cycle is the duel with Veyr.
export const ACTS = acts.length;
export const isDuel = (w) => w > 0 && w % ACTS === 0;
export function formation(w) {
  const [name, base] = acts[(w - 1) % ACTS],
    cycle = Math.floor((w - 1) / ACTS),
    squad = base.slice();
  if (base[0] === KNIGHT) {
    if (cycle > 0) squad.push((cycle - 1) % 5);
    if (cycle > 1) squad.push((cycle + 1) % 5);
  } else {
    for (let j = 0; cycle > 0 && j < Math.min(6, cycle + 1); j++) squad.push((w + j * 2 + cycle) % 5);
  }
  return { name, squad };
}
const blood = '#ff627e',
  BLOOD = { color: blood, school: 'blood' },
  FROST = { color: '#76e5ff', school: 'winter' };
// How far Veyr's four moves carry, in the order he makes them.
const KNIGHT_REACH = [1170, 147, 388, 1170];
function glyph(e, kind, delay, detail, scale = 1) {
  const { color, school } = e.enraged ? BLOOD : arenaTypes[e.arenaType];
  shape({
    kind,
    x: e.x,
    y: e.y,
    court: e.mark,
    delay,
    color,
    school,
    label: e.name + ' · ' + e.move,
    damage: Math.round(e.damage * scale),
    shake: e.boss ? 9 : 4,
    ...detail,
  });
}
function charge(e, t, range, half) {
  const len = Math.min(range, Math.hypot(t.x - e.x, t.y - e.y) + 51);
  const tx = e.x + Math.cos(e.aim) * len,
    ty = e.y + Math.sin(e.aim) * len;
  const k = Math.min(1, (arena.r - e.r - 8) / Math.max(1, Math.hypot(tx - arena.x, ty - arena.y)));
  e.landX = arena.x + (tx - arena.x) * k;
  e.landY = arena.y + (ty - arena.y) * k;
  e.aim = Math.atan2(e.landY - e.y, e.landX - e.x);
  glyph(e, 'line', e.windup, { a: e.aim, len: Math.hypot(e.landX - e.x, e.landY - e.y), half });
}
function wind(e, move, delay) {
  e.move = move;
  e.windup = e.cast = delay;
  e.face = e.aim;
  e.walking = false;
}
function challenge(e, t) {
  const swift = e.enraged;
  switch (e.turn % 4) {
    case 0: {
      wind(e, 'Grave rush', swift ? 0.63 : 0.81);
      charge(e, t, 544, 39);
      glyph(e, 'circle', e.cast + 0.54, { x: e.landX, y: e.landY, r: 101, ...BLOOD }, 0.78);
      e.cue = 'Sidestep, then clear the landing';
      break;
    }
    case 1: {
      wind(e, 'Twin sentence', swift ? 0.53 : 0.71);
      glyph(e, 'cone', e.cast, { a: e.aim, w: 1.32, r: 181 });
      glyph(e, 'cone', e.cast + 0.69, { a: e.aim + Math.PI, w: 1.32, r: 184, ...BLOOD });
      e.cue = 'Dodge the cleave, then its backswing';
      break;
    }
    case 2: {
      wind(e, 'Winter court', swift ? 1.26 : 1.55);
      glyph(e, 'donut', e.cast, { r0: 129, r: 565, ...FROST }, 1.23);
      if (swift) glyph(e, 'circle', e.cast + 0.93, { r: 114, ...BLOOD }, 0.85);
      e.cue = swift ? 'Stand close, then get out' : 'Stand inside the eye or beyond the frost';
      break;
    }
    default: {
      wind(e, 'Red procession', 0.88);
      const d = Math.atan2(t.y - player.y, t.x - player.x);
      for (let j = -1; j <= 1; j++)
        glyph(
          e,
          'circle',
          e.cast + j * 0.14,
          { x: t.x + Math.cos(d) * j * 119, y: t.y + Math.sin(d) * j * 119, r: 84, ...BLOOD },
          0.85,
        );
      glyph(
        e,
        'wave',
        e.cast + 0.44,
        { speed: 245, width: 20, until: 780, gaps: [e.aim + 0.62, e.aim + Math.PI + 0.62], gap: 0.43, ...FROST },
        0.86,
      );
      e.cue = 'Cross the marks, then pass through a gap';
    }
  }
  gameSfx('warning');
}
function cast(e) {
  const t = ahead(player, e.arenaType === 0 ? 0.24 : 0.36, arena);
  e.aim = Math.atan2(t.y - e.y, t.x - e.x);
  e.landX = e.landY = null;
  switch (e.arenaType) {
    case 0:
      wind(e, 'Bone spring', 0.55);
      charge(e, t, 226, 23);
      break;
    case 1:
      wind(e, 'Widow’s chime', 0.99);
      glyph(e, 'circle', e.cast, { x: t.x, y: t.y, r: 84 });
      glyph(e, 'donut', e.cast + 0.79, { x: t.x, y: t.y, r0: 94, r: 154 }, 0.72);
      break;
    case 2:
      wind(e, 'Harvest', 0.67);
      glyph(e, 'cone', e.cast, { r: 153, a: e.aim, w: 1.14 });
      glyph(e, 'cone', e.cast + 0.62, { r: 139, a: e.aim + Math.PI, w: 1.36 }, 0.72);
      break;
    case 3: {
      wind(e, 'Break the kiln', 1.12);
      const gap = e.aim + 0.52;
      glyph(e, 'circle', e.cast, { r: 103 });
      glyph(
        e,
        'wave',
        e.cast,
        { from: 105, until: 493, width: 29, speed: 208, gaps: [gap, gap + 2.094, gap - 2.094], gap: 0.39 },
        0.77,
      );
      break;
    }
    case 4:
      wind(e, 'Split quarrel', 0.84);
      for (let i = -1; i <= 1; i++) glyph(e, 'line', e.cast, { len: 595, a: e.aim + i * 0.35, half: 15 });
      break;
    case KNIGHT:
      challenge(e, t);
      break;
  }
  e.turn++;
}

function inside(e, x, y) {
  const k = Math.min(1, (arena.r - e.r - 4) / Math.max(1, Math.hypot(x - arena.x, y - arena.y)));
  e.x = arena.x + (x - arena.x) * k;
  e.y = arena.y + (y - arena.y) * k;
}

export function updateArenaMob(e, dt) {
  e.recoil = Math.max(0, e.recoil - dt);
  e.anim += dt;
  if (e.arrival > 0) {
    e.arrival = Math.max(0, e.arrival - dt);
    return;
  }
  const type = e.arenaType,
    t = arenaTypes[type],
    knight = type === KNIGHT;
  if (e.windup > 0) {
    e.windup = Math.max(0, e.windup - dt);
    if (e.windup === 0) {
      e.recoil = 0.31;
      if (e.landX !== null) {
        e.trailX = e.x;
        e.trailY = e.y;
        e.lunge = 0.145;
      }
      if (type === 3 || knight) {
        shakeAtLeast(6);
        gameSfx(type === 3 ? 'thunder' : 'iceSlide');
      } else if (type === 1) gameSfx('bell0');
      burst(e.x, e.y, t.color, knight ? 14 : 5);
      e.attackIn = t.cool * (e.enraged ? 0.69 : 1);
    }
    return;
  }
  if (e.lunge > 0) {
    e.lunge = Math.max(0, e.lunge - dt);
    const s = 1 - (e.lunge / 0.145) ** 2;
    inside(e, e.trailX + (e.landX - e.trailX) * s, e.trailY + (e.landY - e.trailY) * s);
    return;
  }
  if (knight && !e.enraged && e.hp <= e.max * 0.5) {
    e.enraged = true;
    e.cue = 'Blood oath · faster attacks';
    burst(e.x, e.y, blood, 21);
    gameSfx('summonRise');
  }
  e.attackIn -= dt;
  if (e.recoil > 0) return;
  const d = spaceDistance(e, player);
  // Don't chase a distant ranger indefinitely with a short melee or frost cast queued.
  // At long range the knight has to commit to a dodgeable rush or the marked procession.
  if (knight && e.attackIn < -0.85) {
    if (e.turn % 4 === 1 && d > KNIGHT_REACH[1]) e.turn++;
    if (e.turn % 4 === 2 && d > KNIGHT_REACH[2]) e.turn++;
  }
  const attackRange = knight ? KNIGHT_REACH[e.turn % 4] : t.reach;
  if (e.attackIn <= 0 && d <= attackRange && canReach(e, player, 'spell')) {
    cast(e);
    return;
  }
  const a = Math.atan2(player.y - e.y, player.x - e.x);
  e.face = a;
  const ranged = type === 1 || type === 4;
  const stride = e.speed * (e.slow > 0 ? 0.49 : 1) * (e.enraged ? 1.17 : 1) * dt;
  const angle =
    ranged && d < 315
      ? a + Math.PI * (d < 157 ? 0.86 : 0.47) * (e.mark % 2 ? 1 : -1)
      : a + (type === 0 ? Math.sin(e.anim * 4 + e.seed) * 0.29 : 0);
  e.walking = ranged || d > e.r + player.r + 11;
  let x = e.x,
    y = e.y;
  if (e.walking) {
    x += Math.cos(angle) * stride;
    y += Math.sin(angle) * stride;
  }
  // Keep the silhouettes and their telegraphs separated without forcing actors outside the ring.
  for (const o of fighters()) {
    if (o === e || o.hp <= 0) continue;
    const dx = e.x - o.x,
      dy = e.y - o.y,
      dd = Math.hypot(dx, dy),
      limit = e.r + o.r + 16;
    if (dd > 0 && dd < limit) {
      x += (dx / dd) * (limit - dd) * dt * 5;
      y += (dy / dd) * (limit - dd) * dt * 5;
    }
  }
  inside(e, x, y);
}
export const clearTrialMarks = (e) => clearShapes((s) => !!s.court && (!e || s.court === e.mark));
