// NULL: summoning circle, black holes, rings, evolution.
import { canReach } from '../combat/altitude.js';
import { advanceMark, groundWave, alreadyHit, hitOnce, spawnHazard } from '../combat/hazards.js';
import { clearControls } from '../core/actions.js';
import { BOSS_DAMAGE, BOSS_SHOT_SPEED, SOUTHLANDS, far, sporeBorder, whiteBorder, world } from '../core/constants.js';
import { announce, bossSay, burst, gameSfx, quake } from '../core/events.js';
import { clamp, count } from '../core/math.js';
import { alivePlayers, around, asNearest, forEachHittable } from '../core/party.js';
import { forEachParticipant, nearestAlive, partyScale } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, curSlot, pickups, player, skills, state } from '../core/state.js';
import { dungeon } from './dungeon.js';
import { ahead, watchPlayers } from './predict.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { bossRelic } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { hurtPlayer, protect } from '../player/damage.js';
import { killXp, statTotals } from '../player/progress.js';
import { moveEntity } from '../world/collision.js';
import { enemies } from '../world/map.js';

// Its two hazards, in seconds since they appeared. null.draw.js paints them from the same numbers.
// A hole: opens, shuts, is gone; it pulls within `pull` radii, hurts in its core and bursts just past its rim.
export const HOLE = { opens: 0.75, shuts: 3.4, gone: 3.6, pull: 2.25, core: 0.48, burst: 1.05 };
// A ring: waits, runs outwards, is gone; two openings of `gap` radians to either side, `half` as wide as it is painted.
export const RING = { waits: 0.6, gone: 2.35, gap: 0.49, half: 23 };
function tickVoidHoles(dt, phase) {
  const v = voidEncounter;
  for (let i = v.holes.length - 1; i >= 0; i--) {
    const h = v.holes[i];
    advanceMark(h, dt);
    const collapsing = h.age >= HOLE.shuts && !h.collapse;
    if (collapsing) {
      h.collapse = true;
      gameSfx('nullCollapse');
    }
    forEachHittable(() => {
      const dx = h.x - player.x,
        dy = h.y - player.y,
        d = Math.hypot(dx, dy) || 0.01,
        reach = h.r * HOLE.pull;
      if (d >= reach + player.r || !canReach(h, player, 'area')) return;
      if (h.age >= HOLE.opens && h.age < HOLE.shuts) {
        if (d < reach) {
          const pull = (65 + phase * 24) * (1 - d / reach);
          moveEntity(player, (dx / d) * pull * dt, (dy / d) * pull * dt);
        }
        if (d < h.r * HOLE.core + player.r) voidDamage(20 + phase * 5, 'NULL · EVENT HORIZON');
      }
      if (collapsing && d < h.r * HOLE.burst + player.r) voidDamage(35 + phase * 7, 'NULL · SINGULARITY COLLAPSE');
    });
    if (collapsing) quake(12);
    if (h.age > HOLE.gone) v.holes.splice(i, 1);
  }
}
function tickVoidRings(dt, phase) {
  const v = voidEncounter;
  for (let i = v.rings.length - 1; i >= 0; i--) {
    const q = v.rings[i],
      before = q.age;
    advanceMark(q, dt);
    if (before <= RING.waits && q.age > RING.waits) gameSfx('nullSurge');
    const r = voidRingRadius(q),
      gap = voidRingGap(q);
    forEachHittable(() => {
      const d = Math.hypot(player.x - q.x, player.y - q.y),
        a = Math.atan2(player.y - q.y, player.x - q.x);
      if (
        q.age > RING.waits &&
        !alreadyHit(q) &&
        Math.abs(d - r) < RING.half + player.r &&
        Math.cos(a - gap) < Math.cos(RING.gap) &&
        Math.cos(a - gap - Math.PI) < Math.cos(RING.gap) &&
        groundWave(q, player)
      ) {
        hitOnce(q);
        voidDamage(28 + phase * 6, 'NULL · REALITY FRACTURE');
      }
    });
    if (q.age > RING.gone) v.rings.splice(i, 1);
  }
}
export const voidEncounter = {
  state: 'dormant',
  x: far(11400),
  y: far(3540),
  entity: null,
  orbit: 0, // how far round the altar whoever has come furthest is, and where they stand (for the panel and the floor)
  lastAngle: null,
  age: 0,
  phase: 1,
  holes: [],
  rings: [],
  nextHole: 0,
  nextPulse: 0,
  flash: 0,
  victories: 0,
  returnIn: 0,
  profile: null,
};
// Each player walks their own circle: { turn (radians so far), angle (null: off the path), off (seconds) }, by slot id.
const walks = new Map();
function resetVoidOrbit() {
  walks.clear();
  voidEncounter.orbit = 0;
  voidEncounter.lastAngle = null;
}
const FULL_CIRCLE = Math.PI * 2;
export const CIRCLED = FULL_CIRCLE - 0.045; // this much of a walk round the altar calls NULL
function tickWalks(dt) {
  const v = voidEncounter,
    busy = encounterActive();
  let leader = null,
    best = null;
  for (const s of alivePlayers()) {
    const dx = s.avatar.x - v.x,
      dy = s.avatar.y - v.y,
      d = Math.hypot(dx, dy);
    let w = walks.get(s.id);
    if (busy && d < 240) asPlayer(s, fightBusyToast);
    if (busy || d < 105 || d > 235) {
      if (!w) continue;
      w.angle = null;
      w.off += dt;
      if (busy || w.off > 0.65) {
        walks.delete(s.id);
        continue;
      }
    } else {
      if (!w) walks.set(s.id, (w = { turn: 0, angle: null, off: 0 }));
      const a = Math.atan2(dy, dx),
        step = w.angle === null ? 0 : Math.atan2(Math.sin(a - w.angle), Math.cos(a - w.angle));
      w.turn = Math.abs(step) < 0.35 ? clamp(w.turn + step, -FULL_CIRCLE, FULL_CIRCLE) : 0;
      w.angle = a;
      w.off = 0;
    }
    if (best && Math.abs(w.turn) <= Math.abs(best.turn)) continue;
    best = w;
    leader = s;
  }
  v.orbit = best?.turn || 0;
  v.lastAngle = best?.angle ?? null;
  if (Math.abs(v.orbit) >= CIRCLED) asPlayer(leader, beginVoidSummon);
}
const paleLand = (p, margin = 0) => p.x >= whiteBorder - margin && p.x <= sporeBorder + margin && p.y < SOUTHLANDS + margin;
// Snapshot real character progression, not missing HP, to avoid rewarding deliberate self-damage.
function voidProfile() {
  const mastery = skills.reduce((n, k) => n + k.talents.reduce((a, b) => a + b, 0), 0),
    wins = voidEncounter.victories;
  const base = Math.max(10000, player.shotDamage * 200 + player.max * 20 + player.level * 150 + mastery * 100);
  return {
    hp: Math.round(base * (1 + wins * 0.12) * partyScale(voidEncounter)),
    rage: 1 + Math.min(0.35, wins * 0.035),
  };
}
// NULL's recorded lines (assets/voice/null-*.mp3): the many voices inside it.
let spokeAt = -99; // state.time at its last line
let turn = 0; // which of a moment's lines comes next
// One line, or several [clip, text] pairs that take turns.
function say(clip, text) {
  if (Array.isArray(clip)) [clip, text] = clip[turn++ % clip.length];
  spokeAt = state.time;
  bossSay('NULL', text, 'null-' + clip);
}
function voidDamage(dmg, label) {
  if (state.dead || player.inv > 0) return;
  // Measured against whoever is hit: the one who called it may be far stronger than their friends.
  const bulk = Math.max(1, player.max / 100) * (1 + Math.min(0.4, (statTotals().defense || 0) * 0.008));
  hurtPlayer(Math.round(dmg * bulk * (voidEncounter.profile?.rage || 1)) * BOSS_DAMAGE, 0.65, 11, label, true, 'atLeast');
}
function beginVoidSummon() {
  const v = voidEncounter;
  v.profile = voidProfile();
  v.state = 'summoning';
  v.age = 0;
  v.flash = 0.75;
  forEachParticipant(v, () => {
    clearControls();
    player.dash = 0;
    protect(4);
  });
  quake(24);
  gameSfx('summon');
  announce('THE CIRCLE IS COMPLETE · SOMETHING IS COMING');
  say([
    ['greet', 'You are not alone in here. You never were.'],
    ['before', 'We were here before the light. We will be here after.'],
    ['many', 'We are the space between the stars. We are every door you were afraid to open.'],
  ]);
}
function addVoidHole(x, y, r) {
  const v = voidEncounter;
  if (v.holes.length >= 14) return;
  v.holes.push(
    spawnHazard({
      x: clamp(x, whiteBorder + 90, sporeBorder - 90),
      y: clamp(y, 90, world.h - 90),
      r,
      age: 0,
      seed: simRng() * 6.283,
      collapse: false,
    }),
  );
}
function updateVoidEncounter(dt) {
  const v = voidEncounter;
  v.flash = Math.max(0, v.flash - dt * 0.65);
  if (v.state === 'recovering') {
    v.returnIn = Math.max(0, v.returnIn - dt);
    if (v.returnIn === 0) {
      v.state = 'dormant';
      resetVoidOrbit();
      if (!encounterActive() && paleLand(player) && Math.hypot(player.x - v.x, player.y - v.y) < 850) beginVoidSummon();
      else announce('NULL HAS EVOLVED · CIRCLE THE ALTAR TO SUMMON AGAIN');
    }
    return;
  }
  if (v.state === 'dormant') return tickWalks(dt);
  if (v.state === 'summoning') {
    v.age += dt;
    if (v.age >= 3.2) {
      v.entity = {
        kind: 'voidEntity',
        x: v.x,
        y: v.y,
        hp: v.profile.hp,
        max: v.profile.hp,
        r: 81,
        hit: 0,
        slow: 0,
        anim: 0,
        spin: 0,
        ai: { state: 'combat', returnX: v.x, returnY: v.y },
      };
      enemies.push(v.entity);
      v.state = 'fighting';
      v.phase = 1;
      v.nextHole = 0.6;
      v.nextPulse = 2;
      v.flash = 1;
      quake(30);
      gameSfx('roar');
      announce('NULL · EVOLUTION ' + (v.victories + 1));
    }
    return;
  }
  if (v.state !== 'fighting') return;
  const e = v.entity;
  if (!e || e.hp <= 0) return;
  if (!alivePlayers().some((s) => paleLand(s.avatar, 60))) {
    resetVoidFight();
    announce('NULL WITHDRAWS INTO THE ALTAR');
    say([
      ['plea', 'Do not leave us. Please. It is so cold where the light does not reach.'],
      ['patient', 'We can wait. The sun always sets. It always sets.'],
    ]);
    return;
  }
  watchPlayers(dt);
  const phase = e.hp / e.max <= 0.3 ? 3 : e.hp / e.max <= 0.65 ? 2 : 1;
  if (phase !== v.phase) {
    v.phase = phase;
    v.flash = 0.85;
    quake(22);
    v.nextHole = 0.175;
    gameSfx('roar');
    announce(phase === 2 ? 'NULL · EVENT HORIZON' : 'NULL · THE LAST SINGULARITY');
    if (phase === 2) say('triumph', 'The night is ours! Every window, every door, every dream! Ours!');
    else say('grief', 'We had names once. We had faces. Give them back! Give them back!');
  }
  if ((v.nextHole -= dt) <= 0) {
    v.nextHole = [0, 5.4, 4.3, 3.3][phase] / 2;
    const p = ahead(player, 0.65),
      a = Math.atan2(player.y - e.y, player.x - e.x) + Math.PI / 2;
    addVoidHole(p.x, p.y, phase === 3 ? 142 : 120);
    addVoidHole(p.x + Math.cos(a) * 240, p.y + Math.sin(a) * 240, phase === 3 ? 142 : 120);
    if (phase >= 2) {
      addVoidHole(p.x - Math.cos(a) * 200, p.y - Math.sin(a) * 200, 108);
      addVoidHole(p.x + Math.cos(a + 1.57) * 260, p.y + Math.sin(a + 1.57) * 260, 108);
    }
    gameSfx('warning');
    if (state.time - spokeAt > 40)
      say([
        ['chase', 'Run! Run, little flame! We are right behind you!'],
        ['fury', 'You bring fire into our house? Put it out! Put it out!'],
        ['mock', 'Run, if you like. Every shadow in this house... is one of us.'],
        ['hunger', 'More! Bring us more of them! We are so hungry!'],
        ['rage', 'The light! Put out the light! It burns us!'],
        ['offer', 'Blow out the candle. Let us show you what the dark is for.'],
        ['pain', 'The dawn! It burns! Close the door! Close it!'],
      ]);
  }
  if ((v.nextPulse -= dt) <= 0) {
    v.nextPulse = [0, 6.2, 5.1, 4.2][phase] / 2;
    const seed = Math.atan2(player.y - e.y, player.x - e.x);
    for (let n = 0; n < 2 && v.rings.length < 8; n++)
      v.rings.push(spawnHazard({ x: e.x, y: e.y, age: -n * 0.32, seed: seed + n * 0.95 }));
    gameSfx('nullCharge');
  }
  tickVoidHoles(dt, phase);
  tickVoidRings(dt, phase);
}
export function voidRingRadius(q) {
  return 65 + Math.max(0, q.age - RING.waits) * 470 * BOSS_SHOT_SPEED;
}
export function voidRingGap(q) {
  return q.seed + Math.max(0, q.age - RING.waits) * 0.88;
}
function updateVoidEntity(e, dt) {
  const v = voidEncounter;
  e.anim = (e.anim || 0) + dt * 4;
  e.spin = ((e.spin || 0) + dt * 4 * (1.15 + (v.phase - 1) * 0.14)) % (Math.PI * 2);
  const dx = player.x - e.x,
    dy = player.y - e.y,
    d = Math.hypot(dx, dy) || 1,
    s = (94 + v.phase * 17) * (e.slow > 0 ? 0.5 : 1);
  if (d > 110) {
    e.x = clamp(e.x + (dx / d) * s * dt, whiteBorder + 55, sporeBorder - 55);
    e.y = clamp(e.y + (dy / d) * s * dt, 55, world.h - 55);
  }
  if (d < e.r + player.r + 8) voidDamage(26 + v.phase * 6, 'NULL · THE EMPTY TOUCH');
}
function resetVoidFight() {
  const v = voidEncounter;
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].kind === 'voidEntity') enemies.splice(i, 1);
  v.state = 'dormant';
  v.entity = null;
  v.holes.length = 0;
  v.rings.length = 0;
  v.flash = 0;
  resetVoidOrbit();
}
function finishVoid(e) {
  const v = voidEncounter;
  v.state = 'recovering';
  v.entity = null;
  v.victories++;
  v.profile = voidProfile(); // the panel already names the next one's health
  v.returnIn = 12;
  v.holes.length = 0;
  v.rings.length = 0;
  v.flash = 1;
  quake(35);
  forEachParticipant(e, () => {
    bossRelic('void', e);
    killXp(e, 101);
    grantCurrency('coin', 35);
    grantCurrency('frostCrystal', 12);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.39996;
      pickups.push({
        pid: curSlot.id,
        x: e.x + Math.cos(a) * 65,
        y: e.y + Math.sin(a) * 65,
        type: i < 8 ? 'demonCore' : 'frostCrystal',
        life: 90,
        bob: i,
      });
    }
  });
  burst(e.x, e.y, '#b7a1ef', 40);
  gameSfx('victory');
  announce('NULL SHATTERED · EVOLUTION ' + (v.victories + 1) + ' · RETURNS IN 12s');
  say([
    ['despair', 'No. Not the sunrise. Not again. Not again!'],
    ['death', 'You cannot kill the dark. You can only... light another candle.'],
  ]);
}

