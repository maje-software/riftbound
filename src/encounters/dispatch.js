// The provincial hunts. One optional field fight at a time, with personal rewards and no quest or allegiance gate.
import { canReach } from '../combat/altitude.js';
import { announce, burst, fightSfx, quake } from '../core/events.js';
import { clamp } from '../core/math.js';
import { alivePlayers, scaleFor } from '../core/party.js';
import { NET } from '../core/session.js';
import { asPlayer, player, state } from '../core/state.js';
import { healthFor } from '../enemies/elites.js';
import { dispatchVictory } from '../player/dispatchPay.js';
import { airborne } from '../player/flight.js';
import { leaps } from '../world/air.js';
import { cavePitAt } from '../world/chasms.js';
import { chests } from '../world/chests.js';
import { collides, moveEntity } from '../world/collision.js';
import { dispatchSites } from '../world/dispatchSites.js';
import { setSupport } from '../world/elevation.js';
import { enemies } from '../world/map.js';
import { inWater } from '../world/rivers.js';
import { advanceDispatch, near, place, roadMarks } from './dispatchMarks.js';
import { encounterActive, fightBusyToast } from './rules.js';

export const fieldRadius = 545;
export const dispatch = { id: '' };
const sites = Object.values(dispatchSites);
const tactics = {
  spool: { seconds: 63, tint: '#ffae44', prompt: 'Turn the stolen winch', radius: 39, step: 142 },
  shutter: { seconds: 77, tint: '#96eeff', prompt: 'Raise the ice shutter', radius: 35, step: 89 },
  inkwake: { seconds: 97, tint: '#f89fff', prompt: 'Unseal the dead letter', radius: 38, step: 115 },
};
const owns = (e) => Object.hasOwn(dispatchSites, e.kind);
const busy = () => !!dispatch.id;
const inside = (p) => busy() && !p.fallT && !p.cable && !p.dive && !p.voyage && near(dispatchSites[dispatch.id], p) < fieldRadius;
const joins = (s) => inside(s.avatar);
const half = (e) => e.hp < e.max * 0.5;
const direction = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const along = (o, a, r) => ({ x: o.x + r * Math.cos(a), y: o.y + r * Math.sin(a) });
let boss = null;

function opening() {
  if (state.dead || player.hp <= 0 || player.voyage || player.dive || player.cable || airborne()) return;
  for (const site of sites) {
    if (Math.abs(player.x - site.x) > 214 || Math.abs(player.y - site.y) > 214) continue;
    const d = near(site, player);
    if (d <= 98 || (d <= 210 && collides(site.x, site.y, 38))) return site;
  }
}

// Spiral out from the preferred spot. Leave old builds, chests and mined terrain untouched.
function clearAt(p, r) {
  return !collides(p.x, p.y, r) && !inWater(p.x, p.y, r) && !cavePitAt(p.x, p.y, r) && !chests.some((c) => near(c, p) < r + 36);
}
function arrive(site) {
  // Keep the taller bosses to the side of the first visitor and clear of the top-centre HUD.
  const face = player.x > site.x ? Math.PI : 0;
  for (let i = 0; i < 140; i++) {
    const p = along(site, face + i * 2.39996, 163 + i * 0.92);
    if (near(p, player) < 105 || !clearAt(p, tactics[site.id].radius) || !canReach(p, player)) continue;
    return p;
  }
}
function start() {
  if (NET.role === 'guest') return false;
  const site = opening();
  if (!site) return false;
  if (encounterActive()) {
    fightBusyToast();
    return false;
  }
  const p = arrive(site);
  if (!p) {
    announce('Clear some ground near the ' + site.name.split(',')[0] + ' marker.');
    return false;
  }
  const plan = tactics[site.id];
  dispatch.id = site.id;
  const count = alivePlayers().filter(joins).length;
  const hp = Math.round(healthFor(site.level, plan.seconds) * scaleFor(count));
  boss = setSupport({
    ...p,
    kind: site.id,
    name: site.name,
    level: site.level,
    r: plan.radius,
    hp,
    max: hp,
    boss: true,
    ai: { state: 'combat' },
    hit: 0,
    slow: 0,
    takes: 1,
    count,
    face: direction(p, player),
    turn: 0,
    move: 'wake',
    until: state.time + 1.2,
    nextCast: state.time + 1.2,
  });
  enemies.push(boss);
  burst(p.x, p.y, plan.tint, 26);
  fightSfx(site.id === 'spool' ? 'spoolCast' : site.id === 'shutter' ? 'shutterCast' : 'inkCast');
  return true;
}
function release() {
  boss = null;
  dispatch.id = '';
  roadMarks.length = 0;
}
function reset() {
  if (boss) {
    boss.hp = 0;
    const i = enemies.indexOf(boss);
    if (i !== -1) enemies.splice(i, 1);
  }
  release();
}
function kill(e) {
  if (!busy() || e !== boss) return;
  const party = alivePlayers().filter(joins);
  burst(e.x, e.y - 24, tactics[e.kind].tint, 38);
  burst(e.x, e.y, '#ffffcc', 20);
  quake(4);
  fightSfx('victory');
  release();
  for (const s of party) asPlayer(s, () => dispatchVictory(e.kind, e));
}

