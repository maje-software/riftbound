// NULL: summoning circle, black holes, rings, evolution.
import { canReach } from '../combat/altitude.js';
import { groundWave, alreadyHit, hitOnce, spawnHazard } from '../combat/hazards.js';
import { clearControls } from '../core/actions.js';
import { BOSS_DAMAGE, BOSS_SHOT_SPEED, SOUTHLANDS, far, sporeBorder, whiteBorder, world } from '../core/constants.js';
import { bossSay, burst, gameSfx, setShake, shakeAtLeast, toast } from '../core/events.js';
import { clamp } from '../core/math.js';
import { asNearest, forEachHittable, forEachParticipant, nearestAlive, partyScale } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, curSlot, pickups, player, skills, state } from '../core/state.js';
import { bloodPredict } from './blood.js';
import { dungeon } from './dungeon.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { bossRelic } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { hurtPlayer } from '../player/damage.js';
import { gainXp, statTotals } from '../player/progress.js';
import { moveEntity } from '../world/collision.js';
import { enemies } from '../world/map.js';

export function tickVoidHoles(dt, phase) {
  const v = voidEncounter;
  for (let i = v.holes.length - 1; i >= 0; i--) {
    const h = v.holes[i];
    h.age += dt * 2;
    const collapsing = h.age >= 6.8 && !h.collapse;
    if (collapsing) {
      h.collapse = true;
      gameSfx('nullCollapse');
    }
    forEachHittable(() => {
      const dx = h.x - player.x,
        dy = h.y - player.y,
        d = Math.hypot(dx, dy) || 0.01;
      if (d < h.r * 2.25 + player.r && !canReach(h, player, 'area')) return;
      if (h.age >= 1.5 && h.age < 6.8) {
        const reach = h.r * 2.25;
        if (d < reach) {
          const pull = (65 + phase * 24) * (1 - d / reach);
          moveEntity(player, (dx / d) * pull * dt, (dy / d) * pull * dt);
        }
        if (d < h.r * 0.48 + player.r) voidDamage(20 + phase * 5, 'NULL · EVENT HORIZON');
      }
      if (collapsing && d < h.r * 1.05 + player.r) voidDamage(35 + phase * 7, 'NULL · SINGULARITY COLLAPSE');
    });
    if (collapsing) shakeAtLeast(12);
    if (h.age > 7.2) v.holes.splice(i, 1);
  }
}
export function tickVoidRings(dt, phase) {
  const v = voidEncounter;
  for (let i = v.rings.length - 1; i >= 0; i--) {
    const q = v.rings[i];
    if (q.age <= 1.2 && q.age + dt * 2 > 1.2) gameSfx('nullSurge');
    q.age += dt * 2;
    const r = voidRingRadius(q),
      gap = voidRingGap(q);
    forEachHittable(() => {
      const d = Math.hypot(player.x - q.x, player.y - q.y),
        a = Math.atan2(player.y - q.y, player.x - q.x);
      if (
        q.age > 1.2 &&
        !alreadyHit(q) &&
        Math.abs(d - r) < 23 + player.r &&
        Math.cos(a - gap) < Math.cos(0.49) &&
        Math.cos(a - gap - Math.PI) < Math.cos(0.49) &&
        groundWave(q, player)
      ) {
        hitOnce(q);
        q.hit = true;
        voidDamage(28 + phase * 6, 'NULL · REALITY FRACTURE');
      }
    });
    if (q.age > 4.7) v.rings.splice(i, 1);
  }
}
export const voidEncounter = {
  state: 'dormant',
  x: far(11400),
  y: far(3540),
  entity: null,
  orbit: 0,
  lastAngle: null,
  outside: 0,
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
export function resetVoidOrbit() {
  voidEncounter.orbit = 0;
  voidEncounter.lastAngle = null;
  voidEncounter.outside = 0;
}
// Snapshot real character progression, not missing HP, to avoid rewarding deliberate self-damage.
function voidProfile() {
  const stats = statTotals(),
    level = player.level,
    maxHP = player.max,
    weapon = player.shotDamage,
    mastery = skills.reduce((n, k) => n + k.level - 1 + k.talents.reduce((a, b) => a + b, 0), 0),
    wins = voidEncounter.victories;
  const base = Math.max(10000, weapon * 200 + maxHP * 20 + level * 150 + mastery * 100);
  return {
    level,
    maxHP,
    weapon,
    mastery,
    defense: stats.defense || 0,
    hp: Math.round(base * (1 + wins * 0.12) * partyScale(voidEncounter)),
    damageScale:
      Math.max(1, maxHP / 100) * (1 + Math.min(0.4, (stats.defense || 0) * 0.008)) * (1 + Math.min(0.35, wins * 0.035)),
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
  dmg = Math.round(dmg * (voidEncounter.profile?.damageScale || 1));
  hurtPlayer(dmg * BOSS_DAMAGE, 0.65, 11, label, true, 'atLeast');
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
    player.inv = 4;
  });
  setShake(24);
  gameSfx('summon');
  toast('THE CIRCLE IS COMPLETE · SOMETHING IS COMING');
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
export function updateVoidEncounter(dt) {
  const v = voidEncounter;
  v.flash = Math.max(0, v.flash - dt * 0.65);
  if (v.state === 'recovering') {
    v.returnIn = Math.max(0, v.returnIn - dt);
    if (v.returnIn === 0) {
      v.state = 'dormant';
      resetVoidOrbit();
      if (
        !encounterActive() &&
        player.x >= whiteBorder &&
        player.x < sporeBorder &&
        player.y < SOUTHLANDS &&
        Math.hypot(player.x - v.x, player.y - v.y) < 850
      )
        beginVoidSummon();
      else toast('NULL HAS EVOLVED · CIRCLE THE ALTAR TO SUMMON AGAIN');
    }
    return;
  }
  if (v.state === 'dormant') {
    if (encounterActive() || player.x < whiteBorder || player.x >= sporeBorder || player.y > SOUTHLANDS) {
      if (player.x >= whiteBorder && Math.hypot(player.x - v.x, player.y - v.y) < 240) fightBusyToast();
      resetVoidOrbit();
      return;
    }
    const dx = player.x - v.x,
      dy = player.y - v.y,
      d = Math.hypot(dx, dy);
    if (d < 105 || d > 235) {
      v.lastAngle = null;
      v.outside += dt;
      if (v.outside > 0.65) resetVoidOrbit();
      return;
    }
    v.outside = 0;
    const a = Math.atan2(dy, dx);
    if (v.lastAngle !== null) {
      const delta = Math.atan2(Math.sin(a - v.lastAngle), Math.cos(a - v.lastAngle));
      if (Math.abs(delta) < 0.35) v.orbit = clamp(v.orbit + delta, -Math.PI * 2, Math.PI * 2);
      else resetVoidOrbit();
    }
    v.lastAngle = a;
    if (Math.abs(v.orbit) >= Math.PI * 2 - 0.045) beginVoidSummon();
    return;
  }
  if (v.state === 'summoning') {
    v.age += dt;
    player.inv = Math.max(player.inv, 0.3);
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
      setShake(30);
      gameSfx('roar');
      toast('NULL · EVOLUTION ' + (v.victories + 1));
    }
    return;
  }
  if (v.state !== 'fighting') return;
  const e = v.entity;
  if (!e || e.hp <= 0) return;
  if (player.x < whiteBorder - 60 || player.x > sporeBorder + 60) {
    resetVoidFight();
    toast('NULL WITHDRAWS INTO THE ALTAR');
    say([
      ['plea', 'Do not leave us. Please. It is so cold where the light does not reach.'],
      ['patient', 'We can wait. The sun always sets. It always sets.'],
    ]);
    return;
  }
  const phase = e.hp / e.max <= 0.3 ? 3 : e.hp / e.max <= 0.65 ? 2 : 1;
  if (phase !== v.phase) {
    v.phase = phase;
    v.flash = 0.85;
    setShake(22);
    v.nextHole = 0.175;
    gameSfx('roar');
    toast(phase === 2 ? 'NULL · EVENT HORIZON' : 'NULL · THE LAST SINGULARITY');
    if (phase === 2) say('triumph', 'The night is ours! Every window, every door, every dream! Ours!');
    else say('grief', 'We had names once. We had faces. Give them back! Give them back!');
  }
  if ((v.nextHole -= dt) <= 0) {
    v.nextHole = [0, 5.4, 4.3, 3.3][phase] / 2;
    const p = bloodPredict(0.65),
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
      v.rings.push(spawnHazard({ x: e.x, y: e.y, age: -n * 0.64, seed: seed + n * 0.95, hit: false }));
    gameSfx('nullCharge');
  }
  tickVoidHoles(dt, phase);
  tickVoidRings(dt, phase);
}
export function voidRingRadius(q) {
  return 65 + Math.max(0, q.age - 1.2) * 235 * BOSS_SHOT_SPEED;
}
export function voidRingGap(q) {
  return q.seed + Math.max(0, q.age - 1.2) * 0.44;
}
export function updateVoidEntity(e, dt) {
  const v = voidEncounter;
  e.anim = (e.anim || 0) + dt * 4;
  e.spin = ((e.spin || 0) + dt * 4 * (1.15 + (v.phase - 1) * 0.14)) % (Math.PI * 2);
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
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
export function resetVoidFight() {
  const v = voidEncounter;
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].kind === 'voidEntity') enemies.splice(i, 1);
  v.state = 'dormant';
  v.entity = null;
  v.holes.length = 0;
  v.rings.length = 0;
  v.flash = 0;
  resetVoidOrbit();
}
export function finishVoid(e) {
  const v = voidEncounter;
  v.state = 'recovering';
  v.entity = null;
  v.victories++;
  v.returnIn = 12;
  v.holes.length = 0;
  v.rings.length = 0;
  v.flash = 1;
  setShake(35);
  forEachParticipant(e, () => {
    bossRelic('void', e);
    gainXp(101);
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
  v.profile = voidProfile();
  toast('NULL SHATTERED · EVOLUTION ' + (v.victories + 1) + ' · RETURNS IN 12s');
  say([
    ['despair', 'No. Not the sunrise. Not again. Not again!'],
    ['death', 'You cannot kill the dark. You can only... light another candle.'],
  ]);
}

export const voidFight = {
  id: 'void',
  busy: () => voidEncounter.state === 'summoning' || voidEncounter.state === 'fighting',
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
  marks() {
    const v = voidEncounter,
      altar = [v.x, v.y, '#d8d2e6', 4];
    return v.state === 'fighting' && v.entity ? [altar, [v.entity.x, v.entity.y, '#9e70ea', 5]] : [altar];
  },
};