export const voidFight = {
  id: 'void',
  busy: () => voidEncounter.state === 'summoning' || voidEncounter.state === 'fighting',
  joins: around(() => voidEncounter.entity || voidEncounter),
  reset() {
    if (!voidFight.busy()) return resetVoidOrbit();
    if (voidEncounter.state === 'fighting') say('glee', 'The last candle is dying. Oh, we have waited so long for this.');
    resetVoidFight();
  },
  update(dt) {
    if (!dungeon.active) asPlayer(nearestAlive(voidEncounter.entity || voidEncounter), () => updateVoidEncounter(dt));
  },
  freezes: () => voidEncounter.state === 'summoning',
  owns: (e) => e.kind === 'voidEntity',
  updateMob: asNearest(updateVoidEntity),
  kill: finishVoid,
  state: voidEncounter,
  syncSkip: ['holes', 'rings'],
  hazards: () => [
    ['H', voidEncounter.holes],
    ['G', voidEncounter.rings],
  ],
  guestTick(dt) {
    tickVoidHoles(dt, voidEncounter.phase || 1);
    tickVoidRings(dt, voidEncounter.phase || 1);
  },
  everywhere: true,
  bar() {
    const v = voidEncounter,
      e = v.state === 'fighting' && v.entity;
    if (!e) return null;
    const phase = ['', 'I · THE FACELESS', 'II · EVENT HORIZON', 'III · REALITY ENDS'][v.phase];
    return {
      title: 'NULL · THE THING BETWEEN WORLDS',
      status: `${phase} · ${count(e.hp)} / ${count(e.max)} HP · EVO ${v.victories + 1}`,
      share: e.hp / e.max,
      spirit: true,
    };
  },
  marks() {
    const v = voidEncounter,
      altar = [v.x, v.y, '#d8d2e6', 4];
    return v.state === 'fighting' && v.entity ? [altar, [v.entity.x, v.entity.y, '#9e70ea', 5]] : [altar];
  },
};
