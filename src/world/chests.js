// Treasure chests: placement, guards, opening once per world, save migration.
import { closeEnough } from '../combat/altitude.js';
import { moonPool } from '../items/reach.js';
import { layerOf } from './layers.js';
import { depth } from './umbrage.js';
import { createRng, deriveSeed } from '../rng.js';
import { districtAt } from './relief.js';
import {
  OVERWORLD_WIDTH,
  DUNGEON_GATE,
  MATRIARCH_DEN,
  SOUTHLANDS,
  far,
  glassBorder,
  marchBorder,
  shadowBorder,
  southBorder,
  sporeBorder,
  whiteBorder,
  world,
} from '../core/constants.js';
import { burst, gameSfx, toast } from '../core/events.js';
import { clamp, hash2 } from '../core/math.js';
import { chestRng, frontWorldRng, simRng, worldSeed } from '../core/seed.js';
import { asPlayer, curSlot, player } from '../core/state.js';
import { NET } from '../core/session.js';
import { placeGateGuards } from '../encounters/dungeon.js';
import { frontierSites } from '../encounters/frontier.js';
import { addRelic, equipmentBases, rarityColors } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { progress } from '../player/progress.js';
import { landClear } from './city.js';
import { collides } from './collision.js';
import { discoveries } from './discoveries.js';
import { arena, enemies, merchant, respawnPoint, startingBloodAltar } from './map.js';
import { regionAt, regions } from './regions.js';
import { waypoints } from './waypoints.js';

