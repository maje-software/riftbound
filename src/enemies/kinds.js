// What kind of creature is this? One answer for all who have to leave some of them alone: the guards of the towns, powder kegs,
// the borders of refuges. Lists that run while the world is made (world/homelands.js, world/cuttings.js, encounters/war.js) stay
// their own on purpose: what they remove decides who stands where in every seed.
import { fightOf } from '../encounters/fights.js';

// It serves somebody or something: soldiers, guards and residents, allies, quest figures, training dummies, and the raiders who
// are meant to get into a settlement.
export const serves = (e) =>
  !!(e.side || e.friend || e.quest || e.practice || e.raidPost) ||
  e.kind === 'soldier' ||
  e.kind === 'company' ||
  e.kind === 'resident';
// There is only one of it, or a chest, a camp or a fight that is going on counts on it.
export const standsOut = (e) =>
  !!(e.boss || e.dungeonBoss || e.guardId || e.cacheGuard) || e.outpost != null || e.kind === 'elite' || !!fightOf(e)?.busy();
// Neither of the two: a living creature of the wild that nobody misses.
export const ordinary = (e) => !!e.ai && e.hp > 0 && !serves(e) && !standsOut(e);
