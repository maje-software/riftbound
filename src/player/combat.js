// Damage dealt: blade contact, spell damage, crits, aggro, killing an enemy.
import { awardTreasure } from '../items/gear.js';
import { fieldSource } from '../items/fieldTreasures.js';
import { huntSource } from '../items/hunts.js';
import { recordHunt } from '../items/heirlooms.js';
import { mechDamage } from '../world/helix.js';
import { claimEmber } from './rush.js';
import { assistsFor, engageEnemy } from './assists.js';
import { setPowers, itemPower, recovery } from '../items/powers.js';
import { tierSets } from '../items/sets.js';
import { wears } from '../items/loadout.js';
import { noteTitanHit } from '../encounters/titan.js';
import { defendSquad } from '../enemies/tactics.js';
import { findEvidence } from '../items/field.js';
import { wielded } from './cues.js';
import { heightOf, canReach, closeEnough } from '../combat/altitude.js';
import { gear, asPlayer, curSlot, player, minions, skills, slots, state } from '../core/state.js';
import { FLASH, HOURGLASS, RATES } from './buffs.js';
import { mayAct } from './ready.js';
import { flashFx, poison, slow } from './strike.js';
import { awake } from '../enemies/rest.js';
import { trialStrike } from '../encounters/boons.js';
import { BLADE_HIT_INTERVAL } from '../core/constants.js';
import { addDamageNumber, bossSay, burst, gameSfx, reporting } from '../core/events.js';
import { segmentHitsCircle } from '../core/math.js';
import { alivePlayers, participants } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { fightOf } from '../encounters/fights.js';
import { recordMonkeyKill, ritual } from '../encounters/ritual.js';
import { rally } from '../enemies/garrisons.js';
import { respawnOf } from '../enemies/mobs.js';
import { damageCow } from '../enemies/cows.js';
import { spawnLoot } from '../items/loot.js';
import { faithGives } from './faith.js';
import { airborne } from './flight.js';
import { receiveHealing } from './healing.js';
import { fought } from './mounts.js';
import { classOf } from './origins.js';
import { combatPower, killXp, recoveryTime, statTotals, setPieces } from './progress.js';
import { talentGives } from './talents.js';
import { killCounts } from '../quests/journey.js';
import { dens, onBellFloor, warming } from '../world/bellCaves.js';
import { cows } from '../world/map.js';

// Test the owner at impact too. A projectile, companion or lingering field can
// reach into the arena while its player is still safe on the entrance stair.
const inFight = (e, avatar) => e.kind !== 'hearthwyrm' || (!warming(e) && onBellFloor(dens[2], avatar));

