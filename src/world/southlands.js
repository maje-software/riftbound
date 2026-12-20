// The Southern Reaches beyond the homeland camps (world/homelands.js): each region's own beasts, outposts, lore stones,
// chests and scenery, placed once the sea has its shape (only on dry land, and on Gullrest Isle and the Claw only on the
// isles). The regions: world/regions.js; the scenery's looks: render/southlands.js; the woods: world/map.js.
import { SOUTHLANDS, decorBuckets, decorCell, world } from '../core/constants.js';
import { worldSeed } from '../core/seed.js';
import { BOOK } from '../quests/journey.js';
import { people } from '../quests/people.js';
import { createRng, deriveSeed } from '../rng.js';
import { chasms } from './chasms.js';
import { chests, rollRarity } from './chests.js';
import { collides } from './collision.js';
import { discoveries, wildDecor, worldClear } from './discoveries.js';
import { harbourGround } from './harbours.js';
import { camps, ferries, isleProps } from './homelands.js';
import { nearPath, rockFace } from './scarps.js';
import { enemies } from './map.js';
import { regionAt, regions } from './regions.js';
import { addSkerries, isles, onIsle, onPeak, openSkybreak } from './relief.js';
import { waypoints } from './waypoints.js';

// For each region: where to look (x; the isles' own outlines for Gullrest and the Claw), its beasts (cycled), how many,
// chests, scenery, its three lore stones (a memory, a cache and a sanctuary) and its three outposts.
const REACHES = {
  isle: {
    x: [2400, 10800],
    beasts: ['duneProwler'],
    count: 35,
    chests: 4,
    decor: 280,
    lore: [
      [
        'The Drowned Bell',
        'A ship’s bell hangs from a post above the tideline. The Tidekin ring it for every boat that didn’t come home.',
      ],
      [
        'The Smugglers’ Cleft',
        'A cleft in the rock, dry above the waterline. Someone left a crate here and never came back for it.',
      ],
      ['The Gull Shrine', 'Driftwood, shells and a ring of stones. The wind drops the moment you step inside it.'],
    ],
    outposts: ['Saltpans', 'Gannet Point', 'Wreck Cove'],
  },
  ashfall: {
    x: [10600, 23600],
    beasts: ['ashStalker', 'ashStalker', 'demon'],
    count: 100,
    chests: 6,
    decor: 2080,
    lore: [
      [
        'The Unburned Door',
        'A doorframe of black stone stands alone in the ash. The Kindred say the valley was a house once, and this is all of it that would not burn.',
      ],
      [
        'The Coal-Bearers’ Hoard',
        'Under a slab, wrapped in oilcloth: what the coal-bearers hid from the last tax collector to come this far south.',
      ],
      ['The Warm Spring', 'Water rises hot out of the ash and smells of iron. The Kindred bathe their wounds in it.'],
    ],
    outposts: ['Cinder Steps', 'The Smoking Ford', 'Blackthorn Rise'],
  },
  cairn: {
    x: [23600, 36400],
    beasts: ['moorStalker', 'brute', 'moorStalker', 'archer'],
    count: 100,
    chests: 6,
    decor: 2080,
    lore: [
      ['The Winter Stones', 'Forty-one stones in a ring, one for every winter the Stonekin outlasted. There is room for more.'],
      [
        'The Peat Cutters’ Store',
        'A dry hollow under the peat, lined with slate. The cutters keep spare tools here, and a little more than tools.',
      ],
      [
        'The Hearth Barrow',
        'An old barrow, open at one end. Someone keeps hearthstone burning in it for anybody caught out on the moor.',
      ],
    ],
    outposts: ['Heather Gate', 'The Long Barrow', 'Peat Cutters’ Rest'],
  },
  glade: {
    x: [36400, 50400],
    beasts: ['mossStalker', 'archer', 'mossStalker'],
    count: 100,
    chests: 6,
    decor: 1840,
    lore: [
      [
        'The First Thorn',
        'The oldest thorn-tree of the glade, split by lightning and still alive. The Sylvan say it was planted the night the Rift opened.',
      ],
      [
        'The Hollow Oak',
        'A door is cut so neatly into this oak that it is hard to find. The Circle leaves supplies inside for travellers.',
      ],
      [
        'The Moonwell',
        'A still pool under the canopy. The glade’s little lights gather over it at dusk, and the water tastes of rain.',
      ],
    ],
    outposts: ['Mossway', 'The Old Root', 'Bramblewatch'],
  },
  claw: {
    x: [49600, 66400],
    beasts: ['lynxProwler', 'lynxProwler', 'mossStalker'],
    count: 45,
    chests: 4,
    decor: 360,
    lore: [
      [
        'The Sleeping Fox',
        'A ridge of rock curled up like a fox asleep. Old Russet’s father said a giant lay down here. He said a lot of things.',
      ],
      ['Russet’s Stash', 'Under a flat stone: a tin box, a map that leads back to the tin box, and somebody’s savings.'],
      ['The Lantern Tree', 'An oak hung with paper lanterns. The Foxholt Lodge lights one for every traveller lost at sea.'],
    ],
    outposts: ['First Bend', 'Second Bend', 'Clawtip'],
  },
};
const ISLES = new Set(['isle', 'claw']);
const FIRST_CHEST = 4000; // chests are saved by legacyId: the ledges' are 3000 on, these 4000 on

