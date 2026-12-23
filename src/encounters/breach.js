// The Shattering. The host opens one travelling crisis at a time. Guests only resolve their own dodges.
import { canReach } from '../combat/altitude.js';
import { soak } from '../combat/elements.js';
import { advanceMark, spawnHazard } from '../combat/hazards.js';
import { world, OVERWORLD_WIDTH } from '../core/constants.js';
import { burst, fightSfx, gameSfx, toast, uiChanged } from '../core/events.js';
import { alivePlayers, forEachHittable } from '../core/party.js';
import { worldSeed } from '../core/seed.js';
import { asPlayer, curSlot, player, state } from '../core/state.js';
import { dropPattern } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { hurtPlayer } from '../player/damage.js';
import { killXp, progress } from '../player/progress.js';
import { createRng, deriveSeed } from '../rng.js';
import { leaps } from '../world/air.js';
import { around, igniteGround, quenchArea } from '../world/breakables.js';
import { nearChasm } from '../world/chasms.js';
import { collides } from '../world/collision.js';
import { worldClear } from '../world/discoveries.js';
import { outposts } from '../world/outposts.js';
import { onIsle } from '../world/relief.js';
import { setSupport } from '../world/elevation.js';
import { onGround } from '../world/layers.js';
import { enemies, respawnPoint } from '../world/map.js';
import { refugeAt } from '../world/refuges.js';
import { endTitan, startTitan, titan } from './titan.js';

export const crises = {
  rift: { name: 'The Broken Seal', colour: '#d5a0ff', icon: '✧', seconds: 60 },
  fire: { name: 'Cinderwake', colour: '#ffae64', icon: '♨', seconds: 76 },
  storm: { name: 'The Stormbreaker', colour: '#7eeaff', icon: 'ϟ', seconds: 300 },
};
export const WARNING = 18; // seconds between the first sign and the outbreak
const OUTCOME = 9, // seconds for which the end of an event is shown
  PAUSE = 42; // and from there to the next one
export const breach = {
  mode: 'idle',
  type: 'rift',
  x: 0,
  y: 0,
  level: 1,
  elapsed: 0,
  remaining: 0,
  nodes: [],
  marks: [],
  wave: 0,
  waves: 4,
  serial: 0,
  next: 50,
};
const b = breach,
  tau = Math.PI * 2;
const cycle = ['rift', 'fire', 'storm'];
const people = new Map();
const owns = (e) => e.kind === 'riftWraith' || e.kind === 'emberWraith';
const distance = (a, c) => Math.hypot(a.x - c.x, a.y - c.y);
export const onFront = (p) => onGround(p) && p.x > 0 && p.x < OVERWORLD_WIDTH;
const grounded = (p) => onFront(p) && !(p.fallT > 0 || p.alt > 0.3 || leaps(p));
const open = () => b.mode === 'warning' || b.mode === 'active';
let nextCast = 0,
  spawn = 0,
  strength = 1,
  rng,
  retry = 0,
  followUp = 0;
// The Broken Seal comes at most once in 45 minutes of play. A new campaign waits as long for its first one: otherwise it
// would open every new world. For the campaign: the seconds that are left (save/campaign.js).
const SEAL_REST = 45 * 60;
let sealRest = SEAL_REST;
export const writeSeal = () => Math.ceil(sealRest);
// An older save doesn't say when the last one was: a full rest.
export function readSeal(left) {
  sealRest = Number.isFinite(left) && left >= 0 ? Math.min(left, SEAL_REST) : SEAL_REST;
}
const here = (r) => alivePlayers().filter((s) => onFront(s.avatar) && distance(s.avatar, b) < r);
const clear = (x, y, r) =>
  x > r && x < OVERWORLD_WIDTH - r && y > r && y < world.h - r && !collides(x, y, r) && !nearChasm(x, y, r);

