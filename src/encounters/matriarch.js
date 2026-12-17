// The Armored Matriarch: a mother bear and her two cubs in the Pale Exile. Attacks, cub behaviour, rewards.
import { hitOnce, spawnHazard } from '../combat/hazards.js';
import { BOSS_DAMAGE, MATRIARCH_DEN } from '../core/constants.js';
import { burst, gameSfx, shakeAtLeast, toast } from '../core/events.js';
import { clamp } from '../core/math.js';
import { alivePlayers, forEachHittable, forEachParticipant, nearestAlive, partyScale } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, player, state } from '../core/state.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { bossRelic } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { hurtPlayer } from '../player/damage.js';
import { gainXp, killXp } from '../player/progress.js';
import { enemies } from '../world/map.js';

const den = MATRIARCH_DEN;
// How she fights with 0, 1 and 2 dead cubs. Change her difficulty here.
export const MATRIARCH_FURY = [
  { deals: 1, takes: 1, tempo: 1, waves: 1 },
  { deals: 1.4, takes: 1.3, tempo: 1.15, waves: 2 },
  { deals: 1.75, takes: 1.6, tempo: 1.3, waves: 3 },
];
const HEALTH = 13000,
  CUB_HEALTH = 2300,
  SCARED_BELOW = 0.4, // share of health at which a cub hides behind its mother
  RETURNS_AFTER = 300;
// Base damage for a player with up to 150 health; it grows with more (see hit()).
const DAMAGE = { wave: 52, roar: 30, spike: 26, swipe: 32, charge: 36, slide: 13 };
export const WAVE_SPEED = 235, // just faster than walking: dash or teleport through it
  WAVE_REACH = 900,
  WAVE_GAP = 0.42,
  ROAR = { half: 0.6, reach: 470, blow: 1.1 },
  SWIPE = { half: 0.95, reach: 185 };

export const matriarch = { state: 'asleep', fury: 0, returnIn: 0, outside: 0, hazards: [] };
const matriarchEntity = () => enemies.find((e) => e.kind === 'matriarch' && e.hp > 0);
const matriarchCubs = () => enemies.filter((e) => e.kind === 'matriarchCub' && e.hp > 0);

export function startMatriarch() {
  if (encounterActive()) {
    fightBusyToast();
    return;
  }
  const scale = partyScale(den),
    mob = (kind, x, y, hp, r, extra) =>
      enemies.push({ kind, matriarchMob: true, x, y, hp, max: hp, r, hit: 0, slow: 0, anim: 0, act: 'walk', actT: 0, ...extra });
  matriarch.state = 'fighting';
  matriarch.fury = 0;
  matriarch.outside = 0;
  matriarch.hazards.length = 0;
  mob('matriarch', den.x, den.y, Math.round(HEALTH * scale), 58, {
    face: Math.atan2(player.y - den.y, player.x - den.x),
    takes: 1,
    ai: { state: 'combat', next: 0.8, swipe: 0, slam: 4, roar: 2, spikes: 0, protect: 0, stay: 0, chargeTo: null, hits: null },
  });
  for (const side of [-1, 1])
    mob('matriarchCub', den.x - 60, den.y + side * 85, Math.round(CUB_HEALTH * scale), 20, {
      face: 0,
      side,
      scared: false,
      buried: false,
      ai: { state: 'combat', trick: 4 + side * 1.5 + simRng() * 2, cower: 0, goal: null, hits: null },
    });
  act(matriarchEntity(), 'wake', 1.7);
  shakeAtLeast(16);
  gameSfx('bearRoar');
  toast('THE ARMORED MATRIARCH · SHE WILL DIE FOR HER CUBS');
}

