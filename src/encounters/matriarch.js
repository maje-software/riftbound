// The Armored Matriarch: a mother bear and her two cubs in the Pale Exile. Attacks, cub behaviour, rewards.
import { canReach, spaceDistance } from '../combat/altitude.js';
import { adjustDen, openDen, denSize, firstSide, gapLine } from './den.js';
import { advanceMark, groundWave, hitOnce, spawnHazard } from '../combat/hazards.js';
import { BOSS_DAMAGE, MATRIARCH_DEN } from '../core/constants.js';
import { burst, gameSfx, shakeAtLeast, toast } from '../core/events.js';
import { clamp } from '../core/math.js';
import { alivePlayers, forEachHittable, nearestAlive } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, player, state } from '../core/state.js';
import { beginFarewell } from './ancient.js';
import { ahead, watchPlayers } from './predict.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { hurtPlayer } from '../player/damage.js';
import { killXp } from '../player/progress.js';
import { enemies } from '../world/map.js';

const den = MATRIARCH_DEN;
// How she fights with 0, 1 and 2 dead cubs. Change her difficulty here. Opening armour stacks multiplicatively with the frost blessing.
// `waves`: rings per groundbreaker, all released within `within` seconds.
const MATRIARCH_FURY = [
  { deals: 1, takes: 0.49, tempo: 1.2, waves: 1, within: 0 },
  { deals: 1.4, takes: 1.2, tempo: 1.36, waves: 4, within: 1.05 },
  { deals: 1.75, takes: 1.35, tempo: 1.52, waves: 5, within: 2.1 },
];
// What her cubs give her while they live, at first; the gifts grow to `strongest` times that within `growsFor` seconds.
//   frost cub: `less` damage taken, and armor (1 point = 1% more health) that builds up; both fade `fades` s after its death
//   fury cub: `more` damage, shorter windups, a wider roar, and an echo of swipes and roars behind her; gone the moment it dies
const BLESSING = {
  bothAlive: 1.2, // her maximum health while she has both
  growsFor: 90,
  strongest: 1.75,
  frost: { less: 0.2, armorPerSecond: 0.4, armorMost: 25, fades: 8 },
  fury: { more: 0.2, windup: 0.86, roar: 1.3 },
};
// The second, weaker attack behind her while the fury cub lives.
const ECHO = { later: 0.6, share: 0.5 };
// Everyone stays further away than `far` for `after` seconds: she slumbers behind ice, and she and her cubs heal (share of
// maximum health per second), until somebody comes `close`.
const SLUMBER = { far: 425, after: 2.1, close: 330, heals: 0.012, takes: 0.5 };
const HEALTH = 16900,
  CUB_HEALTH = 3220,
  SCARED_BELOW = 0.4, // share of health at which a cub hides behind its mother
  RETURNS_AFTER = 300;
// Base damage for a player with up to 150 health; it grows with more (see hit()).
const DAMAGE = { wave: 52, roar: 30, spike: 26, swipe: 32, plate: 24, charge: 36, slide: 13 };
const WAVE_SPEED = 235, // just faster than walking: dash or teleport through it
  WAVE_REACH = 900;
export const WAVE_GAP = 0.22, // half the width of the opening, in radians
  ROAR = { half: 0.6, reach: 470, blow: 1.1 },
  SWIPE = { half: 0.95, reach: 185 };

// state: asleep > fighting > fallen (her ancestor's turn, see ancient.js) > away > asleep.
// power, frost (0..1), armor, rage (0 or 1): how strong the cubs' blessings are right now.
export const matriarch = {
  ...{ state: 'asleep', fury: 0, returnIn: 0, outside: 0, hazards: [] },
  ...{ power: 1, frost: 0, armor: 0, rage: 0 },
};
// The three of them are asked for many times a tick, and the list of enemies is long: it is searched once per tick.
let family = [],
  foundAt = -1;