// A tree in front would hide this spot.
function occluded(x, y) {
  let covered = false;
  around(x, y, 174, (o) => {
    if (o.tree && o.hp > 0 && Math.abs(o.x - x) < 102 && o.y > y - 32 && o.y < y + 174) covered = true;
  });
  return covered;
}
function findSite(origin, type) {
  for (let k = 0; k < 42; k++) {
    const angle = rng() * tau,
      radius = 560 + rng() * (600 + k * 30);
    const x = Math.round(origin.x + Math.cos(angle) * radius),
      y = Math.round(origin.y + Math.sin(angle) * radius);
    if (
      Math.hypot(respawnPoint.x - x, respawnPoint.y - y) < 915 ||
      refugeAt(x, y, 340) ||
      !clear(x, y, 65) ||
      onIsle(x, y)?.skerry ||
      !worldClear(x, y, 310) ||
      occluded(x, y)
    )
      continue;
    if (outposts.some((p) => Math.abs(p.x - x) < 490 && Math.hypot(p.x - x, p.y - y) < 490)) continue;
    const center = setSupport({ x, y });
    if (center.surfaceId) continue;
    if (type === 'storm') return { x, y, nodes: [] };
    const startAngle = rng() * tau;
    for (let turn = 0; turn < 4; turn++) {
      const nodes = [],
        offset = startAngle + (turn * tau) / 12;
      for (let i = 0; i < 3; i++) {
        const a = offset + (i * tau) / 3,
          dx = 214 * Math.cos(a),
          dy = 214 * Math.sin(a);
        const n = setSupport({ x: x + dx, y: y + dy, r: 52, sealed: false, charge: type === 'rift' ? 1 : 0 });
        if (n.surfaceId || !clear(n.x, n.y, 47) || occluded(n.x, n.y) || refugeAt(n.x, n.y, 77) || !canReach(center, n, 'area'))
          break;
        // Sample the three paths, not just the endpoints. Each rift spirit must have a clear run to its seal.
        let step = 1;
        while (step < 6 && clear(x + (dx * step) / 6, y + (dy * step) / 6, 25)) step++;
        if (step < 6) break;
        nodes.push(n);
      }
      if (nodes.length === 3) return { x, y, nodes };
    }
  }
}

function phase(mode, seconds) {
  Object.assign(b, { mode, elapsed: 0, remaining: seconds });
}
function prepare() {
  const eligible = alivePlayers().filter((s) => onFront(s.avatar) && !s.avatar.fallT);
  b.next = state.time + 3;
  if (!eligible.length || titan.mode === 'hunt' || titan.mode === 'roam') return;
  const type = cycle[b.serial % cycle.length];
  if (type === 'rift' && sealRest) {
    // Not yet. Its turn stays empty, so that the other two come as often as before.
    b.serial++;
    b.next = state.time + WARNING + crises.rift.seconds + OUTCOME + PAUSE;
    return;
  }
  rng = createRng(deriveSeed(worldSeed, 'breach:' + b.serial + ':' + retry++));
  const anchor = eligible[Math.floor(eligible.length * rng())].avatar;
  const site = findSite(anchor, type);
  if (!site) return;
  people.clear();
  retry = 0;
  Object.assign(b, site, { type, level: anchor.level || 1, serial: b.serial + 1, wave: 0 });
  phase('warning', WARNING);
  if (type === 'rift') sealRest = SEAL_REST;
  fightSfx(type === 'storm' ? 'storm' : type === 'fire' ? 'kilnBreak' : 'nullCharge');
}

function start() {
  strength = Math.max(1, here(560).length);
  spawn = 0;
  followUp = 0;
  nextCast = 0.65;
  if (b.type === 'storm' && !startTitan(b.x, b.y, b.level)) {
    finish(false);
    return;
  }
  phase('active', crises[b.type].seconds);
}

function prize() {
  const p = progress(),
    fire = b.type === 'fire',
    id = 'shattering-' + b.type;
  const first = !p.claimed.includes(id);
  const gold = 7 + Math.ceil(b.level * 0.65);
  grantCurrency('coin', gold);
  killXp(player, 8 + Math.floor(b.level / 3));
  if (first) {
    p.claimed.push(id);
    const base = fire
      ? {
          equipSlot: 'trinket',
          name: 'Cinderwake Bell',
          icon: '♨',
          stats: { haste: 2, vitality: 5 },
          lore: 'Still warm. Shaken under water, it sounds like a forest fire.',
        }
      : {
          equipSlot: 'ring',
          name: 'Last Keeper’s Signet',
          icon: '◌',
          stats: { reduction: 1, crit: 2 },
          lore: 'Three stones, each etched with the name of a village saved.',
        };
    dropPattern(player, base, 'Common');
  }
  toast(crises[b.type].name.toUpperCase() + ' · +' + gold + ' GOLD' + (first ? ' · PICK UP YOUR REWARD' : ''));
  gameSfx('victory');
  uiChanged('bag');
}

