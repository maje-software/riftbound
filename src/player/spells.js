// Casting the five abilities and their projectiles.
import { spawnHazard } from '../combat/hazards.js';
import { world } from '../core/constants.js';
import { addDamageNumber, burst, gameSfx, toast, uiChanged } from '../core/events.js';
import { clamp, segmentHitsCircle } from '../core/math.js';
import { curSlot, frostNovaFx, mouseWorld, player, projectiles, skills, state, stormZones } from '../core/state.js';
import { blood, bloodchainStrike } from '../encounters/blood.js';
import { dungeonInside } from '../encounters/dungeon.js';
import { voidEncounter } from '../encounters/null.js';
import { finishWarden } from '../encounters/warden.js';
import { damageCow } from '../enemies/cows.js';
import { criticalDamage, dealSpellDamage, defeatEnemy, hitWarden } from './combat.js';
import { riftstepMove } from './movement.js';
import { classOf } from './origins.js';
import { gainSkillXp } from './progress.js';
import { cam } from '../render/canvas.js';
import { boss, cows, enemies } from '../world/map.js';

export function castSlot(index) {
  if (!Number.isInteger(index) || index < 0 || index >= skills.length) return;
  if (!state.started || state.dead || state.won || state.talentsPaused || blood.state === 'summoning') return;
  state.selectedSkill = index;
  if (state.input.aimWorld) {
    mouseWorld.x = state.input.aimWorld.x;
    mouseWorld.y = state.input.aimWorld.y;
    mouseWorld.known = true;
    player.face = Math.atan2(mouseWorld.y - player.y, mouseWorld.x - player.x);
  } else if (mouseWorld.known) {
    mouseWorld.x = state.input.aimX + cam.x;
    mouseWorld.y = state.input.aimY + cam.y;
    player.face = Math.atan2(mouseWorld.y - player.y, mouseWorld.x - player.x);
  }
  cast(index);
  uiChanged('skills');
}
export function cast(index = 0) {
  if (
    state.talentsPaused ||
    !state.started ||
    state.dead ||
    state.won ||
    blood.state === 'summoning' ||
    voidEncounter.state === 'summoning'
  )
    return;
  const i = index,
    sk = skills[i],
    tal = sk.talents,
    origin = player.classId || 'warrior',
    power = Math.max(1, Math.pow(player.shotDamage / 35, 0.65));
  if (!player.originLocked && curSlot.remote) player.originLocked = true;
  if (state.skillCooldowns[i] > 0 || player.energy < sk.cost) return;
  state.selectedSkill = i;
  state.skillCooldowns[i] = sk.cd;
  player.energy -= sk.cost;
  gameSfx(['iceslash', 'frost', 'storm', 'heal', 'void'][i]);
  const dx = Math.cos(player.face),
    dy = Math.sin(player.face);
  if (i === 0) {
    player.swordSwing = 0.24;
    player.swordAim = player.face;
    player.swingSide *= -1;
    projectiles.push(
      spawnHazard({
        pid: curSlot.id,
        x: player.x + dx * 18,
        y: player.y + dy * 18,
        vx: dx * (520 + tal[1] * 45) * (origin === 'shadowstalker' ? 1.22 : 1),
        vy: dy * (520 + tal[1] * 45) * (origin === 'shadowstalker' ? 1.22 : 1),
        life: origin === 'shadowstalker' ? 0.95 : 1.35,
        r: origin === 'warrior' ? 14 : 10,
        damage: (player.shotDamage + tal[0] * 7 + tal[2] * 5) * (origin === 'mage' ? 1.18 : origin === 'warrior' ? 1.05 : 1),
        skill: 0,
        origin,
        bloodBlade: player.bloodWeapon,
      }),
    );
  }
  if (i === 1) {
    if (origin === 'shadowstalker') player.inv = Math.max(player.inv, 0.55);
    const radius = (115 + tal[0] * 25) * (origin === 'mage' ? 1.3 : origin === 'warrior' ? 1.12 : 1);
    if (boss.alive && Math.hypot(boss.x - player.x, boss.y - player.y) < radius)
      hitWarden((16 + tal[1] * 8) * power * (origin === 'warrior' ? 1.3 : origin === 'mage' ? 1.25 : 1), 1);
    frostNovaFx.push({ x: player.x, y: player.y, age: 0, duration: 0.82 / 1.5, radius, style: origin });
    burst(player.x, player.y, classOf().color, 24);
    for (const en of enemies)
      if (en.hp > 0 && Math.hypot(en.x - player.x, en.y - player.y) < radius) {
        dealSpellDamage(en, (16 + tal[1] * 8) * power * (origin === 'warrior' ? 1.3 : origin === 'mage' ? 1.25 : 1), i);
        en.slow = Math.max(en.slow || 0, 1.8 + tal[2] * 0.5);
        if (en.hp <= 0) defeatEnemy(en);
      }
    for (const cow of cows)
      if (cow.hp > 0 && Math.hypot(cow.x - player.x, cow.y - player.y) < radius)
        damageCow(cow, (16 + tal[1] * 8) * power * (origin === 'warrior' ? 1.3 : origin === 'mage' ? 1.25 : 1), i);
  }
  if (i === 2) {
    let sx = mouseWorld.known ? mouseWorld.x : player.x + dx * 180,
      sy = mouseWorld.known ? mouseWorld.y : player.y + dy * 180;
    if (dungeonInside(sx, sy) !== dungeonInside(player.x, player.y) || Math.hypot(sx - player.x, sy - player.y) > 700) {
      sx = player.x + dx * 160;
      sy = player.y + dy * 160;
    }
    if (origin === 'necromancer' || origin === 'warrior') {
      sx = player.x;
      sy = player.y;
    }
    if (origin === 'necromancer') player.minionUntil = state.time + 5 + tal[0];
    if (origin === 'warrior') player.guardUntil = state.time + 3;
    stormZones.push({
      pid: curSlot.id,
      style: origin,
      x: clamp(sx, 0, world.w),
      y: clamp(sy, 0, world.h),
      age: 0,
      duration: 5 + tal[0],
      radius: (160 + tal[2] * 18) * (origin === 'mage' ? 1.28 : origin === 'necromancer' ? 1.35 : 1),
      tickIn: 0,
      tickDamage:
        (12 + tal[1] * 5) * power * (origin === 'mage' ? 1.5 : origin === 'necromancer' ? 1.35 : origin === 'warrior' ? 1.25 : 1),
      boltPulse: 0.01,
      boltSeed: Math.random() * 10000,
    });
    burst(sx, sy, '#b7d9ff', 18);
    toast(classOf().labels[2].toUpperCase());
  }
  if (i === 3) {
    const heal =
      ((24 + tal[0] * 12) * (1 + tal[2] * 0.2) + 5) *
      (origin === 'warrior' ? 1.2 : 1) *
      Math.max(1, Math.pow(player.max / 130, 0.35));
    if (origin === 'shadowstalker') player.inv = Math.max(player.inv, 0.8);
    if (origin === 'warrior') player.guardUntil = state.time + 5;
    if (origin === 'necromancer' || origin === 'shadowstalker') player.leechUntil = state.time + 5;
    const restored = Math.min(heal, Math.max(0, player.max - player.hp));
    player.hp = Math.min(player.max, player.hp + heal);
    player.emberRegenBuff = 8;
    if (restored > 0) gainSkillXp(3, 2);
    player.energy = Math.min(100, player.energy + tal[1] * 5);
    burst(player.x, player.y, '#8bffbd', 22);
    toast(`VERDANT MEND · +${Math.round(restored)} HP · +20% EMBER REGEN FOR 8s`);
  }
  if (i === 4) {
    if (!curSlot.remote) riftstepMove(dx, dy);
    else player.inv = Math.max(player.inv, 0.35 + tal[1] * 0.15);
    /* a network player moves itself */ if (boss.alive && Math.hypot(boss.x - player.x, boss.y - player.y) < 55 + tal[2] * 15)
      hitWarden((14 + tal[2] * 8) * power * (origin === 'shadowstalker' ? 1.55 : 1), 4);
    burst(player.x, player.y, '#d69aff', 20);
    for (const en of enemies)
      if (en.hp > 0 && Math.hypot(en.x - player.x, en.y - player.y) < 55 + tal[2] * 15) {
        dealSpellDamage(en, (14 + tal[2] * 8) * power * (origin === 'shadowstalker' ? 1.55 : 1), i);
        if (en.hp <= 0) defeatEnemy(en);
      }
    for (const cow of cows)
      if (cow.hp > 0 && Math.hypot(cow.x - player.x, cow.y - player.y) < 55 + tal[2] * 15)
        damageCow(cow, (14 + tal[2] * 8) * power * (origin === 'shadowstalker' ? 1.55 : 1), i);
  }
  uiChanged('skills');
}
export function updateProjectile(p, dt) {
  const oldX = p.x,
    oldY = p.y;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.life -= dt;
  // Peaceful cows still have solid projectile hitboxes: bolts stop on impact rather than passing through.
  for (const cow of cows) {
    if (cow.hp > 0 && segmentHitsCircle(oldX, oldY, p.x, p.y, cow.x, cow.y, 24 + (p.r || 0))) {
      damageCow(cow, p.damage, p.skill);
      p.life = 0;
      break;
    }
  }
  if (p.life <= 0) return;
  if (dungeonInside(oldX, oldY) !== dungeonInside(p.x, p.y)) {
    p.life = 0;
    return;
  }
  for (const en of [...enemies, boss])
    if ((en === boss ? boss.alive : en.hp > 0) && segmentHitsCircle(oldX, oldY, p.x, p.y, en.x, en.y, (en.r || 24) + p.r)) {
      if (en === boss) {
        const dealt = Math.max(0, Math.min(criticalDamage(p.damage), en.hp));
        en.hp -= dealt;
        if (dealt > 0) {
          addDamageNumber({
            x: en.x,
            y: en.y - (en.r || 24) - 5,
            text: String(Math.round(dealt)),
            life: 0.62,
            max: 0.62,
            vy: -42,
            flash: 0.12,
          });
          gainSkillXp(p.skill, 2);
          if (player.bloodWeapon && p.skill === 0) bloodchainStrike({ x: en.x, y: en.y }, en, 14, p.skill);
        }
      } else dealSpellDamage(en, p.damage, p.skill);
      if (player.bloodWeapon && p.skill === 0 && en !== boss)
        bloodchainStrike({ x: en.x, y: en.y }, en, p.damage * 0.68, p.skill);
      en.hit = 0.12;
      p.life = 0;
      if (en.hp <= 0 && en !== boss) defeatEnemy(en);
      if (en === boss && boss.hp <= 0) {
        finishWarden();
      }
      break;
    }
}
