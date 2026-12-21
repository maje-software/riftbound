// Shared local and atlas charts, markers and the vignette along the edges of the screen.
import { expeditions, entranceAt } from '../world/expeditions.js';
import { expeditionPins } from './expeditionPins.js';
import { aeris, launchPad } from '../world/sky.js';
import { halls } from '../world/caves.js';
import { denAt } from '../world/aerie.js';
import { drawProvinceMarks, provincialBorders, provinceMarks } from './provinceChart.js';
import { tint, drawStatePlan, statePlan } from './stateCharts.js';
import { inkRanges, printRanges } from './reliefInk.js';
import { surfaceKey, westernLand } from './worldChart.js';
import { NET } from '../core/session.js';
import { prettyKey } from '../ui/bindings.js';
import { chartChasms } from './chasms.js';
import { landZ as bed } from '../world/landforms.js';
import { scarps, lip, shelfZ } from '../world/scarps.js';
import { provinces } from '../world/provinces.js';
import { atlasRelief, atlasHamlet, atlasTown, atlasRiver, atlasCrossings, atlasVoyages } from './cartography.js';
import { skybreakChart, foxholtTrail, landingTrail } from './skybreakChart.js';
import { chartHarbours } from './harbours.js';
import { chartWreck } from './vesperra.js';
import { realmChart } from './realmChart.js';
import { fog } from './survey.js';
import { chartAt, chartKey, survey } from '../core/scout.js';
import { west, land as islesWest, gate as vault, dock, rooms as seaRooms, sea } from '../world/tide.js';

import { watch } from '../world/umbrage.js';
import { passes, spineRoute } from '../world/gloam.js';
import { passIcon } from './gloam.js';
import { drawAnnexChart } from './annexChart.js';
import { outlines } from '../world/wards.js';
import { reliefAtlas } from './wilds.js';
import { records, chartTarget } from '../ui/tracker.js';
import { DUNGEON_BOUNDS, RAID_BOUNDS, OVERWORLD_WIDTH, pocketAt, world } from '../core/constants.js';
import { clamp } from '../core/math.js';
import { localSlot, player, slots, state } from '../core/state.js';
import { worldBloodAmount } from '../encounters/blood.js';
import { fights } from '../encounters/fights.js';
import { progress } from '../player/progress.js';
import { people } from '../quests/people.js';
import { markOf } from '../quests/talk.js';
import { CITY, buildings, cityWalls, roads, gates, gateTowers } from '../world/city.js';
import { groundY, layerOf, layerTop } from '../world/layers.js';
import { enemies, traders } from '../world/map.js';
import { regions } from '../world/regions.js';
import { rivers } from '../world/rivers.js';
import { MAW_START, MAW_ARENA, MAW_CHOIR, MAW_HALLS, MAW_CHAPELS } from '../world/sanctuary.js';
import { strongholds } from '../world/strongholds.js';
import { waypoints } from '../world/waypoints.js';
import { H, W, cam, ctx, zoom } from './canvas.js';
import { groundTextures, terrainCanvas, terrainStep } from './ground.js';
import { weather } from './weather.js';
import { outposts, lineHouse } from '../world/pilots.js';
import { outposts as camps } from '../world/outposts.js';
import { gyreGates, gyrePair, vaults } from '../world/tide.js';
import { dungeonShrines, dungeonRooms, dungeonTrails, dungeonStart, dungeon } from '../encounters/dungeon.js';