// ---- Hazards: every player's own browser checks these ----------------------------------------------------
// All have `wait` (warning time) and `age`; t = age - wait is the time since the attack itself began.
//   wave: expanding ring, gap = safe angle or null · roar: cone · spike: circle · swipe: short wide cone
export const waveRadius = (h) => 50 + (h.age - h.wait) * WAVE_SPEED;
const angleOff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
function hit(h, label) {
  if (state.dead || player.inv > 0 || !hitOnce(h)) return;
  hurtPlayer(h.dmg * Math.max(1, player.max / 150), 0.65, 12, label, true, 'atLeast');
}
export function tickMatriarchHazards(dt) {
  const list = matriarch.hazards;
  for (let i = list.length - 1; i >= 0; i--) {
    const h = list[i],
      waiting = h.age < h.wait;
    h.age += dt;
    const t = h.age - h.wait;
    if (t < 0) continue;
    const starts = waiting;
    if (starts) {
      gameSfx({ wave: 'impact', roar: 'bearRoar', spike: 'iceSpike', swipe: 'slam' }[h.kind]);
      if (h.kind === 'wave') shakeAtLeast(14);
    }
    forEachHittable(() => {
      const d = Math.hypot(player.x - h.x, player.y - h.y),
        a = Math.atan2(player.y - h.y, player.x - h.x);
      if (h.kind === 'wave') {
        const inGap = h.gap !== null && angleOff(a, h.gap) < WAVE_GAP;
        if (!inGap && Math.abs(d - waveRadius(h)) < 14 + player.r * 0.6) hit(h, 'GROUNDBREAKER');
      } else if (h.kind === 'roar') {
        if (t < ROAR.blow && d < ROAR.reach && angleOff(a, h.angle) < ROAR.half) hit(h, 'FREEZING ROAR');
      } else if (h.kind === 'spike') {
        if (starts && d < h.r + player.r * 0.6) hit(h, 'PERMAFROST SPIKE');
      } else if (starts && d < SWIPE.reach + player.r && angleOff(a, h.angle) < SWIPE.half) hit(h, 'THE MATRIARCH SWIPES');
    });
    if (h.kind === 'wave' ? waveRadius(h) > WAVE_REACH : t > { roar: 1.4, spike: 0.8, swipe: 0.25 }[h.kind]) list.splice(i, 1);
  }
}
function addHazard(kind, x, y, wait, extra) {
  matriarch.hazards.push(
    spawnHazard({ kind, x, y, wait, age: 0, dmg: DAMAGE[kind] * BOSS_DAMAGE * MATRIARCH_FURY[matriarch.fury].deals, ...extra }),
  );
}

// ---- The fight -------------------------------------------------------------------------------------------
export function updateMatriarch(dt) {
  const m = matriarch;
  if (m.state === 'away') {
    if ((m.returnIn -= dt) <= 0) m.state = 'asleep';
    return;
  }
  if (m.state !== 'fighting') return;
  tickMatriarchHazards(dt);
  const someone = alivePlayers().some((s) => Math.hypot(s.avatar.x - den.x, s.avatar.y - den.y) < den.r + 260);
  m.outside = someone ? 0 : m.outside + dt;
  if (m.outside > 3) {
    resetMatriarch();
    toast('THE MATRIARCH RETURNS TO HER DEN');
  }
}
export function resetMatriarch() {
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].matriarchMob) enemies.splice(i, 1);
  matriarch.hazards.length = 0;
  matriarch.fury = 0;
  if (matriarch.state === 'fighting') matriarch.state = 'asleep';
}
export function matriarchKill(en) {
  if (en.kind === 'matriarch') {
    finishMatriarch(en);
    return;
  }
  killXp(en, 8);
  burst(en.x, en.y, '#dff4ff', 20);
  const m = matriarch,
    mother = matriarchEntity();
  if (!mother) return;
  m.fury = 2 - matriarchCubs().length;
  mother.takes = MATRIARCH_FURY[m.fury].takes;
  // Grief breaks off whatever she was doing: attacks that had not landed yet never do.
  for (let i = m.hazards.length - 1; i >= 0; i--) if (m.hazards[i].age < m.hazards[i].wait) m.hazards.splice(i, 1);
  mother.ai.chargeTo = null;
  act(mother, 'mourn', 1.9);
  shakeAtLeast(24);
  gameSfx('bearMourn');
  toast(m.fury === 1 ? 'A CUB HAS FALLEN · HER ARMOR CRACKS WITH GRIEF' : 'BOTH CUBS ARE GONE · NOTHING LEFT BUT RAGE');
}
function finishMatriarch(e) {
  const orphans = matriarchCubs();
  for (const c of orphans) {
    c.hp = 0; // they escape into the snow; the cleanup in core/update.js removes them
    c.rewarded = true;
    burst(c.x, c.y, '#eef8ff', 16);
  }
  matriarch.state = 'away';
  matriarch.returnIn = RETURNS_AFTER;
  matriarch.hazards.length = 0;
  forEachParticipant(e, () => {
    bossRelic('matriarch');
    gainXp(45);
    grantCurrency('coin', 30);
    grantCurrency('frostCrystal', 12);
  });
  burst(e.x, e.y, '#bfe6ff', 40);
  shakeAtLeast(26);
  gameSfx('victory');
  toast('THE ARMORED MATRIARCH HAS FALLEN' + (orphans.length ? ' · HER CUBS FLEE INTO THE SNOW' : ''));
}

