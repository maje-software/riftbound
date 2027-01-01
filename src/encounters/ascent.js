// Three Blackwake guard detachments. The host locks their charge paths and schedules the same warnings on every client.
import { ascent, crown as c, hallAt, ascentRoom, ALERT_LINE } from '../world/bloodCourt.js';
import { asPlayer, player, slots } from '../core/state.js';
import { enemies } from '../world/map.js';
import { announce, burst, fightSfx } from '../core/events.js';
import { progress } from '../core/record.js';
import { receiveHealing } from '../player/healing.js';
import { ahead, watchPlayers } from './predict.js';

const { hypot, cos, sin, atan2, max, min, PI } = Math;
const kinds = {
  oathblade: ['Oathblade', 5950, 37],
  scarHound: ['Vein Hound', 2890, 31],
  redCantor: ['Cantor of Ink', 3770, 34],
  bellWarden: ['Valek, Keeper of the Pulse', 8570, 55],
};
const garrisons = [
  [
    ['oathblade', -274, -109],
    ['oathblade', 274, -109],
    ['scarHound', 0, 64],
  ],
  [
    ['redCantor', -403, -180],
    ['redCantor', 403, -180],
    ['scarHound', -185, 87],
    ['scarHound', 185, 87],
  ],
  [
    ['bellWarden', 0, -188],
    ['oathblade', -334, 0],
    ['redCantor', 334, -92],
    ['scarHound', 67, 56],
  ],
];
const WARD = 0.22; // what still gets through the gold ward of an Oathblade
const EACH = 0.76; // health for every further hero
export const sentinel = (e) => Object.hasOwn(kinds, e.kind);
let troop = []; // who guards this floor; only the host has them in a list
const guards = () => troop.filter((e) => e.hp > 0);
export const partyIn = (room) => slots.filter((s) => hallAt(s.avatar) === room && !s.sim.dead && !s.avatar.fallT);
const number = ['I', 'II', 'III'];
const floorName = (room) => number[room.index] + ' · ' + room.name.toUpperCase();
export const nextLanding = (room) => ascent[room.index + 1]?.name || 'Hemon’s dais';
function removeGuards() {
  for (let i = enemies.length - 1; i >= 0; i--) if (sentinel(enemies[i])) enemies.splice(i, 1);
}
export function beginRoom(index, spawn) {
  removeGuards();
  troop = [];
  const room = ascent[index];
  Object.assign(c, {
    mode: 'ascent',
    floor: index,
    clock: 0,
    elapsed: 0,
    phase: 0,
    ringAt: null,
    marks: [],
    cleared: false,
    alert: false,
    armour: 0.31,
    company: 1,
    text: room.brief,
  });
  for (const [i, [kind, x, y]] of garrisons[index].entries()) {
    const [name, hp, r] = kinds[kind];
    const e = spawn(kind, name, { x: room.x + x, y: room.y + y }, hp, r);
    if (kind === 'oathblade') {
      e.guarding = true;
      e.takes = c.armour * WARD;
    }
    troop.push(e);
    Object.assign(e, { cast: 'watch', wind: 0, turn: i, clock: 0.34 + i * 0.29 });
  }
}
export function guardDeath(e, awardFloor) {
  const room = ascentRoom();
  if (!room || c.cleared) return;
  burst(e.x, e.y, '#f63458', 19);
  if (guards().length) return;
  c.cleared = true;
  c.marks.length = 0;
  c.text = 'North stair open · ' + nextLanding(room);
  for (const s of partyIn(room))
    asPlayer(s, () => {
      const p = progress();
      p.courtSteps = max(p.courtSteps || 0, room.index + 1);
      player.bloodDaze = 0;
      receiveHealing(player.max * 0.26);
      player.energy = min(100, player.energy + 25);
      burst(player.x, player.y, '#fca896', 10);
      awardFloor(room.index);
    });
  fightSfx('archiveBreak');
  announce('STAIR UNSEALED · ' + nextLanding(room).toUpperCase());
}
export function runRoom(dt, reset, hazards) {
  const room = ascentRoom(),
    team = partyIn(room);
  if (!team.length) return reset();
  if (c.cleared) return;
  const left = guards();
  if (team.length > c.company) {
    // Late arrivals scale only remaining health, without healing wounded guards.
    const rate = (1 + (team.length - 1) * EACH) / (1 + (c.company - 1) * EACH);
    for (const e of left) {
      e.hp = Math.ceil(e.hp * rate);
      e.max = Math.ceil(e.max * rate);
    }
    c.company = team.length;
  }
  if (!c.alert) {
    if (!team.some((s) => s.avatar.y < room.y + ALERT_LINE) && !left.some((e) => e.hp < e.max) && left.length === troop.length)
      return;
    c.alert = true;
    fightSfx('bell1');
  }
  c.elapsed += dt;
  watchPlayers(dt);
  hazards(dt);
}
export function guardBar(room) {
  const left = enemies.filter((e) => sentinel(e) && e.hp > 0); // also on a guest's screen
  return {
    title: floorName(room),
    status: c.cleared ? c.text : left.length + ' guards · ' + room.brief,
    share: left.reduce((n, e) => n + e.hp / e.max, 0) / garrisons[room.index].length,
  };
}
function confine(e, room) {
  e.x = room.x + max(-room.width + e.r, min(room.width - e.r, e.x - room.x));
  e.y = room.y + max(-room.height + e.r, min(room.height - e.r, e.y - room.y));
}
export function command(e, dt, warn, wind, tempo) {
  const room = ascentRoom();
  if (!room || !c.alert || c.cleared) return;
  // The gold ward is up while a blade approaches or prepares a swing.
  // Its open recovery starts on impact, rewarding a sidestep and counterattack.
  if (e.kind === 'oathblade') {
    e.guarding = e.wind > 0 || e.clock <= 0;
    e.takes = c.armour * (e.guarding ? WARD : 1.25);
  }
  if (e.rush) {
    const rush = e.rush;
    if (e.wind > 0) return;
    const k = min(1, (rush.age += dt) / rush.duration);
    e.x = rush.x + cos(rush.angle) * rush.length * k;
    e.y = rush.y + sin(rush.angle) * rush.length * k;
    confine(e, room);
    if (k >= 1) e.rush = null;
    return;
  }
  const team = partyIn(room);
  if (!team.length || e.clock > 0) return;
  const dist = (p) => hypot(p.x - e.x, p.y - e.y);
  const p = team.reduce((near, s) => (dist(s.avatar) < dist(near) ? s.avatar : near), team[0].avatar);
  const hound = e.kind === 'scarHound',
    scribe = e.kind === 'redCantor',
    bell = e.kind === 'bellWarden';
  const distance = dist(p),
    u = ahead(p, hound ? 0.14 : 0.23, room);
  e.face = atan2(u.y - e.y, u.x - e.x);
  const reach = scribe ? 665 : bell ? 375 : hound ? 343 : 464;
  if (distance > reach) {
    const speed = hound ? 310 : scribe ? 118 : bell ? 145 : 182;
    e.cast = 'pursue';
    e.x += cos(e.face) * speed * dt;
    e.y += sin(e.face) * speed * dt;
    confine(e, room);
    return;
  }
  const turn = e.turn++;
  if (scribe) {
    if (turn % 2 === 0) {
      wind(e, 'seal', 1.16, 2.5);
      for (let j = 0; j < 3; j++) warn('echo', ahead(p, j * 0.25, room), 1.16 + j * 0.48, 0.23, 48, { r: 88, index: j + 1 });
    } else {
      wind(e, 'lance', 1.19, 2.25);
      for (const offset of [-0.38, 0, 0.38]) warn('lane', e, 1.19, 0.24, 54, { angle: e.face + offset, length: 1320, r: 29 });
    }
  } else if (bell) {
    if (turn % 2 === 0) {
      wind(e, 'toll', 1.23, 3.6);
      for (const delay of [1.23, 3.16]) warn('wave', e, delay, 2.9, 62, { speed: 470 });
    } else {
      wind(e, 'crush', 1.17, 2.4);
      warn('crush', u, 1.17, 0.24, 69, { r: 151, stun: 0.42 });
      warn('blade', u, 2.04, 0.24, 62, { angle: e.face + PI * 0.25 });
    }
  } else if (distance < (hound ? 95 : 137)) {
    const delay = hound ? 0.62 : 0.86;
    wind(e, 'crush', delay, hound ? 1.34 : 1.93);
    warn('crush', e, delay, 0.18, hound ? 32 : 53, { r: hound ? 103 : 149 });
  } else {
    const wait = hound ? 0.77 : 1.04,
      duration = hound ? 0.17 : 0.24,
      length = min(dist(u) + 32, reach + 38);
    wind(e, 'rush', wait, hound ? 1.21 : 1.63);
    e.rush = { x: e.x, y: e.y, age: 0, duration, length, angle: e.face };
    warn('lane', e, wait, duration * tempo, hound ? 41 : 55, { r: hound ? 48 : 62, angle: e.face, length });
  }
}
