// Host-only boss attack decks. Once cast, each travelling trap depends only on its original parameters and age.
import { simRng } from '../core/seed.js';
import { emit } from '../core/events.js';
import { eidOf } from '../core/ids.js';
import { pocketAt } from '../core/constants.js';
import { slots, state } from '../core/state.js';
import { groundPoint, canReach } from '../combat/altitude.js';
import { ahead } from './predict.js';

const { PI, cos, sin } = Math;
const random = (lo, hi) => lo + (hi - lo) * simRng();
const pick = (a) => a[Math.floor(simRng() * a.length)];
const turn = () => (simRng() < 0.5 ? -1 : 1);
const colours = {
  kiln: '#ff8035',
  blood: '#ff3267',
  clock: '#ffbc57',
  winter: '#69cfff',
  thorn: '#c7ee47',
  tide: '#45e5ff',
  abyss: '#af87ff',
  rose: '#ff649c',
  dawn: '#ffd969',
};
function cue(e, name) {
  const to = slots.filter((s) => within(s.avatar, e)).map((s) => s.id);
  emit({ type: 'sfx', name, to, x: e.x, y: e.y });
}
// Different enemy families favour different combinations. A draw never repeats the most recent cast.
const war = ['clock', 'gate', 'blades', 'fault'];
const fire = ['kiln', 'meteors', 'fault', 'blades', 'gate'];
const cold = ['winter', 'gate', 'choir', 'meteors', 'fault'];
const dark = ['abyss', 'sundial', 'blades', 'choir', 'gate'];
const blood = ['blood', 'choir', 'blades', 'sundial', 'meteors'];
const wood = ['thorn', 'gate', 'meteors', 'choir'];
const water = ['tide', 'gate', 'sundial', 'fault'];
const decks = {
  hearthwyrm: fire,
  clockmaker: war,
  horrorGod: dark,
  voidEntity: dark,
  riftTitan: cold,
  ancientOne: cold,
  matriarch: cold,
  bellguard: water,
  brine: water,
  waykeeper: wood,
  amathis: blood,
  hemon: blood,
  orryx: ['rose', 'sundial', 'fault', 'choir', 'blades'],
  maw: ['dawn', 'choir', 'sundial', 'gate', 'blades'],
};
function deck(e) {
  if (e.sami) return wood;
  if (e.kind === 'covenantBoss') return [wood, dark, fire][e.wing] || wood;
  if (e.kind === 'lanternling') return [fire, dark, war][e.role] || war;
  if (e.kind === 'hearthwyrm' && e.cast === 'hydra') return ['kiln', 'sundial', 'choir', 'blades', 'gate'];
  return decks[e.kind] || war;
}
// Trigger on engagement, never on the entrance animation. Some older world bosses predate the boss flag.
const legacyBosses = new Set(['voidEntity', 'horrorGod', 'ancientOne', 'matriarch', 'amathis']);
function engaged(e) {
  if (e.kind === 'helixMech') return false;
  if (!e.sami && !e.boss && !e.dungeonBoss && !legacyBosses.has(e.kind)) return false;
  if (e.practice || e.friend || e.hp <= 0 || e.hp >= e.max || e.asleep > 0 || e.arrival > 0 || e.act === 'slumber') return false;
  if (e.sami && e.ai?.state !== 'combat') return false;
  return !['mawEcho', 'bloodMirror', 'heartAbbess', 'redMarshal'].includes(e.kind);
}
const within = (a, e) =>
  !a.voyage && !a.fallT && Math.hypot(a.x - e.x, a.y - e.y) < 1050 && pocketAt(e.x, e.y) === pocketAt(a.x, a.y);
const names = {
  meteors: 'Starfall Hunt',
  choir: 'Hollow Choir',
  blades: 'Crown of Knives',
  gate: 'Severing Gate',
  sundial: 'Black Sundial',
  fault: 'Mirror Fault',
};
// The two den bosses have mandatory routes through ice waves and frozen time.
// Chain a new attack directly after a normal strike, never out of those sequences.
const denOpeners = new Set(['swipe', 'roar', 'shoulder', 'shards', 'howl']);
const plans = new Map();
export function denRecovery(e) {
  const plan = plans.get(e);
  if (plan && denOpeners.has(e.act)) plan.followUp = true;
}
export function resetReckonings() {
  plans.clear();
}