// ---- The sheet: terrain, rivers, roads and walls, painted once -------------------------------------------------------------
let sheet = null;
const SHEET = 2400;
// The land as the atlas shows it: the world's ground, brighter and paler, over the whole sheet (inside the caller's clip,
// whatever its transform). The isles' land is painted with it too (render/homelands.js), so it matches the coast it joins.
const landZ = (x, y) => shelfZ(x, y, bed(x, y));
let hillshade;
// A small relief print below the roads. Sample the same heights that determine combat cover.
// Reuse the print when the atlas clips in individual islands, before fog and labels.
function printRelief() {
  const w = 560,
    h = Math.ceil((w * world.h) / OVERWORLD_WIDTH);
  const tile = terrainCanvas(w, h),
    c = tile.getContext('2d'),
    im = c.createImageData(w, h);
  const stride = OVERWORLD_WIDTH / w;
  for (let j = 0, p = 0; j < h; j++)
    for (let i = 0; i < w; i++, p += 4) {
      const x = i * stride,
        y = j * stride;
      const z = landZ(x, y);
      const slope = landZ(x + stride, y + stride) - z + (z - 68) * 0.09;
      const bright = slope > 0;
      im.data[p] = bright ? 254 : 10;
      im.data[p + 1] = bright ? 232 : 19;
      im.data[p + 2] = bright ? 170 : 47;
      im.data[p + 3] = Math.min(bright ? 51 : 92, Math.abs(slope) * (bright ? 2.45 : 4.4));
    }
  c.putImageData(im, 0, 0);
  return tile;
}
function sheetLand(g) {
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.filter = 'brightness(1.45) saturate(0.78) contrast(0.84) blur(1.85px)';
  g.drawImage(
    groundTextures[0],
    0,
    0,
    OVERWORLD_WIDTH / terrainStep,
    groundTextures[0].height,
    0,
    0,
    g.canvas.width,
    g.canvas.height,
  );
  g.filter = 'none';
  // The snow would outshine every sign on it.
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#e6e6ed';
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.globalCompositeOperation = 'source-over';
  g.drawImage((hillshade ??= printRelief()), 0, 0, g.canvas.width, g.canvas.height);
  g.restore();
}
// Broken ink lines show the steep sides, leaving the actual openings blank.
function printCliffs(g, coastal) {
  g.save();
  g.lineJoin = 'round';
  for (const s of scarps) {
    if (s.coastal !== coastal) continue;
    for (const side of [-1, 1]) {
      for (const [offset, col, w] of [
        [12, '#16162caa', 53],
        [-13, '#ffebb696', 23],
      ]) {
        g.beginPath();
        g.strokeStyle = col;
        g.lineWidth = w;
        for (let u = s.pass + 44; u < s.span - 30; u += 32) {
          const x = s.x + side * u;
          g.lineTo(x, lip(s, x) + offset);
        }
        g.stroke();
      }
    }
  }
  g.restore();
}
function makeSheet() {
  const c = terrainCanvas(SHEET, Math.round((SHEET * world.h) / OVERWORLD_WIDTH)),
    g = c.getContext('2d'),
    k = SHEET / OVERWORLD_WIDTH;
  sheetLand(g);
  g.scale(k, k);
  g.lineJoin = g.lineCap = 'round';
  const path = (points) => {
    g.beginPath();
    for (const p of points) g.lineTo(p.x ?? p[0], p.y ?? p[1]);
    g.stroke();
  };
  atlasRelief(g);
  provincialBorders(g);
  printRanges(g);
  chartChasms(g);
  for (const river of rivers) atlasRiver(g, river);
  for (const [color, w] of [
    ['#2a1f14aa', 110],
    ['#d9bd86', 56],
  ]) {
    g.strokeStyle = color;
    g.lineWidth = w;
    for (const r of roads) path(r.points);
  }

  for (const town of cities()) atlasTown(g, town, outlines[town.side]);
  reliefAtlas(g, sheetLand);
  atlasCrossings(g);
  atlasVoyages(g);
  foxholtTrail(g);
  chartHarbours(g, false);
  printCliffs(g, false);
  return c;
}

// Redraw the same plan in vector detail when a traveller zooms into a city.
function cities() {
  return [...strongholds, { ...CITY, buildings, walls: cityWalls, gates, towers: gateTowers, side: 'home' }];
}
function paintCities(g, X, Y, k, seen) {
  for (const p of provinces) {
    if (!seen(X(p.x), Y(p.y), p.r * k)) continue;
    g.save();
    g.translate(X(p.x), Y(p.y));
    g.scale(k, k);
    g.translate(-p.x, -p.y);
    atlasHamlet(g, p);
    g.restore();
  }
  for (const s of cities()) {
    if (!seen(X(s.x), Y(s.y), 3200 * k)) continue;
    g.save();
    g.translate(X(s.x), Y(s.y));
    g.scale(k, k);
    g.translate(-s.x, -s.y);
    atlasTown(g, s, outlines[s.side]);
    g.restore();
  }
}

// ---- Signs -------------------------------------------------------------------------------------------------------------------
const dot = (g, x, y, r, color) => {
  g.fillStyle = color;
  g.strokeStyle = '#0a0c12';
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(x, y, r, 0, 6.283);
  g.fill();
  g.stroke();
};
function sign(g, x, y, text, color, size = 15) {
  g.font = `900 ${size}px Georgia`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = text.length > 1 ? 3 : 4;
  g.strokeStyle = '#15111cf5';
  g.strokeText(text, x, y);
  g.fillStyle = color;
  g.fillText(text, x, y);
}
function diamond(g, x, y, r, color) {
  g.fillStyle = color;
  g.strokeStyle = '#0a0c12';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(x, y - r);
  g.lineTo(x + r, y);
  g.lineTo(x, y + r);
  g.lineTo(x - r, y);
  g.closePath();
  g.fill();
  g.stroke();
}
// A tent or a crenellated keep above the defenders. No loot information.
function campSign(g, x, y, fort, small) {
  g.save();
  g.translate(x, y);
  if (small) g.scale(0.76, 0.76);
  g.lineJoin = 'round';
  g.lineWidth = 2;
  g.strokeStyle = '#23121b';
  g.fillStyle = fort ? '#ff9775' : '#f3bc73';
  g.beginPath();
  const shape = fort
    ? [
        [-7, -6],
        [-4, -6],
        [-4, -3],
        [-1.5, -3],
        [-1.5, -6],
        [1.5, -6],
        [1.5, -3],
        [4, -3],
        [4, -6],
        [7, -6],
        [6, 6],
        [-6, 6],
      ]
    : [
        [0, -6],
        [8, 5],
        [-8, 5],
      ];
  for (const [u, v] of shape) g.lineTo(u, v);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = g.strokeStyle;
  g.beginPath();
  g.moveTo(-2.5, 6);
  if (fort) g.arc(0, 2, 2.5, Math.PI, 2 * Math.PI);
  else g.lineTo(0, -1);
  g.lineTo(2.5, 6);
  g.fill();
  g.restore();
}
function arrow(g, x, y, a, color, r = 7) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = color;
  g.strokeStyle = '#0a0c12';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(r * 1.35, 0);
  g.lineTo(-r, r * 0.85);
  g.lineTo(-r * 0.45, 0);
  g.lineTo(-r, -r * 0.85);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}
