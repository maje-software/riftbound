// Physical starter boundaries and the walkable ground used by the flight of the firebird.
import { addWall, collides, freeSpot, forgetTrees } from './collision.js';
import { respawnPoint, fellTrees, traders, startingBloodAltar, sealSite, enemies, cows } from './map.js';
import { insideOutline, segmentHitsCircle } from '../core/math.js';
import { banditCamps, campfire, forestCrews } from './emberwatch.js';
import { camps } from './homelands.js';
import { chests } from './chests.js';
import { discoveries } from './discoveries.js';
import { waypoints } from './waypoints.js';
import { people } from '../quests/people.js';
import { setSupport, terrainZ } from './elevation.js';

export const wards = [];
// Width, north and south extents, direction of departure, road offset, banner and illuminated trim.
const plans = {
  ember: [2030, 1700, 1610, 1, -380, '#a32f39', '#ffbf54'],
  glade: [1660, 1490, 1220, -1, -510, '#13716a', '#b8fa86'],
  ashfall: [1690, 1460, 1410, -1, -180, '#95294e', '#ff8760'],
  cairn: [1550, 1550, 1560, -1, -350, '#385998', '#9ce7ff'],
  isle: [1440, 1010, 1360, -1, 0, '#186a93', '#73ffdb'],
};
export const dawnWard = (home) => wards.find((w) => w.home === home);
export const separation = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// The Southern Road skirts Wintercairn, then curves around the Thorn Circle onto
// a river bridge. Taper the two facing walls so the road stays outside both towns.
const eastAt = (w, y) => w.x + (w.home === 'glade' ? 980 + (y - w.y) * 0.46 : w.width);
const southAt = (w, x) => w.y + (w.home === 'cairn' ? 300 + (x - w.x) * 0.15 : w.south);
export function insideWard(w, p, pad = 0) {
  const dx = Math.max(w.x - w.width - p.x, p.x - eastAt(w, p.y)),
    dy = Math.max(w.y - w.north - p.y, p.y - southAt(w, p.x));
  return dx <= pad && dy <= pad && dx + dy <= pad * 1.4 - w.cut;
}
// Clicks through a starter wall first lead to the approach on the near
// side of the gate. Keep walking through the opening until clear of its posts.
export function throughGate(from, to) {
  for (const w of wards) {
    const side = (from.y - w.gate.y) * w.dir;
    const dx = Math.abs(from.x - w.gate.x);
    const outside = !insideWard(w, to, 140);
    if (dx < 83 && Math.abs(side) < 104 && (outside || insideWard(w, to, -140)))
      return { x: w.gate.x, y: w.gate.y + w.dir * (outside ? 116 : -116) };
    const leaving = insideWard(w, from) && outside;
    const returning = !insideWard(w, from) && insideWard(w, to, -140);
    if (!leaving && !returning) continue;
    // A click on the far side of the whole country is not an order to enter that town.
    if (returning && Math.abs(from.x - w.x) > w.width + 600) continue;
    const dir = leaving ? w.dir : -w.dir;
    const crossing = dx < 66 && Math.abs(side) < 172;
    return { x: w.gate.x, y: w.gate.y + dir * (crossing ? 130 : -148) };
  }
  return to;
}
// A hero may leave by travel or flight. Shelter the bends of the curtain
// that extend as far as 125 units beyond the nominal boundary.
export function beyondCamp(slot) {
  const a = slot.avatar;
  if (!a.originLocked || inStartingZone(a.x, a.y)) return false;
  const f = slot.progress.firstFlight;
  return !f || f.left || !inStartingZone(a.x, a.y, 160);
}
// Starting zones are quiet: no crisis, road event or night hunter begins in one, and none of them follows a hero inside.
// pad: how far outside the walls still counts.
export const inStartingZone = (x, y, pad = 0) => wards.some((w) => insideWard(w, { x, y }, pad));
function street(x, y) {
  // Test the length of the road, not just the centre of the arch.
  let score = 0;
  for (let j = -285; j <= 285; j += 38) {
    if (collides(x, y + j, 26)) return -100;
    for (const u of [-60, 60]) if (!collides(x + u, y + j, 24)) score++;
  }
  return score;
}
function gateway(w, offset, outposts) {
  const y = w.y + (w.dir > 0 ? w.south : -w.north);
  let best = -Infinity,
    x = w.x + offset;
  for (let k = 0; k < 40; k++) {
    const shift = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 46;
    const u = w.x + offset + shift;
    if (u < w.x - w.width + w.cut + 240 || u > eastAt(w, y) - w.cut - 240) continue;
    // The two ends at the arch cannot bend. Leave room for the gateposts and the guards.
    const blocked = outposts.some((s) => Math.abs(s.x - u) < 270 && Math.abs(s.y - y) < 150);
    const score = street(u, y) - k * 0.36 - (blocked ? 60 : 0);
    if (score > best) {
      best = score;
      x = u;
    }
    if (best >= 31) break;
  }
  return { x, y, name: 'Dawn Gate' };
}
// Bend a curtain out around a reserved site. Every piece shares its endpoints with its neighbours.
function curtain(w, a, b, sites) {
  const n = Math.ceil(separation(a, b) / 112),
    dx = (b.x - a.x) / n,
    dy = (b.y - a.y) / n;
  const length = Math.hypot(dx, dy);
  let prev = a;
  for (let i = 1; i <= n; i++) {
    const x = a.x + i * dx,
      y = a.y + i * dy;
    let lean = 0;
    if (i < n)
      for (const o of sites) {
        const along = Math.abs((o.x - x) * dx + (o.y - y) * dy) / length;
        if (along > 244) continue;
        // Leave sites on their original side. A fixed outward bulge can bury an exterior waystone.
        const side = ((o.x - x) * dy - (o.y - y) * dx) / length;
        const clearance = 125 - Math.max(0, along - 112) * 0.95;
        const shift = side >= 0 ? Math.min(0, side - clearance) : Math.max(0, side + clearance);
        if (Math.abs(shift) > Math.abs(lean)) lean = shift;
      }
    const next = { x: x + (dy / length) * lean, y: y - (dx / length) * lean };
    const segment = { ...prev, x2: next.x, y2: next.y, r: 24 };
    w.sections.push(segment);
    addWall(segment);
    if (i < n && i % 4 === 0 && separation(next, w.gate) > 260) w.towers.push(next);
    prev = next;
  }
}
function enclose(w, sites) {
  const { x, y, width, north, south, cut, gate } = w;
  const l = x - width,
    r = eastAt(w, y + south),
    t = y - north,
    b = southAt(w, x + width);
  const corners = [
    [l + cut, t],
    [eastAt(w, t) - cut, t],
    [eastAt(w, t + cut), t + cut],
    [eastAt(w, b - cut), b - cut],
    [r - cut, southAt(w, r - cut)],
    [l + cut, southAt(w, l + cut)],
    [l, southAt(w, l) - cut],
    [l, t + cut],
  ].map(([x, y]) => ({ x, y }));
  for (const [i, a] of corners.entries()) {
    const end = corners[(i + 1) % 8];
    if (i === (w.dir < 0 ? 0 : 4)) {
      const left = { x: gate.x + w.dir * 116, y: gate.y },
        right = { x: gate.x - w.dir * 116, y: gate.y };
      curtain(w, a, left, sites);
      curtain(w, right, end, sites);
    } else curtain(w, a, end, sites);
    w.towers.push(a);
  }
}
// The walls go up after creatures have been placed. Move only a trapped spawn,
// in small rings on its original side of the wall, without advancing the seed.
function clearSpawns(w, nearby) {
  const outline = w.sections.map((s) => [s.x, s.y]);
  for (const e of nearby) {
    const { x, y, r = 14 } = e;
    if (!w.sections.some((s) => segmentHitsCircle(s.x, s.y, s.x2, s.y2, x, y, s.r + r))) continue;
    const inside = insideOutline(outline, x, y);
    search: for (let d = 2; d <= 240; d += 2)
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12,
          u = x + d * Math.cos(a),
          v = y + d * Math.sin(a);
        if (collides(u, v, r + 2) || insideOutline(outline, u, v) !== inside) continue;
        if (nearby.some((o) => o !== e && Math.hypot(o.x - u, o.y - v) < (o.r || 14) + r)) continue;
        if (e.homeX === x && e.homeY === y) Object.assign(e, { homeX: u, homeY: v });
        if (e.goalX === x && e.goalY === y) Object.assign(e, { goalX: u, goalY: v });
        if (e.patrol) e.patrol = e.patrol.map((p) => (p.x === x && p.y === y ? { ...p, x: u, y: v } : p));
        setSupport(Object.assign(e, { x: u, y: v }));
        break search;
      }
  }
}
function lantern(w, x, y, index, sites) {
  // Use an open patch with a clear run-up and no shop or quest interaction underneath.
  let best = -Infinity,
    result;
  for (let i = 0; i < 90; i++) {
    const d = 52 * Math.sqrt(i),
      a = i * 2.4;
    const spot = { x: Math.round(x + d * Math.cos(a)), y: Math.round(y + d * Math.sin(a)), index };
    if (!insideWard(w, spot) || collides(spot.x, spot.y, 38) || sites.some((o) => separation(o, spot) < 125)) continue;
    if ((spot.y - w.gate.y) * w.dir > -195) continue;
    let open = 0;
    for (let j = 0; j < 8; j++) {
      const v = (j * Math.PI) / 4;
      for (let r = 55; r <= 165; r += 55) if (!collides(spot.x + Math.cos(v) * r, spot.y + Math.sin(v) * r, 27)) open++;
    }
    const score = open - d / 115;
    if (score > best) {
      result = spot;
      best = score;
    }
    if (open === 24) break;
  }
  const post = result || freeSpot(x, y, 30);
  post.index = index;
  // Align the two training runs to a clear cardinal lane. The last lantern uses a loop.
  const steps = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 2 + (i >= 4 ? Math.PI / 4 : 0),
      dx = Math.round(125 * Math.cos(a)),
      dy = Math.round(125 * Math.sin(a));
    if ([0.33, 0.66, 1].every((k) => !collides(post.x + k * dx, post.y + k * dy, 23))) steps.push([dx, dy]);
  }
  post.steps = index === 2 && steps.length >= 4 ? [steps[0], steps[1], steps[2], steps[3], [0, 0]] : [steps[0] || [0, 0]];
  return post;
}
export function setupDawnGates(outposts) {
  // Garrison camps without caches still need their entire guard ring clear of the wall.
  const sites = [
    ...people, ...waypoints, ...traders, ...chests, ...discoveries, ...banditCamps, ...forestCrews,
    ...outposts.filter((s) => !s.chest), startingBloodAltar, sealSite,
  ];
  for (const c of [{ ...respawnPoint, home: 'ember' }, ...camps]) {
    const { x, y, home } = c;
    if (!plans[home]) continue;
    const [width, north, south, dir, offset, banner, light] = plans[home];
    const w = {
      x,
      y,
      home,
      fire: c.fire || campfire,
      width,
      north,
      south,
      dir,
      banner,
      light,
      cut: home === 'isle' ? 510 : 365,
      sections: [],
      towers: [],
    };
    const local = (o) => Math.abs(o.x - x) < width + 300 && Math.abs(o.y - y) < Math.max(north, south) + 300;
    const nearby = sites.filter(local);
    w.gate = gateway(w, offset, outposts);
    const g = w.gate;
    forgetTrees(fellTrees((o) => Math.abs(o.x - g.x) < 200 && Math.abs(o.y - g.y) < 320));
    enclose(w, nearby);
    clearSpawns(w, [...enemies.filter(local), ...cows.filter(local)]);
    w.lanterns = [
      lantern(w, x - width * 0.61, y + dir * 395, 0, nearby),
      lantern(w, x + width * 0.59, y - dir * 420, 1, nearby),
      lantern(w, g.x, g.y - dir * 385, 2, nearby),
    ];
    for (const p of [...w.sections, ...w.towers, g, ...w.lanterns]) {
      p.z = terrainZ(p.x, p.y);
      if (p.x2 !== undefined) p.z2 = terrainZ(p.x2, p.y2);
    }
    const palette = { home, banner, light };
    for (const tower of w.towers) tower.ward = palette;
    wards.push(w);
  }
}
