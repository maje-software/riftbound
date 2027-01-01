// Solid objects grid, rock lookup, moving with collision.
import { blockAt, deckAt, taken, tileAt } from './earthworks.js';
import { inVortex } from './vortex.js';
import { footBlocks, onPeak, atSea, skybreakReady } from './relief.js';
import { onSpine } from './gloam.js';
import { courtWall } from './bloodCourt.js';
import { openLip } from './brinks.js';
import { helixWall } from './helix.js';
import { deckWall } from './corsairDeck.js';
import { archiveWall } from './archive.js';
import { wayhouses, wayhouseWall } from './wayhouses.js';
import { palaceSolid } from './palaces.js';
import { disputeSolid, drumAt } from './disputes.js';
import { provinceSolid } from './provinces.js';
import {
  FAR_ROOMS,
  OVERWORLD_WIDTH,
  POCKETS,
  pocketAt,
  collisionCell,
  collisionGrid,
  gridKey,
  world,
} from '../core/constants.js';
import { aerieWall } from './bellCaves.js';
import { spanAt, upper, crossStep, riseAt } from './spans.js';
import { inChasm } from './chasms.js';
import { harbourWall, harbourGround, harbourPier } from './harbours.js';
import { arcZ } from './air.js';
import { brink, faceRadius, lip, rockFace } from './scarps.js';
import { arch, rimWall } from './umbrage.js';
import { crownBounds, tideWall } from './tide.js';
import { villageWall } from './coast.js';
import { belfryWall } from './belfry.js';
import { warrenWall } from './warren.js';
import { setSupport, terrainZ, MAX_STEP, blockedAt, inTrialBounds, isTrial, recordStep, stepSupport } from './elevation.js';
import { player } from '../core/state.js';
import { inCave } from './caves.js';
import { citySolids } from './city.js';
import { layerOf } from './layers.js';
import { buildingSolids, caveSolid, mountainSolids, obstacles, trees } from './map.js';
import { inWater } from './rivers.js';
import { strongholdSolids } from './strongholds.js';
import { raidWall } from './sanctuary.js';
import { islandAt } from './sky.js';
import { metalWall } from './works.js';

