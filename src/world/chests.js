// Treasure chests: placement, guards, opening once per player, save migration.
import { glassBorder, shadowBorder, southBorder, sporeBorder, whiteBorder, world } from '../core/constants.js';
import { burst, gameSfx, toast, uiChanged } from '../core/events.js';
import { clamp, hash2 } from '../core/math.js';
import { chestRng, frontWorldRng, simRng, worldSeed } from '../core/seed.js';
import { curSlot, player, skills } from '../core/state.js';
import { dungeonEntrance } from '../encounters/dungeon.js';
import { frontierSites } from '../encounters/frontier.js';
import { addRelic, equipmentBases, rarityColors } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { progress } from '../player/progress.js';
import { collides } from './collision.js';
import { discoveries, worldClear } from './discoveries.js';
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
    glass: [12900, 14800, glassBorder, world.w],
  };
  if (spans[id]) {
    const [a, b, d, e] = spans[id];
    c.x = d + ((c.x - a) / (b - a)) * (e - d);
    c.y = (c.y / 6800) * world.h;
  } else if (id === 'cinder') c.y = southBorder + ((c.y - 4800) / 2000) * (world.h - southBorder);
  return c;
}
export function initCovenantWorld() {
  // Preserve original chest identifiers for migration; retain only three per biome.
  chests.forEach((c, i) => (c.legacyId = i));
  const kept = [];
  for (const reg of regions) {
    const pool = chests.filter(
      (c) =>
        regionAt(c.x, c.y).id === reg.id &&
        !collides(c.x, c.y, 20) &&
        Math.hypot(c.x - respawnPoint.x, c.y - respawnPoint.y) > 650,
    );
    for (let n = 0; n < 3 && pool.length; n++) {
      const q = pool.splice(Math.floor(hash2(n + 9, worldSeed + reg.name.length) * pool.length), 1)[0];
      if (n === 2 && q.rarity === 'Common') q.rarity = 'Rare';
      kept.push(q);
    }
  }
  kept.sort((a, b) => a.legacyId - b.legacyId);
  chests.splice(0, chests.length, ...kept);
  for (let k = 0; k < chests.length; k++) {
    const c = chests[k],
      reg = regions.indexOf(regionAt(c.x, c.y)),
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
      const kind = ['prairieProwler', 'stalker', 'demon', 'boneguard', 'rareBrute', 'stalker', 'skeletonArcher', 'brute'][reg],
        hp = 55 + reg * 25 + i * 8;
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
  for (let i = 0; i < 150; i++) {
    const a = i * 2.39996,
      r = Math.sqrt(i) * 22,
      x = 5500 + Math.cos(a) * r,
      y = 4550 + Math.sin(a) * r;
    if (worldClear(x, y, 160)) {
      Object.assign(dungeonEntrance, { x, y });
      break;
    }
  }
  const wp = { id: 'verdant', name: 'Verdant Covenant entrance', x: dungeonEntrance.x - 130, y: dungeonEntrance.y };
  for (let i = 0; i < 24; i++) {
    const a = i * 2.39996,
      x = dungeonEntrance.x + Math.cos(a) * 135,
      y = dungeonEntrance.y + Math.sin(a) * 135;
    if (!collides(x, y, 30)) {
      wp.x = x;
      wp.y = y;
      break;
    }
  }
  waypoints.push(wp);
  world.w = 22600;
}
export function chestGuardCount(c) {
  return enemies.filter((e) => e.guardId === c.legacyId && e.hp > 0).length;
}
const chestRarities = [
  ['Common', 0.59],
  ['Rare', 0.28],
  ['Epic', 0.11],
  ['Legendary', 0.02],
];
// Chests are placed in clear, genuinely randomized locations; contents roll at opening.
export const chests = [];
export function rollRarity(rng = simRng) {
  let v = rng();
  for (const [r, p] of chestRarities) {
    v -= p;
    if (v < 0) return r;
  }
  return 'Legendary';
}
export function openChest(c) {
  if (chestOpened(c)) return;
  const guards = chestGuardCount(c);
  if (guards) {
    toast('CHEST SEALED · DEFEAT ' + guards + ' GUARDIANS');
    return;
  }
  markChestOpened(c);
  progress().chests++;
  uiChanged('bag');
  const tier = ['Common', 'Rare', 'Epic', 'Legendary'].indexOf(c.rarity);
  grantCurrency('coin', 2 + tier * 3);
  grantCurrency(['hide', 'bone', 'frostCrystal'][Math.floor(simRng() * 3)], 1 + tier);
  let reward;
  if (simRng() < 0.25) {
    const i = Math.floor(simRng() * skills.length),
      n = 1 + (tier === 3 ? 1 : 0);
    skills[i].points += n;
    reward = `${n} ${skills[i].name} talent point${n > 1 ? 's' : ''}`;
  } else {
    const it = addRelic(equipmentBases[Math.floor(simRng() * equipmentBases.length)], c.rarity);
    reward = it.name;
  }
  gameSfx('loot');
  burst(c.x, c.y, rarityColors[c.rarity], 20);
  toast(c.rarity.toUpperCase() + ' CHEST · ' + reward);
}
// Chests open once per player.
export function chestOpened(c) {
  return !!c.openedBy && c.openedBy.has(curSlot.id);
}
export function markChestOpened(c) {
  (c.openedBy ??= new Set()).add(curSlot.id);
  c.opened = true;
}
export function nearestChest() {
  return chests.find((c) => !chestOpened(c) && Math.hypot(player.x - c.x, player.y - c.y) < 62);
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
        Math.hypot(x - 9800, y - 2520) < 320 ||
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
  for (const c of chests) migrateChest(c);
}
