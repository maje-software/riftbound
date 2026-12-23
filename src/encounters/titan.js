// Orun roams the surface. The host chooses casts and breaks terrain, each client resolves its own dodges.
import { canReach, groundPoint } from '../combat/altitude.js';
import { soak } from '../combat/elements.js';
import { advanceMark, groundWave, hitOnce, spawnHazard } from '../combat/hazards.js';
import { pocketAt, world, OVERWORLD_WIDTH } from '../core/constants.js';
import { burst, fightSfx, quake, toast, uiChanged } from '../core/events.js';
import { count } from '../core/math.js';
import { alivePlayers, anyoneOutside, forEachHittable } from '../core/party.js';
import { worldSeed } from '../core/seed.js';
import { asPlayer, curSlot, player, slots } from '../core/state.js';
import { bossFell, dropPattern } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { hurtPlayer } from '../player/damage.js';
import { killXp } from '../player/progress.js';
import { createRng, deriveSeed } from '../rng.js';
import { leaps } from '../world/air.js';
import { smashGround } from '../world/breakables.js';
import { collides, tryMove } from '../world/collision.js';
import { setSupport } from '../world/elevation.js';
import { onGround } from '../world/layers.js';
import { enemies } from '../world/map.js';
import { refugeAt } from '../world/refuges.js';
import { ahead, watchPlayers } from './predict.js';

const name = 'Orun, the Stormbreaker';
const radius = 53;
const shield = 0.68;
const exposed = 1.7;
const range = 880;
// Seconds, for the drawing too (titan.draw.js): how long he takes to fall apart, to recover from a blow, and how long his
// shield stays broken.
export const COLLAPSE = 2.5,
  RECOVERY = 0.44,
  BROKEN = 4;
const colour = '#78edff';
const tau = Math.PI * 2;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const surface = (a) => onGround(a) && !pocketAt(a.x, a.y);
const vulnerable = (a) => surface(a) && !(a.fallT > 0 || a.alt > 0.3 || refugeAt(a.x, a.y));
const active = () => titan.mode === 'roam' || titan.mode === 'hunt';
const near = (s) => surface(s.avatar) && distance(titan, s.avatar) < range + 180;
const baseHp = (level) => Math.round(820 + level * 101 + level * level * 0.66);
export const titan = {
  mode: 'idle',
  marks: [],
  clock: 0,
  level: 1,
  x: 0,
  y: 0,
  z: 0,
  hp: 0,
  max: 0,
  phase: 1,
  open: 0,
  text: '',
};
// Host-only. Slot references keep a disconnected player's contribution from passing to a replacement.
let body, rng, origin, destination;
let sequence, pause, absent, size, secondFist;
const fighters = new Set();
const support = new Map();

// Orun himself, as he stands on this machine: a guest has him among the creatures the host sends.
export const titanBody = () => (body?.hp > 0 ? body : enemies.find((e) => e.kind === 'riftTitan'));
function mirror(e) {
  const { x, y, z, hp, max, phase, open } = e;
  Object.assign(titan, { x, y, z, hp, max, phase, open });
}

function safe(x, y, r) {
  return x > r && y > r && x < OVERWORLD_WIDTH - r && y < world.h - r && !refugeAt(x, y, 120) && !collides(x, y, r);
}
function findSite(x, y) {
  for (let d = 0; d <= 400; d += 40) {
    const n = Math.max(1, Math.ceil((tau * d) / 44));
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n + d;
      const u = x + d * Math.cos(a),
        v = y + d * Math.sin(a);
      if (safe(u, v, radius + 6)) return { x: u, y: v };
    }
  }
}

export function startTitan(x, y, level = 1) {
  if (x >= OVERWORLD_WIDTH || !onGround({ x, y }) || active() || !Number.isFinite(x + y + level)) return null;
  const site = findSite(x, y);
  if (!site) return null;
  origin = site;
  rng = createRng(deriveSeed(worldSeed, 'stormbreaker:' + x + ':' + y));
  titan.level = Math.max(1, Math.round(level));
  body = setSupport({
    ...site,
    kind: 'riftTitan',
    boss: true,
    restless: true,
    name,
    level: titan.level,
    r: radius,
    anim: 0,
    stride: 0,
    face: rng() * tau,
    hand: 1,
    ai: { state: 'idle' },
  });
  enemies.push(body);
  reset();
  Object.assign(body, { cast: 'rise', wind: 1.4, pace: 1.4 });
  return body;
}