function bears() {
  if (foundAt !== state.time) {
    family = enemies.filter((e) => e.matriarchMob);
    foundAt = state.time;
  }
  return family;
}
const matriarchEntity = () => bears().find((e) => e.kind === 'matriarch' && e.hp > 0);
const matriarchCubs = () => bears().filter((e) => e.kind === 'matriarchCub' && e.hp > 0);
const frostShield = () => BLESSING.frost.less * matriarch.power * matriarch.frost;
const furyBonus = () => BLESSING.fury.more * matriarch.power * matriarch.rage;
const dealsNow = () => MATRIARCH_FURY[matriarch.fury].deals * (1 + furyBonus());
const takesNow = () => (MATRIARCH_FURY[matriarch.fury].takes * (1 - frostShield()) * 100) / (100 + matriarch.armor);
const asleepNow = (e) => e.act === 'slumber';
// Where a player will be when an attack lands.
const lead = (a, seconds) => ahead(a, seconds, den);
// How long her windups are, compared to normal.
const windup = () => (matriarch.rage ? BLESSING.fury.windup : 1) / MATRIARCH_FURY[matriarch.fury].tempo;

function updateBlessings(dt) {
  const m = matriarch,
    cubs = matriarchCubs(),
    mother = matriarchEntity(),
    { frost, strongest, growsFor } = BLESSING;
  if (!mother) return;
  if (cubs.length) m.power = Math.min(strongest, m.power + ((strongest - 1) / growsFor) * dt);
  if (cubs.some((c) => c.gift === 'frost')) {
    m.frost = Math.min(1, m.frost + dt);
    m.armor = Math.min(frost.armorMost, m.armor + frost.armorPerSecond * m.power * dt);
  } else {
    m.frost = Math.max(0, m.frost - dt / frost.fades);
    m.armor = Math.max(0, m.armor - (frost.armorMost / frost.fades) * dt);
  }
  m.rage = +cubs.some((c) => c.gift === 'fury');
  mother.takes = takesNow() * (asleepNow(mother) ? SLUMBER.takes : 1);
}

function startMatriarch() {
  if (encounterActive()) {
    fightBusyToast();
    return;
  }
  const scale = openDen(),
    mob = (kind, x, y, hp, r, extra) =>
      enemies.push({ kind, matriarchMob: true, x, y, hp, max: hp, r, hit: 0, slow: 0, anim: 0, act: 'walk', actT: 0, ...extra });
  matriarch.state = 'fighting';
  Object.assign(matriarch, { fury: 0, outside: 0, power: 1, frost: 0, armor: 0, rage: 1 });
  matriarch.hazards.length = 0;
  mob('matriarch', den.x, den.y, Math.round(HEALTH * scale * BLESSING.bothAlive), 58, {
    face: Math.atan2(player.y - den.y, player.x - den.x),
    takes: MATRIARCH_FURY[0].takes,
    ai: {
      state: 'combat',
      next: 0.8,
      swipe: 0,
      slam: 4,
      roar: 2,
      spikes: 0,
      shoulder: 3,
      protect: 0,
      stay: 0,
      far: 0,
      chargeTo: null,
      hits: null,
    },
  });
  for (const side of [-1, 1])
    mob('matriarchCub', den.x - 60, den.y + side * 85, Math.round(CUB_HEALTH * scale), 20, {
      face: 0,
      side,
      gift: side < 0 ? 'frost' : 'fury',
      scared: false,
      buried: false,
      ai: { state: 'combat', trick: 4 + side * 1.5 + simRng() * 2, cower: 0, goal: null, hits: null },
    });
  foundAt = -1;
  act(matriarchEntity(), 'wake', 1.7);
  shakeAtLeast(16);
  gameSfx('bearRoar');
  toast('THE ARMORED MATRIARCH · SHE WILL DIE FOR HER CUBS');
}