function begin(e, move, wait, rest) {
  e.move = move;
  e.until = state.time + wait;
  e.nextCast = e.until + rest;
}
function tether(e, a, d) {
  // The last few yards are a brass hook. Always try to leave it somewhere the player can actually step.
  for (let i = 0; i < 20; i++) {
    const p = along(e, a + (i % 2 ? -1 : 1) * i * 0.036, d - (i % 5) * 12);
    if (near(p, dispatchSites.spool) < fieldRadius - 28 && clearAt(p, 18) && canReach(e, p)) return p;
  }
}
function brass(e, p, turn, hard) {
  const d = near(e, p);
  fightSfx('spoolCast');
  if (!turn) {
    const wait = hard ? 1.46 : 1.8;
    const hooks = hard ? [0, 1.1, -1.1] : [0, 1.35];
    for (const offset of hooks) {
      const hook = tether(e, e.face + offset, clamp(d + 68, 157, 446));
      if (hook) place(e, 'hook', wait, 0.23, 48, { x2: hook.x, y2: hook.y, r: 25 });
    }
    if (roadMarks.some((m) => m.kind === 'hook')) return begin(e, 'hook', wait, 0.86);
  }
  if (turn === 1 || !turn) {
    // Lock the cone at cast time. Going around the jaw is as valid as backing away.
    const wait = hard ? 0.74 : 0.98;
    place(e, 'bite', wait, 0.24, 42, { a: e.face, r: clamp(d + 65, 181, 361), arc: hard ? 1.31 : 1.06 });
    return begin(e, 'bite', wait, 0.88);
  }
  const duration = hard ? 1.58 : 1.93;
  const end = along(e, e.face, clamp(d + 150, 369, 652));
  place(e, 'reel', 0.97, duration, 46, { x2: end.x, y2: end.y, r: 48 });
  begin(e, 'reel', 0.97 + duration, 0.5);
}

function lantern(e, p, turn, hard) {
  const sign = Math.floor(e.turn / 3) % 2 ? 1 : -1;
  fightSfx('shutterCast');
  if (!turn) {
    const wait = hard ? 2.14 : 2.58;
    place(e, 'flash', wait, 0.25, 70, { a: e.face - 0.54 * sign, turn: sign * 1.36, r: 870, hub: 54, arc: hard ? 0.42 : 0.52 });
    return begin(e, 'flash', wait, 0.72);
  }
  if (turn === 1) {
    // The bright angles now harm, but the dark heart beneath the lamp stays safe.
    const duration = hard ? 2.67 : 2.34;
    place(e, 'beam', 1.04, duration, 51, {
      a: e.face - sign * 0.45,
      turn: sign * (hard ? 3.05 : 2.04),
      r: 544,
      hub: 90,
      arc: 0.165,
    });
    return begin(e, 'beam', duration + 1.04, 0.82);
  }
  // A lens shatters from one side to the other across the last target position.
  const count = hard ? 4 : 3;
  for (let i = -count; i <= count; i++) {
    const q = along(p, e.face + Math.PI / 2, i * 86);
    place(q, 'shard', 0.8 + (i + count) * 0.145, 0.21, 45, { r: 68 });
  }
  begin(e, 'shard', 1.21, 1.13);
}

function springAt(e, p) {
  for (let i = 0; i < 24; i++) {
    const q = along(p, e.face + 1.43 + i * 2.39996, 126 + (i % 4) * 21);
    if (near(q, dispatchSites.inkwake) < fieldRadius - 62 && near(q, e) > 82 && clearAt(q, 22) && canReach(p, q)) return q;
  }
}
function scribe(e, p, turn, hard) {
  fightSfx('inkCast');
  const a = e.face;
  if (turn === 1) {
    // Separate wax seals close towards a final strike at the centre.
    const n = hard ? 8 : 6;
    for (let i = 0; i < n; i++) {
      const q = along(p, a + (i / n) * Math.PI * 2, 166);
      place(q, 'seal', 1.05, 0.26, 52, { r: hard ? 78 : 71 });
    }
    place(p, 'seal', 1.77, 0.26, 66, { r: 118 });
    return begin(e, 'seal', 1.77, 0.68);
  }
  const spring = springAt(e, p);
  if (spring) place(spring, 'spring', 0.42, 5.4, 0, { r: 40 });
  const fan = hard ? [-2, -1, 0, 1, 2] : [-1, 0, 1];
  for (const i of fan) {
    const angle = turn ? a + Math.PI / 2 : a;
    const base = turn ? along(along(p, a, i * 128), angle, -255) : e;
    place(base, 'ink', 1.17 + Math.abs(i) * 0.21, 5.13, 28, {
      a: angle + (turn ? 0 : i * 0.59),
      length: turn ? 510 : clamp(near(e, p) + 155, 420, 750),
      bend: (i % 2 ? 1 : -1) * (turn ? 44 : 72),
      r: hard ? 29 : 25,
    });
  }
  begin(e, turn ? 'script' : 'ink', 1.68, 1.17);
}