export const felled = new WeakSet();
function indexSolid(o, minX, minY, maxX, maxY) {
  for (let cy = Math.floor(minY / collisionCell); cy <= Math.floor(maxY / collisionCell); cy++)
    for (let cx = Math.floor(minX / collisionCell); cx <= Math.floor(maxX / collisionCell); cx++) {
      const key = gridKey(cx, cy);
      let bucket = collisionGrid.get(key);
      if (!bucket) collisionGrid.set(key, (bucket = []));
      bucket.push(o);
    }
}
// The same trunk footprint applies to the initial forest and trees planted in the final pass.
export function indexTree(t) {
  const r = t.r * 0.55;
  indexSolid({ x: t.x, y: t.y, r, tree: t }, t.x - r, t.y - r, t.x + r, t.y + r);
}
// Trees taken off the map after collision was built (world/passes.js clears gates placed late): their trunks stop blocking.
export function forgetTrees(gone) {
  if (!gone.size) return;
  for (const bucket of collisionGrid.values())
    for (let i = bucket.length - 1; i >= 0; i--) if (gone.has(bucket[i].tree)) bucket.splice(i, 1);
}
// A wall from (x, y) to (x2, y2), r thick on both sides.
export function addWall(o) {
  indexSolid(o, Math.min(o.x, o.x2) - o.r, Math.min(o.y, o.y2) - o.r, Math.max(o.x, o.x2) + o.r, Math.max(o.y, o.y2) + o.r);
}
// Rocks are soft terrain, never solid blockers. Index by center for inexpensive player probes.
const rockGrid = new Map();
export function nearbyRocks(x, y, r, visit) {
  for (let j = Math.floor((y - r) / collisionCell); j <= Math.floor((y + r) / collisionCell); j++)
    for (let i = Math.floor((x - r) / collisionCell); i <= Math.floor((x + r) / collisionCell); i++) {
      const block = rockGrid.get(gridKey(i, j));
      if (block) for (const o of block) if (!o.hidden && !taken(o.rockId)) visit(o);
    }
}
export function rockNear(x, y, r = player.r) {
  let best, distance = Infinity;
  const cx = Math.floor(x / collisionCell),
    cy = Math.floor(y / collisionCell);
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const b = rockGrid.get(gridKey(cx + i, cy + j));
      if (!b) continue;
      for (const o of b) {
        const dx = x - o.x,
          dy = y - o.y,
          rr = o.r + r * 0.55;
        if (!o.hidden && dx * dx + dy * dy < rr * rr && dx * dx + dy * dy < distance && !taken(o.rockId)) {
          distance = dx * dx + dy * dy;
          best = o;
        }
      }
    }
  return best;
}
export const onRock = (x, y, r) => !!rockNear(x, y, r);
let scarpsReady = false;
export function openScarps() {
  scarpsReady = true;
}
// The walls of the rooms in the near column. Between two of them there is only rock.
function roomWall(room, x, y, r, overGap) {
  switch (room) {
    case 'mine':
      return metalWall(x, y, r);
    case 'verdant':
      return outOf(POCKETS.verdant, x, y, r);
    case 'maw':
      return raidWall(x, y, r) || outOf(POCKETS.maw, x, y, r);
    case 'belfry':
      return belfryWall(x, y, r);
    case 'warren':
      return warrenWall(x, y, r);
    case 'aerie':
      return aerieWall(x, y, r);
    case 'highcourt':
      return palaceSolid('sun', x, y, r);
    case 'mooncourt':
      return palaceSolid('moon', x, y, r);
    case 'isle':
    case 'weir':
      return disputeSolid(room, x, y, r, overGap);
  }
  return true;
}
const outOf = (b, x, y, r) => x - r < b.left || x + r > b.right || y - r < b.top || y + r > b.bottom;
export function collides(x, y, r, surfaceId = '', overGap = false, feet = -Infinity, descending = false) {
  if (blockAt(x, y, r)) return true;
  if (x > FAR_ROOMS) {
    const room = pocketAt(x, y);
    if (room === 'helix') return helixWall(x, y, r);
    if (room === 'corsair') return deckWall(x, y, r);
    if (room === 'hemon') return courtWall(x, y, r);
    if (room === 'archive') return archiveWall(x, y, r);
    if (wayhouses[room]) return wayhouseWall(wayhouses[room], x, y, r);
  }
  if (harbourGround(x, y, r + 260)) {
    if (harbourWall(x, y, r)) return true;
    if (harbourPier(x, y, r)) return false;
  }
  if (!overGap && (inChasm(x, y, r) || inVortex(x, y, r))) return true;
  const face = !descending && scarpsReady && rockFace(x, y, r);
  if (face) {
    if (feet === -Infinity) return true;
    // A jumping body can approach the wall from below. Its centre can cross
    // the brink only once its boots clear the actual upper shelf.
    const edge = lip(face, x);
    if (feet < terrainZ(x, edge + (y <= edge + 10 ? -11 : 11))) return true;
  }
  const layer = layerOf(y);
  if (layer !== 'ground')
    return layer === 'sky' ? !islandAt(x, y, r) : !inCave(x, y, r, false, overGap);
  if (x < r || y < r || x > world.w - r || y > world.h - r) return true;
  if (x + r > OVERWORLD_WIDTH) {
    if (x > FAR_ROOMS) return overGap && crownBounds(x, y) ? false : tideWall(x, y, r) || villageWall(x, y, r);
    return roomWall(pocketAt(x, y), x, y, r, overGap);
  }
  if (skybreakReady && isTrial(x, y) && blockedAt(x, y, r, surfaceId)) return true;
  if (provinceSolid(x, y, r) || rimWall(x, y, r)) return true;
  if (Math.abs(x - arch.x) < 95 - r && y > arch.y - 560 && y < arch.y + 910) return false;
  if ((atSea(x, y, r) || inWater(x, y, r)) && !deckAt(x, y)) return true;
  for (let cy = Math.floor((y - r) / collisionCell); cy <= Math.floor((y + r) / collisionCell); cy++)
    for (let cx = Math.floor((x - r) / collisionCell); cx <= Math.floor((x + r) / collisionCell); cx++) {
      const bucket = collisionGrid.get(gridKey(cx, cy));
      if (!bucket) continue;
      for (const o of bucket) {
        if (o.tree && (felled.has(o.tree) || inVortex(o.tree.x, o.tree.y, 34))) continue;
        if (o.x2 !== undefined) {
          // a wall from (x, y) to (x2, y2)
          const wx = o.x2 - o.x,
            wy = o.y2 - o.y,
            t = Math.max(0, Math.min(1, ((x - o.x) * wx + (y - o.y) * wy) / (wx * wx + wy * wy)));
          // a mountain's foot blocks only where the rock of its picture stands
          if (Math.hypot(x - o.x - wx * t, y - o.y - wy * t) >= r + o.r) continue;
          if (o.vault && feet >= terrainZ(o.x, o.y) + o.vault) continue;
          if (!o.foot || footBlocks(o.foot, x, y, r)) return true;
        } else if (o.w !== undefined) {
          if (x + r > o.x && x - r < o.x + o.w && y + r > o.y && y - r < o.y + o.h) return true;
        } else {
          const dx = x - o.x,
            dy = y - o.y,
            rr = r + o.r;
          if (dx * dx + dy * dy < rr * rr) return true;
        }
      }
    }
  return false;
}
// For normal walking and ability displacement. Resolve support first so a pillar below a bridge
// never collides with a rider on its deck. Flat-world collision remains authoritative at the landfall.
function trialMove(e, x, y) {
  return skybreakReady && (isTrial(e.x, e.y) || isTrial(x, y));
}
// Above the brink the player can still turn back. Across the steep strip only
// allow progress toward the lower shelf, leaving walls and chasms solid.
function downFace(px, py, x, y, r) {
  const face = rockFace(x, y, r);
  if (!face) return false;
  const before = py - lip(face, px),
    after = y - lip(face, x);
  if (before <= -brink && after <= -brink) return true;
  if (after < before) return false;
  if (before <= -brink) {
    // Don't commit to a drop onto a blocked landing.
    const bottom = lip(face, x) + faceRadius(r) + 1;
    for (let v = y; v < bottom; v += 8) if (collides(x, v, r, '', false, -Infinity, true)) return false;
    if (collides(x, bottom, r)) return false;
  }
  return true;
}
export function tryMove(e, x, y, descend = false) {
  if (trialMove(e, x, y)) {
    const next = stepSupport(e, x, y);
    if (!next.ok) return next.reason;
    if (collides(x, y, e.r || 12, next.surfaceId)) return 'obstacle';
    e.z = next.z;
    e.surfaceId = next.surfaceId;
  } else {
    // Long displacement (Shadowstep, knockback) must not tunnel through a tower rim or thin wall.
    const length = Math.hypot(x - e.x, y - e.y);
    if (!Number.isFinite(length) || length > 10000) return 'distance';
    const feet = arcZ(e);
    const n = Math.max(1, Math.ceil(length / 11));
    let id = e.surfaceId || '',
      z = upper(id) ? e.z : terrainZ(e.x, e.y),
      px = e.x,
      py = e.y;
    for (let i = 1; i <= n; i++) {
      const u = e.x + ((x - e.x) * i) / n,
        v = e.y + ((y - e.y) * i) / n;
      const span = spanAt(u, v, 16);
      if (span || upper(id)) {
        id = crossStep(span, id, px, u, v, e.r || 12);
        if (id === null) return 'bridge rail';
      }
      const drum = drumAt(u, v),
        jump = e.jumpT > 0;
      const walkingDeck = drum && drum === drumAt(px, py);
      const downhill = descend && !jump && !id && downFace(px, py, u, v, e.r || 12);
      if (
        !upper(id) &&
        !walkingDeck &&
        collides(u, v, e.r || 12, '', jump, feet, downhill) &&
        !(e === player && openLip(u, v, e.r || 12))
      )
        return 'obstacle';
      const next = terrainZ(u, v) + (upper(id) ? riseAt(span, u) : 0);
      if (Math.abs(next - z) > MAX_STEP && !(downhill && next < z) && !(jump && (drum || drumAt(px, py)))) {
        const rim = Number.isFinite(feet) && (rockFace(u, v, e.r || 12) || rockFace(px, py, e.r || 12));
        const from = tileAt(px, py), to = tileAt(u, v);
        const cut = from !== to && (from?.level || to?.level);
        const canStep = cut && (next < z || next <= feet || to?.base === 'stair' || from?.base === 'stair');
        if (!canStep && (!rim || next > feet)) return 'step';
      }
      px = u;
      py = v;
      z = next;
    }
    // Custom encounters also move their own actors directly. If they have no stored
    // support, keep sampling live terrain after a push rather than freezing the push height.
    if (e.z !== undefined || e.surfaceId !== undefined || upper(id)) {
      e.z = z;
      if (upper(id) || upper(e.surfaceId)) e.surfaceId = id;
    }
  }
  e.x = x;
  e.y = y;
  return '';
}
// A blocked diagonal can still move along a sloping ridge. Only try shorter, collision-checked steps.
const slideAngles = [15, 30, 45, 60, 75].map((a) => {
  const r = (a * Math.PI) / 180;
  return [Math.cos(r) ** 2, Math.cos(r) * Math.sin(r)];
});
function slideRidge(e, dx, dy) {
  const { x, y } = e;
  if (
    e.surfaceId ||
    x >= OVERWORLD_WIDTH ||
    layerOf(y) !== 'ground' ||
    spanAt(x, y, 56) ||
    (!onPeak(x, y, 48) && !onSpine(x, y, (e.r || 12) + 40))
  )
    return false;
  if (dx && dy && !tryMove(e, x + dx, y + dy)) return true;
  for (const [forward, side] of slideAngles) {
    const u = x + dx * forward,
      v = y + dy * forward;
    if (!tryMove(e, u - dy * side, v + dx * side) || !tryMove(e, u + dy * side, v - dx * side)) return true;
  }
  return false;
}
export function moveEntity(e, dx, dy, slide = false) {
  if (
    skybreakReady &&
    (inTrialBounds(e.x, e.y, 30) || inTrialBounds(e.x + dx, e.y + dy, 30)) &&
    (isTrial(e.x, e.y) || isTrial(e.x + dx, e.y + dy) || isTrial(e.x + dx, e.y))
  ) {
    const { x, y, z = 0, surfaceId } = e;
    const blockedX = dx && tryMove(e, x + dx, y);
    const blockedY = dy && tryMove(e, e.x, y + dy);
    recordStep(e, z, x !== e.x || y !== e.y, blockedX || blockedY, surfaceId);
    return;
  }
  const { x, y, surfaceId } = e;
  const avatar = surfaceId !== undefined;
  const z = avatar ? (e.z ?? terrainZ(x, y)) : 0;
  const descend = slide && e === player;
  const blockedX = dx && tryMove(e, x + dx, y, descend);
  const blockedY = dy && tryMove(e, e.x, y + dy, descend);
  const blocked = blockedX || blockedY;
  const moved = slide && blocked === 'obstacle' && x === e.x && y === e.y && slideRidge(e, dx, dy);
  if (avatar) recordStep(e, z, e.x !== x || e.y !== y, moved ? '' : blocked, surfaceId);
}