function cast(e, plan, targets, shape) {
  const p = plan.phase;
  const [school, ...pool] = deck(e);
  const style = pick(pool.filter((k) => k !== plan.last));
  plan.last = style;
  const target = pick(targets),
    lock = ahead(target, 0.24);
  const a = random(0, PI * 2),
    spin = turn(),
    delay = random(0.96, 1.23) - p * 0.09;
  cue(e, 'ruin-cast');
  plan.impact = state.time + delay;
  const add = (at, options) => {
    const where = groundPoint(at.x, at.y, e);
    if (pocketAt(where.x, where.y) !== pocketAt(e.x, e.y)) return;
    // A second beat receives its own full countdown. Negative ages delay the first visible frame
    // without sending another command or showing two contradictory warnings simultaneously.
    const wait = Math.min(delay, options.delay ?? delay);
    shape({
      ...where,
      reckoning: true,
      owner: eidOf(e),
      school,
      color: colours[school],
      label: names[style],
      warns: true,
      share: 0.28 + p * 0.095,
      damage: 4,
      ...options,
      age: wait - (options.delay ?? wait),
      delay: wait,
    });
  };
  const blades = () =>
    add(lock, {
      kind: 'blades',
      a,
      spin: spin * (2.6 + p * 0.4),
      reach: 310,
      count: 3 + p,
      radius: 37 + p * 3,
      lasts: 2.2 - p * 0.15,
    });
  const gate = (angle, wait) =>
    add(lock, {
      kind: 'gate',
      a: angle,
      reach: 336,
      span: 515,
      half: 24,
      gap: 91 - p * 13,
      offset: turn() * random(60, 127),
      drift: turn() * random(85, 132),
      delay: wait,
      lasts: 1.85 - 0.15 * p,
    });
  switch (style) {
    case 'blades':
      if (p > 0) add(lock, { kind: 'donut', r0: 186, r: 378, delay: delay + 0.21 });
      blades();
      break;
    case 'gate':
      gate(a, delay);
      if (p > 0) gate(a + spin * random(1.32, 2.17), delay + 0.92);
      break;
    case 'meteors':
      // Reacquire before every drop. Each guest sees the exact spot the host committed to.
      add(target, { kind: 'circle', r: 80 + p * 8 });
      plan.chain = { target, add, at: state.time + 0.41, remaining: 3 + p, delay };
      break;
    case 'choir': {
      // Place a sanctuary on every hero. Party members can trap each other by stacking too close.
      const invert = simRng() < 0.5;
      for (const q of targets) {
        const out = { kind: 'donut', r0: 96, r: 272 + p * 32 };
        const inside = { kind: 'circle', r: 121 + p * 14 };
        add(q, invert ? inside : out);
        add(q, { ...(invert ? out : inside), delay: delay + 1.04 - p * 0.09 });
      }
      break;
    }
    case 'sundial': {
      const count = 2 + p;
      for (let i = 0; i < count; i++)
        add(lock, { kind: 'beam', len: 485, half: 21, a: a + (i * PI * 2) / count, spin: spin * (1.4 + p * 0.25), lasts: 1.88 });
      if (p > 0) add(lock, { kind: 'pool', r: 86, lasts: 2, share: 0.19 });
      break;
    }
    case 'fault': {
      // A pair of crossing faults becomes the origin of a second, rotated pair.
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 2; i++) {
          const angle = a + PI * 0.5 * i + PI * 0.25 * j;
          add(
            { x: lock.x - 422 * cos(angle), y: lock.y - 422 * sin(angle) },
            { kind: 'line', a: angle, len: 844, half: 36 + p * 7, delay: delay + j * 0.83 },
          );
        }
      if (p > 0) add(lock, { kind: 'circle', r: 135, delay: delay + 1.38 });
    }
  }
  if (p === 2 && !['choir', 'fault', 'meteors'].includes(style)) add(lock, { kind: 'circle', r: 148, delay: delay + 1.73 });
}
// Called by the same fight that advances the shared shape list. No second network clock or hazard list.
export function tickReckonings(awake, shape, clearShapes) {
  const now = state.time;
  for (const e of awake) {
    if (!engaged(e)) continue;
    let plan = plans.get(e);
    if (!plan) {
      plan = { next: now + random(0.82, 1.56), phase: 0 };
      plans.set(e, plan);
    }
    plan.seen = now;
    const den = e.kind === 'matriarch' || e.kind === 'ancientOne';
    const followUp = plan.followUp && e.act === 'walk';
    if (den) plan.followUp = false;
    const phase = e.hp <= e.max * 0.3 ? 2 : e.hp <= e.max * 0.65 ? 1 : 0;
    if (phase > plan.phase) {
      plan.phase = phase;
      plan.next = Math.min(plan.next, now + random(0.52, 0.95));
    }
    if (now >= plan.impact) {
      cue(e, 'ruin-hit');
      plan.impact = undefined;
    }
    if (e.stun > 0) continue;
    const chain = plan.chain;
    if (chain && now >= chain.at) {
      const q = chain.target;
      if (!slots.some((s) => !s.sim.dead && s.avatar === q) || !within(q, e) || !canReach(e, q)) plan.chain = null;
      else {
        chain.add(ahead(q, random(0.04, 0.33)), { kind: 'circle', r: 84 + phase * 10, delay: chain.delay * 0.88 });
        chain.at = now + random(0.31, 0.49);
        if (!--chain.remaining) plan.chain = null;
      }
    }
    if (now < plan.next || plan.chain || plan.impact || (den && !followUp)) continue;
    const targets = slots.filter((s) => !s.sim.dead && within(s.avatar, e) && canReach(e, s.avatar)).map((s) => s.avatar);
    if (!targets.length) {
      plan.next = now + 0.45;
      continue;
    }
    cast(e, plan, targets, shape);
    if (den) e.ai.next = 4.4; // Let the last moving wall clear before another ice sequence.
    plan.next = now + random(5.6, 7.9) - phase * 1.13;
  }
  for (const [e, plan] of plans)
    if (plan.seen !== now) {
      plans.delete(e);
      clearShapes((s) => s.reckoning && s.owner === e.eid);
    }
}