// ---- Hazards: every player's own browser checks these ----------------------------------------------------
// All have `wait` (warning time) and `age`; t = age - wait is the time since the attack itself began.
//   wave: expanding ring, gap = safe angle or null · roar: cone · spike, plate: circle · swipe: short wide cone
export const waveRadius = (h) => 50 + (h.age - h.wait) * WAVE_SPEED;
const angleOff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
function hit(h, label) {
  if (state.dead || player.inv > 0) return;
  const reaches = h.kind === 'wave' ? groundWave(h, player) : canReach(h, player, h.kind === 'swipe' ? 'melee' : 'area');
  if (!reaches || !hitOnce(h)) return;
  hurtPlayer(h.dmg * Math.max(1, player.max / 150), 0.65, 12, label, true, 'atLeast');
}
const SOUNDS = { wave: 'impact', roar: 'bearRoar', spike: 'iceSpike', swipe: 'slam', plate: 'iceSpike' },
  LASTS = { roar: 1.4, spike: 0.8, plate: 0.6, swipe: 0.25 }; // seconds after it strikes; a wave ends at its reach
function tickMatriarchHazards(dt, guest = false) {
  const list = matriarch.hazards;
  for (let i = list.length - 1; i >= 0; i--) {
    const h = list[i],
      starts = h.age < h.wait;
    advanceMark(h, dt, guest);
    const t = h.age - h.wait;
    if (t < 0) continue;
    if (starts) {
      gameSfx(SOUNDS[h.kind]);
      if (h.kind === 'wave') shakeAtLeast(14);
    }
    forEachHittable(() => {
      const d = Math.hypot(player.x - h.x, player.y - h.y),
        a = Math.atan2(player.y - h.y, player.x - h.x);
      if (h.kind === 'wave') {
        const inGap = h.gap !== null && angleOff(a, h.gap) < WAVE_GAP;
        if (!inGap && Math.abs(d - waveRadius(h)) < 14 + player.r * 0.6) hit(h, 'GROUNDBREAKER');
      } else if (h.kind === 'roar') {
        if (t < ROAR.blow && d < h.reach && angleOff(a, h.angle) < ROAR.half) hit(h, 'FREEZING ROAR');
      } else if (h.kind === 'spike') {
        if (starts && d < h.r + player.r * 0.6) hit(h, 'PERMAFROST SPIKE');
      } else if (h.kind === 'plate') {
        if (starts && d < h.r + player.r * 0.6) hit(h, 'FLYING ICE ARMOR');
      } else if (starts && d < SWIPE.reach + player.r && angleOff(a, h.angle) < SWIPE.half) hit(h, 'THE MATRIARCH SWIPES');
    });
    if (h.kind === 'wave' ? waveRadius(h) > WAVE_REACH : t > LASTS[h.kind]) list.splice(i, 1);
  }
}
function addHazard(kind, x, y, wait, extra, share = 1) {
  matriarch.hazards.push(
    spawnHazard({ kind, x, y, wait, age: 0, dmg: DAMAGE[kind] * BOSS_DAMAGE * dealsNow() * share, ...extra }),
  );
}