function cast(e, slot) {
  const turn = e.turn++ % 3;
  const fn = e.kind === 'spool' ? brass : e.kind === 'shutter' ? lantern : scribe;
  fn(e, slot.avatar, turn, half(e));
}
function act(e, dt) {
  if (e !== boss || state.time < e.until) return;
  e.takes = 1;
  const group = alivePlayers().filter(joins);
  if (!group.length) return;
  const slot = group[(e.turn + Math.floor(e.turn / 3)) % group.length],
    p = slot.avatar;
  e.face = direction(e, p);
  if (state.time >= e.nextCast) return cast(e, slot);
  e.move = 'stride';
  const step = dt * tactics[e.kind].step * (e.slow > 0 ? 0.58 : 1);
  const site = dispatchSites[e.kind];
  const home = near(e, site) > 218;
  if (!home && near(e, p) < 95) return;
  const a = home ? direction(e, site) : e.face;
  moveEntity(e, Math.cos(a) * step, Math.sin(a) * step);
}

function breakCast(h, at) {
  const wire = h.kind === 'hook';
  for (let i = roadMarks.length - 1; i >= 0; i--) {
    const kind = roadMarks[i].kind;
    if (wire ? kind === 'hook' : kind === 'ink' || kind === 'spring') roadMarks.splice(i, 1);
  }
  burst(at.x, at.y, wire ? '#ffed90' : '#73fff3', 23);
  fightSfx(wire ? 'wireSnap' : 'inkWash');
  begin(boss, 'stagger', 1.78, 0.34);
  boss.takes = 1.42;
}
// Only the host consumes hooks and sap. Removing the hazard retires it on every guest.
function counter(party) {
  for (const h of roadMarks) {
    const hook = h.kind === 'hook';
    if (hook ? h.age >= h.wait : h.kind !== 'spring' || h.age < h.wait) continue;
    const at = hook ? { x: h.x2, y: h.y2 } : h;
    for (const s of party) {
      const p = s.avatar;
      if (near(at, p) <= (hook ? 37 : h.r) && !leaps(p) && !airborne(p) && canReach(at, p, 'melee')) return breakCast(h, at);
    }
  }
}

const hints = {
  wake: 'The hunt begins',
  hook: 'Step on a hook or jump the wire',
  bite: 'Brass jaws · slip behind',
  reel: 'Flying spool · it rolls back',
  flash: 'Hide in a moving shadow',
  beam: 'Follow the gaps or hug the lamp',
  shard: 'Sleet glass · step off the trail',
  ink: 'Wash away the ink at the spring',
  script: 'Crossed lines · reach the spring',
  seal: 'Wax seals · centre strikes last',
  stagger: 'Exposed · +42% damage',
};
export const dispatchFight = {
  id: 'dispatch',
  state: dispatch,
  busy,
  owns,
  joins,
  reset,
  kill,
  start,
  hint() {
    if (busy()) return '';
    const site = opening();
    return site ? 'E · ' + tactics[site.id].prompt + ' · Lv ' + site.level : '';
  },
  hazards: () => [['Dp', roadMarks]],
  guestTick(dt) {
    if (busy()) advanceDispatch(dt, inside);
  },
  update(dt) {
    if (!boss) return;
    const party = alivePlayers().filter(joins);
    if (!party.length) return reset();
    if (party.length > boss.count) {
      const hp = Math.round(healthFor(boss.level, tactics[boss.kind].seconds) * scaleFor(party.length));
      boss.hp = Math.max(1, Math.round((boss.hp * hp) / boss.max));
      boss.max = hp;
      boss.count = party.length;
    }
    counter(party);
    for (const h of roadMarks) {
      if (h.age < h.wait && h.age + dt >= h.wait && (h.kind === 'flash' || h.kind === 'hook' || h.kind === 'seal')) {
        fightSfx(h.kind === 'flash' ? 'shutterFlash' : h.kind === 'hook' ? 'wireSnap' : 'impact');
        quake(2);
        break;
      }
    }
    advanceDispatch(dt, inside);
  },
  updateMob: act,
  bar() {
    if (!inside(player)) return null;
    const e = boss || enemies.find((o) => owns(o) && o.hp > 0);
    if (!e) return null;
    return {
      title: e.name.toUpperCase(),
      share: e.hp / e.max,
      angry: half(e),
      status: hints[e.move] || Math.ceil(e.hp) + ' / ' + e.max,
    };
  },
};