function dismiss() {
  for (const e of enemies)
    if (owns(e)) {
      e.hp = 0;
      e.rewarded = true;
    }
  b.marks.length = 0;
}
function finish(won) {
  if (!open()) return;
  dismiss();
  phase(won ? 'won' : 'lost', OUTCOME);
  if (b.type === 'storm') {
    if (!won) endTitan();
  } else if (won) {
    if (b.type === 'rift') for (const n of b.nodes) n.sealed = n.charge > 0;
    for (const s of here(550)) if ((people.get(s) || 0) >= 5) asPlayer(s, prize);
  }
  people.clear();
}

function sendSpirit(i) {
  const n = b.nodes[i],
    fire = b.type === 'fire';
  const hp = Math.round((36 + 4.5 * b.level) * (1 + 0.42 * (strength - 1)));
  const at = (rng() - 0.5) * 0.14,
    dx = n.x - b.x,
    dy = n.y - b.y;
  enemies.push(
    setSupport({
      x: b.x + dx * 0.12 - dy * at,
      y: b.y + dy * 0.12 + dx * at,
      homeX: b.x,
      homeY: b.y,
      r: 17,
      hp,
      max: hp,
      name: fire ? 'Ashbound' : 'Seal eater',
      level: b.level,
      kind: fire ? 'emberWraith' : 'riftWraith',
      lane: i,
      anim: rng() * tau,
      face: Math.sign(dx),
      hit: 0,
      slow: 0,
      stun: 0,
      ai: { state: 'combat' },
      pace: fire ? 30 : 20 + b.wave * 2,
    }),
  );
}
function advance(e, dt) {
  if (!open() || !b.nodes.length) return;
  e.anim += dt * 4;
  const n = b.nodes[e.lane];
  const d = distance(n, e),
    fire = e.kind === 'emberWraith';
  if (d < 22 || n.sealed || (!fire && !n.charge)) {
    e.hp = 0;
    e.rewarded = true;
    if (!n.sealed && d < 22) {
      n.charge = Math.max(0, n.charge - (fire ? 0.3 : 0.25));
      burst(n.x, n.y, crises[b.type].colour, 14);
      if (fire) cast(n, 60);
    }
    return;
  }
  const f = Math.min(1, (dt * e.pace * (e.slow > 0 ? 0.42 : 1)) / d);
  e.x += (n.x - e.x) * f;
  e.y += (n.y - e.y) * f;
  setSupport(e);
}

function cast(at, r) {
  b.marks.push(spawnHazard({ x: at.x, y: at.y, r, age: 0, wait: b.type === 'fire' ? 1.24 : 1, life: 0.46, hit: false }));
}
function tickMarks(dt, host) {
  for (let i = b.marks.length - 1; i >= 0; i--) {
    const h = b.marks[i];
    advanceMark(h, dt);
    if (!h.hit && h.age >= h.wait) {
      h.hit = true;
      const fire = b.type === 'fire';
      if (fire && host) igniteGround(h.x, h.y, h.r + 35);
      const witness = host && alivePlayers().find((s) => onFront(s.avatar) && distance(s.avatar, h) < 630);
      if (witness) asPlayer(witness, () => gameSfx(fire ? 'kilnBreak' : 'starImpact'));
      forEachHittable(() => {
        if (distance(h, player) <= h.r && grounded(player) && player.inv <= 0 && canReach(h, player, 'area')) {
          hurtPlayer(Math.ceil(player.max * (fire ? 0.19 : 0.14)), 0.35, 4, fire ? 'CINDERWAKE' : 'RIFT PULSE');
        }
      });
    }
    if (h.age >= h.wait + h.life) b.marks.splice(i, 1);
  }
}

function storm() {
  b.x = titan.x;
  b.y = titan.y;
  if (titan.mode === 'slain') return finish(true);
  if ((!b.remaining && titan.mode !== 'hunt') || titan.mode === 'gone' || titan.mode === 'idle') return finish(false);
  if (b.elapsed >= nextCast) {
    nextCast = b.elapsed + 0.85;
    for (const e of enemies)
      if (e.hp > 0 && !e.friend && !e.practice && Math.abs(e.x - b.x) < 460 && distance(e, b) < 460) soak(e, 2);
  }
}