// Each bell cave shares a pocket key but has its own chart. The two surface
// continents share the large atlas only, never the local minimap.
function onSheet(x, y, chart) {
  return chartAt(x, y) === chart && (chart !== 'aerie' || denAt(x, y) === denAt(player.x, player.y));
}
export function onAtlas(p) {
  const chart = chartKey();
  return surfaceKey(chart) ? surfaceKey(chartAt(p.x, p.y)) : onSheet(p.x, p.y, chart);
}

export const pin = { at: null }; // the place that the player marked
// Marks of people change slowly; asking again a few times a second is enough.
const asked = { at: -1, list: [] };
function questGivers() {
  if (state.time - asked.at > 0.7 || state.time < asked.at) {
    asked.at = state.time;
    asked.list = people.map((p) => [p, p.secret ? '' : markOf(p)]).filter(([, m]) => m && m !== '…');
  }
  return asked.list;
}

// Paints the part of the world around (view.x, view.y), view.scale pixels per unit of the world, w × h pixels big.
// Returns the signs with a name, for pointing at them: [{ x, y, name, waypoint }].
export function paintMap(g, w, h, view, { names = false, small = false, surface = null } = {}) {
  const here = chartKey();
  if (!surfaceKey(here)) surface = null;
  const chart = surface || here,
    named = [],
    offset = layerTop(player.y),
    X = (x) => w / 2 + (x - view.x) * view.scale,
    Y = (y) => h / 2 + (y - offset - view.y) * view.scale,
    seen = (x, y, pad = 12) => x > -pad && y > -pad && x < w + pad && y < h + pad,
    layer = layerOf(player.y),
    pocket = surface ? (surface === 'ground' ? '' : 'tide') : pocketAt(player.x, player.y),
    plan = statePlan(pocket),
    local = here === chart,
    charters = chart === 'ground' ? provinceMarks(view.scale, small) : [],
    captions = names && !pocket && layer === 'ground' ? layCaptions(g, X, Y, view.scale, charters) : [],
    // Draws the names of one kind that are at least partly in view; the places' names also answer to the pointer.
    caption = (kind) => {
      for (const o of captions) {
        if (o.kind !== kind || !known(o.ax, o.ay)) continue;
        if (o.y !== null && o.x + o.half > 0 && o.x - o.half < w && o.y + o.size > 0 && o.y - o.size < h)
          sign(g, o.x, o.y, o.text, o.color, o.size);
        if (kind !== 'zone' && kind !== 'charter' && seen(o.ax, o.ay)) named.push({ x: o.ax, y: o.ay, name: o.text });
      }
    };
  g.save();
  g.fillStyle = pocket && pocket !== 'tide' ? '#0b1520' : '#102c41';
  g.fillRect(0, 0, w, h);
  const put = (x, y, name, draw, extra) => {
    if (!onSheet(x, y, chart)) return;
    const px = X(x),
      py = Y(y);
    if (!seen(px, py)) return;
    draw(px, py);
    if (name) named.push({ x: px, y: py, name, ...extra });
  };
  if (chart === 'ground') {
    // Made once, from the ground as it is then: making it again when the finer ground arrived froze play for a
    // quarter of a second, for a picture so blurred that the coarse ground serves it as well.
    sheet ??= makeSheet();
    const k = SHEET / OVERWORLD_WIDTH;
    g.imageSmoothingEnabled = true;
    // Only the part in view: enlarging the whole sheet every frame is what made the atlas stutter.
    const left = Math.max(0, Math.floor((view.x - w / 2 / view.scale) * k) - 1),
      top = Math.max(0, Math.floor((view.y - h / 2 / view.scale) * k) - 1),
      wide = Math.min(sheet.width - left, Math.ceil((w / view.scale) * k) + 3),
      high = Math.min(sheet.height - top, Math.ceil((h / view.scale) * k) + 3);
    if (wide > 0 && high > 0)
      g.drawImage(
        sheet,
        left,
        top,
        wide,
        high,
        X(left / k),
        h / 2 + (top / k - view.y) * view.scale,
        (wide / k) * view.scale,
        (high / k) * view.scale,
      );
    inkRanges(g, X, Y, view.scale, w, h);
    skybreakChart(g, X, Y, view.scale, w, h);
    const blood = worldBloodAmount();
    if (blood > 0) {
      g.fillStyle = `rgba(120,0,24,${blood * 0.4})`;
      g.fillRect(0, 0, w, h);
    }
  }
  const realmNames = !pocket && layer !== 'ground' ? realmChart(g, w, h, X, Y, view.scale, layer, names) : null;
  let planSigns;
  if (pocket) {
    const markSite = (site, c, labelled = true) => {
      const x = X(site.x),
        y = Y(site.y);
      diamond(g, x, y, small ? 3 : 5, c);
      if (names && labelled && !small) {
        g.save();
        g.font = 'bold 12px Georgia';
        g.textAlign = 'center';
        g.strokeStyle = '#121021';
        g.lineWidth = 3;
        g.strokeText(site.name, x, y + 19);
        g.fillStyle = '#ffecb5';
        g.fillText(site.name, x, y + 19);
        g.restore();
      }
    };
    // A simple plan of the halls inside.
    g.fillStyle = pocket === 'maw' ? '#d9c79a' : '#2f5b41';
    if (plan) planSigns = drawStatePlan(g, plan, X, Y, view.scale, put, names, small, sign);
    else if (pocket === 'tide') {
      westernLand(g, X, Y, view.scale, printCliffs);
      if (view.scale > 0.024) chartWreck(g, X, Y, view.scale, names);
      for (const station of [lineHouse, ...outposts]) if (view.scale > 0.032) markSite(station, '#fca34e', view.scale > 0.15);
      for (const h of [dock, ...islesWest, vault]) {
        if (h === dock && surface) continue;
        const label = h.name || (h === dock ? 'Ferry' : 'Pearl Vault');
        put(h.x, h.y, label, (x, y) => {
          diamond(g, x, y, view.scale < 0.02 ? 3 : 5, '#ffe594');
          if (names && (view.scale > 0.027 || h === islesWest[0] || h === vault))
            sign(g, x, y + (h === islesWest[5] ? 16 : -15), label, '#fff6ce', view.scale < 0.02 ? 11 : 13);
        });
      }
    } else if (pocket === 'aerie') {
      const den = denAt(player.x, player.y);
      if (den) {
        const k = view.scale;
        g.save();
        g.translate(X(den.x), Y(den.y));
        g.scale(k, k);
        g.strokeStyle = den.colour;
        g.lineWidth = 6;
        const glow = g.createRadialGradient(0, 0, 0, 0, 0, den.r);
        glow.addColorStop(0, den.colour + '40');
        glow.addColorStop(0.82, '#1c1b2e');
        glow.addColorStop(1, den.colour + '86');
        g.fillStyle = glow;
        g.beginPath();
        g.arc(0, 0, den.r, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = '#403344';
        g.fillRect(-75, den.r - 50, 150, 172);
        g.beginPath();
        g.arc(0, den.r + 120, 90, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = den.colour + '61';
        g.lineWidth = 2;
        for (const r of [0.43, 0.86]) {
          g.beginPath();
          g.arc(0, 0, den.r * r, 0, Math.PI * 2);
          g.stroke();
        }
        g.restore();
        markSite({ ...den.start, name: 'Exit' }, '#8effd5');
        if (names) sign(g, X(den.x), Y(den.y - den.r * 0.72), den.name, den.colour, 14);
      }
    } else if (pocket === 'rift') {
      // Only cleared spans are walkable. Paint them behind the hall circles as in the world.
      g.fillStyle = '#bc925e';
      for (let i = 1; i < seaRooms.length && i <= sea.stage; i++) {
        const a = seaRooms[i - 1],
          b = seaRooms[i];
        g.fillRect(X(a.x), Y(a.y - 116), X(b.x) - X(a.x), 232 * view.scale);
      }
      for (const v of vaults) {
        const a = seaRooms[v.stage];
        g.fillStyle = v.stage <= sea.stage ? '#865878' : '#242136';
        g.fillRect(X(v.x - 95), Y(Math.min(v.y, a.y)), 190 * view.scale, Math.abs(v.y - a.y) * view.scale);
        g.beginPath();
        g.arc(X(v.x), Y(v.y), v.r * view.scale, 0, Math.PI * 2);
        g.fill();
        markSite(v, progress().bosses.includes('votive' + v.stage) ? '#79e2ce' : '#ffbd60');
      }
      for (let i = 0; i < seaRooms.length; i++) {
        const a = seaRooms[i];
        g.fillStyle = i <= sea.stage ? '#815571' : '#292235';
        g.beginPath();
        g.arc(X(a.x), Y(a.y), a.r * view.scale, 0, 6.29);
        g.fill();
      }
      if (sea.stage === 1 && sea.mode === 'battle') {
        const active = sea.oath ? 0 : gyrePair() & ~sea.gyreMask;
        g.save();
        for (const gate of gyreGates) {
          const waking = active & (1 << gate.i);
          g.strokeStyle = waking ? '#ffc4fb' : '#78ece8';
          g.lineWidth = waking ? 1.8 : 1;
          g.beginPath();
          g.arc(X(gate.x), Y(gate.y), waking ? 2.8 : 1.65, 0, 2 * Math.PI);
          g.stroke();
        }
        g.restore();
      }
    } else if (['mine', 'belfry', 'warren'].includes(pocket)) {
      drawAnnexChart(g, pocket, X, Y, view.scale, names);
    } else if (pocket === 'maw') {
      for (const [l, t, r, b] of MAW_HALLS) g.fillRect(X(MAW_ARENA.x + l), Y(t), (r - l) * view.scale, (b - t) * view.scale);
      for (const room of [MAW_CHOIR, MAW_ARENA, ...MAW_CHAPELS]) {
        g.fillStyle = room.color ? room.color + 'ac' : '#d9c79a';
        g.beginPath();
        g.arc(X(room.x), Y(room.y), room.r * view.scale, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = room.color || '#ffefc0';
        g.lineWidth = 1.2;
        g.stroke();
      }
      for (const site of MAW_CHAPELS) markSite(site, site.color);
      markSite({ ...MAW_START, name: 'Return' }, '#93f9e5');
      markSite({ ...MAW_CHOIR, name: 'Choir' }, '#e76988');
      markSite({ ...MAW_ARENA, name: 'Seraphel' }, '#e76988');
    } else if (pocket === 'verdant') {
      const bounds = DUNGEON_BOUNDS;
      g.fillRect(
        X(bounds.left),
        Y(bounds.top),
        (bounds.right - bounds.left) * view.scale,
        (bounds.bottom - bounds.top) * view.scale,
      );
      g.save();
      g.lineJoin = g.lineCap = 'round';
      for (const [i, trail] of dungeonTrails.entries()) {
        g.beginPath();
        for (const [x, y] of trail.pts) g.lineTo(X(x), Y(y));
        g.lineWidth = Math.max(1.5, view.scale * (trail.detour ? 49 : 108));
        g.strokeStyle = trail.detour ? '#7fb993' : i === dungeon.stage * 2 ? '#ffda87' : '#aa966b';
        g.stroke();
      }
      for (const room of dungeonRooms) {
        g.fillStyle = '#182436';
        g.strokeStyle = room.color;
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(X(room.x), Y(room.y), 457 * view.scale, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.restore();
      markSite({ ...dungeonStart, name: 'Return' }, '#93f9e5');
      for (const [i, site] of dungeonShrines.entries()) markSite(site, dungeon.seeds & (1 << i) ? '#9eaea9' : site.color);
      for (const [i, room] of dungeonRooms.entries()) markSite(room, i < dungeon.stage ? '#93f9e5' : '#ffbe60');
    }
  }
  if (chart === 'ground' && view.scale > 0.045) paintCities(g, X, Y, view.scale, seen);
  if (!pocket)
    for (const p of waypoints)
      put(
        p.x,
        p.y,
        p.name,
        (x, y) =>
          diamond(g, x, y, small || view.scale < 0.017 ? 3.8 : 6, progress().waypoints.includes(p.id) ? '#8dffe0' : '#8a93a0'),
        { waypoint: p.id },
      );
  if (chart === 'ground') {
    if (view.scale > 0.05)
      for (const t of traders) put(t.x, t.y, t.name + ' · trader', (x, y) => sign(g, x, y, '◈', '#ffd477', 13));
    // Shopkeepers and priests, when one looks closely enough.
    if (view.scale > 0.085)
      for (const p of people)
        if (!p.secret && (p.vendor || p.faith))
          put(p.x, p.y, `${p.name} · ${p.title}`, (x, y) =>
            sign(g, x, y, p.vendor ? '◈' : '✦', p.vendor ? '#ffd477' : '#d8ccff', 13),
          );
  }
  if (chart === 'sky' && view.scale >= 0.075) {
    put(aeris.x, aeris.y, aeris.name, (x, y) => sign(g, x, y, '✦', '#c2f6ff', 14));
    put(launchPad.x, launchPad.y, 'Sky Relay', (x, y) => sign(g, x, y, '⚑', '#fff2a0', 14));
  }
  if (chart === 'deep')
    for (const hall of halls)
      if (hall.kind === 'entrance')
        put(hall.x, hall.y, hall.name + ' · Lift to surface', (x, y) => sign(g, x, y, '↑', '#a0f7da', small ? 13 : 16));
  if (chart === 'ground')
    for (const q of passes) put(q.x, q.y, q.name + ' · Gloamspine crossing', (x, y) => passIcon(g, x, y, q, small ? 0.76 : 1.04));
  for (const f of fights())
    for (const [x, y, color, r = 3, mark, label = ''] of f.marks?.() || [])
      if (!entranceAt(x, y))
        put(x, y, label, (px, py) =>
          mark
            ? sign(g, px, py, mark, color, view.scale < 0.02 ? 14 : 19)
            : dot(g, px, py, Math.min(r + (small ? 0 : 1), view.scale < 0.016 ? 3 : 12), color),
        );
  if ((!pocket || pocket === 'tide' || plan) && layer === 'ground') {
    for (const [p, m] of questGivers()) put(p.x, p.y, p.name, (x, y) => sign(g, x, y, m, '#ffd23c', small ? 16 : 20));
  }
  // Foes and soldiers, close up only.
  if (view.scale > 0.045)
    for (const e of enemies)
      if (e.hp > 0 && Math.abs(e.x - player.x) < 1500 && Math.abs(e.y - player.y) < 1200)
        put(e.x, e.y, '', (x, y) =>
          dot(g, x, y, e.kind === 'elite' ? 3.4 : 2.2, e.friend ? (e.side === 'sun' ? '#ffcc73' : '#95ede9') : '#ff4a5c'),
        );
  if (!pocket || pocket === 'tide' || plan) {
    const drawn = [];
    for (const r of records()
      .slice()
      .sort((a, b) => Number(b.active) - Number(a.active))) {
      for (const o of r.points) {
        if (!onSheet(o.x, o.y, chart)) continue;
        const px = X(o.x),
          py = Y(o.y);
        if (!seen(px, py) || drawn.some((p) => Math.hypot(px - p.x, py - p.y) < (p.id === r.num ? 14 : 9))) continue;
        drawn.push({ x: px, y: py, id: r.num });
        const color = r.active ? '#9bffe4' : '#ffe58c';
        const rad = small ? 6 : 9;
        g.lineWidth = r.active ? 2.5 : 1.6;
        g.strokeStyle = color;
        g.fillStyle = r.active ? '#083e3a' : '#49301c';
        g.beginPath();
        g.arc(px, py, rad, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = color;
        g.font = 'bold ' + (small ? 10 : 12) + 'px sans-serif';
        g.fillText(String(r.num), px, py + 0.5);
        named.push({ x: px, y: py, task: r.q.id, name: r.q.title + ' · ' + r.text });
      }
    }
  }
  // What the screen shows.
  if (local && (!names || view.scale > 0.03)) {
    g.strokeStyle = '#ffffff88';
    g.lineWidth = 1.2;
    g.strokeRect(X(cam.x), Y(cam.y), W * view.scale, H * view.scale);
  }
  const known = fog(g, w, h, view, named, surface || undefined);
  if (surfaceKey(chart) && view.scale >= 0.033)
    for (const o of camps) {
      const x = X(o.x),
        y = Y(o.y);
      if (!seen(x, y) || !onSheet(o.x, o.y, chart) || !known(x, y)) continue;
      const top = y - Math.min(small ? 15 : 24, 7 + 76 * view.scale);
      campSign(g, x, top, o.fort, small);
      if (names) named.push({ x, y: top, name: o.fort ? 'Enemy stronghold' : 'Enemy camp', camp: o });
    }
  realmNames?.(known);
  planSigns?.();
  drawProvinceMarks(g, charters, put, (x, y) => known(X(x), Y(y)));
  caption('zone');
  caption('place');
  caption('city');
  caption('charter');
  expeditionPins(g, chart, known, X, Y, put, small, view.scale);
  if (names && !surface && !plan) {
    const message =
      NET.role !== 'solo' && !NET.testing
        ? 'Room testing is off'
        : prettyKey('reveal') + (survey.debug ? '   ·   Full reveal ON' : '   ·   Reveal entire map');
    g.font = 'bold 12px Georgia';
    g.fillStyle = '#09131fde';
    g.fillRect(6, h - 25, Math.ceil(g.measureText(message).width) + 15, 21);
    g.textAlign = 'left';
    g.fillStyle = '#ffe5a0';
    g.fillText(message, 12, h - 10);
  }
  const targetHere = pin.at && onSheet(pin.at.x, pin.at.y, chart);
  const transit = local && pin.at && !targetHere && surfaceKey(chart) && onAtlas(pin.at);
  if (transit) {
    const landing = chartTarget(pin.at);
    g.save();
    g.strokeStyle = '#ffd578';
    g.setLineDash([5, 5]);
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(X(player.x), Y(player.y));
    g.lineTo(X(landing.x), Y(landing.y));
    g.stroke();
    g.restore();
  }
  if (!local && targetHere) dot(g, X(pin.at.x), Y(pin.at.y), 6, '#ff9cf0');
  if (local && targetHere && (!pocket || pocket === 'tide' || plan)) {
    g.strokeStyle = pin.at.task ? '#bffff0' : '#ff9cf0';
    g.lineWidth = 2;
    g.setLineDash([5, 5]);
    g.beginPath();
    g.moveTo(X(player.x), Y(player.y));
    if (!pocket && layer !== 'deep') {
      const from = { x: player.x, y: groundY(player.y) },
        to = { x: pin.at.x, y: groundY(pin.at.y) },
        bends = layer === 'ground' ? landingTrail(from, to, roads) : [],
        route = spineRoute(from, bends[0] || to, layer === 'sky' || !watch.open);
      for (const q of route) g.lineTo(X(q.x), Y(q.y + offset));
      // The range may stop the guide at a locked gate. Only continue when it actually reaches the Claw.
      const end = route.at(-1);
      if (bends.length && end?.x === bends[0].x && end.y === bends[0].y) {
        for (const q of bends.slice(1)) g.lineTo(X(q.x), Y(q.y));
        g.lineTo(X(to.x), Y(to.y));
      }
    } else g.lineTo(X(pin.at.x), Y(pin.at.y));
    g.stroke();
    g.setLineDash([]);
    if (!pin.at.task) dot(g, X(pin.at.x), Y(pin.at.y), 5 + Math.sin(performance.now() / 200), '#ff9cf0');
  }
  for (const s of slots)
    if (s !== localSlot && !s.sim.dead)
      put(s.avatar.x, s.avatar.y, s.name, (x, y) => arrow(g, x, y, s.avatar.face || 0, s.color, 6));
  if (local) put(player.x, player.y, '', (x, y) => arrow(g, x, y, player.face || 0, '#ffffff'));
  g.restore();
  return named;
}
const regionNames = () => [
  [6880, 4020, 'EMBERWATCH', '#ffe79c'],
  [10920, 13400, 'BRIARFALL', '#ffd587'],
  [4340, 5800, 'SALTWIND STRAND', '#8ffaea'],
  [6000, 14000, 'SUNLIT PLAINS', '#e6f0b0'],
  [18320, 8220, 'DROWNED HOLLOW', '#b8dfe8'],
  [11200, 2500, 'CRIMSON-FROST ABYSS', '#ff9ab0'],
  [28000, 14760, 'TWILIGHT MARCHES', '#cdb6ff'],
  [28800, 26660, 'SHADOW WASTES · 60+', '#dab8ff'],
  [40200, 22400, 'PALE EXILE', '#ffffff'],
  [50600, 18600, 'LUMINOUS MYCELIUM', '#9affd6'],
  [58600, 22400, 'SHATTERED MERIDIAN', '#ffd59a'],
  [11200, 27400, 'CINDER SEA', '#ff9a70'],
  [67200, 17800, 'THE DEATHLESS MARCH', '#b4fff0'],
  [6400, 43300, 'GULLREST ISLE', '#a8fff2'],
  [17400, 41800, 'ASHFALL VALE', '#ffb08a'],
  [28640, 39460, 'CAIRNMOOR', '#ece6d6'],
  [42400, 42800, 'THORNGLADE', '#c6f7a0'],
  [59800, 46600, 'THE CROOKED CLAW', '#ffc98a'],
];
// Where the names of the atlas go, in pixels: zones, then dungeons and holds, then the city. Worked out from where each stands
// in the world and never from the part in view, so a dragged map carries them along; only zooming can make one step up or
// down out of another's way (y is null where none has room). Names near the edge of the world are kept inside it (and so,
// zoomed out, on the screen).
function layCaptions(g, X, Y, scale, charters) {
  const list = [
      ...charters
        .filter((m) => m.caption)
        .map(({ at, caption, size, shift }) => [
          'charter',
          at.x,
          at.y,
          caption,
          tint[at.side],
          size > 10 ? 13 : 12,
          shift,
          at.zone ? (at.side === 'sun' ? -1 : 1) : 0,
        ]),
      ...(scale < 0.021
        ? [
            ['zone', 13800, 17600, 'VALEDORN', tint.sun, 15, 0],
            ['zone', 52600, 12000, 'CAELUNE', tint.moon, 15, 0],
          ]
        : []),
      ...regionNames()
        .filter(([x, y]) => scale > 0.014 || x > 21000 || y > 24000 || y < 5300)
        .map(([x, y, text, color]) => ['zone', x, y, text, color, clamp(scale * 470, 11, 19), 0]),
      ['zone', 68020, 39025, 'SKYBREAK ISLE', '#fff1af', clamp(scale * 435, 11, 18), scale > 0.065 ? -12 : -23],
      ...(scale > 0.09
        ? [
            ['place', 66355, 39400, 'CAUSEWAY', '#ffe4a9', 11, -24],
            ['place', 68060, 39400, 'HIGH BRIDGE', '#ffdda4', 11, -24],
            ['place', 68060, 39920, 'UNDERPASS', '#abffe7', 11, 1],
            ['place', 67570, 40600, 'GENTLE HILL', '#dbffc3', 11, 16],
            ['place', 68545, 40030, 'STAIRS', '#fff3ca', 11, 16],
            ['place', 68915, 39635, 'SCREE · BLOCKED', '#ffc6a5', 11, 27],
          ]
        : []),
      ...(scale > 0.14
        ? [
            ['place', 67160, 39400, 'RAMP', '#fff3ca', 11, -32],
            ['place', 68920, 39400, 'STEEP SLOPE', '#ffda9c', 11, -32],
          ]
        : []),
      ...expeditions()
        .filter(({ at }) => chartAt(at.x, at.y) === 'ground')
        .map(({ at, kind, name }) => [
          'place',
          at.x,
          at.y,
          name.toUpperCase(),
          kind === 'Raid' ? '#ffafba' : kind === 'Mythic' ? '#dcc3ff' : kind === 'Trial' ? '#a5faff' : '#ffdc94',
          12,
          -23,
        ]),
      ...fights()
        .filter((f) => f.id !== 'war')
        .flatMap((f) =>
          (f.names?.() || [])
            .filter(([x, y]) => chartAt(x, y) === 'ground' && !entranceAt(x, y))
            .map(([x, y, text, color]) => ['place', x, y, text, color, 12, -13]),
        ),
      ...(scale > 0.05 ? passes.map((q) => ['place', q.x, q.y, q.name.toUpperCase(), '#ffe6a2', 12, -22]) : []),
      ['city', CITY.x, CITY.y, CITY.name, '#f5d492', 12, -13],
    ],
    [left, right, top, bottom] = [X(0), X(OVERWORLD_WIDTH), Y(0), Y(world.h)],
    out = [];
  for (const [kind, wx, wy, text, color, size, rise, side = 0] of list) {
    g.font = '900 ' + size + 'px Georgia';
    const half = g.measureText(text).width * 0.5 + 5,
      ax = X(wx),
      ay = Y(wy),
      x = clamp(ax + side * (half + 13), left + half + 2, right - half - 2),
      free = (y) =>
        !expeditions().some(({ at }) => Math.abs(X(at.x) - x) < half + 11 && Math.abs(Y(at.y) - y) < size * 0.5 + 11) &&
        !charters.some((m) => Math.abs(X(m.at.x) - x) < half + m.size && Math.abs(Y(m.at.y) - y) < size * 0.5 + m.size + 1) &&
        y >= top + size &&
        y <= bottom - size &&
        !out.some((q) => q.y !== null && Math.abs(y - q.y) < (size + q.size) * 0.5 + 4 && Math.abs(x - q.x) < half + q.half),
      y = [0, -17, 17, -34, 34, -51, 51, -68, 68].map((lift) => ay + rise + lift).find(free) ?? null;
    out.push({ kind, text, color, size, x, y, half, ax, ay });
  }
  return out;
}
export const regionList = () => regions.map((r) => r.name);
// Keeps a view inside the world.
export function fitView(view, w, h) {
  const area = pocketAt(player.x, player.y);
  if (area === 'aerie') {
    const d = denAt(player.x, player.y);
    if (d) {
      const min = Math.min(w / (2 * d.r + 72), h / (2 * d.r + 300));
      view.scale = clamp(view.scale, min, 0.8);
      const dx = Math.max(0, d.r + 36 - w / (2 * view.scale)),
        dy = Math.max(0, d.r + 150 - h / (2 * view.scale));
      view.x = clamp(view.x, d.x - dx, d.x + dx);
      view.y = clamp(view.y, d.y + 105 - dy, d.y + 105 + dy);
    }
    return view;
  }
  const plan = statePlan(area);
  if (plan || area === 'verdant' || area === 'maw') {
    const b = plan?.bounds || (area === 'verdant' ? DUNGEON_BOUNDS : RAID_BOUNDS);
    const min = Math.min(w / (b.right - b.left), h / (b.bottom - b.top)) * 0.94;
    view.scale = clamp(view.scale, min, 0.46);
    const hw = w / 2 / view.scale,
      hh = h / 2 / view.scale;
    view.x = hw * 2 >= b.right - b.left ? (b.right + b.left) / 2 : clamp(view.x, b.left + hw, b.right - hw);
    view.y = hh * 2 >= b.bottom - b.top ? (b.bottom + b.top) / 2 : clamp(view.y, b.top + hh, b.bottom - hh);
    return view;
  }
  if (area === 'tide' || area === 'rift') {
    const isle = area === 'tide',
      min = Math.min(w / (isle ? 39300 : 8700), h / (isle ? 14020 : 3720));
    if (view.scale <= min) {
      view.x = west + (isle ? 9400 : 9200);
      view.y = isle ? 12880 : 24400;
    }
    view.scale = clamp(view.scale, min, 0.46);
    return view;
  }
  view.scale = clamp(view.scale, Math.min(w / OVERWORLD_WIDTH, h / world.h) * 0.94, 0.4); // zoomed out: the whole map
  const hw = w / 2 / view.scale,
    hh = h / 2 / view.scale;
  if (!pocketAt(player.x, player.y)) {
    view.x = hw * 2 > OVERWORLD_WIDTH ? OVERWORLD_WIDTH / 2 : clamp(view.x, hw, OVERWORLD_WIDTH - hw);
    view.y = hh * 2 > world.h ? world.h / 2 : clamp(view.y, hh, world.h - hh);
  }
  return view;
}
export const mapCentre = () => ({ x: player.x, y: groundY(player.y) });
export const onMap = () =>
  (['', 'tide'].includes(pocketAt(player.x, player.y)) || !!statePlan(chartKey())) &&
  (!pin.at || onSheet(pin.at.x, pin.at.y, chartKey()));

// ---- The dark edges of the screen ------------------------------------------------------------------------------------------------
let vignetteCache = null;
export function drawVignette() {
  const w = innerWidth,
    h = innerHeight;
  if (!vignetteCache || vignetteCache.w !== w || vignetteCache.h !== h) {
    const c = terrainCanvas(384, Math.max(1, Math.round((384 * h) / w))),
      g = c.getContext('2d'),
      gr = g.createRadialGradient(
        c.width / 2,
        c.height / 2,
        Math.min(c.width, c.height) * 0.2,
        c.width / 2,
        c.height / 2,
        Math.max(c.width, c.height) * 0.72,
      );
    gr.addColorStop(0, '#0000');
    gr.addColorStop(1, '#02080c99');
    g.fillStyle = gr;
    g.fillRect(0, 0, c.width, c.height);
    vignetteCache = { w, h, c };
  }
  ctx.save();
  ctx.scale(1 / zoom, 1 / zoom);
  ctx.globalAlpha = 1 - weather.sun * 0.6; // brighter edges in the sun
  ctx.drawImage(vignetteCache.c, 0, 0, w, h);
  ctx.restore();
}
