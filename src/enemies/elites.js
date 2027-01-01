// Elite enemies: one brain for everything in enemies/roster.js. They warn with a shape on the ground (combat/shapes.js),
// then strike hard. Also: their rewards, and how the guards of a city fight soldiers.
import { tickReckonings, resetReckonings } from '../encounters/reckoning.js';
import { safeStride } from '../encounters/muster.js';
import { auraPulses, clearPulses, tickPulses } from './auras.js';
import { canReach, groundPoint, sees, spaceDistance } from '../combat/altitude.js';
import { enemyShot } from '../combat/hazards.js';
import { shape, clearShapes, shapes, tickShapes } from '../combat/shapes.js';
import { pocketAt } from '../core/constants.js';
import { announce, burst, gameSfx } from '../core/events.js';
import { eidOf } from '../core/ids.js';
import { clamp } from '../core/math.js';
import { alivePlayers, forEachParticipant, partyScale } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, enemyShots, player, state } from '../core/state.js';
import { ahead, watchPlayers } from '../encounters/predict.js';
import { soldierFell, soldiers } from '../encounters/war.js';
import { approach, steerMob } from './mobs.js';
import { awake, trackOpponent } from './rest.js';
import { ROSTER } from './roster.js';
import { grantCurrency } from '../items/loot.js';
import { eliteDrops } from '../items/trophies.js';
import { hurtPlayer } from '../player/damage.js';
import { unreachable } from '../player/flight.js';
import { killXp } from '../player/progress.js';
import { refugeAt } from '../world/refuges.js';
import { inCity } from '../world/city.js';
import { setSupport } from '../world/elevation.js';
import { tryMove } from '../world/collision.js';
import { layerOf } from '../world/layers.js';
import { enemies } from '../world/map.js';
import { classOf } from '../player/origins.js';

export const LEVEL_CAP = 75;
// Health for a foe that should last `seconds` against one player of this level (and longer for a party).
export const healthFor = (level, seconds) => Math.round(seconds * 2.4 * (28 + 4 * clamp(level, 1, LEVEL_CAP)));
const COLORS = {
  silk: '#ea94ff',
  chorus: '#88f3f9',
  cradle: '#ff788a',
  oracle: '#ffe38b',
  ...{
    sun: '#ffb53c',
    sunlord: '#ffd27a',
    moon: '#a695ff',
    moonlord: '#c9b8ff',
    bull: '#f2c14e',
    bog: '#8fd06a',
    twin: '#ff6f8a',
  },
  ...{ maw: '#ffd76a', stag: '#bfe9ff', spore: '#7dffb8', glass: '#ffca80', ember: '#ff7a3c', grave: '#8fffe0', bone: '#9ffbe4' },
  ...{ bonehound: '#8fffe0', light: '#fff0b0', lion: '#ff9a3c', bear: '#a8dcff', saint: '#dffff4', corsair: '#ff8f5e' },
};
// What the blows of each style are made of (the look of their warnings).
const SCHOOLS = {
  silk: 'void',
  chorus: 'abyss',
  cradle: 'magma',
  oracle: 'dawn',
  ...{ ember: 'kiln', lion: 'kiln', twin: 'magma', sun: 'dawn', sunlord: 'dawn', bull: 'dawn', corsair: 'kiln', glass: 'rose', maw: 'lantern' },
  ...{ bog: 'thorn', spore: 'thorn', stag: 'winter', bear: 'winter', grave: 'abyss', bone: 'abyss' },
};
export const colorOf = (e) => COLORS[ROSTER[e.type].style] || '#ffd27a';

