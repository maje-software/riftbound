// The Southern Reaches beyond the homeland camps (world/homelands.js): each region's own beasts, outposts, lore stones,
// chests and scenery, placed once the sea has its shape (only on dry land, and on Gullrest Isle and the Claw only on the
// isles). The regions: world/regions.js; the scenery's looks: render/southlands.js; the woods: world/map.js.
import { SOUTHLANDS, decorBuckets, decorCell, world } from '../core/constants.js';
import { worldSeed } from '../core/seed.js';
import { BOOK } from '../quests/journey.js';
import { createRng, deriveSeed } from '../rng.js';
import { chests, rollRarity } from './chests.js';
import { discoveries, wildDecor, worldClear } from './discoveries.js';
import { camps, ferries, isleProps } from './homelands.js';
import { enemies } from './map.js';
import { regionAt, regions } from './regions.js';
import { addSkerries, isles, onIsle, onPeak, openSkybreak } from './relief.js';
import { waypoints } from './waypoints.js';

// For each region: where to look (x; the isles' own outlines for Gullrest and the Claw), its beasts (cycled), how many,
// chests, scenery, its three lore stones (a memory, a cache and a sanctuary) and its three outposts.
const REACHES = {
  isle: {
    x: [1200, 5400],
    beasts: ['duneProwler'],
    count: 14,
    chests: 4,
    decor: 70,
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
    x: [5300, 11800],
    beasts: ['ashStalker', 'ashStalker', 'demon'],
    count: 40,
    chests: 6,
    decor: 520,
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
    x: [11800, 18200],
    beasts: ['moorStalker', 'brute', 'moorStalker', 'archer'],
    count: 40,
    chests: 6,
    decor: 520,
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
    x: [18200, 25200],
    beasts: ['mossStalker', 'archer', 'mossStalker'],
    count: 40,
    chests: 6,
    decor: 460,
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
    x: [24800, 33200],
    beasts: ['lynxProwler', 'lynxProwler', 'mossStalker'],
    count: 18,
    chests: 4,
    decor: 90,
    lore: [
      [
        'The Sleeping Fox',
        'A ridge of rock curled up like a fox asleep. Old Russet’s father said a giant lay down here. He said a lot of things.',
      ],
      ['Russet’s Stash', 'Under a flat stone: a tin box, a map that leads back to the tin box, and somebody’s savings.'],
      ['The Lantern Tree', 'An oak hung with paper lanterns. The Foxfire Kin light one for every cub born on the Claw.'],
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
}
