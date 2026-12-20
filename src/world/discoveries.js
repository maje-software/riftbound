// Lore, supply caches, sanctuaries, wilderness props and resident wildlife.
import {
  ABYSS_BORDER,
  DUNGEON_GATE,
  MATRIARCH_DEN,
  SOUTHLANDS,
  glassBorder,
  keepTree,
  marchBorder,
  plainsBorder,
  shadowBorder,
  southBorder,
  sporeBorder,
  whiteBorder,
  world,
} from '../core/constants.js';
import { burst, gameSfx, toast } from '../core/events.js';
import { terrainHash } from '../core/math.js';
import { loreRng, simRng, terrainSeed } from '../core/seed.js';
import { player } from '../core/state.js';
import { frontierSites, newFrontMob } from '../encounters/frontier.js';
import { voidEncounter } from '../encounters/null.js';
import { encounterActive } from '../encounters/rules.js';
import { addRelic, equipmentBases } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { pleases } from '../player/faith.js';
import { gainXp, progress } from '../player/progress.js';
import { nearChasm } from './chasms.js';
import { chests, rollRarity } from './chests.js';
import { landClear } from './city.js';
import { collides } from './collision.js';
import { arena, enemies, mountain, respawnPoint, startingBloodAltar } from './map.js';
import { NORTHERN, regionAt, regionWeights, regions } from './regions.js';
import { waypoints } from './waypoints.js';

const regionBounds = [
  [100, plainsBorder, ABYSS_BORDER + 100, southBorder],
  [plainsBorder + 100, shadowBorder, ABYSS_BORDER + 100, southBorder],
  [100, shadowBorder, 80, ABYSS_BORDER - 80],
  [shadowBorder, whiteBorder, 100, SOUTHLANDS - 100],
  [whiteBorder, sporeBorder, 100, SOUTHLANDS - 100],
  [sporeBorder, glassBorder, 100, SOUTHLANDS - 100],
  [glassBorder, marchBorder, 100, SOUTHLANDS - 100],
  [100, shadowBorder, southBorder, SOUTHLANDS - 100],
  [marchBorder, world.w, 100, SOUTHLANDS - 100],
];
const loreNames = [
  ['The Shepherd’s Bell', 'The Broken Sundial', 'The Last Orchard'],
  ['The Weeping Gate', 'The Drowned Archive', 'The Lantern Grave'],
  ['The Frozen Pyre', 'The Choir of Embers', 'The Red Reliquary'],
  ['The Silent Observatory', 'The Ebon Bell', 'The Forgotten Watch'],
  ['The Ashen Pilgrim', 'The Unwritten Epitaph', 'The Ivory Well'],
  ['The Sleeping Bloom', 'The Spore Oracle', 'The Root of Dreams'],
  ['The Singing Obelisk', 'The Glass Ossuary', 'The Hourglass Tomb'],
  ['The Cinder Throne', 'The Furnace Shrine', 'The Charred Crown'],
  ['The Stirrup Cairn', 'The Paymaster’s Coffin', 'The Last Warm Stone'],
];
const loreText = [
  [
    'A bell sounds beneath the wind. Shepherds rang it when the Rift first opened.',
    'A broken dial conceals a supply cache from the old harvest.',
    'The last orchard still bears fruit beneath the storm.',
  ],
  [
    'Water pools around the gate. The Hollow remembers a city swallowed by rain.',
    'A sealed ledger records names of those who vanished into the flood.',
    'A lantern burns for the drowned; its warmth restores the living.',
  ],
  [
    'Embers freeze in midair; the old rift still whispers through the stone.',
    'A choir of bound embers guards the last tribute of its order.',
    'The reliquary radiates a warmth untouched by the abyss.',
  ],
  [
    'A shadow moves without a body. Sentinels once watched the edge of reality here.',
    'The bell rings without sound; its plinth holds their hidden payment.',
    'A silent sentinel offers shelter from the dark.',
  ],
  [
    'White ash settles on a monument whose name has been erased from history.',
    'An unwritten epitaph reveals a hollow of buried crystal.',
    'The ivory well reflects a sky that no longer exists.',
  ],
  [
    'The roots pulse with a slow, living rhythm. The bloom dreams of a different world.',
    'A luminous oracle has grown over a forgotten traveler’s supplies.',
    'Warm spores gather around the root, mending flesh and spirit.',
  ],
  [
    'A thousand reflections sing inside the fractured monument.',
    'Glass bones cradle the relics of an ancient procession.',
    'The hourglass holds an instant of perfect stillness.',
  ],
  [
    'Heat rises through the cracked throne of a forgotten king.',
    'A shrine of cooling obsidian conceals the forge’s last offerings.',
    'The charred crown casts a gentle warmth in the burning wastes.',
  ],
  [
    'Nine hundred riders left their stirrups here. None of them came back for them, and all of them came back.',
    'The dead were promised wages. Somebody kept the promise and then hid the chest.',
    'One stone is still warm. Whoever slept here last meant to return by morning.',
  ],
];
export const discoveries = [],
  wildDecor = [];
