// The Ancient One: the Matriarch's death scene and the last phase, a spectral polar bear fought at a distance.
import {ledgeRisk} from '../player/precipice.js';
import { canReach, spaceDistance } from '../combat/altitude.js';
import { adjustDen, openDen, denFactor, firstSide, gapLine } from './den.js';
export const RIME_HALF = 0.24;
export const rimeRadius = (h) => 54 + (h.age - h.wait) * 275;
import { groundWave, hitOnce, spawnHazard } from '../combat/hazards.js';
import { BOSS_DAMAGE, MATRIARCH_DEN, PLAYER_WALK_SPEED } from '../core/constants.js';
import { burst, gameSfx, shakeAtLeast, toast } from '../core/events.js';
import { alivePlayers, forEachHittable, nearestAlive, participants } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, player, slotById, state } from '../core/state.js';
import { act, keepInArena, matriarchLeaves, walk } from './matriarch.js';
import { ahead, watchPlayers } from './predict.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { bossRelic } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { hurtPlayer } from '../player/damage.js';
import { gainXp, progress } from '../player/progress.js';
import { moveEntity } from '../world/collision.js';
import { enemies } from '../world/map.js';

const den = MATRIARCH_DEN;
const HEALTH = 16660,
  RETRY_FOR = 300, // after losing to it, how long it can be challenged again without fighting the Matriarch first
  DAMAGE = { shard: 24, rime: 33, freeze: 121.8, phantom: 34, chain: 40, howl: 36 };
// The scene between the two fights, in seconds since her health reached zero.
export const SCENE = { roar: 1.7, down: 2.5, glow: 5.6, rise: 8, end: 10.8 };
export const SHARD_SPEED = 640,
  SHARD_R = 21,
  PHANTOM = { speed: 950, half: 34, warn: 1.5 },
  CHAIN = { catches: 125, breaks: 290, lasts: 5, slowTo: 0.5 },
  HOWL = { near: 195, reach: 245, wait: 0.72 },
  FREEZE = { wait: 4.4, safe: 55 };
// quiet > farewell (the scene) > fighting > quiet. Losing: waiting (challenge it again), then quiet.
export const ancient = { state: 'quiet', t: 0, left: 0, outside: 0, body: null, cubs: [], hazards: [] };
const spirit = () => enemies.find((e) => e.kind === 'ancientOne' && e.hp > 0);

// `mother` just lost her last health; `cubs` still live. Cubs that died come back as spirits to say goodbye.
export function beginFarewell(mother, cubs) {
  const all = [...cubs];
  for (const gift of ['frost', 'fury'])
    if (!cubs.some((c) => c.gift === gift)) {
      const a = mother.face + (gift === 'frost' ? -1.9 : 1.9);
      all.push({ x: mother.x + Math.cos(a) * 230, y: mother.y + Math.sin(a) * 230, face: a + 3.14, gift, ghost: true });
    }
  Object.assign(ancient, {
    state: 'farewell',
    t: 0,
    outside: 0,
    body: { x: mother.x, y: mother.y, face: mother.face },
    cubs: all,
  });
  ancient.hazards.length = 0;
  shakeAtLeast(30);
  gameSfx('bearRoar');
  toast('THE ARMORED MATRIARCH FALLS');
}
function updateFarewell(dt) {
  const m = ancient,
    before = m.t,
    passed = (t) => before < t && m.t >= t;
  m.t += dt;
  if (passed(0.9)) gameSfx('bearMourn');
  if (passed(SCENE.roar + 0.5)) {
    shakeAtLeast(26);
    gameSfx('slam');
    burst(m.body.x, m.body.y, '#f4fbff', 34);
  }
  if (m.t > SCENE.down)
    m.cubs.forEach((c) => {
      const spot = cubSpot(c);
      c.crying = walk(c, spot.x, spot.y, 260, dt);
      c.face = c.crying ? Math.atan2(m.body.y - c.y, m.body.x - c.x) : Math.atan2(spot.y - c.y, spot.x - c.x);
    });
  if (passed(4.2) || passed(5.8) || passed(7.2)) gameSfx('cubCry');
  if (passed(SCENE.glow)) toast('SOMETHING OLD STIRS INSIDE HER');
  if (passed(SCENE.rise)) {
    shakeAtLeast(18);
    gameSfx('spiritRise');
  }
  if (m.t >= SCENE.end) awaken();
}
// Close to her head, one on each side.
function cubSpot(c) {
  const { x, y, face } = ancient.body,
    side = c.gift === 'frost' ? -1 : 1;
  return { x: x + Math.cos(face) * 96 - Math.sin(face) * 42 * side, y: y + Math.sin(face) * 96 + Math.cos(face) * 42 * side };
}
function awaken(retry = false) {
  const { body } = ancient,
    hp = Math.round(HEALTH * (retry ? openDen() : denFactor()));
  ancient.state = 'fighting';
  ancient.t = SCENE.end;
  ancient.outside = 0;
  const e = {
    ...{ kind: 'ancientOne', ancientMob: true, x: body.x, y: body.y, hp, max: hp, r: 56, hit: 0, slow: 0, anim: 0 },
    ...{ face: body.face, takes: [1, 1.2, 1.35][ancient.cubs.filter((c) => c.ghost).length], act: 'walk', actT: 0 },
    ai: { state: 'combat', next: 1.2, shards: 0, chains: 6, freeze: 9, phantoms: 14, howl: 0.3, rime: 13 },
  };
  keepInArena(e, 130);
  enemies.push(e);
  shakeAtLeast(28);
  gameSfx('spiritRoar');
  toast('THE ANCIENT ONE · KEEP YOUR DISTANCE');
}