// A kill counts for the tasks and the god of everybody who is near. (Elites and residents: their own files do it.)
function countKill(en) {
  // Adjacent instances can be closer than the party radius. Preserve the killer's
  // credit even if a delayed hit landed after they moved away.
  const nearby = participants(en);
  if (!state.dead && !nearby.includes(curSlot)) nearby.push(curSlot);
  for (const s of nearby)
    if (inFight(en, s.avatar))
      asPlayer(s, () => {
        killCounts(en);
        findEvidence(en);
      });
}
export function defeatEnemy(en, bySoldier = false) {
  if (en.hp <= 0 && !en.rewarded) {
    en.hp = 0;
    en.rewarded = true;
    claimEmber(en);
    if (en.kind !== 'elite' && en.kind !== 'resident') countKill(en);
    en.respawn = respawnOf(en);
    const fight = fightOf(en);
    if (fight) {
      reporting(fight, en, () => fight.kill(en));
      return;
    }
    if (en.sami) reporting(null, en, () => bossSay('SAMI', 'Bury me… downwind.'));
    const xp = en.sami ? 45 : undefined;
    killXp(en, xp);
    // Read the assist ledger once. The soldiers' fallback owner is not a player kill.
    const source = bySoldier ? undefined : huntSource(en);
    for (const ally of assistsFor(en))
      if (inFight(en, ally.avatar))
        asPlayer(ally, () => {
          killXp(en, xp);
          if (source) recordHunt(source);
        });
    spawnLoot(en);
    const sourceId = bySoldier ? undefined : fieldSource(en);
    if (sourceId) awardTreasure(sourceId, en);
    if (source) recordHunt(source);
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
  if (!classOf().melee || player.fallT) return;
  player.bladeTick = Math.max(0, player.bladeTick - dt);
  player.bladeDrill = Math.max(0, player.bladeDrill - dt);
  if (
    player.bladeTick > 0 ||
    (player.classId === 'shadowstalker' && player.stealthUntil > state.time) ||
    airborne() ||
    !mayAct() ||
    ritual.state === 'summoning' // the god beneath is only just rising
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
  for (const e of awake()) check(e);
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
    player.gyreUntil = state.time + FLASH.gyre;
    for (let j = 1; j < 5; j++) state.skillCooldowns[j] = Math.max(0, (state.skillCooldowns[j] || 0) - 1);
    burst(player.x, player.y, '#8adcf8', 10);
  }
  if (wears(gear, 'trinket', 'hourglass') && !target.practice && everyHit('hourHits', 13) && !(player.hourReady > state.time)) {
    player.hourReady = state.time + HOURGLASS;
    if (player.sigReady > state.time) player.sigReady = Math.max(state.time, player.sigReady - 1.3);
    player.barrier = Math.max(player.barrierUntil > state.time ? player.barrier || 0 : 0, player.max * 0.1);
    player.barrierUntil = Math.max(player.barrierUntil || 0, state.time + 3);
    gameSfx('bell2');
    burst(player.x, player.y - 22, '#ffda89', 13);
  }
  if (wears(gear, 'trinket', 'coral') && everyHit('coralHits', 10)) {
    const origin = player;
    origin.coralUntil = state.time + FLASH.coral;
    for (const slot of slots)
      if (slot.avatar.hp > 0 && closeEnough(origin, slot.avatar, 320, 'heal'))
        asPlayer(slot, () => {
          receiveHealing(player.max * 0.05);
          burst(player.x, player.y, '#ff9679', 13);
        });
  }
}
// The host keeps counters per owner and named power. Identical weapons share
// their counter. Swapping items never clears a cooldown or transfers charges.
function chargedPowers() {
  const name = gear.head?.set;
  const set = name && tierSets.get(name);
  const full = set && (!set.order || set.order === player.classId) && setPieces(name) === set.size && setPowers[set.style];
  const main = itemPower(gear.mainhand);
  const off = gear.offhand?.weapon && itemPower(gear.offhand);
  const charm = itemPower(gear.trinket);
  const otherCharm = itemPower(gear.trinket2);
  if (!full && !main && !off && !charm && !otherCharm) return;
  const counters = (curSlot.powerCounters ??= new Map());
  const ready = [];
  for (const power of [full, main, off !== main && off, charm, otherCharm !== charm && otherCharm]) {
    if (!power) continue;
    let c = counters.get(power);
    if (!c) counters.set(power, (c = { power, hits: 0, ready: 0 }));
    if (c.ready <= state.time) ready.push(c);
  }
  return ready;
}
function landPower(c, t) {
  const p = c.power;
  if (++c.hits < p.every) return;
  c.hits = 0;
  c.ready = state.time + recovery;
  flashFx(setPowers[p.style] === p ? 'insignia' : 'legendHit', t.x, t.y, 46, 0.51, {
    z: heightOf(t),
    emblem: p.style,
    pid: curSlot.id,
  });
  if (p.style === 'kestrel') gameSfx('kestrelHit');
  switch (p.effect) {
    case 'banner':
      state.skillCooldowns[2] = Math.max(0, (state.skillCooldowns[2] || 0) - p.amount);
      break;
    case 'vigil':
      for (const m of minions)
        if (m.pid === curSlot.id && m.source === 'dead' && m.life > 0 && m.life < 25) m.life = Math.min(25, m.life + p.amount);
      break;
    case 'trinity':
      player.barrier = Math.max(player.barrierUntil > state.time ? player.barrier || 0 : 0, player.max * 0.12);
      player.barrierUntil = Math.max(player.barrierUntil || 0, state.time + 4);
      player.energy = Math.min(100, player.energy + 9);
      for (let i = 1; i < 5; i++) state.skillCooldowns[i] = Math.max(0, (state.skillCooldowns[i] || 0) - 1);
      gameSfx('helix-puzzle');
      break;
    case 'guard':
      player.barrier = Math.max(player.barrierUntil > state.time ? player.barrier || 0 : 0, player.max * 0.08);
      player.barrierUntil = Math.max(player.barrierUntil || 0, state.time + 4);
      break;
    case 'snare':
      if (t.hp > 0) slow(t, p.amount ?? 3);
      break;
    case 'venom':
      poison(t, player.shotDamage * 0.2, 4);
      break;
    case 'scorch':
      poison(t, player.shotDamage * 0.32, 3);
      if (t.hp > 0) t.emberUntil = Math.max(t.emberUntil || 0, state.time + 3);
      break;
    case 'rewind':
      for (let i = 1; i < 5; i++) state.skillCooldowns[i] = Math.max(0, (state.skillCooldowns[i] || 0) - 1.5);
      break;
    case 'siphon':
      receiveHealing(player.max * 0.05);
      break;
    case 'pulse': {
      const origin = player;
      for (const s of alivePlayers())
        if (origin === s.avatar || closeEnough(origin, s.avatar, 330, 'heal')) {
          asPlayer(s, () => receiveHealing(player.max * (p.amount ?? 0.04)));
        }
      break;
    }
    case 'ember':
      player.energy = Math.min(100, player.energy + (p.amount ?? 12));
      break;
    case 'signature':
      if (player.sigReady > state.time) player.sigReady = Math.max(state.time, player.sigReady - 2);
      break;
    case 'rush':
      if (player.artReady > state.time) player.artReady = Math.max(state.time, player.artReady - 2);
      break;
    case 'edge':
      player.edges = Math.min(5, (player.edgeUntil > state.time ? player.edges || 0 : 0) + (p.amount ?? 2));
      player.edgeUntil = state.time + 10;
      break;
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
export function dealSpellDamage(target, amount, skillIndex, source = skillIndex, primary = false) {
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
  // Increase this impact before the normal encounter defenses and damage cap.
  // Resolve the counter only after the hit lands. No extra strike or recursive kill.
  const powers = amount > 0 && player.hp > 0 && !target.practice && source !== 'dot' ? chargedPowers() : null;
  const baseImpact = amount;
  if (powers) for (const p of powers) if (p.hits + 1 === p.power.every) amount += (p.power.bonus / 100) * baseImpact;
  amount = criticalDamage(amount, bonuses) * (target.takes || 1);
  const crit = lastCrit;
  if (target.arenaMob) amount = trialStrike(target, amount);
  if (target.outpost != null && amount > 0) amount = defendSquad(target, amount, source);
  if (target.kind === 'helixMech') amount = mechDamage(target, amount);
  const dealt = Math.max(0, target.practice ? amount : Math.min(amount, target.hp));
  if (dealt <= 0) return 0;
  engageEnemy(target);
  aggroMobOnDamage(target);
  if (target.hidden) target.hidden = false;
  if (target.practice) target.received += dealt;
  else target.hp -= dealt;
  if (target.kind === 'riftTitan') noteTitanHit(target);
  if (player.hp > 0 && bonuses.leech > 0) receiveHealing((dealt * bonuses.leech) / 100);
  if (powers) for (const p of powers) landPower(p, target);
  trinketHits(target);
  if (pulse && player.hp > 0) {
    player.pearlUntil = state.time + FLASH.pearl;
    receiveHealing(player.max * 0.06);
    burst(player.x, player.y, '#9ffbef', 33);
    gameSfx('heal');
  }
  noteDamage(dealt, source);
  target.hit = 0.16;
  fought();
  const thirst = faithGives('leech');
  if (thirst) receiveHealing(Math.min(player.max * 0.01, (dealt * thirst) / 100));
  if (player.leechUntil > state.time) receiveHealing(Math.min(RATES.leechMost, dealt * RATES.leech));
  const leech = talentGives('leech');
  if (leech) receiveHealing(Math.min(player.max * 0.02, (dealt * leech) / 100));
  // Talents: a critical hit leaves a bleed (rot, burn) over 4 s, unless something stronger already eats at it.
  const bleed = crit && talentGives('bleed');
  if (bleed && target.hp > 0) poison(target, (dealt * bleed) / 100 / 4, 4);
  addDamageNumber({
    x: target.x,
    y: target.y - (target.r || 18) - 5,
    z: heightOf(target),
    hitY: target.y,
    primary: primary || undefined,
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
  if (player.bannerUntil > state.time) d *= RATES.bannerDeals; // standing in a War Banner
  lastCrit = simRng() < Math.min(0.65, Math.max(0, bonuses.crit / 100));
  return lastCrit ? d * (1.6 + talentGives('critDmg') / 100) : d;
}