export function makeElite(type, x, y, extra = {}, roll = simRng) {
  const d = ROSTER[type],
    hp = healthFor(d.level, d.seconds);
  return {
    ...{ kind: 'elite', type, x, y, homeX: x, homeY: y, hp, max: hp, r: d.r, speed: d.speed },
    ...{ hit: 0, slow: 0, face: 0, act: '', cool: 1, seed: roll() * 6.28, turn: 0, ready: false },
    ai: { state: 'idle' },
    survivesWipe: !extra.quest,
    ...extra,
  };
}
// Only the host knows: who it fights, who stands in its way and what it is about to do.
const minds = new WeakMap();
const mindOf = (e) => {
  let m = minds.get(e);
  if (!m) minds.set(e, (m = { think: simRng() * 0.4, slot: null, foe: null, near: [], left: 0, go: null, step: 0 }));
  return m;
};
// Those who are winding up for a blow. The stunned miss their turn (core/update.js), so whoever is stunned now loses the blow
// here: what it had already drawn on the ground vanishes before it strikes.
const winding = new Set();
function dropBlows() {
  for (const e of winding) {
    const m = mindOf(e);
    if (e.hp > 0 && m.left > 0 && !(e.stun > 0)) continue;
    winding.delete(e);
    if (!(e.hp > 0 && m.left > 0)) continue;
    clearShapes((s) => s.owner === eidOf(e) && s.age < s.delay);
    m.left = 0;
    m.go = null;
    e.act = '';
    e.rooted = 0;
  }
}

// ---- Moves ------------------------------------------------------------------------------------------------------
// reach: from how close. wait: seconds of warning during which it stands still. go(e, at): puts the shapes down; a
// returned function runs when the blow falls.
const blow = (e, o) =>
  shape({
    ...groundPoint(o.x ?? e.x, o.y ?? e.y, e),
    share: ROSTER[e.type].share,
    color: colorOf(e),
    owner: eidOf(e),
    school: SCHOOLS[ROSTER[e.type].style] || 'void',
    label: ROSTER[e.type].name + ' · ' + (e.act || o.kind),
    ...o,
  });
const bolt = (e, a, v, o = {}) =>
  enemyShots.length < 220 &&
  enemyShots.push(
    enemyShot(
      {
        ...{ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 2.4, r: 8, damage: 10 },
        ...{ label: ROSTER[e.type].name, share: ROSTER[e.type].share * 0.6, glow: colorOf(e), ...o },
      },
      e,
      mindOf(e).slot?.avatar,
    ),
  );
