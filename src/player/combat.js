// Damage dealt: blade contact, spell damage, crits, aggro, killing an enemy.
import { wears } from '../items/loadout.js';
import { noteTitanHit } from '../encounters/titan.js';
import { defendSquad } from '../enemies/tactics.js';
import { findEvidence } from '../items/field.js';
import { wielded } from './cues.js';
import { heightOf, canReach, closeEnough } from '../combat/altitude.js';
import { gear, asPlayer, curSlot, player, skills, slots, state } from '../core/state.js';
import { trialStrike } from '../encounters/boons.js';
import { BLADE_HIT_INTERVAL } from '../core/constants.js';
import { addDamageNumber, burst, gameSfx } from '../core/events.js';
import { segmentHitsCircle } from '../core/math.js';
import { alivePlayers } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { blood } from '../encounters/blood.js';
import { fightOf } from '../encounters/fights.js';
import { recordMonkeyKill, ritual } from '../encounters/ritual.js';
import { rally } from '../enemies/garrisons.js';
import { damageCow } from '../enemies/cows.js';
import { spawnLoot } from '../items/loot.js';
import { faithGives, pleases } from './faith.js';
import { airborne } from './flight.js';
import { receiveHealing } from './healing.js';
import { fought } from './mounts.js';
import { classOf } from './origins.js';
import { combatPower, killXp, recoveryTime, statTotals } from './progress.js';
import { talentGives } from './talents.js';
import { killCounts } from '../quests/journey.js';
import { dens, onBellFloor } from '../world/aerie.js';
import { cows, enemies } from '../world/map.js';

// Test the owner at impact too. A projectile, companion or lingering field can
// reach into the arena while its player is still safe on the entrance stair.
const inFight = (e, avatar) => e.kind !== 'hearthwyrm' || onBellFloor(dens[2], avatar);