export function endTitan() {
  if (body) body.hp = 0;
  body = null;
  fighters.clear();
  support.clear();
  titan.marks.length = 0;
  Object.assign(titan, { mode: 'gone', clock: 0, hp: 0, open: 0, text: '' });
}

// The clock belongs to the world event. A party wipe re-arms the titan for another pull.
function reset() {
  if (!body || !enemies.includes(body)) {
    endTitan();
    titan.mode = 'idle';
    return;
  }
  const hp = baseHp(titan.level);
  fighters.clear();
  support.clear();
  sequence = 0;
  secondFist = false;
  pause = 0.58;
  absent = 0;
  size = 1;
  destination = null;
  titan.marks.length = 0;
  Object.assign(titan, { mode: 'roam', clock: 0, text: '' });
  Object.assign(body, {
    hp,
    max: hp,
    takes: shield,
    phase: 1,
    open: 0,
    hit: 0,
    cast: 'idle',
    wind: 0,
    pace: 0,
    recover: 0,
    moving: false,
    slow: 0,
    stun: 0,
    poison: null,
  });
  body.ai.state = 'idle';
  mirror(body);
}

export function noteTitanHit(e) {
  if (e === body && vulnerable(player) && distance(e, player) < range + 180) fighters.add(curSlot);
}

// Grow health once per additional combatant, preserving the percentage already earned. No
// rubber banding when somebody steps out of range. A support player can qualify without a hit.
function join(e, local, dt) {
  for (const slot of support.keys()) if (!local.includes(slot)) support.delete(slot);
  for (const slot of local) {
    if (fighters.has(slot)) continue;
    const t = (support.get(slot) || 0) + dt;
    support.set(slot, t);
    if (t >= 4) fighters.add(slot);
  }
  const count = local.filter((s) => fighters.has(s)).length;
  if (count <= size) return;
  size = count;
  const max = Math.round(baseHp(e.level) * (1 + 0.67 * (size - 1)));
  e.hp = (e.hp * max) / e.max;
  e.max = max;
}

function kill(e) {
  if (e !== body || !active()) return;
  mirror(e);
  titan.marks.length = 0;
  Object.assign(titan, { mode: 'slain', hp: 0, clock: COLLAPSE, text: 'The storm breaks' });
  burst(e.x, e.y, colour, 58);
  fightSfx('victory');
  for (const s of slots) {
    if (!fighters.has(s) || !near(s)) continue;
    asPlayer(s, () => {
      const first = bossFell('orun');
      const gold = 24 + Math.ceil(e.level * 1.3);
      grantCurrency('coin', gold);
      killXp(e, Math.round(21 + 1.5 * e.level));
      if (first)
        dropPattern(
          e,
          {
            equipSlot: 'ring',
            name: "Stormbreaker's Coil",
            icon: '◌',
            stats: { haste: 4, reduction: 2, vitality: 8 + Math.min(14, Math.floor(e.level / 3)) },
            lore: 'One loop of copper that held the sky together. It hums just before the rain.',
          },
          'Rare',
        );
      toast('ORUN FALLS · +' + gold + ' GOLD' + (first ? ' · PICK UP STORMBREAKER’S COIL' : ''));
      uiChanged('bag');
      uiChanged('frontRefresh');
    });
  }
  body = null;
  fighters.clear();
  support.clear();
}

function move(e, goal, speed, dt) {
  const angle = Math.atan2(goal.y - e.y, goal.x - e.x);
  const step = Math.min(speed * dt * (e.slow > 0 ? 0.65 : 1), distance(e, goal));
  for (const turn of [0, 0.65, -0.65, 1.32, -1.32]) {
    const a = angle + turn,
      x = e.x + step * Math.cos(a),
      y = e.y + step * Math.sin(a);
    if (x + radius >= OVERWORLD_WIDTH || Math.hypot(x - origin.x, y - origin.y) > 1400 || refugeAt(x, y, 120) || tryMove(e, x, y))
      continue;
    e.face = a;
    e.stride += step / 18;
    e.moving = true;
    return true;
  }
  return false;
}

function wander(e, dt) {
  titan.clock -= dt;
  if (!destination || titan.clock <= 0 || distance(e, destination) < 32) {
    const a = rng() * tau,
      d = 250 + rng() * 390;
    destination = { x: origin.x + Math.cos(a) * d, y: origin.y + Math.sin(a) * d };
    titan.clock = 4 + rng() * 4;
  }
  if (!move(e, destination, 63, dt)) destination = null;
}

function mark(type, at, r, wait, damage, extra = {}) {
  titan.marks.push(
    spawnHazard({ type, ...groundPoint(at.x, at.y, at), a: 0, r, age: 0, wait, life: 0.38, hit: false, damage, ...extra }),
  );
}

