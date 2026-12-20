// Seeded tree stands, rock spurs and the remains of old expeditions across the open world.
import { OVERWORLD_WIDTH, world } from '../core/constants.js';
import { terrainNoise } from '../core/math.js';
import { worldSeed } from '../core/seed.js';
import { createRng, deriveSeed } from '../rng.js';
import { regionAt } from './regions.js';

// Tree and stone budgets for a full stand. Ash and snow have broken, wind-pruned lines.
// The more sheltered forests have broad crowns, low saplings and open glades.
const cover = {
  plains: [8, 3],
  forest: [19, 2],
  abyss: [5, 7],
  shadow: [11, 4],
  pale: [10, 5],
  spore: [13, 3],
  glass: [3, 9],
  cinder: [4, 7],
  march: [6, 5],
  ashfall: [7, 5],
  cairn: [9, 5],
  glade: [24, 2],
};
// One family per grove. Some neighbours seed a different species, with the usual local
// crown chosen at draw time. The numbers match the silhouettes in render/pines.js.
const groves = {
  plains: [0, 3, 15],
  forest: [1, 16, 10],
  abyss: [5, 17],
  shadow: [11, 2, 17],
  pale: [6, 13, 18],
  spore: [4, 16, 10],
  glass: [14, 19],
  cinder: [8, 19],
  march: [5, 17],
  ashfall: [8, 19],
  cairn: [6, 18, 13],
  glade: [9, 16, 0],
};
const inside = (x, y) => x > 75 && y > 85 && x < OVERWORLD_WIDTH - 75 && y < world.h - 75;
export function sowWilds(trees, rock) {
  const seed = deriveSeed(worldSeed, 'wildwoods'),
    rng = createRng(seed),
    pitch = 815;
  for (let cy = 0; cy < world.h; cy += pitch)
    for (let cx = 0; cx < OVERWORLD_WIDTH; cx += pitch) {
      const u = cx + rng() * pitch,
        v = cy + rng() * pitch,
        id = regionAt(u, v).id;
      if (!inside(u, v) || !cover[id]) continue; // Gullrest and the Claw have a separate island pass.
      const [leaf, stone] = cover[id],
        species = groves[id],
        crown = species[Math.floor(rng() * species.length)],
        shelter = terrainNoise(u, v, 1770, seed),
        n = Math.round(leaf * (0.34 + shelter) * (0.34 + rng())),
        heading = 5.4 * terrainNoise(u, v, 2450, seed + 6),
        c = Math.cos(heading),
        s = Math.sin(heading),
        spread = 138 + rng() * 260,
        breadth = 0.3 + rng() * 0.57;
      // Bent arcs instead of concentric disks. Each stand has a thick side and trails
      // off into young growth, sometimes with a single mature tree beyond the opening.
      for (let k = 0; k < n; k++) {
        const dist = Math.sqrt(rng()),
          a = rng() * 6.283,
          dx = spread * Math.cos(a) * dist,
          dy = spread * Math.sin(a) * dist * breadth + (0.45 * dx * dx) / spread,
          x = u + dx * c - dy * s,
          y = v + dx * s + dy * c;
        const r = 11 + (1 - dist) * 12 + rng() * 14;
        if (inside(x, y)) trees.push({ x, y, r, crown: rng() < 0.54 ? crown : undefined });
      }
      const x = u + 385 * c,
        y = v + 385 * s;
      if (rng() < 0.62 && inside(x, y)) trees.push({ x, y, r: 16 + rng() * 17 });
      // A short run of scree tapers off down one flank. Soft rocks never close a passage.
      if (rng() > 0.26 + stone * 0.067) continue;
      const length = Math.ceil(rng() * stone),
        side = (rng() < 0.5 ? -1 : 1) * (160 + rng() * 140);
      for (let i = 0; i < length; i++) {
        const t = i / length,
          dx = 300 * t - 140 + rng() * 48,
          dy = side + 42 * Math.sin(t * 5) + rng() * 60,
          x = u + dx * c - dy * s,
          y = v + dx * s + dy * c;
        if (inside(x, y)) rock(x, y, 8 + (1 - t) * 10 + rng() * 12);
      }
    }
}

const traces = {
  plains: ['bivouac', 'apiary', 'mill'],
  forest: ['bivouac', 'apiary', 'loom'],
  abyss: ['bones', 'astrolabe', 'furnace'],
  shadow: ['loom', 'astrolabe', 'bones'],
  pale: ['bivouac', 'bones', 'mill'],
  spore: ['loom', 'apiary', 'astrolabe'],
  glass: ['astrolabe', 'mill', 'furnace'],
  cinder: ['bones', 'furnace', 'mill'],
  march: ['bones', 'loom', 'bivouac'],
  ashfall: ['furnace', 'mill', 'bivouac'],
  cairn: ['astrolabe', 'mill', 'bivouac'],
  glade: ['apiary', 'loom', 'bivouac'],
  isle: ['mill', 'bivouac', 'apiary'],
  claw: ['loom', 'mill', 'furnace'],
};
export const campsites = [];
// The expedition survey runs after the coasts, landmarks and quest NPCs have been placed.
export function surveyCampsites(clear) {
  const rng = createRng(deriveSeed(worldSeed, 'wild-camps'));
  for (let y0 = 0; y0 < world.h; y0 += 1370)
    for (let x0 = 0; x0 < OVERWORLD_WIDTH; x0 += 1630) {
      if (rng() < 0.27) continue;
      for (let i = 0; i < 3; i++) {
        const x = Math.round(x0 + 260 + rng() * 1110),
          y = Math.round(y0 + 250 + rng() * 870);
        if (!inside(x, y) || !clear(x, y)) continue;
        const region = regionAt(x, y).id,
          kind = traces[region][Math.floor(rng() * traces[region].length)];
        campsites.push({
          x,
          y,
          region,
          kind,
          variant: Math.floor(rng() * 4),
          flip: rng() < 0.5 ? -1 : 1,
          phase: rng() * 6.283,
          scale: 0.78 + rng() * 0.34,
        });
        break;
      }
    }
}