// ---- Hazards: every player's own browser checks these ----------------------------------------------------
// t = age - wait is the time since the attack itself began.
//   shard: flies along `angle` · freeze: whole arena except the circles in `safe` · howl: circle around the spirit
//   phantom: a cub's spirit runs from (x, y) along `angle` for `len` · chain: holds player `pid` until they are far enough away
function hit(h, label, inv = 0.65) {
  // Frozen Time deliberately fills the entire den apart from its marked safe gaps.
  if (state.dead) return false;
  const reaches =
    h.kind === 'freeze' ||
    (h.kind === 'rime' || h.kind === 'phantom'
      ? groundWave(h, player)
      : canReach(h, player, h.kind === 'shard' ? 'shot' : 'area'));
  if (!reaches || !hitOnce(h)) return false;
  hurtPlayer(h.dmg * Math.max(1, player.max / 150), inv, 12, label, true, 'atLeast');
  return true;
}
// Makes the current player walk slower for a moment (player/movement.js).
function slowPlayer(factor, seconds) {
  player.slowTo = factor;
  player.slowFor = Math.max(player.slowFor || 0, seconds);
}
export const runAlong = (h, t) => ({
  x: h.x + Math.cos(h.angle) * Math.min(h.len, t * PHANTOM.speed),
  y: h.y + Math.sin(h.angle) * Math.min(h.len, t * PHANTOM.speed),
});
const SOUNDS = { rime: 'frost', shard: 'iceSpike', freeze: 'deepFreeze', phantom: 'dash', chain: 'chain', howl: 'spiritRoar' };
// How long each lasts after it strikes; a phantom runs its own length.
const LASTS = { rime: 4.5, shard: 2.4, freeze: 1.1, howl: 0.5, chain: CHAIN.lasts + 0.6 };
export function tickAncientHazards(dt) {
  const list = ancient.hazards;
  for (let i = list.length - 1; i >= 0; i--) {
    const h = list[i],
      waiting = h.age < h.wait;
    h.age += dt;
    const t = h.age - h.wait;
    if (t < 0) continue;
    if (waiting) {
      gameSfx(SOUNDS[h.kind]);
      if (h.kind === 'freeze' || h.kind === 'howl') shakeAtLeast(16);
    }
    let over = t > (h.kind === 'phantom' ? (h.len || 0) / PHANTOM.speed + 0.35 : LASTS[h.kind]);
    if (h.kind === 'chain') over ||= tickChain(h, t, waiting);
    else
      forEachHittable(() => {
        const d = Math.hypot(player.x - h.x, player.y - h.y);
        if (h.kind === 'freeze') {
          if (!waiting || Math.hypot(player.x - den.x, player.y - den.y) > den.r + 200) return;
          if (h.safe.some((s) => Math.hypot(player.x - s.x, player.y - s.y) < s.r + player.r * 0.5)) return;
          if (hit(h, 'FROZEN SOLID')) slowPlayer(0.3, 1.4);
          return;
        }
        if (player.inv > 0) return;
        if (h.kind === 'rime') {
          const diff = Math.atan2(player.y - h.y, player.x - h.x) - h.gap;
          if (
            Math.abs(d - rimeRadius(h)) < 13 + player.r * 0.55 &&
            Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff))) > RIME_HALF
          )
            hit(h, 'RIME TIDE');
        } else if (h.kind === 'howl') {
          if (!waiting || d > HOWL.reach + player.r * 0.5 || !hit(h, 'TOO CLOSE TO THE ANCIENT ONE')) return;
          const a = d > 0.01 ? Math.atan2(player.y - h.y, player.x - h.x) : Math.atan2(den.y - h.y, den.x - h.x);
          moveEntityBy(Math.cos(a), Math.sin(a), Math.max(155, HOWL.reach + 35 - d));
        } else if (h.kind === 'shard') {
          const x = h.x + Math.cos(h.angle) * SHARD_SPEED * t,
            y = h.y + Math.sin(h.angle) * SHARD_SPEED * t;
          if (Math.hypot(player.x - x, player.y - y) < SHARD_R + player.r) hit(h, 'ICE SHARD');
        } else if (t * PHANTOM.speed < h.len) {
          const at = runAlong(h, t);
          if (Math.hypot(player.x - at.x, player.y - at.y) < PHANTOM.half + player.r * 0.6)
            hit(h, 'A PHANTOM CUB RUNS THROUGH YOU');
        }
      });
    if (over) list.splice(i, 1);
  }
}
// Pushed in small steps, so nobody ends up behind a wall.
function moveEntityBy(dx, dy, distance) {
  for (let i = 0; i < 10; i++) {
    if(ledgeRisk(0,dx,dy,true))break;
    moveEntity(player, (dx * distance) / 10, (dy * distance) / 10);
  }
}
// Returns true when the chain is gone. Everyone sees it; only its own player is slowed and hurt by it.
function tickChain(h, t, starts) {
  const s = slotById(h.pid);
  if (!s || s.sim.dead) return true;
  const d = spaceDistance(s.avatar, h);
  if (starts) h.holds = d < CHAIN.catches && canReach(h, s.avatar);
  if (!h.holds) return t > 0.5;
  if (d > CHAIN.breaks || !canReach(h, s.avatar)) {
    burst(s.avatar.x, s.avatar.y, '#9fe4ff', 14);
    gameSfx('iceSpike');
    return true;
  }
  if (!s.remote)
    asPlayer(s, () => {
      slowPlayer(CHAIN.slowTo, 0.1);
      if (t > CHAIN.lasts) hit(h, 'THE CHAINS CRUSH YOU · RUN TO BREAK THEM');
    });
  return t > CHAIN.lasts;
}
function addHazard(kind, x, y, wait, extra) {
  ancient.hazards.push(spawnHazard({ kind, x, y, wait, age: 0, dmg: DAMAGE[kind] * BOSS_DAMAGE, ...extra }));
}