function cast(e, type, wind) {
  e.cast = type;
  e.pace = e.wind = wind;
  e.moving = false;
}

function aim(e, s, delay) {
  return ahead(s.avatar, delay, { x: e.x, y: e.y, r: range });
}

// Telegraph in world coordinates, then commit. Never chase a player with an armed marker.
function attack(e, target) {
  const phase = e.phase;
  const followUp = secondFist;
  secondFist = false;
  const kind = followUp ? 'fist' : ['fist', 'storm', 'pulse', 'cleave', 'fist', 'cleave', 'storm', 'pulse'][sequence++ % 8];
  const point = aim(e, target, 0.23);
  const a = Math.atan2(point.y - e.y, point.x - e.x);
  e.face = a;
  if (kind === 'fist' && distance(e, point) <= 380) {
    e.hand *= -1;
    cast(e, 'fist', 0.94 - 0.105 * (phase - 1));
    mark('fist', point, 96, e.wind, 0.43, { hand: e.hand });
    secondFist = phase === 3 && !followUp;
    titan.text = secondFist
      ? 'Twin fists · Dodge twice'
      : followUp
        ? 'Counterpunch · Keep moving'
        : 'Stone fist · Leave the impact';
  } else if (kind === 'storm') {
    cast(e, 'storm', 2.74);
    titan.text = 'Bring lightning to Orun to break his shield';
  } else if (kind === 'pulse') {
    cast(e, 'pulse', 0.8);
    mark('pulse', e, 36, e.wind, 0.34, { wide: 20, speed: 342, life: 1.88 });
    titan.text = 'Fault wave · Jump the ring';
  } else {
    cast(e, 'cleave', 1.04 - 0.12 * (phase - 1));
    for (const offset of phase >= 2 ? [-0.74, 0, 0.74] : [0]) mark('cleave', e, 36, e.wind, 0.39, { a: a + offset, len: 800 });
    titan.text = 'Storm lances · Sidestep or get behind';
  }
}

function commitBolts(e, local) {
  for (const s of local) {
    const a = s.avatar;
    if (!titan.marks.some((h) => h.type === 'storm' && distance(h, a) < 46)) mark('storm', a, 76, e.wind, 0.42);
  }
  if (e.phase > 1) {
    const a = rng() * tau;
    for (let i = 0; i < e.phase + 1; i++) {
      const t = a + (tau * i) / (e.phase + 1);
      mark('storm', { x: e.x + 167 * Math.cos(t), y: e.y + 167 * Math.sin(t) }, 70, e.wind, 0.35);
    }
  }
  titan.text = 'Lightning locked · Get clear';
}

function act(e, dt) {
  if (e !== body) return;
  e.anim += dt;
  e.moving = false;
  e.recover = Math.max(0, e.recover - dt);
  e.open = Math.max(0, e.open - dt);
  e.takes = e.open > 0 ? exposed : shield;
  e.phase = e.hp / e.max <= 0.3 ? 3 : e.hp / e.max <= 0.65 ? 2 : 1;
  const local = alivePlayers().filter((s) => distance(e, s.avatar) < range && vulnerable(s.avatar));
  local.sort((a, b) => distance(e, a.avatar) - distance(e, b.avatar));
  const target = local[0];
  if (titan.mode === 'roam' && target && (distance(e, target.avatar) < 335 || fighters.size)) {
    titan.mode = 'hunt';
    titan.text = 'Bait lightning onto Orun · Jump the wave';
    e.ai.state = 'combat';
  }
  if (titan.mode === 'hunt') {
    join(e, local, dt);
    watchPlayers(dt);
    absent = target ? 0 : absent + dt;
    if (absent > 6) return reset();
  }
  if (e.wind > 0) {
    const prev = e.wind;
    e.wind = Math.max(0, e.wind - dt);
    if (e.cast === 'storm' && prev > 0.94 && e.wind <= 0.94) commitBolts(e, local);
    if (e.wind <= 0) {
      e.recover = RECOVERY;
      pause = secondFist ? 0.12 : 0.96 - 0.17 * (e.phase - 1);
      e.cast = 'idle';
    }
    return;
  }
  if (titan.mode === 'roam') return wander(e, dt);
  if (!target || absent > 0) return;
  pause -= dt;
  if (pause <= 0) return attack(e, target);
  if (e.recover <= 0 && distance(e, target.avatar) > 116) move(e, target.avatar, 117 + e.phase * 14, dt);
}

