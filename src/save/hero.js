// Permanent hero fields and safe entrances shared by campaign exports and hosted guest records.
import { worldSeed } from '../core/seed.js';
import { bag, gear, curSlot, lootState, player, skills, state } from '../core/state.js';
import { classOf } from '../player/origins.js';
import { progress, xpToNext } from '../player/progress.js';
import { returnStone } from '../player/death.js';
import { startAtHomeland, homeCamp } from '../world/homelands.js';
import { waypoints } from '../world/waypoints.js';
import { dock } from '../world/tide.js';
import { pocketAt } from '../core/constants.js';
import { chestOpened, chests } from '../world/chests.js';
import { clearFooting, collides } from '../world/collision.js';
function checkpoint() {
  const pocket = pocketAt(player.x, player.y);
  if (pocket === 'tide' || pocket === 'rift') return 'bellhaven-dock';
  return returnStone().id || 'home';
}
export function restoreCheckpoint(key) {
  const p = progress(),
    side = p.war?.side;
  // Never accept raw coordinates from a file or resume inside a live encounter.
  const w =
    key === 'bellhaven-dock'
      ? { ...dock, name: 'Bellhaven' }
      : waypoints.find(
          (o) =>
            o.id === key &&
            (p.waypoints.includes(o.id) || o.id === 'hold-' + side) &&
            (!side || !o.id.startsWith('hold-') || o.id === 'hold-' + side) &&
            !collides(o.x, o.y, player.r),
        );
  if (w) {
    player.x = w.x;
    player.y = w.y;
    clearFooting(player);
    return w.name;
  } else {
    startAtHomeland();
    clearFooting(player);
    return homeCamp()?.name || 'Emberwatch';
  }
}
export function heroData() {
  return {
    version: 1,
    seed: worldSeed,
    geography: 2,
    warriorBase: player.classId === 'warrior' ? 2 : undefined,
    checkpoint: checkpoint(),
    heroName: curSlot.name?.replace(/[<>]/g, ''),
    nextLootItemId: state.nextLootItemId,
    expansionItemId: state.expansionItemId,
    avatar: {
      level: player.level,
      xp: player.xp,
      nextXp: player.nextXp,
      max: player.max,
      shotDamage: player.shotDamage,
      bloodWeapon: player.bloodWeapon,
      classId: player.classId,
      raceId: player.raceId,
      bodyId: player.bodyId,
      styleCode: player.styleCode,
      originLocked: player.originLocked,
      talentRanks: player.talentRanks || {},
      talentHp: player.talentHp || 0,
    },
    gear,
    bag,
    skills,
    lootState,
    clock: +state.time.toFixed(2), // what the times in `progress` count on: see carryTimers()
    progress: progress(),
    chestLayout: 'covenant',
    chests: chests.filter((c) => chestOpened(c)).map((c) => c.legacyId),
  };
}

// Blessings, tonics and rumours end at a time on the world's clock. That starts anew with every session, and a guest lives by
// the host's: carry over what was left. Older records don't tell what time it was, so there they are simply over.
function carryTimers(d) {
  const { faith, tonics, rumours } = d.progress,
    since = state.time - (d.clock ?? NaN),
    carry = (t, over) => (Number.isFinite(t + since) ? t + since : over);
  if (faith) {
    faith.ends = carry(faith.ends, 0);
    faith.prayed = carry(faith.prayed, -9999);
    faith.grace = carry(faith.grace, -1e9);
  }
  for (const timers of [tonics, rumours])
    for (const id in timers) if (!((timers[id] = carry(timers[id], 0)) > state.time)) delete timers[id];
}
// Upgrade decoded hero data before either restore path applies talents.
export function migrateHero(d) {
  const player = d.avatar;
  carryTimers(d);
  // Old saves used a flatter XP curve: keep the level, measure the next one by today's curve.
  player.xp = Math.floor((player.xp * xpToNext(player.level)) / Math.max(1, player.nextXp));
  player.nextXp = xpToNext(player.level);
  player.xp = Math.min(player.xp, player.nextXp - 1);
  player.hp = player.max;
  if (player.classId === 'lightwarden') {
    player.classId = 'hemomancer';
    player.talentRanks = {};
    player.max = Math.max(1, player.max - 10);
    player.hp = player.max;
    player.shotDamage = Math.max(1, player.shotDamage - 2);
    for (const gearItem of [...d.bag, d.gear.mainhand])
      if (gearItem?.id === 'gear_origin_lightwarden')
        Object.assign(gearItem, {
          id: 'gear_origin_hemomancer',
          name: 'Ruby Vesper',
          weapon: 'chalice',
          description: classOf(player).desc,
          icon: '♦',
        });
  }
  const renamed = {
    'shadowstalker.subtlety.shadowstep-range': 'death-mark-range',
    'shadowstalker.subtlety.ice-trail': 'smoke-shroud',
    'shadowstalker.duelist.second-stride': 'relentless',
    'necromancer.legion.ice-trail': 'grave-knell',
    'necromancer.blood.far-walk': 'long-reach',
    'necromancer.blood.ghost-step': 'grave-chill',
    'necromancer.blood.second-stride': 'restless-spirits',
    'ranger.survival.roll-with-it': 'wider-net',
    'ranger.survival.sharp-tumble': 'sharp-barbs',
    'ranger.survival.second-stride': 'quick-draw',
  };
  for (const [old, name] of Object.entries(renamed))
    if (player.talentRanks?.[old]) {
      const id = old.slice(0, old.lastIndexOf('.') + 1) + name;
      player.talentRanks[id] ??= player.talentRanks[old];
      delete player.talentRanks[old];
    }
  d.bag = d.bag.filter((it) => it.id !== 'item_shard_001'); // Ember Shards are gone from the game
  return d;
}