function act(e, name, seconds) {
  e.act = name;
  e.actT = 0;
  e.actFor = seconds;
}
function keepInArena(e, margin) {
  const d = Math.hypot(e.x - den.x, e.y - den.y),
    max = den.r - margin;
  if (d <= max) return false;
  e.x = den.x + ((e.x - den.x) / d) * max;
  e.y = den.y + ((e.y - den.y) / d) * max;
  return true;
}
// Moves towards a point; returns true on arrival.
function walk(e, x, y, speed, dt) {
  const d = Math.hypot(x - e.x, y - e.y),
    step = speed * (e.slow > 0 ? 0.65 : 1) * dt;
  if (d <= step) return true;
  e.x += ((x - e.x) / d) * step;
  e.y += ((y - e.y) / d) * step;
  e.anim += step * 0.06;
  return false;
}
function turn(e, angle, dt, rate) {
  const off = Math.atan2(Math.sin(angle - e.face), Math.cos(angle - e.face));
  e.face += clamp(off, -rate * dt, rate * dt);
}
// Physical contact (charge, sliding cub): the host decides, at most one hit per player each time.
function bump(e, damage, label) {
  for (const s of alivePlayers())
    asPlayer(s, () => {
      if (e.ai.hits.includes(s.id) || player.inv > 0) return;
      if (Math.hypot(player.x - e.x, player.y - e.y) > e.r + player.r + 4) return;
      e.ai.hits.push(s.id);
      hurtPlayer(damage * BOSS_DAMAGE * MATRIARCH_FURY[matriarch.fury].deals * Math.max(1, player.max / 150), 0.65, 10, label);
    });
}
export function updateMatriarchMob(e, dt) {
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  e.actT += dt;
  if (e.kind === 'matriarch') updateMother(e, dt);
  else updateCub(e, dt);
}