// ---- The fight -------------------------------------------------------------------------------------------
export function updateAncient(dt) {
  const m = ancient;
  if (m.state === 'waiting' && (m.left -= dt) <= 0) {
    m.state = 'quiet';
    matriarchLeaves();
  }
  if (m.state !== 'farewell' && m.state !== 'fighting') return;
  if (m.state === 'farewell') updateFarewell(dt);
  else {
    m.t += dt;
    watchPlayers(dt);
    adjustDen([spirit()]);
    tickAncientHazards(dt);
    // The living cubs flee into the cave.
    for (const c of m.cubs) if (!c.ghost && !c.gone) c.gone = walk(c, den.x, den.y - den.r - 10, 230, dt);
  }
  const someone = alivePlayers().some((s) => Math.hypot(s.avatar.x - den.x, s.avatar.y - den.y) < den.r + 260);
  m.outside = someone ? 0 : m.outside + dt;
  if (m.outside > 3) {
    resetAncient();
    toast('THE ANCIENT ONE WAITS BESIDE HER BODY');
  }
}
export function resetAncient() {
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].ancientMob) enemies.splice(i, 1);
  ancient.hazards.length = 0;
  if (ancient.state !== 'farewell' && ancient.state !== 'fighting') return;
  ancient.state = 'waiting';
  ancient.left = RETRY_FOR;
}
function challengeAgain() {
  if (encounterActive()) fightBusyToast();
  else awaken(true);
}
function ancientKill(e) {
  // A lingering hit can land during the three-second grace period after the last fighter falls.
  const winners = participants(e);
  if (!winners.length) return resetAncient();
  Object.assign(ancient, { state: 'quiet', body: null, cubs: [] });
  ancient.hazards.length = 0;
  matriarchLeaves();
  for (const winner of winners)
    asPlayer(winner, () => {
      bossRelic('matriarch', e);
      gainXp(75);
      grantCurrency('coin', 45);
      grantCurrency('frostCrystal', 16);
      const first = !progress().skyborne;
      progress().skyborne = true;
      burst(player.x, player.y, '#7fd0ff', 40);
      toast(first ? 'BREATH OF THE ANCIENT ONE · WINGS UNLOCKED · SEE FLIGHT CONTROLS' : 'THE ANCIENT ONE RESTS');
    });
  burst(e.x, e.y, '#8fd8ff', 60);
  shakeAtLeast(26);
  gameSfx('victory');
}
export function updateAncientMob(e, dt) {
  const ai = e.ai,
    target = nearestAlive(e).avatar,
    d = Math.hypot(target.x - e.x, target.y - e.y),
    angle = Math.atan2(target.y - e.y, target.x - e.x),
    weak = e.hp < e.max * 0.45,
    tempo = weak ? 1.25 : 1;
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  e.actT += dt;
  for (const k of ['shards', 'chains', 'freeze', 'phantoms', 'howl', 'rime']) ai[k] -= dt * tempo;
  // The proximity check also runs during long casts. Leave an already announced ice pattern intact.
  if (d < HOWL.near && ai.howl <= 0) {
    ai.howl = 2.45;
    addHazard('howl', e.x, e.y, HOWL.wait);
    if (e.act === 'walk') act(e, 'howl', HOWL.wait + 0.34);
    gameSfx('warning');
    return;
  }
  const off = Math.atan2(Math.sin(angle - e.face), Math.cos(angle - e.face));
  if (e.act !== 'howl') e.face += Math.max(-2.6 * dt, Math.min(2.6 * dt, off));
  if (e.act !== 'walk') {
    if (e.actT < e.actFor) return;
    act(e, 'walk', 0);
    ai.next = 0.5 / tempo;
  }
  if (ancient.hazards.some((h) => h.kind === 'howl' && h.age < h.wait)) return;
  if (d > 360) {
    walk(e, target.x, target.y, 70, dt);
    keepInArena(e, 130);
  }
  if ((ai.next -= dt) > 0) return;
  if (ai.freeze <= 0 && !ancient.hazards.some((h) => h.kind === 'phantom')) return frozenTime(e, weak);
  if (ai.phantoms <= 0 && !ancient.hazards.some((h) => h.kind === 'freeze')) {
    ai.phantoms = 10;
    phantomCubs([], PHANTOM.warn);
    act(e, 'call', 0.9);
    return;
  }
  if (ai.chains <= 0) return ghostlyChains(e);
  if (ai.rime <= 0 && !ancient.hazards.some((h) => h.kind === 'freeze' || h.kind === 'phantom' || h.kind === 'chain')) {
    const middle = gapLine(e, target, 1.1),
      side = firstSide();
    for (let i = 0; i < 3; i++)
      addHazard('rime', e.x, e.y, 1.15 + i * 0.99, { gap: middle + side * (i % 2 ? -0.36 : 0.36), order: i + 1 });
    ai.rime = 15;
    ai.freeze = Math.max(ai.freeze, 7);
    ai.chains = Math.max(ai.chains, 6);
    ai.phantoms = Math.max(ai.phantoms, 6);
    act(e, 'call', 3.4);
    gameSfx('warning');
    toast('RIME TIDE · STRAFE THROUGH THE GREEN GAPS');
    return;
  }
  if (ai.shards <= 0) iceShards(e, target, tempo);
}
// Aimed at where the player will be when they arrive.
function iceShards(e, target, tempo) {
  const wait = 0.4 / tempo;
  let aim = target;
  for (let i = 0; i < 2; i++) aim = ahead(target, wait + Math.hypot(aim.x - e.x, aim.y - e.y) / SHARD_SPEED, den);
  const angle = Math.atan2(aim.y - e.y, aim.x - e.x);
  e.ai.shards = 1.28;
  for (const off of [-0.17, 0, 0.17])
    addHazard('shard', e.x + Math.cos(angle + off * 3) * 70, e.y + Math.sin(angle + off * 3) * 70, wait + Math.abs(off) * 0.36, {
      angle: angle + off,
    });
  act(e, 'shards', wait + 0.25);
}
function ghostlyChains(e) {
  e.ai.chains = 11;
  for (const s of alivePlayers())
    if (Math.hypot(s.avatar.x - den.x, s.avatar.y - den.y) < den.r + 200)
      addHazard('chain', s.avatar.x, s.avatar.y, 0.85, { pid: s.id });
  act(e, 'call', 0.8);
  gameSfx('warning');
}
// Time to reach a safe zone is never short: the nearest one is at most this far away.
const REACHABLE = PLAYER_WALK_SPEED * CHAIN.slowTo * (FREEZE.wait - 1.4);
function frozenTime(e, weak) {
  const safe = [],
    clear = (x, y, apart) =>
      Math.hypot(x - den.x, y - den.y) < den.r - 95 &&
      Math.hypot(x - e.x, y - e.y) > HOWL.reach + FREEZE.safe + 20 &&
      safe.every((s) => Math.hypot(x - s.x, y - s.y) > apart);
  const place = (from, near, far) => {
    for (let i = 0; i < 96; i++) {
      const a = simRng() * 6.283,
        r = i < 65 ? near + simRng() * (far - near) : far,
        x = from.x + Math.cos(a) * r,
        y = from.y + Math.sin(a) * r;
      if (clear(x, y, 190)) return safe.push({ x: Math.round(x), y: Math.round(y), r: FREEZE.safe });
    }
  };
  for (const s of alivePlayers()) {
    const p = s.avatar;
    if (Math.hypot(p.x - den.x, p.y - den.y) > den.r + 45) continue;
    if (safe.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < REACHABLE)) continue;
    if (place(p, 170, REACHABLE)) continue;
    // A player pinned between spirit and rim needs a pocket reachable even while chained.
    for (let i = 0; i < 96; i++) {
      const a = (i * 2 * Math.PI) / 96,
        x = p.x + Math.cos(a) * (REACHABLE + 29),
        y = p.y + Math.sin(a) * (REACHABLE + 29);
      if (clear(x, y, 80)) {
        safe.push({ x, y, r: FREEZE.safe });
        break;
      }
    }
  }
  while (safe.length < 2 && place(den, 0, den.r - 100));
  // Somebody in a corner with no room nearby: the point of the ice closest to them that is clear.
  if (!safe.length) safe.push({ x: den.x + (den.x > e.x ? 1 : -1) * 400, y: den.y, r: FREEZE.safe });
  e.ai.freeze = 17;
  addHazard('freeze', den.x, den.y, FREEZE.wait, { safe });
  if (weak) {
    e.ai.phantoms = 10;
    phantomCubs(safe, FREEZE.wait * 0.45);
  }
  act(e, 'freeze', FREEZE.wait);
  gameSfx('timeStops');
  toast('FROZEN TIME · REACH THE LIGHT');
}
// Two spirits, one path each, crossing near a player and never touching a safe zone. On the way each throws two ice
// shards at random places.
function phantomCubs(safe, wait) {
  const near = alivePlayers().filter((s) => Math.hypot(s.avatar.x - den.x, s.avatar.y - den.y) < den.r);
  const aim = near.length ? ahead(near[Math.floor(simRng() * near.length)].avatar, 0.8, den) : den;
  for (let i = 0; i < 80; i++) {
    const spread = i * 6,
      x = aim.x + (simRng() - 0.5) * spread,
      y = aim.y + (simRng() - 0.5) * spread;
    if (Math.hypot(x - den.x, y - den.y) > den.r - 60) continue;
    const a = simRng() * 6.283,
      paths = [a, a + 1.57 + (simRng() - 0.5) * 0.9].map((angle) => across(x, y, angle));
    if (!paths.every((p) => safe.every((s) => fromPath(p, s) > s.r + PHANTOM.half + 14))) continue;
    paths.forEach((p, k) => {
      const starts = wait + k * 0.25;
      addHazard('phantom', p.x, p.y, starts, { angle: p.angle, len: p.len, gift: k ? 'fury' : 'frost' });
      for (const along of [0.3, 0.65]) phantomShard(p, starts, p.len * (along + (simRng() - 0.5) * 0.2), safe);
    });
    return;
  }
}
function phantomShard(p, starts, along, safe) {
  const x = p.x + Math.cos(p.angle) * along,
    y = p.y + Math.sin(p.angle) * along;
  for (let i = 0; i < 96; i++) {
    const a = simRng() * 6.283,
      r = Math.sqrt(simRng()) * den.r,
      angle = Math.atan2(den.y + Math.sin(a) * r - y, den.x + Math.cos(a) * r - x);
    if (safe.some((s) => fromPath({ x, y, angle, len: den.r * 2 }, s) < s.r + SHARD_R + 20)) continue;
    addHazard('shard', x, y, starts + along / PHANTOM.speed, { angle, cub: true });
    return;
  }
}
// The line through (x, y) from rim to rim of the arena.
function across(x, y, angle) {
  const dx = Math.cos(angle),
    dy = Math.sin(angle),
    along = (den.x - x) * dx + (den.y - y) * dy,
    aside = Math.hypot(x + dx * along - den.x, y + dy * along - den.y),
    half = Math.sqrt(Math.max(0, den.r * den.r - aside * aside));
  return { x: x + dx * (along - half), y: y + dy * (along - half), angle, len: half * 2 };
}
function fromPath(p, o) {
  const dx = Math.cos(p.angle),
    dy = Math.sin(p.angle),
    t = Math.max(0, Math.min(p.len, (o.x - p.x) * dx + (o.y - p.y) * dy));
  return Math.hypot(p.x + dx * t - o.x, p.y + dy * t - o.y);
}