function impact(h) {
  if (h.type === 'fist') smashGround(h.x, h.y, h.r);
  if (h.type !== 'storm') return;
  for (const e of enemies) {
    if (e.hp <= 0 || e.practice || e.friend || distance(e, h) > h.r + (e.r || 0) * 0.5 || !canReach(e, h, 'area')) continue;
    soak(e);
    if (e !== body || e.open > 0) continue;
    e.open = BROKEN;
    e.takes = exposed;
    cast(e, 'stagger', BROKEN);
    e.recover = 0;
    titan.text = 'Shield shattered · Strike the core!';
    burst(e.x, e.y, colour, 36);
  }
}

function touching(h, age) {
  if (h.type === 'pulse') {
    const d = distance(h, player);
    return Math.abs(d - (h.r + h.speed * age)) <= h.wide && !leaps(player) && groundWave(h, player);
  }
  if (h.type === 'cleave') {
    const dx = player.x - h.x,
      dy = player.y - h.y,
      c = Math.cos(h.a),
      s = Math.sin(h.a);
    const along = dx * c + dy * s;
    return along >= 0 && along <= h.len && Math.abs(dx * s - dy * c) <= h.r && canReach(h, player);
  }
  return distance(h, player) <= h.r && canReach(h, player, 'area');
}

// No guest mutates terrain, mob statuses, shield or the reward list. A pulse can catch
// someone after launch, but only once. Other attacks hit precisely as their tells expire.
function tickMarks(dt, host) {
  if (titan.mode === 'slain') titan.clock = Math.max(0, titan.clock - dt);
  let sounded = false;
  for (let i = titan.marks.length - 1; i >= 0; i--) {
    const h = titan.marks[i];
    advanceMark(h, dt);
    const age = h.age - h.wait;
    if (age < 0) continue;
    if (age >= h.life) {
      titan.marks.splice(i, 1);
      continue;
    }
    const just = !h.hit;
    if (!just && h.type !== 'pulse') continue;
    h.hit = true;
    if (just && host) {
      impact(h);
      if (!sounded) fightSfx(h.type === 'storm' || h.type === 'cleave' ? 'storm' : 'slam');
      sounded = true; // once for all that strike together
      quake(h.type === 'fist' ? 6 : 3);
    }
    forEachHittable(() => {
      if (player.inv > 0 || !vulnerable(player) || !touching(h, age) || !hitOnce(h)) return;
      hurtPlayer(Math.ceil(player.max * h.damage), 0.36, 5, 'ORUN · ' + h.type.toUpperCase());
    });
  }
}

export const titanFight = {
  id: 'titan',
  state: titan,
  busy: () => false,
  joins: (s) => (titan.mode === 'hunt' || titan.mode === 'slain') && near(s),
  owns: (e) => e.kind === 'riftTitan',
  reset,
  keepsMobs: true, // a wipe re-arms him where he stands
  kill,
  syncSkip: ['marks'],
  hazards: () => [['Orun', titan.marks]],
  update(dt) {
    tickMarks(dt, true);
    // Even if the whole party is in an instance, the roaming event continues.
    if (body && !anyoneOutside()) {
      act(body, dt);
      mirror(body);
    }
  },
  updateMob(e, dt) {
    if (e !== body) return;
    act(e, dt);
    mirror(e);
  },
  guestTick: (dt) => tickMarks(dt, false),
  bar() {
    if (titan.mode !== 'hunt' || !surface(player) || distance(player, titan) > range + 130) return null;
    const core = titan.open > 0 ? `CORE ×${exposed} · ${Math.ceil(titan.open)}s` : `SHIELD −${Math.round((1 - shield) * 100)}%`;
    return {
      title: 'ORUN · ' + ['', 'I', 'II', 'III'][titan.phase] + ' · ' + core,
      status: titan.text + ' · ' + count(titan.hp) + ' HP',
      share: titan.hp / titan.max,
      angry: titan.phase === 3,
      spirit: titan.open > 0,
    };
  },
  marks: () => (active() && surface(player) ? [[titan.x, titan.y, colour, 7, 'ϟ', name]] : []),
  names: () => (active() && surface(player) ? [[titan.x, titan.y, 'ORUN · STORM TITAN', colour]] : []),
  journal: () => ({
    title: 'Orun, the Stormbreaker',
    text:
      'Follow the lightning mark while the titan roams. Lure a descending bolt onto his shell, leave the circle before it strikes and punish the exposed core for ' +
      BROKEN +
      ' seconds. Jump the fault wave, step between the storm lances and beware his fists. Your first victory leaves a personal Stormbreaker’s Coil on the ground.',
  }),
};