function field(dt) {
  const local = here(470).filter((s) => grounded(s.avatar));
  const fire = b.type === 'fire';
  for (const s of local) {
    const p = s.avatar;
    people.set(s, (people.get(s) || 0) + dt);
    if (!fire) continue;
    for (const n of b.nodes)
      if (!n.sealed && distance(n, p) < n.r && canReach(n, p, 'area')) {
        n.charge = Math.min(1, n.charge + dt / 2.4);
        people.set(s, 5);
        if (n.charge >= 1) {
          n.sealed = true;
          quenchArea(n, 146);
          burst(n.x, n.y, '#63efff', 24);
          asPlayer(s, () => gameSfx('starImpact'));
        }
      }
  }
  if (b.elapsed >= spawn) {
    if (!fire && b.wave < b.waves) {
      b.wave++;
      spawn = b.elapsed + 11;
      b.nodes.forEach((n, i) => {
        if (n.charge > 0) sendSpirit(i);
      });
      if (b.wave > 1) followUp = b.elapsed + 2.8;
    } else if (fire) {
      const live = b.nodes.map((n, i) => (n.sealed ? -1 : i)).filter((i) => i >= 0);
      if (live.length) sendSpirit(live[Math.floor(rng() * live.length)]);
      spawn = b.elapsed + 4;
    }
  }
  // Each successive wave sends one more pursuit spirit. Rotate the extra lanes.
  if (followUp && b.elapsed >= followUp) {
    const first = Math.floor(rng() * b.nodes.length);
    for (let i = 0; i < b.wave - 1; i++) {
      const index = (first + i) % b.nodes.length;
      if (b.nodes[index].charge > 0) sendSpirit(index);
    }
    followUp = 0;
  }
  if (b.elapsed >= nextCast) {
    const target = local[Math.floor(rng() * local.length)]?.avatar;
    if (target) cast(target, fire ? 62 : 53);
    if (fire) {
      const a = rng() * tau,
        d = 90 + rng() * 190;
      cast({ x: b.x + d * Math.cos(a), y: b.y + d * Math.sin(a) }, 70);
    }
    nextCast = b.elapsed + (fire ? 2.25 : 3.2);
  }
  if (fire && b.nodes.every((n) => n.sealed)) return finish(true);
  if (!fire) {
    if (!b.nodes.some((n) => n.charge > 0)) return finish(false);
    if (b.wave === b.waves && !followUp && !enemies.some((e) => owns(e) && e.hp > 0)) return finish(true);
  }
  if (!b.remaining) finish(false);
}

function update(dt) {
  sealRest = Math.max(0, sealRest - dt);
  if (b.mode === 'idle') {
    if (state.time >= b.next) prepare();
    return;
  }
  b.elapsed += dt;
  b.remaining = Math.max(0, b.remaining - dt);
  if (b.mode === 'warning') {
    if (!b.remaining) start();
  } else if (b.mode === 'active') {
    tickMarks(dt, true);
    if (b.type === 'storm') storm();
    else field(dt);
  } else if (!b.remaining) {
    if (b.type === 'storm' && titan.mode === 'slain') endTitan();
    b.nodes = [];
    phase('idle', 0);
    b.next = state.time + PAUSE;
  }
}
export const breachFight = {
  id: 'breach',
  state: b,
  busy: () => false,
  joins: (s) => b.mode !== 'idle' && onFront(s.avatar) && distance(s.avatar, b) < 2400,
  owns,
  update,
  updateMob: advance,
  syncSkip: ['marks'],
  hazards: () => [['ShB', b.marks]],
  guestTick: (dt) => tickMarks(dt, false),
  kill(e) {
    if (onFront(player) && distance(player, b) < 600) people.set(curSlot, 5);
    burst(e.x, e.y, crises[b.type].colour, 15);
  },
  reset() {
    people.clear();
    if (b.type === 'storm' && b.mode === 'active') return;
    dismiss();
    if (open()) finish(false);
  },
  marks: () =>
    open() && onFront(player) && !(b.type === 'storm' && b.mode === 'active')
      ? [[b.x, b.y, crises[b.type].colour, 8, crises[b.type].icon, crises[b.type].name]]
      : [],
};
