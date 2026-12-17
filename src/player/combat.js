// Damage dealt: blade contact, spell damage, crits, aggro, killing an enemy.
import { BLADE_HIT_INTERVAL } from '../core/constants.js';
import { addDamageNumber, burst, gameSfx, toast } from '../core/events.js';
import { segmentHitsCircle } from '../core/math.js';
import { alivePlayers } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, curSlot, player, skills, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { fightOf } from '../encounters/fights.js';
import { recordMonkeyKill, ritual } from '../encounters/ritual.js';
import { finishWarden } from '../encounters/warden.js';
import { damageCow } from '../enemies/cows.js';
import { spawnLoot } from '../items/loot.js';
import { tonicGives } from '../items/tonics.js';
import { faithGives, pleases } from './faith.js';
import { airborne } from './flight.js';
import { fought } from './mounts.js';
import { classOf } from './origins.js';
import { UNBURNT, gainSkillXp, killXp, setPieces, statTotals } from './progress.js';
import { killCounts } from '../quests/journey.js';
import { boss, cows, enemies } from '../world/map.js';

// A kill counts for the tasks and the god of everybody who is near. (Soldiers and elites: their own files do it.)
function countKill(en) {
  for (const s of alivePlayers())
    if (s === curSlot || Math.hypot(s.avatar.x - en.x, s.avatar.y - en.y) < 900)
      asPlayer(s, () => {
        killCounts(en);
        pleases('kill');
      });
}
export function defeatEnemy(en) {
  if (en.hp <= 0 && !en.rewarded) {
    en.hp = 0;
    en.rewarded = true;
    if (en.kind !== 'soldier' && en.kind !== 'elite') countKill(en);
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
    toast('HOLLOW CREATURE DISPELLED');
    gameSfx('kill');
    if (en.kind === 'dogmonkey') recordMonkeyKill();
  }
}
// Can a player's attack hit this enemy? Not when it is burrowed, nor a soldier who isn't their enemy.
export const canHit = (e) => e.hp > 0 && !e.buried && !e.friend;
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
  if (!classOf().melee) return;
  player.bladeTick = Math.max(0, player.bladeTick - dt);
  player.bladeDrill = Math.max(0, player.bladeDrill - dt);
  if (
    player.bladeTick > 0 ||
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
    if (!canHit(e) || Math.abs(e.x - x) > 150 || Math.abs(e.y - y) > 150) return;
    if (segmentHitsCircle(ax, ay, bx, by, e.x, e.y, (e.r || 25) + 5)) hits.push(e);
  }
  for (const e of enemies) check(e);
  for (const cow of cows) check(cow);
  if (boss.alive) check(boss);
  if (!hits.length) {
    player.bladeTick = 0.055;
    return;
  }
  player.bladeTick = BLADE_HIT_INTERVAL;
  player.bladeDrill = 0.23;
  const damage = bladeContactDamage(hits.length) * classOf().melee;
  gameSfx('icegrind');
  for (const e of hits) {
    if (e.hp <= 0) continue;
    if (cows.includes(e)) damageCow(e, damage, 0);
    else if (e === boss) {
      const dealt = Math.min(e.hp, damage);
      e.hp -= dealt;
      e.hit = 0.16;
      addDamageNumber({
        x: e.x,
        y: e.y - (e.r || 25) - 5,
        text: String(Math.round(dealt)),
        life: 0.62,
        max: 0.62,
        vy: -42,
        flash: 0.12,
      });
      gainSkillXp(0, 2);
      if (e.hp <= 0) {
        finishWarden();
      }
    } else {
      dealSpellDamage(e, damage, 0);
      if (e.hp <= 0) defeatEnemy(e);
    }
    burst(e.x, e.y, player.bloodWeapon ? '#ff5274' : '#cb8aff', 3);
  }
}
function aggroMobOnDamage(target) {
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
export function dealSpellDamage(target, amount, skillIndex) {
  if (target.buried || target.friend) return 0;
  amount = criticalDamage(amount) * (target.takes || 1);
  const dealt = Math.max(0, Math.min(amount, target.hp));
  if (dealt <= 0) return 0;
  gameSfx('hit');
  aggroMobOnDamage(target);
  target.hp -= dealt;
  target.hit = 0.16;
  fought();
  const thirst = faithGives('leech');
  if (thirst) player.hp = Math.min(player.max, player.hp + Math.min(player.max * 0.01, (dealt * thirst) / 100));
  if (player.leechUntil > state.time) player.hp = Math.min(player.max, player.hp + Math.min(10, dealt * 0.09));
  addDamageNumber({
    x: target.x,
    y: target.y - (target.r || 18) - 5,
    text: String(Math.round(dealt)),
    life: 0.62,
    max: 0.62,
    vy: -42,
    flash: 0.12,
  });
  gainSkillXp(skillIndex, 2);
  return dealt;
}
export function criticalDamage(d) {
  d *= 1 + (faithGives('attack') + tonicGives('attack') + (setPieces(UNBURNT) >= 6 ? 15 : 0)) / 100;
  if (player.bannerUntil > state.time) d *= 1.2; // standing in a War Banner
  return simRng() < Math.min(0.65, Math.max(0, statTotals().crit / 100)) ? d * 1.6 : d;
}
export function hitWarden(d, i) {
  if (!boss.alive) return;
  const dealt = Math.min(boss.hp, criticalDamage(d));
  boss.hp -= dealt;
  boss.hit = 0.16;
  gainSkillXp(i, 2);
  addDamageNumber({ x: boss.x, y: boss.y - 45, text: String(Math.round(dealt)), life: 0.62, max: 0.62, vy: -42, flash: 0.12 });
  if (boss.hp <= 0) finishWarden();
}