// Runs forward along its own warning line.
function rush(e, a, len, seconds) {
  mindOf(e).dash = { a, left: seconds, speed: len / seconds };
}
export const MOVES = {
  // The Night Kite first shows how to step between feathers, then jump a wave and dash across a dive.
  quills: {
    reach: 560,
    wait: 1.13,
    go(e, t) {
      const spread = e.hp < e.max * 0.5 ? 2 : 1;
      for (let i = -spread; i <= spread; i++)
        blow(e, { kind: 'line', a: t.a + i * 0.56, half: 14, len: 600, delay: 1.13, warns: true });
      return () => gameSfx('iceslash');
    },
  },
  wingbeat: {
    reach: 520,
    wait: 1.05,
    go(e, t) {
      blow(e, {
        kind: 'wave',
        delay: 1.05,
        speed: 235,
        width: 31,
        until: 565,
        gaps: [t.a + 1.7, t.a - 1.7],
        gap: 0.44,
        lowPulse: true,
      });
      return () => gameSfx('wave');
    },
  },
  swoop: {
    reach: 530,
    wait: 1.2,
    go(e, t) {
      const len = Math.min(545, t.d + 96);
      blow(e, { kind: 'line', delay: 1.2, len, half: 53, a: t.a, warns: true });
      return () => {
        gameSfx('dash');
        rush(e, t.a, len, 0.34);
      };
    },
  },
  // The widow stitches a lattice around where it expects you to be, then snaps its centre shut.
  tangle: {
    reach: 490,
    wait: 0.83,
    go(e, t) {
      for (const side of [-1, 1]) {
        const a = t.a + side * 0.72;
        for (const offset of [-86, 86]) {
          blow(e, {
            kind: 'line',
            x: t.lx - Math.cos(a) * 197 - Math.sin(a) * offset,
            y: t.ly - Math.sin(a) * 197 + Math.cos(a) * offset,
            len: 394,
            a,
            half: 16,
            delay: side < 0 ? 0.83 : 1.12,
            warns: true,
          });
        }
      }
      blow(e, { kind: 'circle', x: t.lx, y: t.ly, r: 80, delay: 1.67, warns: true });
      return () => gameSfx('void');
    },
  },
  // Three voices in canon. The third note lands in the space between the first two.
  refrain: {
    reach: 500,
    wait: 0.75,
    go(e, t) {
      for (const [i, offset] of [-0.59, 0.59, 0].entries())
        blow(e, { kind: 'cone', a: t.a + offset, w: 0.34, r: 570, delay: 0.75 + i * 0.32, warns: true });
      return () => gameSfx('frost');
    },
  },
  // A rolling fault travels under the target. Each eruption sends a second shock sideways.
  fault: {
    reach: 480,
    wait: 0.79,
    go(e, t) {
      for (let i = 0; i < 5; i++) {
        const x = e.x + Math.cos(t.a) * (72 + 104 * i),
          y = e.y + Math.sin(t.a) * (72 + 104 * i);
        blow(e, { kind: 'circle', x, y, r: 79, delay: 0.79 + i * 0.19, shake: 6, warns: true });
        if (i % 2)
          for (const side of [-1, 1])
            blow(e, {
              kind: 'line',
              x,
              y,
              a: t.a + (side * Math.PI) / 2,
              len: 175,
              half: 24,
              delay: 1.35 + i * 0.19,
              lowPulse: true,
            });
      }
      return () => gameSfx('slam');
    },
  },
  // The orbital lenses cross at the point under the pupil and split into a second, rotated formation.
  eclipse: {
    reach: 485,
    wait: 0.87,
    go(e, t) {
      blow(e, {
        kind: 'blades',
        x: t.x,
        y: t.y,
        a: t.a,
        count: 5,
        radius: 28,
        reach: 224,
        spin: 1.35,
        lasts: 2.25,
        delay: 0.87,
        warns: true,
      });
      blow(e, { kind: 'donut', x: t.x, y: t.y, r0: 124, r: 245, delay: 2.55, warns: true });
      return () => gameSfx('storm');
    },
  },
  bite: { reach: 60, wait: 0.35, go: (e, t) => blow(e, { kind: 'cone', a: t.a, w: 0.7, r: 78, delay: 0.35 }) },
  cleave: { reach: 135, wait: 0.62, go: (e, t) => blow(e, { kind: 'cone', a: t.a, w: 0.95, r: 120 + e.r * 1.6, delay: 0.62 }) },
  stomp: {
    reach: 190,
    wait: 0.95,
    go(e) {
      blow(e, { kind: 'circle', r: 130, delay: 0.95, shake: 14 });
      blow(e, { kind: 'donut', r0: 130, r: 235, delay: 1.7, shake: 10 });
      return () => gameSfx('slam');
    },
  },
  charge: {
    reach: 480,
    wait: 0.8,
    go(e, t) {
      const len = Math.min(560, t.d + 150);
      blow(e, { kind: 'line', a: t.a, len, half: e.r + 14, delay: 0.8 });
      return () => rush(e, t.a, len, 0.3);
    },
  },
  shieldrush: {
    reach: 420,
    least: 130,
    wait: 0.55,
    go(e, t) {
      blow(e, { kind: 'line', a: t.a, len: t.d + 60, half: e.r + 18, delay: 0.55 });
      return () => {
        rush(e, t.a, t.d + 30, 0.22);
        gameSfx('slam');
      };
    },
  },
  blink: {
    reach: 520,
    least: 110,
    wait: 0.5,
    go(e, t) {
      // Steps through the veil: behind its prey, with a sweep on arrival.
      const a = t.a + (simRng() - 0.5) * 0.8,
        x = t.x + Math.cos(a) * 70,
        y = t.y + Math.sin(a) * 70;
      blow(e, { kind: 'circle', x, y, r: 118, delay: 0.85 });
      return () => {
        const oldX = e.x,
          oldY = e.y;
        if (tryMove(e, x, y)) return;
        burst(oldX, oldY, colorOf(e), 14);
        burst(x, y, colorOf(e), 14);
        gameSfx('void');
      };
    },
  },
  lance: {
    reach: 620,
    wait: 0.9,
    go(e, t) {
      for (const off of [-0.26, 0, 0.26]) blow(e, { kind: 'line', a: t.a + off, len: 640, half: 21, delay: 0.9 });
      return () => gameSfx('ember');
    },
  },
  sunfall: {
    reach: 560,
    wait: 0.7,
    go(e, t) {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.257 + e.seed,
          far = i ? 108 : 0;
        blow(e, { kind: 'circle', x: t.lx + Math.cos(a) * far, y: t.ly + Math.sin(a) * far, r: 62, delay: 0.9 + i * 0.13 });
      }
      return () => gameSfx('meteor');
    },
  },
  marks: {
    reach: 560,
    wait: 0.5,
    go(e) {
      for (const s of alivePlayers())
        if (spaceDistance(e, s.avatar) < 800 && canReach(e, s.avatar))
          for (let i = 0; i < 3; i++)
            blow(e, {
              ...{ kind: 'circle', r: 74, delay: 0.95 + i * 0.4 },
              x: s.avatar.x + Math.cos(e.seed + i * 2.1 + state.time) * i * 62,
              y: s.avatar.y + Math.sin(e.seed + i * 2.1 + state.time) * i * 62,
            });
    },
  },
  pools: {
    reach: 480,
    wait: 0.6,
    go(e, t) {
      for (let i = 0; i < 4; i++) {
        const a = e.seed + i * 1.57 + state.time;
        blow(e, {
          ...{ kind: 'pool', r: 66, delay: 1, lasts: 5, share: ROSTER[e.type].share * 0.4 },
          ...{ x: t.lx + Math.cos(a) * (i ? 125 : 0), y: t.ly + Math.sin(a) * (i ? 125 : 0) },
        });
      }
    },
  },
  gravewell: {
    reach: 460,
    wait: 0.6,
    go(e, t) {
      blow(e, { kind: 'donut', x: t.x, y: t.y, r0: 74, r: 250, delay: 1.05 });
      blow(e, { kind: 'circle', x: t.x, y: t.y, r: 80, delay: 1.85 });
      return () => gameSfx('void');
    },
  },
  wave: {
    reach: 520,
    wait: 0.8,
    go(e, t) {
      for (const k of [0, 1]) {
        const gaps = [0, 2.1, 4.2].map((g) => t.a + g + k * 1.05 + 0.35);
        blow(e, { kind: 'wave', speed: 270, width: 40, until: 560, gaps, gap: 0.42, delay: 0.8 + k * 0.75 });
      }
      return () => gameSfx('impact');
    },
  },
  beam: {
    reach: 520,
    wait: 0.9,
    go(e, t) {
      const spin = simRng() < 0.5 ? 1 : -1,
        time = { delay: 0.9, lasts: 2.6 };
      for (const k of [0, 1])
        blow(e, { kind: 'beam', a: t.a - spin * 0.9 + k * 3.14, spin: spin * 0.95, len: 560, half: 20, ...time });
      e.rooted = time.delay + time.lasts; // it stands still until both have burnt out
    },
  },
  volley: {
    reach: 540,
    wait: 0.5,
    go: (e, t) => () => {
      for (let i = -2; i <= 2; i++) bolt(e, t.a + i * 0.17, 330);
      gameSfx('frost');
    },
  },
  crescents: {
    reach: 560,
    wait: 0.45,
    go: (e, t) => () => {
      for (let k = 0; k < 3; k++) for (let i = -1; i <= 1; i++) bolt(e, t.a + i * 0.3 + (k - 1) * 0.1, 260 + k * 75, { r: 10 });
      gameSfx('iceslash');
    },
  },
  nova: {
    reach: 420,
    wait: 0.75,
    go: (e) => () => {
      for (let i = 0; i < 18; i++) bolt(e, (i / 18) * 6.283 + e.turn * 0.17, 235);
      gameSfx('storm');
    },
  },
};