// Reindex after the final masonry pass moves ore clear of a foundation.
export function indexBoulders() {
  rockGrid.clear();
  let index = 0;
  for (const o of obstacles) {
    if (o.rockId === undefined) Object.defineProperty(o, 'rockId', { value: index });
    index++;
    const key = gridKey(Math.floor(o.x / collisionCell), Math.floor(o.y / collisionCell));
    let bucket = rockGrid.get(key);
    if (!bucket) rockGrid.set(key, (bucket = []));
    bucket.push(o);
  }
}
// Runs once at startup, called by main.js.
export function setupCollision() {
  indexBoulders();
  for (const t of trees) indexTree(t);
  for (const o of [...citySolids, ...strongholdSolids]) {
    const r = o.r || 0;
    indexSolid(
      o,
      Math.min(o.x, o.x2 ?? o.x) - r,
      Math.min(o.y, o.y2 ?? o.y) - r,
      Math.max(o.x + (o.w || 0), o.x2 ?? o.x) + r,
      Math.max(o.y + (o.h || 0), o.y2 ?? o.y) + r,
    );
  }
  for (const b of [...buildingSolids, ...mountainSolids, caveSolid]) indexSolid(b, b.x, b.y, b.x + b.w, b.y + b.h);
}

export function clearFooting(a) {
  const r = a.r || 20;
  if (!inChasm(a.x, a.y, r) && !rockFace(a.x, a.y, r) && !harbourWall(a.x, a.y, r)) return;
  for (let distance = 22; distance <= 1000; distance += 22) {
    for (const offset of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const x = a.x + Math.sin((offset * Math.PI) / 4) * distance,
        y = a.y + Math.cos((offset * Math.PI) / 4) * distance;
      if (collides(x, y, r + 2)) continue;
      a.x = x;
      a.y = y;
      if ('homeX' in a) Object.assign(a, { homeX: x, homeY: y, goalX: x, goalY: y });
      if ('z' in a) setSupport(a);
      return;
    }
  }
}
// The nearest place around (x, y) where something of radius r can stand: a quest item, a camp, somebody who just arrived.
export function freeSpot(x, y, r = 26) {
  for (let k = 0; k < 400; k++) {
    const a = k * 2.4,
      d = 14 * Math.sqrt(k) * 1.6,
      px = x + Math.cos(a) * d,
      py = y + Math.sin(a) * d;
    if (!collides(px, py, r)) return { x: px, y: py };
  }
  return { x, y };
}