// ---- The mother ------------------------------------------------------------------------------------------
function updateMother(e, dt) {
  const ai = e.ai,
    cubs = matriarchCubs(),
    { tempo } = MATRIARCH_FURY[matriarch.fury],
    target = nearestAlive(e).avatar,
    d = Math.hypot(target.x - e.x, target.y - e.y),
    toTarget = Math.atan2(target.y - e.y, target.x - e.x);
  e.guarding = cubs.some((c) => c.scared);
  for (const k of ['swipe', 'slam', 'roar', 'spikes', 'protect']) ai[k] -= dt * tempo;
  ai.stay -= dt;
  if (e.act === 'charge') {
    e.face = Math.atan2(ai.chargeTo.y - e.y, ai.chargeTo.x - e.x);
    bump(e, DAMAGE.charge, 'THE MATRIARCH CHARGES');
    if (walk(e, ai.chargeTo.x, ai.chargeTo.y, 560, dt) || e.actT > 3) {
      ai.chargeTo = null;
      ai.stay = 3.5; // guards this cub before anything else
      act(e, 'walk', 0);
    }
    return;
  }
  if (e.act === 'lunge') {
    e.face = toTarget;
    if (d < 130 || e.actT > 0.8) swipe(e, toTarget, tempo);
    else {
      walk(e, target.x, target.y, 520, dt);
      keepInArena(e, 60);
    }
    return;
  }
  if (e.act !== 'walk') {
    if (e.actT < e.actFor) return;
    if (e.act === 'chargeWind') {
      ai.hits = [];
      act(e, 'charge', 3);
      gameSfx('dash');
      return;
    }
    act(e, 'walk', 0);
    ai.next = 0.75 / tempo;
  }
  // A frightened cub went underground: run to where it will come up.
  if (ai.chargeTo) {
    e.face = Math.atan2(ai.chargeTo.y - e.y, ai.chargeTo.x - e.x);
    e.tx = ai.chargeTo.x;
    e.ty = ai.chargeTo.y;
    for (const c of cubs) if (c.scared && !c.buried) c.ai.cower = 5; // the other one is left behind
    act(e, 'chargeWind', 0.6 / tempo);
    gameSfx('bearRoar');
    return;
  }
  // Protective instinct: whoever comes too close to a cub is answered at once.
  if (ai.protect <= 0) {
    const threat = alivePlayers()
      .map((s) => s.avatar)
      .find((a) => cubs.some((c) => !c.buried && Math.hypot(a.x - c.x, a.y - c.y) < 125));
    if (threat) {
      ai.protect = 2.4;
      e.face = Math.atan2(threat.y - e.y, threat.x - e.x);
      if (Math.hypot(threat.x - e.x, threat.y - e.y) < SWIPE.reach) swipe(e, e.face, tempo);
      else act(e, 'lunge', 0.8);
      return;
    }
  }
  turn(e, toTarget, dt, 3.6 * tempo);
  // On the defensive (cubs hiding behind her) she holds her ground instead of chasing.
  if (d > 120 && !e.guarding && ai.stay <= 0) {
    walk(e, target.x, target.y, 112 * tempo, dt);
    keepInArena(e, 60);
  }
  if ((ai.next -= dt) > 0) return;
  if (d < SWIPE.reach - 20 && ai.swipe <= 0) {
    ai.swipe = e.guarding ? 1.4 : 2.4;
    swipe(e, toTarget, tempo);
    return;
  }
  const ready = [ai.slam <= 0 && 'slam', ai.roar <= 0 && d < ROAR.reach - 40 && 'roar', ai.spikes <= 0 && 'spikes'].filter(
    Boolean,
  );
  if (!ready.length) return;
  const pick = ready[Math.floor(simRng() * ready.length)];
  if (pick === 'slam') groundbreaker(e, toTarget, tempo);
  else if (pick === 'roar') {
    ai.roar = 7;
    e.face = toTarget;
    addHazard('roar', e.x, e.y, 0.85 / tempo, { angle: toTarget });
    act(e, 'roar', 0.85 / tempo + ROAR.blow);
    gameSfx('warning');
  } else permafrost(e, tempo);
}
function swipe(e, angle, tempo) {
  e.face = angle;
  addHazard('swipe', e.x, e.y, 0.42 / tempo, { angle });
  act(e, 'swipe', 0.42 / tempo + 0.28);
}
// One slow ring to dash through. Enraged: several in a row, each with a gap in a different place.
function groundbreaker(e, toTarget, tempo) {
  const { waves } = MATRIARCH_FURY[matriarch.fury],
    side = simRng() < 0.5 ? -1 : 1;
  let gap = toTarget + side * (0.5 + simRng() * 0.4);
  e.ai.slam = 8;
  e.slamWait = 1.15 / tempo;
  e.slamEvery = 1.05;
  for (let i = 0; i < waves; i++) {
    addHazard('wave', e.x, e.y, e.slamWait + i * e.slamEvery, { gap: waves > 1 ? gap : null });
    gap += (simRng() < 0.5 ? -1 : 1) * (0.55 + simRng() * 0.25);
  }
  act(e, 'slam', e.slamWait + (waves - 1) * e.slamEvery + 0.4);
  gameSfx('warning');
}
// 3-5 marked places, each erupting at its own moment. The first ones are where the players are heading.
function permafrost(e, tempo) {
  const near = alivePlayers().filter((s) => Math.hypot(s.avatar.x - den.x, s.avatar.y - den.y) < den.r + 260),
    n = 3 + Math.floor(simRng() * 3);
  e.ai.spikes = 5;
  for (let i = 0; i < n && near.length; i++) {
    const a = near[i % near.length].avatar,
      r = i < near.length ? 0 : 75 + simRng() * 130,
      at = simRng() * 6.283;
    addHazard('spike', a.x + Math.cos(at) * r, a.y + Math.sin(at) * r, (0.95 + i * 0.28 + simRng() * 0.25) / tempo, { r: 52 });
  }
  act(e, 'spikes', 0.5 / tempo);
  gameSfx('frost');
}

