// Walking surfaces at the actual contact, including the floor beneath the raised bridge.
import { onRopeBridge } from './chasms.js';
import { pocketAt, shadowBorder } from '../core/constants.js';
import { layerOf } from './layers.js';
import { regionAt } from './regions.js';
import { districtAt } from './relief.js';
import { onBridge } from './rivers.js';
import { inCity, roads } from './city.js';
import { strongholdAt } from './strongholds.js';
import { harbourGround, harbourPier } from './harbours.js';
import { roads as islandRoads, coastTrails, villages } from './coast.js';
import { coast, inlandDistance, land, decks, chapelPools, wreckAt } from './tide.js';

// Lookup by local segment rather than checking every point on every footfall.
function pathIndex(lines) {
  const grid = new Map();
  for (const { w, points } of lines) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const segment = { x: a.x, y: a.y, dx, dy, d2: dx * dx + dy * dy || 1, r2: w * w };
      for (let cx = (Math.min(a.x, b.x) - w) >> 8; cx <= (Math.max(a.x, b.x) + w) >> 8; cx++)
        for (let cy = (Math.min(a.y, b.y) - w) >> 8; cy <= (Math.max(a.y, b.y) + w) >> 8; cy++) {
          const key = cy * 1024 + cx;
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push(segment);
        }
    }
  }
  return (x, y) =>
    grid.get((y >> 8) * 1024 + (x >> 8))?.some((s) => {
      const u = x - s.x,
        v = y - s.y;
      const t = Math.min(1, Math.max(0, (u * s.dx + v * s.dy) / s.d2));
      return (u - t * s.dx) ** 2 + (v - t * s.dy) ** 2 < s.r2;
    });
}
let road, trail;
function island(x, y) {
  if (wreckAt(x, y)) {
    const u = x - decks[1].x,
      v = y - decks[1].y;
    if (chapelPools.some((p) => ((p.x - u) / 85) ** 2 + ((p.y - v) / 23) ** 2 < 1)) return 'water';
    return 'wood';
  }
  if (villages.some((v) => ((x - v.x) / 395) ** 2 + ((y - v.y + 20) / 162) ** 2 < 1)) return 'cobble';
  trail ??= pathIndex(coastTrails().map((points, i) => ({ points, w: i < islandRoads.length ? 35 : 22 })));
  if (trail(x, y)) return 'path';
  const h = coast(x, y);
  if (!h || inlandDistance(h, x, y) < 68) return 'sand';
  return land.indexOf(h) < 3 ? 'grass' : 'stone';
}

function surface(a, layer, place) {
  const { x, y, surfaceId: id } = a;
  if (layer !== 'ground') return 'stone';
  if(place==='isle')return 'sand';
  if(place==='weir'||place==='mooncourt'||place==='highcourt')return 'stone';
  if (id?.startsWith('arch'))return 'cobble';
  if (id === 'bridge' || harbourPier(x, y)) return 'wood';
  const crossing = onRopeBridge(x, y);
  if (crossing) return crossing;
  if (id === 'strand') return 'sand';
  if (id === 'hill') return 'grass';
  if (id === 'stairs' || id === 'causeway') return 'cobble';
  if (id) return 'stone';
  if (harbourGround(x, y)) return 'cobble';
  if (place === 'tide') return island(x, y);
  if (place === 'mine') return 'metal';
  if (place === 'corsair') return 'wood';
  if (place === 'verdant') return 'grass';
  if (place) return 'stone';
  if (onBridge(x, y)) return x > shadowBorder ? 'cobble' : 'wood';
  if (inCity(x, y, -30) || strongholdAt(x, y)) return 'cobble';
  road ??= pathIndex(roads);
  if (road(x, y)) return 'path';
  if (districtAt(x, y)?.id === 'salt') return 'sand';
  const region = regionAt(x, y).id;
  if (region === 'pale' || region === 'abyss') return 'snow';
  if (['glass', 'isle', 'claw'].includes(region)) return 'sand';
  return ['shadow', 'cinder', 'cairn', 'march', 'ashfall'].includes(region) ? 'stone' : 'grass';
}
export function footing(a) {
  const layer = layerOf(a.y),
    place = pocketAt(a.x, a.y);
  return { ground: surface(a, layer, place), cave: layer === 'deep' || ['aerie', 'mine', 'warren', 'belfry', 'rift','highcourt','mooncourt'].includes(place) };
}
