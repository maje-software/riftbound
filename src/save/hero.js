// Permanent hero fields and safe entrances shared by campaign exports and hosted guest records.
import { worldSeed } from '../core/seed.js';
import { bag, gear, curSlot, lootState, player, skills, state } from '../core/state.js';
import { progress } from '../player/progress.js';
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
    progress: progress(),
    chestLayout: 'covenant',
    chests: chests.filter((c) => chestOpened(c)).map((c) => c.legacyId),
  };
}