// A kill counts for the tasks and the god of everybody who is near. (Soldiers and elites: their own files do it.)
function countKill(en) {
  for (const s of alivePlayers())
    if (inFight(en, s.avatar) && (s === curSlot || Math.hypot(s.avatar.x - en.x, s.avatar.y - en.y) < 900))
      asPlayer(s, () => {
        killCounts(en);
        findEvidence(en);
        pleases('kill');
      });
}
export function defeatEnemy(en) {
  if (en.hp <= 0 && !en.rewarded) {
    en.hp = 0;
    en.rewarded = true;
    if (en.kind !== 'soldier' && en.kind !== 'elite' && en.kind !== 'resident') countKill(en);
    const fight = fightOf(en);
    if (fight) {
      en.respawn = 0;
      fight.kill(en);
      return;
    }
    en.respawn = en.kind === 'dogmonkey' ? 0 : en.respawnDelay || 9;
    killXp(en);
    spawnLoot(en);
    burst(en.x, en.y, '#a8fff0', 12);
    gameSfx('kill');
    if (en.kind === 'dogmonkey') recordMonkeyKill();
  }
}
// Can a player's attack hit this enemy? Not when it is burrowed, nor a soldier who isn't their enemy.
export const canHit = (e) => e.hp > 0 && !e.buried && !e.friend && inFight(e, player);
export function bladePose() {
  const swing = player.swordSwing / 0.24,
    progress = 1 - swing;
  const angle = swing > 0 ? player.swordAim + player.swingSide * (-1.05 + 2.1 * progress) : player.face - 0.48;
  const bob = Math.abs(Math.sin(player.walkCycle)) * 1.4 * player.walkBlend;
  return { angle, y: -state.rockHop - bob - 4 };
}
function bladeContactDamage(count) {
  const t = skills[0].talents;
  return count > 0 ? ((player.shotDamage + t[0] * 7 + t[2] * 5) * (1 + 0.2 * (count - 1))) / count : 0;
}
export function updateBladeContact(dt) {
  if (player.bloodDaze > state.time || player.fallT) return;
  if (!classOf().melee) return;
  player.bladeTick = Math.max(0, player.bladeTick - dt);
  player.bladeDrill = Math.max(0, player.bladeDrill - dt);
  if (
    player.bladeTick > 0 ||
    (player.classId === 'shadowstalker' && player.stealthUntil > state.time) ||
    airborne() ||
    state.dead ||
    state.won ||
    !state.started ||
    state.talentsPaused ||
    blood.state === 'summoning' ||
    ritual.state === 'summoning'
  )
    return;
  const pose = bladePose(),
    c = Math.cos(pose.angle),
    sn = Math.sin(pose.angle),
    x = player.x,
    y = player.y + pose.y;
  const ax = x + 22 * c + 5 * sn,
    ay = y + 22 * sn - 5 * c,
    bx = x + 53 * c + 13 * sn,
    by = y + 53 * sn - 13 * c;
  const hits = [];
  function check(e) {
    if (Math.abs(e.x - x) > 150 || Math.abs(e.y - y) > 150 || !canHit(e)) return;
    if (segmentHitsCircle(ax, ay, bx, by, e.x, e.y, (e.r || 25) + 5) && canReach(player, e, 'melee')) hits.push(e);
  }
  for (const e of enemies) check(e);
  for (const cow of cows) check(cow);
  if (!hits.length) {
    player.bladeTick = 0.055;
    return;
  }
  // Contact cannot outrun a novice's actual swings. Retain the passive damage
  // ceiling so a high-haste build doesn't also double its free contact hits.
  player.bladeTick = Math.max(BLADE_HIT_INTERVAL, recoveryTime(0));
  player.bladeDrill = 0.23;
  const damage = bladeContactDamage(hits.length) * classOf().melee;
  for (const e of hits) {
    if (e.hp <= 0) continue;
    if (cows.includes(e)) damageCow(e, damage);
    else {
      dealSpellDamage(e, damage, 0);
      if (e.hp <= 0) defeatEnemy(e);
    }
    burst(e.x, e.y, player.bloodWeapon ? '#ff5274' : '#cb8aff', 3);
  }
}
function aggroMobOnDamage(target) {
  if (target?.outpost) rally(target.outpost);
  // Being hit overrides idle or return behaviour: the attacker becomes the mob's target.
  if (!target || !target.ai || target.hp <= 0) return;
  const ai = target.ai;
  if (ai.state !== 'combat') {
    ai.state = 'combat';
    ai.returnX = target.x;
    ai.returnY = target.y;
    ai.returnPatrolIndex = target.patrolIndex ?? target.homePatrolIndex ?? 0;
  }
}
// Counts the current player's hits under one name. True on every n-th.
const everyHit = (name, n) => !(player[name] = ((player[name] || 0) + 1) % n);
// Worn pieces that answer every so many hits.
function trinketHits(target) {
  if (player.hp <= 0) return;
  if (wears(gear, 'ring', 'gyre') && everyHit('gyreHits', 5)) {
    player.gyreUntil = state.time + 0.78;
    for (let j = 1; j < 5; j++) state.skillCooldowns[j] = Math.max(0, (state.skillCooldowns[j] || 0) - 1);
    burst(player.x, player.y, '#8adcf8', 10);
  }
  if (wears(gear, 'trinket', 'hourglass') && !target.practice && everyHit('hourHits', 13) && !(player.hourReady > state.time)) {
    player.hourReady = state.time + 13;
    if (player.sigReady > state.time) player.sigReady = Math.max(state.time, player.sigReady - 1.3);
    player.barrier = Math.max(player.barrierUntil > state.time ? player.barrier || 0 : 0, player.max * 0.1);
    player.barrierUntil = Math.max(player.barrierUntil || 0, state.time + 3);
    gameSfx('bell2');
    burst(player.x, player.y - 22, '#ffda89', 13);
  }
  if (wears(gear, 'trinket', 'coral') && everyHit('coralHits', 10)) {
    const origin = player;
    origin.coralUntil = state.time + 1;
    for (const slot of slots)
      if (slot.avatar.hp > 0 && closeEnough(origin, slot.avatar, 320, 'heal'))
        asPlayer(slot, () => {
          receiveHealing(player.max * 0.05);
          burst(player.x, player.y, '#ff9679', 13);
        });
  }
}
// The combat meter: everybody's damage since the party's fight began, and what the current player did it with.
function noteDamage(dealt, source) {
  // Avatar fields are part of the authoritative delta stream, including the guest's own avatar.
  let latest = null;
  for (const { avatar } of slots) if (avatar.combatTotal && (!latest || avatar.combatLast > latest.combatLast)) latest = avatar;
  const start = latest && state.time - latest.combatLast <= 7 ? latest.combatStart : state.time;
  if (player.combatStart !== start) {
    player.combatTotal = 0;
    curSlot.breakdown = {};
    player.combatStart = start;
  }
  player.combatLast = state.time;
  player.combatTotal += dealt;
  const log = (curSlot.breakdown ??= {});
  const key = source ?? 'other';
  log[key] = (log[key] || 0) + dealt;
}
export function dealSpellDamage(target, amount, skillIndex, source = skillIndex) {
  if (target.buried || target.friend || !inFight(target, player)) return 0;
  // Talents: more against held foes (stunned, slowed or frozen).
  if (target.stun > 0 || target.slow > 0) amount *= 1 + talentGives('stunned') / 100;
  const bonuses = statTotals();
  amount *= 1 + bonuses.damage / 100;
  let pulse = false;
  if (wears(gear, 'trinket', 'eclipse') && amount > 0 && everyHit('pearlHits', 8)) {
    pulse = true;
    amount *= 1.6;
  }
  amount = criticalDamage(amount, bonuses) * (target.takes || 1);
  const crit = lastCrit;
  if (target.arenaMob) amount = trialStrike(target, amount);
  if (target.outpost != null && amount > 0) amount = defendSquad(target, amount, source);
  const dealt = Math.max(0, target.practice ? amount : Math.min(amount, target.hp));
  if (dealt <= 0) return 0;
  aggroMobOnDamage(target);
  if (target.practice) target.received += dealt;
  else target.hp -= dealt;
  if (target.kind === 'riftTitan') noteTitanHit(target);
  if (player.hp > 0 && bonuses.leech > 0) receiveHealing((dealt * bonuses.leech) / 100);
  trinketHits(target);
  if (pulse && player.hp > 0) {
    player.pearlUntil = state.time + 0.92;
    receiveHealing(player.max * 0.06);
    burst(player.x, player.y, '#9ffbef', 33);
    gameSfx('heal');
  }
  noteDamage(dealt, source);
  target.hit = 0.16;
  fought();
  const thirst = faithGives('leech');
  if (thirst) receiveHealing(Math.min(player.max * 0.01, (dealt * thirst) / 100));
  if (player.leechUntil > state.time) receiveHealing(Math.min(10, dealt * 0.09));
  const leech = talentGives('leech');
  if (leech) receiveHealing(Math.min(player.max * 0.02, (dealt * leech) / 100));
  // Talents: a critical hit leaves a bleed (rot, burn) over 4 s, unless something stronger already eats at it.
  const bleed = crit && talentGives('bleed');
  if (bleed && target.hp > 0) {
    const dps = (dealt * bleed) / 100 / 4;
    if (!target.poison || target.poison.dps < dps) target.poison = { pid: curSlot.id, dps, left: 4, tick: 1 };
  }
  addDamageNumber({
    x: target.x,
    y: target.y - (target.r || 18) - 5,
    z: heightOf(target),
    hitY: target.y,
    crit,
    weapon: wielded(),
    classId: player.classId,
    angle: Math.atan2(target.y - player.y, target.x - player.x),
    fallen: target.hp <= 0,
    kind: target.kind,
    text: String(Math.round(dealt)),
    life: 0.62,
    max: 0.62,
    vy: -42,
    flash: 0.12,
  });
  return dealt;
}
let lastCrit = false; // whether the last criticalDamage() was a critical hit
export function criticalDamage(d, bonuses = statTotals()) {
  d *= 1 + combatPower() / 100;
  if (player.bannerUntil > state.time) d *= 1.2; // standing in a War Banner
  lastCrit = simRng() < Math.min(0.65, Math.max(0, bonuses.crit / 100));
  return lastCrit ? d * (1.6 + talentGives('critDmg') / 100) : d;
}