// Legacy chest ordering is retained so old campaign index-based unlocks still work.
function legacyRegion(x, y) {
  return y >= 4800 && x < 6800
    ? 'cinder'
    : x >= 12900
      ? 'glass'
      : x >= 11000
        ? 'spore'
        : x >= 8900
          ? 'pale'
          : x >= 6800
            ? 'shadow'
            : y < 1200
              ? 'abyss'
              : x < 1700
                ? 'plains'
                : 'forest';
}
function migrateChest(c) {
  const id = legacyRegion(c.x, c.y);
  const spans = {
    shadow: [6800, 8900, shadowBorder, whiteBorder],
    pale: [8900, 11000, whiteBorder, sporeBorder],
    spore: [11000, 12900, sporeBorder, glassBorder],
    glass: [12900, 14800, glassBorder, marchBorder],
  };
  if (spans[id]) {
    const [a, b, d, e] = spans[id];
    c.x = d + ((c.x - a) / (b - a)) * (e - d);
    c.y = (c.y / 6800) * SOUTHLANDS;
  } else if (id === 'cinder') {
    c.x = far(c.x);
    c.y = southBorder + ((c.y - 4800) / 2000) * (SOUTHLANDS - southBorder);
  } else {
    c.x = far(c.x);
    c.y = far(c.y);
  }
  return c;
}
const CHESTS_PER_BIOME = 6;
export function initCovenantWorld() {
  // Preserve original chest identifiers for migration; keep only CHESTS_PER_BIOME of them.
  chests.forEach((c, i) => (c.legacyId = i));
  const kept = [];
  for (const reg of regions) {
    const pool = chests.filter(
      (c) =>
        regionAt(c.x, c.y).id === reg.id &&
        !collides(c.x, c.y, 20) &&
        landClear(c.x, c.y, 40) &&
        Math.hypot(c.x - respawnPoint.x, c.y - respawnPoint.y) > 650 &&
        Math.hypot(c.x - MATRIARCH_DEN.x, c.y - MATRIARCH_DEN.y) > MATRIARCH_DEN.r + 200 &&
        Math.hypot(c.x - DUNGEON_GATE.x, c.y - DUNGEON_GATE.y) > DUNGEON_GATE.clear + 200,
    );
    for (let n = 0; n < CHESTS_PER_BIOME && pool.length; n++) {
      const q = pool.splice(Math.floor(hash2(n + 9, worldSeed + reg.name.length) * pool.length), 1)[0];
      if (n % 3 === 2 && q.rarity === 'Common') q.rarity = 'Rare';
      if (reg.id === 'march') q.rarity = n % 3 === 2 ? 'Rare' : 'Common';
      kept.push(q);
    }
  }
  kept.sort((a, b) => a.legacyId - b.legacyId);
  chests.splice(0, chests.length, ...kept);
  for (let k = 0; k < chests.length; k++) {
    const c = chests[k],
      reg = regions.findIndex((r) => r.id === regionAt(c.x, c.y).id), // by id: see highBasin in world/regions.js
      n = 3 + (reg > 3 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      let p = null;
      for (let j = 0; j < 20; j++) {
        const a = (i * 6.283) / n + j * 0.39,
          r = 85 + j * 8,
          x = c.x + Math.cos(a) * r,
          y = c.y + Math.sin(a) * r;
        if (!collides(x, y, 20)) {
          p = { x, y };
          break;
        }
      }
      if (!p) continue;
      const kind = [
          'prairieProwler',
          'stalker',
          'demon',
          'boneguard',
          'rareBrute',
          'stalker',
          'skeletonArcher',
          'brute',
          'boneguard',
        ][reg],
        hp = (55 + reg * 25 + i * 8) * (reg === 8 ? 6 : 1);
      enemies.push({
        kind,
        ...p,
        homeX: p.x,
        homeY: p.y,
        hp,
        max: hp,
        r: 18,
        speed: 80 + reg * 5,
        hit: 0,
        slow: 0,
        guardId: c.legacyId,
        respawn: 0,
        respawnDelay: 90,
        homePatrolIndex: 0,
        ai: {
          state: 'idle',
          returnX: null,
          returnY: null,
          aggroRadius: 340,
          leashDistance: 480,
          combatSpeed: 1.2,
          returnSpeed: 1.55,
        },
      });
    }
  }
  for (const o of discoveries.filter((o) => o.kind === 'cache')) {
    const ri = regions.findIndex((r) => r.id === o.region);
    for (let i = 0; i < 2; i++) {
      let p = null;
      for (let j = 0; j < 20; j++) {
        const a = i * Math.PI + j * 0.5,
          x = o.x + Math.cos(a) * (90 + j * 5),
          y = o.y + Math.sin(a) * (90 + j * 5);
        if (!collides(x, y, 20)) {
          p = { x, y };
          break;
        }
      }
      if (!p) continue;
      const hp = 70 + ri * 25;
      enemies.push({
        kind: ri === 2 ? 'demon' : ri >= 3 ? 'boneguard' : 'stalker',
        ...p,
        homeX: p.x,
        homeY: p.y,
        hp,
        max: hp,
        r: 18,
        speed: 82 + ri * 4,
        hit: 0,
        slow: 0,
        cacheGuard: o.id,
        respawn: 0,
        respawnDelay: 90,
        homePatrolIndex: 0,
        ai: {
          state: 'idle',
          returnX: null,
          returnY: null,
          aggroRadius: 340,
          leashDistance: 480,
          combatSpeed: 1.2,
          returnSpeed: 1.55,
        },
      });
    }
  }
  // South of the gate, outside the guards' reach.
  waypoints.push({ id: 'verdant', name: 'Verdant Covenant entrance', x: DUNGEON_GATE.x, y: DUNGEON_GATE.y + 420 });
  placeGateGuards();
  world.w = OVERWORLD_WIDTH + 24600;
}
export function chestGuardCount(c) {
  if (c.outpost && !c.awake) return c.defenders;
  return enemies.filter((e) => e.guardId === c.legacyId && e.hp > 0).length;
}
const chestRarities = [
  ['Common', 0.84],
  ['Rare', 0.155],
  ['Epic', 0.005],
];
// Chests are placed in clear, genuinely randomized locations; contents roll at opening.
export const chests = [];
export function rollRarity(rng = simRng) {
  let v = rng();
  for (const [r, p] of chestRarities) {
    v -= p;
    if (v < 0) return r;
  }
  return 'Epic';
}
// The location sets the craftsmanship and the strength of the contents, even for a returning high-level hero.
const craft = [
  { name: 'Oak Chest', power: 0.52, gold: 2, moon: 0 },
  { name: 'Ironbound Chest', power: 0.76, gold: 4, moon: 0.1 },
  { name: 'Garrison Coffer', power: 1, gold: 7, moon: 0.27 },
  { name: 'Starfall Vault', power: 1.22, gold: 11, moon: 0.38 },
  { name: 'Crown Reliquary', power: 1.48, gold: 16, moon: 0.48 },
];
const lands = { abyss: 1, shadow: 1, pale: 2, cinder: 2, spore: 3, glass: 3, march: 4 };
export function chestTier(c) {
  if (c.tier != null) return c.tier;
  const layer = layerOf(c.y);
  // Storm islands and golem vaults are initially seeded Rare, before the regional bonus below.
  if (layer !== 'ground') return c.rarity === 'Common' ? 2 : 3;
  if (c.x > OVERWORLD_WIDTH) return 2; // Vesperra has its own difficulty, independent of the Deathless March.
  if (depth(c.x, c.y) < 1) return 4;
  if (districtAt(c.x, c.y)?.id === 'reach') return 2;
  return lands[regionAt(c.x, c.y).id] ?? 0;
}
// Run after placement, including coastline corrections and camps. Never advance map or combat streams.
export function finishChests() {
  for (const c of chests) {
    if (c.tier != null) continue;
    const t = (c.tier = chestTier(c));
    const chance = createRng(deriveSeed(worldSeed, 'coffer-' + c.legacyId))();
    if (t < 2 && c.rarity === 'Epic') c.rarity = 'Rare';
    if (t === 0 && chance > 0.25) c.rarity = 'Common';
    if (t >= 2 && c.rarity === 'Common' && chance < [0, 0, 0.06, 0.16, 0.33][t]) c.rarity = 'Rare';
  }
}
export function chestName(c) {
  return (c.rarity === 'Common' ? '' : c.rarity + ' ') + craft[chestTier(c)].name;
}
// Slots run in seat order. Settle only the earliest valid request per chest after all
// slots have acted, so the host has no priority over a guest in the same simulation tick.
const pending = new Map();
export function openChest(c, receipt) {
  if (NET.role === 'guest' || chestOpened(c) || !closeEnough(player, c, 62)) return;
  const guards = chestGuardCount(c);
  if (guards) {
    toast('CHEST SEALED · DEFEAT ' + guards + (guards === 1 ? ' GUARDIAN' : ' GUARDIANS'));
    return;
  }
  if (NET.role === 'host') {
    if (!Number.isSafeInteger(receipt) || !player.originLocked) return;
    const prior = pending.get(c);
    if (!prior || receipt < prior.receipt) pending.set(c, { receipt, slot: curSlot });
    return;
  }
  awardChest(c);
}
export function settleChestClaims() {
  if (!pending.size) return;
  for (const [c, claim] of pending) asPlayer(claim.slot, () => awardChest(c));
  pending.clear();
}
function awardChest(c) {
  markChestOpened(c);
  progress().chests++;
  const t = chestTier(c),
    grade = craft[t],
    rarity = c.rarity,
    value = ['Common', 'Rare', 'Epic'].indexOf(rarity),
    gold = grade.gold + Math.floor(simRng() * (grade.gold / 2 + 1)) + 3 * value;
  // A rare or epic seal always holds equipment. A common chest can hold a double purse instead.
  const purse = rarity === 'Common' && simRng() < 0.25 - 0.04 * t;
  const coins = purse ? 2 * gold + 3 : gold;
  grantCurrency('coin', coins);
  let reward = '+' + coins + ' GOLD';
  if (!purse) {
    const moonGear = moonPool(player.classId);
    const pool = districtAt(c.x, c.y)?.id === 'reach' || simRng() < grade.moon ? moonGear : equipmentBases,
      base = pool[Math.floor(simRng() * pool.length)],
      // Moonwright patterns have much larger base stats. The Reach always uses these patterns,
      // so bring them within the regional budget rather than outclassing later zones.
      factor = grade.power * (pool === moonGear ? 0.68 : 1),
      stats = Object.fromEntries(Object.entries(base.stats).map(([k, v]) => [k, v * factor])),
      it = addRelic({ ...base, stats, lore: 'Recovered from the ' + grade.name + '.' }, rarity);
    // Class affinity is applied by addRelic. Higher workmanship also improves small, round-number trinket stats.
    if (it.primary) it.stats[it.primary] += Math.max(0, t - 1);
    reward += ' · ' + it.name;
  }
  gameSfx('loot');
  burst(c.x, c.y, rarityColors[rarity], 14 + t * 4);
  toast(grade.name.toUpperCase() + ' · ' + reward);
}
// The lid belongs to the host's world. Rewards and progress belong to its opener.
export function chestOpened(c) {
  return !!c.opened;
}
export function markChestOpened(c) {
  c.opened = true;
}
export function nearestChest() {
  return chests.find((c) => !chestOpened(c) && closeEnough(player, c, 62));
}
// deterministic additional guardians and chests, built identically by every peer
const legacySites = { spore: { x: 11920, y: 2250 }, glass: { x: 13850, y: 3700 }, cinder: { x: 4250, y: 5750 } };

