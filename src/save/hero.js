// Permanent hero fields and safe entrances shared by campaign exports and hosted guest records.
import { newHunts } from '../items/heirlooms.js';
import { worldSeed } from '../core/seed.js';
import { bag, gear, curSlot, lootState, player, skills, state } from '../core/state.js';
import { newProgress } from '../core/progress.js';
import { pocketAt } from '../core/constants.js';
import { BAG_LIMIT } from '../core/validation.js';
import { restoreIdentity } from '../items/identities.js';
import { fitHands } from '../items/loadout.js';
import { meltOldWallet } from '../items/loot.js';
import { validStyle } from '../player/appearance.js';
import { mayWake, nearestStone } from '../player/death.js';
import { classOf, nameSkills, refreshAppearance } from '../player/origins.js';
import { progress, xpToNext } from '../player/progress.js';
import { applyTalents } from '../player/talents.js';
import { startAtHomeland, homeCamp } from '../world/homelands.js';
import { waypoints, homePoint } from '../world/waypoints.js';
import { dock, port, cay } from '../world/tide.js';
import { pirate, range } from '../world/navigation.js';
import { chestOpened, chests } from '../world/chests.js';
import { clearFooting } from '../world/collision.js';
import { decodeCampaign } from './archive.js';

// What belongs to the hero for good. (Health, places and timers start anew with every session.)
const AVATAR = [
  'level',
  'xp',
  'nextXp',
  'max',
  'shotDamage',
  'bloodWeapon',
  'classId',
  'raceId',
  'bodyId',
  'styleCode',
  'originLocked',
  'talentRanks',
  'talentHp',
];
// The id of the place where this hero resumes. (Where they would wake after a death can be the Blood Court: no place for that.)
function checkpoint() {
  // Resume voyages at the departure shore. Saving mid-crossing must not unlock the far harbour.
  const voyage = player.voyage || player.boarding?.voyage, // on a pirate's deck their own ship waits alongside
    shore = voyage?.shore;
  // A wing landing explicitly has no departure shore. A ship launched at a jetty omits shore altogether.
  if (shore === null) return nearestStone()?.id || 'home';
  if (shore)
    return range(shore, cay) < 860
      ? 'cutlass-cay'
      : pocketAt(shore.x, shore.y) === 'tide'
        ? 'bellhaven-dock'
        : nearestStone(shore)?.id || 'home';
  if (voyage?.fromCay) return 'cutlass-cay';
  if (voyage) return voyage.westbound ? 'saltwind-dock' : 'bellhaven-dock';
  if (range(player, cay) < 860) return 'cutlass-cay';
  const pocket = pocketAt(player.x, player.y);
  if (pocket === 'tide' || pocket === 'rift') return 'bellhaven-dock';
  return nearestStone()?.id || 'home';
}
// Never accept raw coordinates from a file or resume inside a live encounter.
export function restoreCheckpoint(key) {
  if (player.voyage) player.voyage = null;
  if (player.boarding) player.boarding = null;
  if (player.moored) player.moored = null;
  let w;
  if (key === 'homestead') {
    w = homePoint();
    if (!w && !homeCamp()) w = waypoints.find((o) => o.id === 'home' && mayWake(o));
  } else if (key === 'saltwind-dock') w = { ...port, name: 'Saltwind' };
  else if (key === 'cutlass-cay') w = { ...pirate.land, name: cay.name };
  else if (key === 'bellhaven-dock') w = { ...dock, name: 'Bellhaven' };
  else w = waypoints.find((o) => o.id === key && mayWake(o));
  if (w) {
    player.x = w.x;
    player.y = w.y;
  } else startAtHomeland();
  clearFooting(player);
  return w?.name || (!w && homeCamp()?.name) || 'Emberwatch';
}
// Carry just the earned items across a restart. Position, elapsed time and temporary field drops
// belong to the old world. Keep the original rolls and leave the live interaction untouched.
function earnedDrops() {
  const items = [];
  for (const d of progress().unclaimed || []) {
    if (d.expires !== undefined || d.quest || d.sceptre || !d.item?.equipSlot || d.item.type !== 'Equipment') continue;
    items.push(d.item);
  }
  return items.length ? items : undefined;
}
export function heroData() {
  // A reload before the first hunt must not give this hero a different first draw.
  curSlot.progress.hunts ??= newHunts();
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
      ...Object.fromEntries(AVATAR.map((k) => [k, player[k]])),
      talentRanks: player.talentRanks || {},
      talentHp: player.talentHp || 0,
    },
    gear,
    bag,
    skills,
    lootState,
    clock: +state.time.toFixed(2), // what the times in `progress` count on: see carryTimers()
    progress: { ...progress(), unclaimed: undefined },
    earnedDrops: earnedDrops(),
    chests: chests.filter((c) => chestOpened(c)).map((c) => c.legacyId),
  };
}
// Reads a saved record: nothing if it is damaged, otherwise brought up to date.
export function readHero(raw) {
  const d = decodeCampaign(raw);
  return d && migrateHero(d);
}
// Everything that heroData() says about the hero goes back onto the current player. Their abilities follow from class and talents.
export function restoreHero(d) {
  curSlot.patrol = null;
  delete player.packUntil;
  for (const k of AVATAR) if (d.avatar[k] !== undefined) player[k] = d.avatar[k];
  player.styleCode = validStyle(player.styleCode);
  Object.assign(gear, d.gear);
  bag.splice(0, bag.length, ...d.bag);
  Object.assign(lootState, d.lootState);
  curSlot.progress = { ...newProgress(), ...d.progress };
  meltOldWallet(curSlot.progress.war);
  if (player.classId) {
    player.originLocked = true;
    nameSkills();
    applyTalents();
    refreshAppearance();
  }
  player.hp = player.max;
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
  d.clock = state.time; // Repeating the migration must not subtract the old session's clock a second time.
}
// Upgrade decoded hero data before either restore path applies talents. Safe to repeat.
export function migrateHero(d) {
  const player = d.avatar;
  // The first Dry Wood was a single five-bundle pickup. Preserve earned turn-ins
  // and partial kindling. The new quest's step 1 means the cart still needs mending.
  const wood = d.progress.story?.on?.ember2;
  if (wood && !wood.beacon) {
    const found = Array.isArray(wood.got) ? wood.got.length : 0;
    wood.have = Math.min(5, Math.max(0, Number.isInteger(wood.have) ? wood.have : 0, found));
    wood.step = wood.step > 0 || wood.have === 5 ? 2 : 0;
    wood.beacon = true;
  }
  // Previously Warriors had +5 class attack baked into shotDamage. Keep all weapon, race and level bonuses.
  if (player.classId === 'warrior' && d.warriorBase == null) {
    player.shotDamage = Math.max(1, player.shotDamage - 5);
    d.warriorBase = 2;
  }
  // Max health and attack include the old racial bonuses. Swap just those once, without rerolling the hero.
  if (player.raceId === 'vulpin') {
    player.raceId = 'human';
    player.max += 5;
    player.shotDamage = Math.max(1, player.shotDamage - 1);
    d.progress.homeDistrict = 'claw';
  }
  // Early campaigns treated capes as chest pieces. Move the actual item, including its
  // gem and enchantment. Saved health and attack already include the equipped bonuses.
  const oldCape = (it) => ['Copperleaf Cloak', 'Mantle of the Unburnt', 'Amathis’s Crimson Mantle'].includes(it?.name);
  if (!Object.hasOwn(d.gear, 'cloak') && oldCape(d.gear.chest)) {
    d.gear.cloak = { ...d.gear.chest, equipSlot: 'cloak' };
    d.gear.chest = null;
  }
  for (const it of d.bag) if (oldCape(it) && it.equipSlot === 'chest') it.equipSlot = 'cloak';
  for (const item of Object.values(d.gear)) restoreIdentity(item);
  for (const item of d.bag) restoreIdentity(item);
  carryTimers(d);
  // Old saves used a flatter XP curve: keep the level, measure the next one by today's curve.
  player.xp = Math.floor((player.xp * xpToNext(player.level)) / Math.max(1, player.nextXp));
  player.nextXp = xpToNext(player.level);
  player.xp = Math.min(player.xp, player.nextXp - 1);
  if (player.classId === 'lightwarden') {
    player.classId = 'hemomancer';
    player.talentRanks = {};
    player.max = Math.max(1, player.max - 10);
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
  if (player.classId) fitHands(player, d.gear, d.bag, classOf(player).start);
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
  // A legacy weapon no longer legal in that hand may have moved into a full bag.
  if (d.bag.length > BAG_LIMIT) (d.progress.pendingItems ??= []).push(...d.bag.splice(BAG_LIMIT));
  delete d.progress.unclaimed; // older saves still list what lay on the ground
  return d;
}