// Runs once at startup, called by main.js (after world/homelands.js has built the camps).
export function setupSouthlands() {
  const rng = createRng(deriveSeed(worldSeed, 'southlands')),
    // E does the first thing in reach: no waystone, lore stone or chest where a task's things lie on the ground.
    tasks = BOOK.flatMap((q) => q.steps.filter((s) => s.at).map((s) => [s.at[0], s.at[1], (s.spread || 0) + 220]));
  let chestId = FIRST_CHEST;
  for (const [id, o] of Object.entries(REACHES)) {
    const reg = regions.find((r) => r.id === id),
      isle = ISLES.has(id) && isles.find((v) => v.id === id),
      [x0, x1, y0, y1] = isle ? [isle.x0, isle.x1, isle.y0, isle.y1] : [...o.x, SOUTHLANDS - 400, world.h - 150],
      point = () => ({ x: x0 + rng() * (x1 - x0), y: y0 + rng() * (y1 - y0) }),
      // Dry ground of this region, out of the mountains' pictures, away from the camp and the ferry.
      fits = (q, pad, camp = 650) =>
        regionAt(q.x, q.y).id === id &&
        (!isle || onIsle(q.x, q.y, 60)) &&
        (isle || q.y < 44500 || Math.abs(q.x-20400)>1350) &&
        !onPeak(q.x, q.y, 20) &&
        !camps.some((c) => Math.hypot(q.x - c.x, q.y - c.y) < camp) &&
        !ferries.some((f) => Math.hypot(q.x - f.x, q.y - f.y) < 240) &&
        !tasks.some(([x, y, r]) => Math.hypot(q.x - x, q.y - y) < r) &&
        worldClear(q.x, q.y, pad),
      find = (pad, tries, camp) => {
        for (let j = 0; j < tries; j++) {
          const q = point();
          if (fits(q, pad, camp)) return q;
        }
        return null;
      };
    o.lore.forEach(([name, lore], i) => {
      const q = find(420, 400, 900) || find(200, 600, 500); // every region needs all three, for its survey
      if (q)
        discoveries.push({
          ...q,
          id: id + '-' + i,
          region: id,
          name,
          lore,
          kind: ['memory', 'cache', 'sanctuary'][i],
          color: reg.color,
        });
    });
    o.outposts.forEach((name, i) => {
      const q = find(350, 300, 1100) || find(200, 400, 600);
      if (q) waypoints.push({ ...q, id: id + '-outpost-' + i, name: reg.name + ' · ' + name });
    });
    for (let i = 0; i < o.chests; i++) {
      const q = find(150, 200, 700);
      if (q) chests.push({ ...q, rarity: i % 3 === 2 ? 'Rare' : rollRarity(rng), opened: false, legacyId: chestId++ });
    }
    for (let i = 0; i < o.count; i++) {
      const q = find(180, 120, 800);
      if (!q || enemies.some((e) => Math.abs(e.x - q.x) < 270 && Math.hypot(e.x - q.x, e.y - q.y) < 270)) continue;
      const kind = o.beasts[i % o.beasts.length],
        ranged = kind === 'archer',
        hp = 44 + (i % 4) * 6 + (kind === 'brute' || kind === 'demon' ? 14 : 0);
      enemies.push({
        kind,
        x: q.x,
        y: q.y,
        homeX: q.x,
        homeY: q.y,
        hp,
        max: hp,
        r: kind === 'brute' ? 17 : 15,
        speed: ranged ? 66 : 74,
        hit: 0,
        slow: 0,
        range: ranged ? 290 : undefined,
        shotCd: 1.6,
        respawn: 0,
        respawnDelay: 24,
        homePatrolIndex: 0,
        seed: i * 2.39996,
        ai: {
          state: 'idle',
          returnX: null,
          returnY: null,
          aggroRadius: 300,
          leashDistance: 520,
          combatSpeed: 1.25,
          returnSpeed: 1.55,
        },
      });
    }
    // The scenery: standing stones, brambles, basalt... (render/southlands.js), never on the isles' own plants.
    for (let i = 0; i < o.decor; i++) {
      const q = point();
      if (!fits(q, 95, 600) || isleProps.some((p) => Math.abs(p.x - q.x) < 70 && Math.abs(p.y - q.y) < 70)) continue;
      const d = { ...q, region: id, variant: i % 4, scale: 0.6 + rng() * 0.7, phase: rng() * 6.283 };
      wildDecor.push(d);
      const key = Math.floor(d.x / decorCell) + ',' + Math.floor(d.y / decorCell);
      if (!decorBuckets.has(key)) decorBuckets.set(key, []);
      decorBuckets.get(key).push(d);
    }
  }
  addSkerries();
  openSkybreak();
  provisionCrossings(tasks);
}