export const ancientFight = {
  id: 'ancient',
  busy: () => ancient.state === 'farewell' || ancient.state === 'fighting',
  reset: resetAncient,
  update: updateAncient,
  owns: (e) => !!e.ancientMob,
  updateMob: updateAncientMob,
  kill: ancientKill,
  state: ancient,
  syncSkip: ['hazards'],
  hazards: () => [['A', ancient.hazards]],
  guestTick: tickAncientHazards,
  everywhere: true,
  storm: true,
  cage: () => (ancientFight.busy() ? den : null),
  hint: () =>
    ancient.state === 'waiting' && Math.hypot(player.x - ancient.body.x, player.y - ancient.body.y) < 170
      ? 'E · FACE THE ANCIENT ONE'
      : '',
  start: challengeAgain,
  bar() {
    const e = spirit();
    return e
      ? {
          title: 'THE ANCIENT ONE',
          status: `${e.hp < e.max * 0.45 ? 'THE LAST WINTER' : 'SPIRIT OF THE FIRST BEAR'} · ${Math.ceil(e.hp).toLocaleString()} / ${e.max.toLocaleString()} HP · TAKES ${Math.round(e.takes * 100)}%${ancient.hazards.some((h) => h.kind === 'howl' && h.age < h.wait) ? ' · MOVE OUT' : ''}`,
          share: e.hp / e.max,
          spirit: true,
        }
      : null;
  },
  marks: () => (ancient.state === 'quiet' ? [] : [[ancient.body.x, ancient.body.y, '#7fd0ff', 4]]),
};