// Runs once at startup, called by main.js.
export function setupChests() {
  for (let i = 0; i < 39; i++) {
    for (let j = 0; j < 120; j++) {
      const x = i < 25 ? 100 + chestRng() * 6100 : i < 32 ? 6950 + chestRng() * 1800 : 9050 + chestRng() * 1800,
        y = 100 + chestRng() * 6600;
      if (
        collides(x, y, 30) ||
        Math.hypot(x - arena.x, y - arena.y) < arena.r + 40 ||
        Math.hypot(x - startingBloodAltar.x, y - startingBloodAltar.y) < 180 ||
        Math.hypot(x - merchant.x, y - merchant.y) < 100 ||
        chests.some((c) => Math.hypot(c.x - x, c.y - y) < 180)
      )
        continue;
      chests.push({ x, y, rarity: rollRarity(chestRng), opened: false });
      break;
    }
  }
  const localId = chests.length;
  // One accessible introductory chest, with a random reward, near the starting route.
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4,
      x = merchant.x - 105 + Math.cos(a) * i * 6,
      y = merchant.y + Math.sin(a) * i * 6;
    if (!collides(x, y, 25) && Math.hypot(x - merchant.x, y - merchant.y) > 65) {
      chests.push({ x, y, rarity: rollRarity(chestRng), opened: false });
      break;
    }
  }
  const local = chests[localId]; // Merchant-relative points are already in current map coordinates.
  for (const site of frontierSites) {
    const old = legacySites[site.id];
    for (let i = 0; i < 8; i++) {
      frontWorldRng();
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39996,
        r = 550 + frontWorldRng() * 500,
        x = clamp(old.x + Math.cos(a) * r, 100, 14700),
        y = clamp(old.y + Math.sin(a) * r, 100, 6700);
      if (legacyRegion(x, y) === site.id && !collides(x, y, 30))
        chests.push({ x, y, rarity: rollRarity(frontWorldRng), opened: false });
    }
  }
  for (const c of chests) if (c !== local) migrateChest(c);
}