// ---- Choosing whom to fight ----------------------------------------------------------------------------------------
const reachable = (s, e) => {
  const p = s.avatar;
  return (
    layerOf(p.y) === layerOf(e.y) &&
    pocketAt(p.x, p.y) === pocketAt(e.x, e.y) &&
    !asPlayer(s, unreachable) &&
    !(e.horror && refugeAt(p.x, p.y)) &&
    !(inCity(p.x, p.y) && !e.quest)
  );
};
function findFoe(e, m) {
  const d = ROSTER[e.type],
    far = (o) => spaceDistance(e, o),
    sight = m.slot ? d.leash : d.sight * (e.hit > 0 ? 3 : 1);
  m.slot = m.foe = null;
  // Whoever might get in its way before the next look round.
  m.near.length = 0;
  for (const o of awake())
    if (o.kind === 'elite' && o !== e && o.hp > 0 && Math.abs(o.x - e.x) < 240 && Math.abs(o.y - e.y) < 240) m.near.push(o);
  let best = sight;
  if (!e.friend)
    for (const s of alivePlayers()) {
      const hidden = s.avatar.stealthUntil > state.time ? 2.4 : 1,
        q = far(s.avatar) * hidden * (classOf(s.avatar).duty === 'front' ? 0.85 : 1);
      if (q < best && reachable(s, e)) {
        best = q;
        m.slot = s;
      }
    }
  if (m.slot || !e.side) return;
  best = 300;
  for (const o of soldiers())
    if (o.side !== e.side && o.hp > 0 && far(o) < best) {
      best = far(o);
      m.foe = o;
    }
}
// By road, bridge and pass in the open world, straight in a room.
const wayOf = (e, to) => (layerOf(e.y) === 'ground' && !pocketAt(e.x, e.y) ? approach(e, to) : to);
// Wakes its companions when somebody attacks.
// A blow, or a companion's call, puts it in combat before it gets here: only `ready` tells that it has been measured.
function engage(e, m) {
  if (e.ready && e.ai.state === 'combat') return;
  e.ai.state = 'combat';
  if (!e.ready) {
    // Its strength follows whoever comes for it.
    const d = ROSTER[e.type],
      hp = Math.round(healthFor(Math.max(d.level, m.slot.avatar.level), d.seconds) * partyScale(e)),
      share = e.hp / e.max;
    e.max = hp;
    e.hp = Math.max(1, Math.round(hp * share));
    e.ready = true;
  }
  if (e.pack)
    for (const o of enemies)
      if (o !== e && o.pack === e.pack && o.hp > 0 && o.ai.state !== 'combat' && Math.hypot(o.x - e.x, o.y - e.y) < 480) {
        mindOf(o).slot = m.slot;
        mindOf(o).think = 0.5;
        o.ai.state = 'combat';
      }
}
const TURNS = [0, 0.65, -0.65, 1.3, -1.3, 1.56, -1.56]; // how far a city guard turns aside for something in its way
function walk(e, x, y, speed, dt) {
  const d = Math.hypot(x - e.x, y - e.y);
  if (d < 5) return d;
  const step = Math.min(d, speed * (e.slow > 0 ? 0.6 : 1) * dt);
  e.face = Math.atan2(y - e.y, x - e.x);
  if (e.side) {
    for (const turn of TURNS) {
      const a = e.face + turn,
        u = e.x + step * Math.cos(a),
        v = e.y + step * Math.sin(a);
      if (safeStride(e, u, v) && !tryMove(e, u, v)) return d;
    }
    return d;
  }
  steerMob(e, ((x - e.x) / d) * step, ((y - e.y) / d) * step);
  return d;
}
// How long the quick blow of a short weapon takes, from the start of the swing to its contact.
export const JAB = 0.23;
function strikeSoldier(e, foe) {
  e.cool = 1.5;
  e.act = 'cleave';
  mindOf(e).left = 0.3;
  e.strikeAt = state.time + 0.3;
  foe.hp -= 110;
  foe.hit = 0.16;
  if (foe.hp > 0) return;
  foe.hp = 0;
  soldierFell(foe);
}
// Elites don't stand inside each other.
function keepApart(e, dt) {
  for (const o of mindOf(e).near) {
    if (o.hp <= 0) continue;
    const dx = e.x - o.x,
      dy = e.y - o.y,
      near = (e.r + o.r) * 1.15;
    if (Math.abs(dx) > near || Math.abs(dy) > near) continue;
    const d = spaceDistance(e, o);
    if (d >= near || !canReach(e, o, 'melee')) continue;
    const a = d > 1 ? Math.atan2(dy, dx) : e.seed,
      push = Math.min(near - d, 150 * dt);
    tryMove(e, e.x + Math.cos(a) * push, e.y + Math.sin(a) * push);
  }
}
export function updateElite(e, dt) {
  const d = ROSTER[e.type],
    m = mindOf(e);
  e.cool = Math.max(0, e.cool - dt);
  if (e.rooted > 0) e.rooted = Math.max(0, e.rooted - dt);
  if ((m.think -= dt) <= 0) {
    m.think = 0.3;
    findFoe(e, m);
    trackOpponent(e, m.slot);
  }
  // In the middle of a move.
  if (m.dash) {
    const q = m.dash;
    q.left -= dt;
    const dx = Math.cos(q.a) * q.speed * dt,
      dy = Math.sin(q.a) * q.speed * dt;
    if (tryMove(e, e.x + dx, e.y + dy) || q.left <= 0) m.dash = null;
    return;
  }
  if (m.left > 0) {
    m.left -= dt;
    if (m.left > 0) return;
    winding.delete(e);
    e.act = '';
    m.go?.();
    m.go = null;
    return;
  }
  if (e.rooted > 0) return;
  const foe = m.slot && !m.slot.sim.dead ? m.slot.avatar : m.foe && m.foe.hp > 0 ? m.foe : null,
    away = Math.hypot(e.x - e.homeX, e.y - e.homeY);
  if (!foe || away > d.leash || (e.ai.state === 'return' && away > 60)) {
    if (e.ai.state !== 'idle' && away > 40) {
      e.ai.state = 'return';
      const goal = wayOf(e, { x: e.homeX, y: e.homeY });
      walk(e, goal.x, goal.y, d.speed * 1.5, dt);
      e.hp = Math.min(e.max, e.hp + e.max * 0.12 * dt);
      return;
    }
    if (e.ai.state !== 'idle' && !foe) {
      e.ai.state = 'idle';
      e.ready = false;
    }
    if (e.route) {
      const [x, y] = e.route[(e.step ??= 0) % e.route.length];
      if (walk(e, x, y, 62, dt) < 24) e.step++;
      e.homeX = e.x;
      e.homeY = e.y;
    } else if (away > 8) walk(e, e.homeX, e.homeY, d.speed * 0.5, dt);
    e.hp = Math.min(e.max, e.hp + e.max * 0.05 * dt);
    return;
  }
  keepApart(e, dt);
  const at = { x: foe.x, y: foe.y, d: spaceDistance(e, foe), a: Math.atan2(foe.y - e.y, foe.x - e.x) };
  if (foe === m.foe) {
    if (at.d > e.r + 40 || !sees(e, foe, 'melee')) walk(e, foe.x, foe.y, d.speed, dt);
    else if (e.cool <= 0) strikeSoldier(e, foe);
    return;
  }
  engage(e, m);
  // Short weapon checks have their own cadence between specials. Lock the victim,
  // then recheck reach and evasion at contact so a retreat or jump can dodge.
  if (at.d <= e.r + foe.r + 26 && canReach(e, foe, 'melee') && !(m.nextJab > state.time)) {
    const slot = m.slot;
    e.face = at.a;
    e.act = 'jab';
    m.left = JAB;
    e.strikeAt = e.jabUntil = state.time + JAB;
    m.nextJab = state.time + 1.18;
    m.go = () => {
      if (!slot || slot.sim.dead || e.friend || !reachable(slot, e)) return;
      if (spaceDistance(e, foe) > e.r + foe.r + 31 || !canReach(e, foe, 'melee')) return;
      asPlayer(slot, () => {
        if (player.inv > 0) return;
        hurtPlayer(Math.max(3, Math.round(d.share * 0.38 * player.max)), 0.4, 5, d.name + ' · strike', false);
        burst(player.x, player.y - 12, colorOf(e), 4);
      });
    };
    winding.add(e);
    return;
  }
  if (e.cool <= 0 && sees(e, foe)) {
    for (let k = 0; k < d.moves.length; k++) {
      const name = d.moves[(e.turn + k) % d.moves.length],
        move = MOVES[name];
      if (at.d > move.reach || at.d < (move.least || 0)) continue;
      e.turn += k + 1;
      e.act = name;
      e.face = at.a;
      // Aims a little ahead of whoever runs, wherever they look.
      const lead = ahead(foe, 0.32);
      at.lx = lead.x;
      at.ly = lead.y;
      const result = move.go(e, at);
      m.go = typeof result === 'function' ? result : null;
      m.left = move.wait;
      e.strikeAt = state.time + move.wait;
      winding.add(e);
      e.cool = move.wait + d.every * (e.hp < e.max * 0.35 ? 0.7 : 1);
      return;
    }
  }
  const goal = wayOf(e, foe);
  if (goal !== foe || at.d > e.r + 34) walk(e, goal.x, goal.y, d.speed, dt);
  else e.face = at.a;
}
function killElite(e) {
  const d = ROSTER[e.type];
  clearShapes((s) => s.owner === eidOf(e));
  burst(e.x, e.y, colorOf(e), 30);
  gameSfx('kill');
  forEachParticipant(e, () => {
    killXp(e, d.xp);
    grantCurrency('coin', d.coin);
    eliteDrops(e, d);
  });
  if (d.xp >= 30) announce(d.name.toUpperCase() + ' HAS FALLEN');
  if (e.horror) {
    minds.delete(e);
    winding.delete(e);
    Object.assign(e, { turn: 0, cool: 1, ready: false, act: '', rooted: 0 });
  }
  e.onDeath?.();
}

export const eliteFight = {
  id: 'elites',
  busy: () => false,
  reset() {
    clearShapes();
    resetReckonings();
    clearPulses(enemies);
    winding.clear();
    for (const e of enemies)
      if (e.kind === 'elite' && e.hp > 0) {
        e.x = e.homeX;
        e.y = e.homeY;
        setSupport(e);
        e.hp = e.max;
        e.ai.state = 'idle';
        e.ready = false;
        e.act = '';
        minds.delete(e);
      }
  },
  update(dt) {
    watchPlayers(dt);
    dropBlows();
    tickReckonings(awake(), shape, clearShapes);
    tickShapes(dt);
  },
  owns: (e) => e.kind === 'elite',
  updateMob: updateElite,
  kill: killElite,
  returns: (e) => (e.horror ? 55 : 0),
  hazards: () => [
    ['Z', shapes],
    ['aura', auraPulses],
  ],
  guestTick(dt) {
    tickShapes(dt);
    tickPulses();
  },
};