export function worldClear(x, y, pad = 180) {
  return (
    !nearChasm(x, y, 90) &&
    !collides(x, y, 30) &&
    landClear(x, y, 45, true) &&
    // Keep the foot of the mountain open, so it isn't hidden behind trees.
    !(Math.abs(x - mountain.x) < mountain.w * 0.52 && y > mountain.y - mountain.h && y < mountain.y + 330) &&
    // Trees are tall: the ones south of the den would hide the fight.
    Math.hypot(x - MATRIARCH_DEN.x, y - MATRIARCH_DEN.y - (y > MATRIARCH_DEN.y ? 220 : 0)) > MATRIARCH_DEN.r + 170 &&
    Math.hypot(x - DUNGEON_GATE.x, y - DUNGEON_GATE.y) > DUNGEON_GATE.clear + 60 &&
    Math.hypot(x - respawnPoint.x, y - respawnPoint.y) > 300 &&
    Math.hypot(x - startingBloodAltar.x, y - startingBloodAltar.y) > 250 &&
    Math.hypot(x - arena.x, y - arena.y) > arena.r + pad &&
    Math.hypot(x - voidEncounter.x, y - voidEncounter.y) > 360 + pad &&
    !frontierSites.some((t) => Math.hypot(x - t.x, y - t.y) < 470 + pad) &&
    !occupied(waypoints, x, y, pad) &&
    !occupied(discoveries, x, y, pad) &&
    !occupied(chests, x, y, 80)
  );
}
// These tests also run for every piece of scenery. Most objects are many screens apart.
function occupied(list, x, y, pad) {
  for (const o of list) {
    const dx = x - o.x;
    if (Math.abs(dx) < pad && dx * dx + (y - o.y) ** 2 < pad * pad) return true;
  }
  return false;
}
// Repopulate expanded original biomes with resident enemies, not extra dogmonkey invasions.
const wildernessTypes = [
  ['prairieProwler', 'stalker'],
  ['stalker', 'archer', 'boneguard'],
  ['demon', 'demonArcher'],
  ['skeletonArcher', 'boneguard', 'rareStalker'],
  ['boneguard', 'rareBrute', 'skeletonArcher'],
];
// Creatures per biome, for its whole area.
const WILDERNESS = 105,
  FRONTIER_WILD = 155;
export function discovered() {
  return (progress().discoveries ??= []);
}
export function discoveryNear() {
  return discoveries.find((o) => Math.hypot(o.x - player.x, o.y - player.y) < 85);
}
export function discoveryInteract() {
  const o = discoveryNear();
  if (!o) return false;
  if (discovered().includes(o.id)) {
    toast(o.name.toUpperCase() + ' · ' + o.lore);
    return true;
  }
  if (
    enemies.some((e) => e.hp > 0 && e.cacheGuard === o.id) ||
    encounterActive() ||
    enemies.some((e) => e.hp > 0 && e.ai?.state === 'combat' && Math.hypot(e.x - player.x, e.y - player.y) < 250)
  ) {
    toast('THE RELIC IS UNSTABLE · CLEAR NEARBY ENEMIES');
    return true;
  }
  discovered().push(o.id);
  pleases('discovery');
  gainXp(o.kind === 'memory' ? 8 : 5);
  if (o.kind === 'cache') {
    grantCurrency('coin', 6);
    grantCurrency('frostCrystal', 2);
    addRelic(equipmentBases[Math.floor(simRng() * equipmentBases.length)], o.region === 'march' ? 'Rare' : 'Common');
  } else if (o.kind === 'sanctuary') {
    player.hp = player.max;
    player.energy = 100;
    player.emberRegenBuff = Math.max(player.emberRegenBuff, 8);
    grantCurrency('hide', 2);
  } else grantCurrency('coin', 3);
  burst(o.x, o.y, o.color, 16);
  gameSfx('loot');
  toast(o.name.toUpperCase() + ' · ' + o.lore);
  return true;
}