// ---- The cubs --------------------------------------------------------------------------------------------
function randomSpot(awayFrom, distance) {
  let x, y;
  for (let i = 0; i < 12; i++) {
    const a = simRng() * 6.283,
      r = Math.sqrt(simRng()) * (den.r - 110);
    x = den.x + Math.cos(a) * r;
    y = den.y + Math.sin(a) * r;
    if (Math.hypot(x - awayFrom.x, y - awayFrom.y) > distance) break;
  }
  return { x, y };
}
function updateCub(c, dt) {
  const ai = c.ai,
    mother = matriarchEntity();
  if (!mother) return;
  if (!c.scared && c.hp <= c.max * SCARED_BELOW) {
    c.scared = true;
    ai.trick = Math.max(ai.trick, 3);
    toast('A CUB HIDES BEHIND ITS MOTHER');
  }
  if (c.act === 'wobble') {
    if (c.actT < c.actFor) return;
    const a = simRng() * 6.283;
    c.vx = Math.cos(a) * 390;
    c.vy = Math.sin(a) * 390;
    ai.hits = [];
    act(c, 'slide', 1.9);
    gameSfx('iceSlide');
    return;
  }
  if (c.act === 'slide') {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.face += 9 * dt;
    if (keepInArena(c, 30)) {
      // Bounces off the rim of the ice.
      const nx = (c.x - den.x) / (den.r - 30),
        ny = (c.y - den.y) / (den.r - 30),
        into = c.vx * nx + c.vy * ny;
      if (into > 0) {
        c.vx -= 2 * into * nx;
        c.vy -= 2 * into * ny;
      }
    }
    bump(c, DAMAGE.slide, 'A SLIPPING CUB KNOCKS INTO YOU');
    if (c.actT >= c.actFor) act(c, 'walk', 0);
    return;
  }
  if (c.act === 'dig') {
    if (c.actT < c.actFor) return;
    c.buried = true;
    c.poison = null;
    ai.goal = randomSpot(c.scared ? mother : c, 300);
    ai.speed = Math.hypot(ai.goal.x - c.x, ai.goal.y - c.y) / 2.3;
    if (c.scared) mother.ai.chargeTo = { ...ai.goal };
    act(c, 'under', 2.3);
    return;
  }
  if (c.act === 'under') {
    walk(c, ai.goal.x, ai.goal.y, ai.speed, dt);
    if (c.actT < c.actFor) return;
    c.buried = false;
    ai.goal = null;
    ai.cower = c.scared ? 3 : 0; // waits there for its mother
    burst(c.x, c.y, '#f4fbff', 14);
    gameSfx('snowBurst');
    act(c, 'walk', 0);
    return;
  }
  ai.cower -= dt;
  if ((ai.trick -= dt) <= 0) {
    const charging = mother.ai.chargeTo || mother.act === 'mourn' || mother.act === 'wake';
    if (charging) ai.trick = 1;
    else {
      ai.trick = c.scared ? 8 + simRng() * 4 : 5 + simRng() * 4;
      if (c.scared || simRng() < 0.45) {
        act(c, 'dig', 0.9);
        gameSfx('snowBurst');
      } else act(c, 'wobble', 0.5);
      return;
    }
  }
  if (c.scared) {
    if (ai.cower > 0) return;
    // Behind her, as seen from the nearest player.
    const p = nearestAlive(mother).avatar,
      a = Math.atan2(mother.y - p.y, mother.x - p.x) + c.side * 0.38;
    run(c, mother.x + Math.cos(a) * 98, mother.y + Math.sin(a) * 98, 215, dt);
    return;
  }
  if (!ai.goal) {
    const a = simRng() * 6.283,
      r = 130 + simRng() * 190;
    ai.goal = { x: mother.x + Math.cos(a) * r, y: mother.y + Math.sin(a) * r };
  }
  if (run(c, ai.goal.x, ai.goal.y, 125, dt) || simRng() < dt * 0.25) ai.goal = null;
}
function run(c, x, y, speed, dt) {
  if (Math.hypot(x - c.x, y - c.y) > 6) c.face = Math.atan2(y - c.y, x - c.x);
  const there = walk(c, x, y, speed, dt);
  return keepInArena(c, 30) || there;
}

function matriarchBar() {
  const e = matriarchFight.busy() && enemies.find((e) => e.kind === 'matriarch' && e.hp > 0);
  if (!e) return null;
  const f = MATRIARCH_FURY[matriarch.fury],
    percent = (k) => Math.round(k * 100) + '%';
  return {
    title: 'THE ARMORED MATRIARCH',
    status: [
      ['PROTECTIVE', 'ENRAGED', 'NOTHING LEFT TO LOSE'][matriarch.fury],
      `${Math.ceil(e.hp).toLocaleString()} / ${e.max.toLocaleString()} HP`,
      `DEALS ${percent(f.deals)}`,
      `TAKES ${percent(f.takes)}`,
    ].join(' · '),
    share: e.hp / e.max,
    angry: matriarch.fury > 0,
    parts: [-1, 1].map((side) => {
      const c = matriarchCubs().find((c) => c.side === side);
      return { name: 'CUB', share: c ? c.hp / c.max : 0 };
    }),
  };
}
export const matriarchFight = {
  id: 'matriarch',
  busy: () => matriarch.state === 'fighting',
  reset: resetMatriarch,
  update: updateMatriarch,
  owns: (e) => !!e.matriarchMob,
  updateMob: updateMatriarchMob,
  kill: matriarchKill,
  state: matriarch,
  syncSkip: ['hazards'],
  hazards: () => [['M', matriarch.hazards]],
  guestTick: tickMatriarchHazards,
  everywhere: true,
  hint: () =>
    matriarch.state === 'asleep' && Math.hypot(player.x - den.x, player.y - den.y) < 170 ? 'E · WAKE THE ARMORED MATRIARCH' : '',
  start: startMatriarch,
  bar: matriarchBar,
  marks: () => (matriarch.state === 'away' ? [] : [[den.x, den.y, matriarchFight.busy() ? '#ff7a4d' : '#8fd4ff', 4]]),
};