// ---- The fight -------------------------------------------------------------------------------------------
function updateMatriarch(dt) {
  const m = matriarch;
  if (m.state === 'away') {
    if ((m.returnIn -= dt) <= 0) m.state = 'asleep';
    return;
  }
  if (m.state !== 'fighting') return;
  watchPlayers(dt);
  adjustDen([matriarchEntity(), ...matriarchCubs()]);
  matriarch.fighters = denSize();
  updateBlessings(dt);
  tickMatriarchHazards(dt);
  const someone = alivePlayers().some((s) => Math.hypot(s.avatar.x - den.x, s.avatar.y - den.y) < den.r + 260);
  m.outside = someone ? 0 : m.outside + dt;
  if (m.outside > 3) {
    resetMatriarch();
    toast('THE MATRIARCH RETURNS TO HER DEN');
  }
}
function resetMatriarch() {
  foundAt = -1;
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].matriarchMob) enemies.splice(i, 1);
  matriarch.hazards.length = 0;
  matriarch.fury = 0;
  if (matriarch.state === 'fighting') matriarch.state = 'asleep';
}
function matriarchKill(en) {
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
  if (m.fury === 1) {
    // The strength she drew from having both is gone; the share of health she has left stays the same.
    mother.hp = Math.max(1, Math.round(mother.hp / BLESSING.bothAlive));
    mother.max = Math.round(mother.max / BLESSING.bothAlive);
  }
  updateBlessings(0);
  // Grief breaks off whatever she was doing: attacks that had not landed yet never do.
  for (let i = m.hazards.length - 1; i >= 0; i--) if (m.hazards[i].age < m.hazards[i].wait) m.hazards.splice(i, 1);
  mother.ai.chargeTo = null;
  act(mother, 'mourn', 1.9);
  shakeAtLeast(24);
  gameSfx('bearMourn');
  toast(
    m.fury === 2
      ? 'BOTH CUBS ARE GONE · NOTHING LEFT BUT RAGE'
      : en.gift === 'frost'
        ? 'THE FROST CUB HAS FALLEN · HER ICE ARMOR MELTS AWAY'
        : 'THE FURY CUB HAS FALLEN · ITS RAGE LEAVES HER, GRIEF TAKES ITS PLACE',
  );
}
// She falls, but the fight goes on: the rest, with the reward, is in ancient.js.
function finishMatriarch(e) {
  const cubs = enemies
    .filter((c) => c.kind === 'matriarchCub' && c.hp > 0)
    .map((c) => ({ x: c.x, y: c.y, face: c.face, gift: c.gift, ghost: false }));
  for (const c of enemies)
    if (c.kind === 'matriarchCub') {
      c.hp = 0; // from here on they are part of the scene; the cleanup in core/update.js removes them
      c.rewarded = true;
    }
  matriarch.state = 'fallen';
  matriarch.hazards.length = 0;
  beginFarewell(e, cubs);
}
export function matriarchLeaves() {
  matriarch.state = 'away';
  matriarch.returnIn = RETURNS_AFTER;
}