// Runs once at startup, called by main.js.
export function setupDiscoveries() {
  for (let r = 0; r < NORTHERN; r++) {
    const reg = regions[r],
      b = regionBounds[r];
    const point = () => ({ x: b[0] + 70 + loreRng() * (b[1] - b[0] - 140), y: b[2] + 70 + loreRng() * (b[3] - b[2] - 140) });
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 240; j++) {
        const q = point();
        if (regionAt(q.x, q.y).id !== reg.id || !worldClear(q.x, q.y, 420)) continue;
        discoveries.push({
          ...q,
          id: reg.id + '-' + i,
          region: reg.id,
          name: loreNames[r][i],
          lore: loreText[r][i],
          kind: i === 0 ? 'memory' : i === 1 ? 'cache' : 'sanctuary',
          color: reg.color,
        });
        break;
      }
    }
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 120; j++) {
        const q = point();
        if (regionAt(q.x, q.y).id !== reg.id || !worldClear(q.x, q.y, 350)) continue;
        waypoints.push({
          ...q,
          id: reg.id + '-outpost-' + i,
          name: reg.name + ' · ' + ['Crossroads', 'Far Watch', 'Last Rest'][i],
        });
        break;
      }
    }
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 80; j++) {
        const q = point();
        if (!worldClear(q.x, q.y, 150)) continue;
        chests.push({ ...q, rarity: rollRarity(loreRng), opened: false });
        break;
      }
    }
    // Environmental objects are visual only and use deterministic placement. Mix shapes in transition belts.
    for (let i = 0; i < Math.round(((b[1] - b[0]) * (b[3] - b[2])) / 55000); i++) {
      const q = point();
      if (!worldClear(q.x, q.y, 95)) continue;
      const weights = regionWeights(q.x, q.y),
        pick = terrainHash(Math.floor(q.x), Math.floor(q.y), terrainSeed + 499);
      let k = 0,
        v = pick;
      for (; k < weights.length - 1; k++) {
        v -= weights[k];
        if (v <= 0) break;
      }
      wildDecor.push({ ...q, region: regions[k].id, variant: i % 4, scale: 0.55 + loreRng() * 1.25, phase: loreRng() * 6.283 });
    }
  }
  wildDecor.splice(0, wildDecor.length, ...wildDecor.filter(keepTree));
  for (const site of frontierSites) {
    const r = regions.findIndex((q) => q.id === site.id),
      b = regionBounds[r];
    for (let i = 0; i < FRONTIER_WILD; i++) {
      for (let j = 0; j < 60; j++) {
        const x = b[0] + 150 + loreRng() * (b[1] - b[0] - 300),
          y = b[2] + 150 + loreRng() * (b[3] - b[2] - 300);
        if (!worldClear(x, y, 230) || occupied(enemies, x, y, 250)) continue;
        enemies.push(
          newFrontMob(site, x, y, Math.round(site.hp * 0.85), {
            wild: true,
            homeX: x,
            homeY: y,
            arrival: 0,
            seed: i * 2.39996,
            ai: { state: 'idle' },
          }),
        );
        break;
      }
    }
  }
  for (let r = 0; r < 5; r++) {
    const b = regionBounds[r],
      types = wildernessTypes[r];
    for (let i = 0; i < WILDERNESS; i++) {
      for (let j = 0; j < 90; j++) {
        const x = b[0] + 100 + loreRng() * (b[1] - b[0] - 200),
          y = b[2] + 100 + loreRng() * (b[3] - b[2] - 200);
        if (!worldClear(x, y, 180) || Math.hypot(x - respawnPoint.x, y - respawnPoint.y) < 650 || occupied(enemies, x, y, 270))
          continue;
        const kind = types[i % types.length],
          ranged = kind.toLowerCase().includes('archer'),
          hp = [46, 62, 90, 120, 155][r] + (i % 4) * 8,
          rare = kind.startsWith('rare');
        enemies.push({
          kind,
          x,
          y,
          homeX: x,
          homeY: y,
          hp,
          max: hp,
          r: rare ? 21 : 17,
          speed: [76, 70, 83, 92, 94][r],
          hit: 0,
          slow: 0,
          range: ranged ? 300 : undefined,
          shotCd: 1.6,
          rare,
          respawn: 0,
          respawnDelay: rare ? 45 : 22,
          homePatrolIndex: 0,
          ai: {
            state: 'idle',
            returnX: null,
            returnY: null,
            aggroRadius: 340,
            leashDistance: 570,
            combatSpeed: 1.2,
            returnSpeed: 1.55,
          },
        });
        break;
      }
    }
  }
}