// Try to fit one guarded supply cache beside a crossing in each mainland region.
// This pass runs after the shore, camps and mountain walls have settled. IDs are per region,
// so a seed with no open ground in one region can never shift the others' saved rewards.
const sentries = [
  'prairieProwler',
  'stalker',
  'demon',
  'boneguard',
  'rareBrute',
  'stalker',
  'skeletonArcher',
  'brute',
  'boneguard',
];
function provisionCrossings(tasks) {
  for (const [i, reg] of regions.entries()) {
    const span = chasms.find((c) => !c.coastal && c.zone === reg.id && c.bridge);
    if (!span) continue;
    const rng = createRng(deriveSeed(worldSeed, 'supply-' + reg.id)),
      legacyId = 5000 + i,
      kind = sentries[i] ?? REACHES[reg.id].beasts[0],
      hp = reg.south ? 48 : (60 + i * 25) * (reg.id === 'march' ? 6 : 1);
    for (let j = 0; j < 24; j++) {
      const bank = rng() < 0.5 ? -1 : 1,
        side = rng() < 0.5 ? -1 : 1,
        x = span.x + side * (338 + rng() * 170),
        y = (bank < 0 ? span.bridge.top : span.bridge.bottom) + bank * (142 + rng() * 124);
      if (
        regionAt(x, y).id !== reg.id ||
        harbourGround(x, y, 260) ||
        nearPath(x, y, 152) ||
        rockFace(x, y, 142) ||
        onPeak(x, y, 142) ||
        collides(x, y, 134) ||
        !worldClear(x, y, 370) ||
        tasks.some(([tx, ty, r]) => Math.hypot(tx - x, ty - y) < r + 280) ||
        people.some((p) => Math.hypot(p.x - x, p.y - y) < 540) ||
        camps.some((p) => Math.hypot(p.x - x, p.y - y) < 960) ||
        chests.some((p) => Math.hypot(p.x - x, p.y - y) < 330) ||
        enemies.some((e) => Math.abs(e.x - x) < 248 && Math.hypot(e.x - x, e.y - y) < 248)
      )
        continue;
      chests.push({ x, y, legacyId, opened: false, rarity: rollRarity(rng) });
      // Sentries defend the supplies, leaving a clear line straight across the deck.
      for (const dir of [-1, 1]) {
        const sx = x + side * (dir < 0 ? 48 : -52),
          sy = y + dir * 86;
        enemies.push({
          kind,
          x: sx,
          y: sy,
          homeX: sx,
          homeY: sy,
          r: 17,
          hp,
          max: hp,
          speed: 78 + (reg.south ? 0 : i * 4),
          hit: 0,
          slow: 0,
          range: kind === 'skeletonArcher' ? 260 : undefined,
          shotCd: 1.6,
          guardId: legacyId,
          respawn: 0,
          respawnDelay: 90,
          ai: { state: 'idle', aggroRadius: 208, leashDistance: 420, combatSpeed: 1.2, returnSpeed: 1.55 },
        });
      }
      break;
    }
  }
}
