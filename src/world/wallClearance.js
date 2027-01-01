// Reserve the built footprint after procedural placement, preserving resource IDs in old worlds.
import { segmentHitsCircle } from '../core/math.js';
import { clearSites } from './breakables.js';
import { cityTowers, cityWalls } from './city.js';
import { collides, forgetTrees, indexBoulders } from './collision.js';
import { wards } from './dawnGate.js';
import { wildDecor } from './discoveries.js';
import { isleProps } from './homelands.js';
import { fellTrees, structures, obstacles, trees } from './map.js';
import { provinces } from './provinces.js';
import { strongholds } from './strongholds.js';

export function clearMasonry() {
  const grid = new Map();
  function wall({ x, y, x2 = x, y2 = y, r = 24 }, extra = 0) {
    const radius = r + extra;
    const pad = radius + 235;
    for (let u = Math.floor((Math.min(x, x2) - pad) / 384); u <= Math.floor((Math.max(x, x2) + pad) / 384); u++)
      for (let v = Math.floor((Math.min(y, y2) - pad) / 384); v <= Math.floor((Math.max(y, y2) + pad) / 384); v++) {
        const k = u * 1024 + v;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push({ x, y, x2, y2, r: radius });
      }
  }
  function curtain(walls, towers) {
    for (const s of walls) wall(s, 22);
    for (const t of towers) wall({ ...t, r: 64 });
  }
  curtain(cityWalls, cityTowers);
  for (const s of strongholds) curtain(s.walls, s.towers);
  for (const w of wards) {
    curtain(w.sections, w.towers);
    wall({ x: w.gate.x - 172, y: w.gate.y, x2: w.gate.x + 172, r: 65 });
  }
  for (const b of structures)
    if (b.type === 'wall' || b.type === 'gate')
      wall({ x: b.x + 17, y: b.y + 17, x2: b.x + b.w - 17, y2: b.y + b.h - 17, r: b.h > b.w ? 56 : 34 });
  for (const p of provinces)
    for (const b of p.buildings)
      if (['wall', 'tower', 'bastion', 'rampart', 'fence'].includes(b.type)) {
        const half = Math.min(b.w, b.d) / 2;
        wall({ x: b.x - b.w / 2 + half, x2: b.x + b.w / 2 - half, y: b.y - b.d + half, y2: b.y - half, r: half + 10 });
      }
  function overlaps(o, extra = 0) {
    const list = grid.get(Math.floor(o.x / 384) * 1024 + Math.floor(o.y / 384));
    return list?.some((s) => segmentHitsCircle(s.x, s.y, s.x2, s.y2, o.x, o.y, s.r + (o.r || 18) + extra));
  }
  const coversGate = (o) => wards.some((w) => Math.abs(o.x - w.gate.x) < 230 && Math.abs(o.y - w.gate.y) < 265);
  const gone = fellTrees((t) => overlaps(t, 42) || coversGate(t));
  forgetTrees(gone);
  const standing = new Set(trees);
  clearSites((o) => (o.tree ? !standing.has(o.tree) : overlaps(o)));
  for (const group of [wildDecor, isleProps])
    for (const o of group) if (overlaps(o, 30) || (['tree', 'palm'].includes(o.kind) && coversGate(o))) o.hidden = true;
  // Preserve finite ore deposits, including their stable IDs.
  for (const o of obstacles)
    if (overlaps(o)) {
      let moved = false;
      for (let i = 1; i <= 96; i++) {
        const d = 55 * Math.sqrt(i);
        const q = { x: o.x + d * Math.cos(i * 2.4), y: o.y + d * Math.sin(i * 2.4), r: o.r };
        if (
          overlaps(q) ||
          collides(q.x, q.y, o.r) ||
          obstacles.some((a) => a !== o && Math.hypot(a.x - q.x, a.y - q.y) < a.r + o.r + 8)
        )
          continue;
        Object.assign(o, q);
        moved = true;
        break;
      }
      if (!moved) o.hidden = true;
    }
  indexBoulders();
}