export function act(e, name, seconds) {
  e.act = name;
  e.actT = 0;
  e.actFor = seconds;
}
export function keepInArena(e, margin) {
  const d = Math.hypot(e.x - den.x, e.y - den.y),
    max = den.r - margin;
  if (d <= max) return false;
  e.x = den.x + ((e.x - den.x) / d) * max;
  e.y = den.y + ((e.y - den.y) / d) * max;
  return true;
}
// Moves towards a point; returns true on arrival.
export function walk(e, x, y, speed, dt) {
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
      if (spaceDistance(e, player) > e.r + player.r + 4 || !canReach(e, player, 'melee')) return;
      e.ai.hits.push(s.id);
      hurtPlayer(damage * BOSS_DAMAGE * dealsNow() * Math.max(1, player.max / 150), 0.65, 10, label);
    });
}
function updateMatriarchMob(e, dt) {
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
    toTarget = Math.atan2(target.y - e.y, target.x - e.x),
    roarReach = ROAR.reach * (matriarch.rage ? BLESSING.fury.roar : 1);
  e.guarding = cubs.some((c) => c.scared);
  for (const k of ['swipe', 'slam', 'roar', 'spikes', 'shoulder', 'protect']) ai[k] -= dt * tempo;
  ai.stay -= dt;
  if (slumber(e, cubs, d, dt)) return;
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
    if (d < 130 || e.actT > 0.8) swipe(e, angleTo(e, lead(target, 0.42 * windup())));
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
    act(e, 'chargeWind', 0.6 * windup());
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
      if (Math.hypot(threat.x - e.x, threat.y - e.y) < SWIPE.reach) swipe(e, e.face);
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
    swipe(e, angleTo(e, lead(target, 0.42 * windup())));
    return;
  }
  const ready = [
    ai.slam <= 0 && 'slam',
    ai.roar <= 0 && d < roarReach - 40 && 'roar',
    ai.spikes <= 0 && 'spikes',
    ai.shoulder <= 0 && 'shoulder',
  ].filter(Boolean);
  if (!ready.length) return;
  const pick = ready[Math.floor(simRng() * ready.length)];
  if (pick === 'slam') groundbreaker(e, target);
  else if (pick === 'shoulder') shoulderSlam(e, target);
  else if (pick === 'roar') {
    ai.roar = 7;
    e.face = angleTo(e, lead(target, 0.85 * windup()));
    addHazard('roar', e.x, e.y, 0.85 * windup(), { angle: e.face, reach: roarReach });
    echo('roar', e, 0.85 * windup(), { reach: roarReach });
    act(e, 'roar', 0.85 * windup() + ROAR.blow);
    gameSfx('warning');
  } else permafrost(e);
}
const angleTo = (e, p) => Math.atan2(p.y - e.y, p.x - e.x);
// The fury cub's gift: the same attack once more, weaker and a moment later, behind her.
function echo(kind, e, wait, extra) {
  if (matriarch.rage) addHazard(kind, e.x, e.y, wait + ECHO.later, { ...extra, angle: e.face + Math.PI, echo: true }, ECHO.share);
}
// Nobody dares to come near: she curls up behind her armor until somebody does. Returns true while she sleeps.
function slumber(e, cubs, d, dt) {
  const { ai } = e;
  if (asleepNow(e)) {
    for (const b of [e, ...cubs]) b.hp = Math.min(b.max, b.hp + b.max * SLUMBER.heals * dt);
    if (d > SLUMBER.close) return true;
    e.takes = takesNow();
    ai.far = 0;
    ai.next = 0.3;
    act(e, 'walk', 0);
    gameSfx('bearRoar');
    return false;
  }
  ai.far = d > SLUMBER.far ? ai.far + dt : 0;
  e.drowsy = d > SLUMBER.far ? Math.max(0, Math.min(1, ai.far / SLUMBER.after)) : 0;
  if (ai.far < SLUMBER.after || ['wake', 'mourn', 'charge', 'chargeWind'].includes(e.act)) return false;
  e.drowsy = 0;
  ai.chargeTo = null;
  e.takes = takesNow() * SLUMBER.takes;
  act(e, 'slumber', 0);
  gameSfx('frost');
  toast('SHE SLUMBERS AND HEALS · GET CLOSE TO WAKE HER');
  return true;
}
// She drives her armored shoulder into the ice: pieces of armor fly off and come down on their markers.
function shoulderSlam(e, target) {
  const impact = 0.6 * windup(),
    n = 8,
    aim = lead(target, impact + 0.6),
    first = angleTo(e, aim);
  e.ai.shoulder = 8;
  e.face = first;
  for (let i = 0; i < n; i++) {
    const a = first + (i * 6.283) / n + (i ? (simRng() - 0.5) * 0.5 : 0),
      r = i ? 130 + simRng() * 290 : clamp(Math.hypot(aim.x - e.x, aim.y - e.y), 90, 420);
    addHazard('plate', e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, impact + 0.4 + r / 900, {
      r: 36,
      fx: e.x,
      fy: e.y,
      flies: impact,
    });
  }
  act(e, 'shoulder', impact + 0.4);
  gameSfx('warning');
}
function swipe(e, angle) {
  e.face = angle;
  addHazard('swipe', e.x, e.y, 0.42 * windup(), { angle });
  echo('swipe', e, 0.42 * windup());
  act(e, 'swipe', 0.42 * windup() + 0.28);
}
// One slow ring to dash through. Enraged: several in a row with a gap each, all in the direction of the player but never
// straight at them: the gaps jump left and right, no further than a player can walk before the next ring arrives.
function groundbreaker(e, target) {
  const { waves, within } = MATRIARCH_FURY[matriarch.fury],
    middle = gapLine(e, target, 0.95),
    side = firstSide(),
    // Walk the player across the predicted bearing, then back. Adjacent windows stay reachable.
    offsets = waves === 4 ? [0.43, 0.19, -0.05, -0.29] : [0.46, 0.11, -0.24, 0.11, 0.46];
  e.ai.slam = 8;
  e.slamWait = 1.15 * windup();
  e.slamEvery = within / Math.max(1, waves - 1);
  for (let i = 0; i < waves; i++) {
    addHazard('wave', e.x, e.y, e.slamWait + i * e.slamEvery, {
      gap: waves > 1 ? middle + side * offsets[i] : null,
      order: i + 1,
    });
  }
  act(e, 'slam', e.slamWait + (waves - 1) * e.slamEvery + 0.4);
  gameSfx('warning');
}
// 3-5 marked places, each erupting at its own moment. The first ones are where the players are heading.
function permafrost(e) {
  const near = alivePlayers().filter((s) => Math.hypot(s.avatar.x - den.x, s.avatar.y - den.y) < den.r + 260),
    n = 3 + Math.floor(simRng() * 3);
  e.ai.spikes = 5;
  for (let i = 0; i < n && near.length; i++) {
    const a = near[i % near.length].avatar,
      r = i < near.length ? 0 : 75 + simRng() * 130,
      at = simRng() * 6.283,
      wait = (0.95 + i * 0.28 + simRng() * 0.25) * windup(),
      p = lead(a, wait * 0.9);
    addHazard('spike', p.x + Math.cos(at) * r, p.y + Math.sin(at) * r, wait, { r: 52 });
  }
  act(e, 'spikes', 0.5 * windup());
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
    if (c.scared && !asleepNow(mother)) mother.ai.chargeTo = { ...ai.goal };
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
    const charging = asleepNow(mother) || mother.ai.chargeTo || mother.act === 'mourn' || mother.act === 'wake';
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
  const e = matriarchFight.busy() && matriarchEntity();
  if (!e) return null;
  const m = matriarch,
    percent = (k) => Math.round(k * 100) + '%';
  return {
    title: 'THE ARMORED MATRIARCH',
    status: [
      ['PROTECTIVE', 'ENRAGED', 'NOTHING LEFT TO LOSE'][m.fury],
      `${Math.ceil(e.hp).toLocaleString()} / ${e.max.toLocaleString()} HP`,
      `DEALS ${percent(dealsNow())}`,
      `TAKES ${percent(e.takes)}`,
      asleepNow(e)
        ? 'DEFENSIVE STANCE · CLOSE IN TO WAKE'
        : e.drowsy > 0.18
          ? 'CLOSE IN · SLEEP IN ' + (SLUMBER.after * (1 - e.drowsy)).toFixed(1) + 's'
          : null,
      m.fighters > 1 && m.fighters + ' HEROES',
      m.armor >= 1 && `ICE ARMOR ${Math.round(m.armor)}`,
    ]
      .filter(Boolean)
      .join(' · '),
    share: e.hp / e.max,
    angry: m.fury > 0,
    parts: [-1, 1].map((side) => {
      const c = matriarchCubs().find((c) => c.side === side);
      return {
        name: side < 0 ? `FROST CUB · −${percent(frostShield())} DAMAGE` : `FURY CUB · +${percent(furyBonus())} DAMAGE`,
        share: c ? c.hp / c.max : 0,
        color: side < 0 ? '#4f9dff' : '#ff4a36',
      };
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
  guestTick: (dt) => tickMatriarchHazards(dt, true),
  everywhere: true,
  storm: true,
  cage: () => (matriarch.state === 'fighting' ? den : null),
  hint: () =>
    matriarch.state === 'asleep' && Math.hypot(player.x - den.x, player.y - den.y) < 170 ? 'E · WAKE THE ARMORED MATRIARCH' : '',
  start: startMatriarch,
  bar: matriarchBar,
  marks: () => (matriarch.state === 'away' ? [] : [[den.x, den.y, matriarchFight.busy() ? '#ff7a4d' : '#8fd4ff', 4]]),
};
