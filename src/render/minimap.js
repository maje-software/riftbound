// Shared local and atlas charts, markers and the vignette along the edges of the screen.
import { forge as featherForge, kestrel, tower as bellTower, landing as southWinch } from '../world/kestrel.js';
import { eachTile, landmarks, TILE } from '../world/earthworks.js';
import { wards } from '../world/dawnGate.js';
import { campaignHome } from '../world/homelands.js';
import { lanternNames } from '../player/firstFlight.js';
import { vortex } from '../world/vortex.js';
import { isBreached } from '../world/breach.js';
import { viewCache } from './viewCache.js';
import { expeditions, entranceAt } from '../world/expeditions.js';
import { expeditionPins } from './expeditionPins.js';
import { ropes } from '../world/underlands.js';
import { aeris, launchPad } from '../world/sky.js';
import { halls } from '../world/caves.js';
import { denAt } from '../world/bellCaves.js';
import { drawProvinceMarks, provincialBorders, provinceMarks } from './provinceChart.js';
import { tint, drawStatePlan, statePlan } from './stateCharts.js';
import { inkRanges, printCliffs, printRanges } from './reliefInk.js';
import { dashes } from './dashes.js';
import { arrow, campSign, diamond, dot, sign } from './mapSigns.js';
import { drawPocketPlan } from './pocketPlans.js';
import { surfaceKey } from './worldChart.js';
import { OPEN_SEA } from '../core/constants.js';
import { address, chartPoint, range } from '../world/soundings.js';
import { fleet } from '../world/privateers.js';
import { abyss, species, nearDepth } from '../world/hadal.js';
import { west, shift } from '../world/tide.js';
import { NET } from '../core/session.js';
import { prettyKey } from '../ui/bindings.js';
import { chartChasms } from './chasms.js';
import { landZ as bed } from '../world/landforms.js';
import { shelfZ } from '../world/scarps.js';
import { provinces } from '../world/provinces.js';
import { atlasRelief, atlasHamlet, atlasTown, atlasRiver, atlasCrossings, atlasVoyages } from './cartography.js';
import { skybreakChart, foxholtTrail, landingTrail } from './skybreakChart.js';
import { chartHarbours } from './harbours.js';
import { realmChart } from './realmChart.js';
import { fog } from './survey.js';
import { chartAt, chartKey, survey } from '../core/scout.js';
import { watch } from '../world/umbrage.js';
import { passes, spineRoute } from '../world/gloam.js';
import { passIcon } from './gloam.js';
import { outlines } from '../world/wards.js';
import { reliefAtlas } from './wilds.js';
import { records, chartTarget, roadDirection } from '../ui/tracker.js';
import { DUNGEON_BOUNDS, RAID_BOUNDS, OVERWORLD_WIDTH, pocketAt, world } from '../core/constants.js';
import { clamp } from '../core/math.js';
import { localSlot, player, slots, state } from '../core/state.js';
import { worldBloodAmount } from '../encounters/blood.js';
import { fights } from '../encounters/fights.js';
import { progress } from '../player/progress.js';
import { people } from '../quests/people.js';
import { markOf } from '../quests/talk.js';
import { CITY, buildings, cityTowers, cityWalls, roads, gates } from '../world/city.js';
import { groundY, layerOf, layerTop } from '../world/layers.js';
import { enemies, traders } from '../world/map.js';
import { rivers } from '../world/rivers.js';
import { strongholds } from '../world/strongholds.js';
import { banditCamps } from '../world/emberwatch.js';
import { townAt, ranks } from '../world/towns.js';
import { homePoint, waypoints } from '../world/waypoints.js';
import { H, W, cam, ctx, zoom, stillCanvas } from './canvas.js';
import { mainland } from './ground.js';
import { weather } from './weather.js';
import { outposts as camps } from '../world/outposts.js';

// ---- The sheet: terrain, rivers, roads and walls, painted once -------------------------------------------------------------
let sheet = null;
const SHEET = 2400;
// The land as the atlas shows it: the world's ground, brighter and paler, over the whole sheet (inside the caller's clip,
// whatever its transform). The isles' land is painted with it too (render/homelands.js), so it matches the coast it joins.
const landZ = (x, y) => shelfZ(x, y, bed(x, y));
let hillshade;
// A small relief print below the roads. Sample the same heights that determine combat cover.
// Reuse the print when the atlas clips in individual islands, before fog and labels.
function* printRelief() {
  const w = 560,
    h = Math.ceil((w * world.h) / OVERWORLD_WIDTH);
  const tile = stillCanvas(w, h),
    c = tile.getContext('2d'),
    im = c.createImageData(w, h);
  const stride = OVERWORLD_WIDTH / w;
  // Each south-east sample becomes next row's centre. Float64 preserves landZ exactly.
  const row = new Float64Array(w);
  for (let j = 0, p = 0; j < h; j++) {
    if (j % 6 === 0) yield;
    let next = 0;
    for (let i = 0; i < w; i++, p += 4) {
      const x = i * stride,
        y = j * stride;
      const z = j && i ? row[i] : landZ(x, y);
      row[i] = next;
      next = landZ(x + stride, y + stride);
      const slope = next - z + (z - 68) * 0.09;
      const bright = slope > 0;
      im.data[p] = bright ? 254 : 10;
      im.data[p + 1] = bright ? 232 : 19;
      im.data[p + 2] = bright ? 170 : 47;
      im.data[p + 3] = Math.min(bright ? 51 : 92, Math.abs(slope) * (bright ? 2.45 : 4.4));
    }
  }
  c.putImageData(im, 0, 0);
  return tile;
}
function sheetLand(g) {
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.filter = 'brightness(1.45) saturate(0.78) contrast(0.84) blur(1.85px)';
  const { canvas: land, step } = mainland;
  g.drawImage(land, 0, 0, OVERWORLD_WIDTH / step, land.height, 0, 0, g.canvas.width, g.canvas.height);
  g.filter = 'none';
  // The snow would outshine every sign on it.
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#e6e6ed';
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.globalCompositeOperation = 'source-over';
  g.drawImage(hillshade, 0, 0, g.canvas.width, g.canvas.height);
  g.restore();
}
function* makeSheet() {
  const c = stillCanvas(SHEET, Math.round((SHEET * world.h) / OVERWORLD_WIDTH)),
    g = c.getContext('2d'),
    k = SHEET / OVERWORLD_WIDTH;
  hillshade ??= yield* printRelief();
  yield;
  sheetLand(g);
  yield;
  g.scale(k, k);
  g.lineJoin = g.lineCap = 'round';
  const path = (points) => {
    g.beginPath();
    for (const p of points) g.lineTo(p.x ?? p[0], p.y ?? p[1]);
    g.stroke();
  };
  atlasRelief(g);
  provincialBorders(g);
  yield;
  yield* printRanges(g);
  chartChasms(g);
  for (const river of rivers) {
    atlasRiver(g, river);
    yield;
  }
  for (const [color, w] of [
    ['#2a1f14aa', 110],
    ['#d9bd86', 56],
  ]) {
    g.strokeStyle = color;
    g.lineWidth = w;
    for (const r of roads) path(r.points);
  }

  for (const town of cities()) atlasTown(g, town, outlines[town.side]);
  yield;
  yield* reliefAtlas(g, sheetLand);
  yield;
  atlasCrossings(g);
  atlasVoyages(g);
  foxholtTrail(g);
  chartHarbours(g, false);
  printCliffs(g, false);
  return c;
}

// Paint the static sheet in idle slices after generation. Never sample survey fog, marks or hero state here.
// Starting immediately drains this same iterator. A late full-resolution mainland supersedes a draft.
let draft, source, published = false;
function advanceSheet(idle) {
  if (source !== mainland) {
    draft = makeSheet();
    source = mainland;
    sheet = null;
  }
  const until = idle ? performance.now() + Math.min(6, idle.timeRemaining()) : Infinity;
  while (draft) {
    const step = draft.next();
    if (step.done) {
      sheet = step.value;
      draft = undefined;
    } else if (idle && performance.now() >= until) break;
  }
}
export function prepareSheet() {
  if (!globalThis.requestIdleCallback || state.started || published) return;
  requestIdleCallback((idle) => {
    if (state.started || published) return;
    if (idle.timeRemaining() > 1) advanceSheet(idle);
    if (!sheet) prepareSheet();
  });
}

const cities = () => [...strongholds, { ...CITY, buildings, walls: cityWalls, gates, towers: cityTowers, side: 'home' }];
// The plans of the towns over the sheet, once a traveller looks closely. Up to the largest scale of the small map each is a
// picture, painted once; the atlas goes closer and draws the shapes themselves.
const PLAN_SCALE = 0.16;
let plans; // { x, y, r: how far it reaches from there, paint(g), picture }
function townPlans() {
  if (plans) return plans;
  const most = (list, far) => Math.max(...list.map(far));
  plans = [
    ...provinces.map((p) => ({
      ...{ x: p.x, y: p.y, paint: (g) => atlasHamlet(g, p) },
      r: 20 + most(p.buildings, (b) => Math.max(Math.abs(b.x - p.x) + b.w / 2, Math.abs(b.y - p.y) + (b.h ?? b.d))),
    })),
    ...cities().map((s) => ({
      ...{ x: s.x, y: s.y, paint: (g) => atlasTown(g, s, outlines[s.side]) },
      r: 100 + most(outlines[s.side], ([u, v]) => Math.max(Math.abs(u), Math.abs(v))),
    })),
  ];
  return plans;
}
function paintTowns({ g, X, Y, scale, seen }) {
  for (const t of townPlans()) {
    const r = t.r * scale;
    if (!seen(X(t.x), Y(t.y), r)) continue;
    if (scale > PLAN_SCALE) {
      g.save();
      g.translate(X(t.x), Y(t.y));
      g.scale(scale, scale);
      g.translate(-t.x, -t.y);
      t.paint(g);
      g.restore();
      continue;
    }
    if (!t.picture) {
      const side = Math.ceil(2 * t.r * PLAN_SCALE);
      t.picture = stillCanvas(side, side);
      const p = t.picture.getContext('2d');
      p.scale(side / (2 * t.r), side / (2 * t.r));
      p.translate(t.r - t.x, t.r - t.y);
      t.paint(p);
    }
    g.drawImage(t.picture, X(t.x) - r, Y(t.y) - r, 2 * r, 2 * r);
  }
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
// names: the large chart, with everything written on it · small: the one in the corner · surface: 'ground' or 'tide' for the
// continent on the other side of the sea. Returns the signs with a name, for pointing at them: [{ x, y, name, waypoint }].
export function paintMap(g, w, h, view, { names = false, small = false, surface = null } = {}) {
  const here = chartKey();
  if (!surfaceKey(here)) surface = null;
  const { scale } = view,
    chart = surface || here,
    named = [],
    offset = layerTop(player.y),
    X = (x) => w / 2 + (x - view.x) * scale,
    Y = (y) => h / 2 + (y - offset - view.y) * scale,
    seen = (x, y, pad = 12) => x > -pad && y > -pad && x < w + pad && y < h + pad,
    pocket = surface ? (surface === 'ground' ? '' : 'tide') : pocketAt(player.x, player.y);
  // draw(x, y) paints a sign at this place of the world, if it is on this chart and in view.
  const put = (x, y, name, draw, extra) => {
    if (!onSheet(x, y, chart)) return;
    if (surface === 'tide' && x >= OPEN_SEA) x = chartPoint({ x, y }).x + shift;
    const px = X(x),
      py = Y(y);
    if (!seen(px, py)) return;
    draw(px, py);
    if (name) named.push({ x: px, y: py, name, ...extra });
  };
  const m = {
    ...{ g, w, h, view, scale, names, small, surface, chart, pocket, named, offset, X, Y, seen, put },
    local: here === chart,
    layer: layerOf(player.y),
    plan: statePlan(pocket),
  };
  g.save();
  const later = underMist(m);
  // The mist hides what is painted so far and takes back the names of undiscovered places.
  overMist(m, fog(g, w, h, view, named, surface || undefined), later);
  g.restore();
  return named;
}
// Everything that the mist may cover. Returns what is written above it later on: { realmNames(known), planSigns(put) }.
function underMist(m) {
  const { g, w, h, X, Y, scale, chart, pocket, plan, layer } = m,
    later = {};
  g.fillStyle = pocket && pocket !== 'tide' ? '#0b1520' : '#102c41';
  g.fillRect(0, 0, w, h);
  if (chart === 'ground') paintLand(m);
  if (!pocket && layer !== 'ground') later.realmNames = realmChart(g, w, h, X, Y, scale, layer, m.names);
  if (plan) later.planSigns = drawStatePlan(g, plan, m);
  else if (pocket) drawPocketPlan(g, pocket, m);
  if (chart === 'ground' && scale > 0.045) paintTowns(m);
  if (chart === 'ground' && scale > 0.012) drawHomelands(m);
  markWorks(m);
  markPlaces(m);
  markFolk(m);
  if (!pocket || pocket === 'tide' || plan) markTasks(m);
  // What the screen shows.
  if (m.local && (!m.names || scale > 0.03)) {
    g.strokeStyle = '#ffffff88';
    g.lineWidth = 1.2;
    g.strokeRect(X(cam.x), Y(cam.y), W * scale, H * scale);
  }
  return later;
}
function paintLand({ g, w, h, view, scale, X, Y }) {
  if (!published) {
    if (!sheet || source !== mainland) advanceSheet();
    // As before, publish once. A slow terrain worker finishing after the first map
    // must not trigger a second entire atlas bake during movement.
    published = true;
    source = undefined;
  }
  const k = SHEET / OVERWORLD_WIDTH;
  g.imageSmoothingEnabled = true;
  // Only the part in view: enlarging the whole sheet every frame is what made the atlas stutter.
  const left = Math.max(0, Math.floor((view.x - w / 2 / scale) * k) - 1),
    top = Math.max(0, Math.floor((view.y - h / 2 / scale) * k) - 1),
    wide = Math.min(sheet.width - left, Math.ceil((w / scale) * k) + 3),
    high = Math.min(sheet.height - top, Math.ceil((h / scale) * k) + 3);
  if (wide > 0 && high > 0) {
    const y = h / 2 + (top / k - view.y) * scale;
    g.drawImage(sheet, left, top, wide, high, X(left / k), y, (wide / k) * scale, (high / k) * scale);
  }
  inkRanges(g, X, Y, scale, w, h);
  skybreakChart(g, X, Y, scale, w, h);
  const blood = worldBloodAmount();
  if (blood > 0) {
    g.fillStyle = `rgba(120,0,24,${blood * 0.4})`;
    g.fillRect(0, 0, w, h);
  }
}
function drawHomelands({ g, X, Y, scale, seen, put }) {
  const f = progress().firstFlight;
  for (const w of wards) {
    if (!seen(X(w.x), Y(w.y), scale * (w.width + 400))) continue;
    g.beginPath();
    for (const s of w.sections) {
      g.moveTo(X(s.x), Y(s.y));
      g.lineTo(X(s.x2), Y(s.y2));
    }
    g.strokeStyle = '#251724';
    g.lineWidth = Math.max(2.6, scale * 46);
    g.stroke();
    g.strokeStyle = '#dcb484';
    g.lineWidth = Math.max(1, scale * 24);
    g.stroke();
    put(w.gate.x, w.gate.y, 'Dawn Gate', (x, y) => sign(g, x, y, '♜', '#ffe38c', 16));
    if (f && !f.left && w.home === campaignHome() && scale > 0.03)
      for (const o of w.lanterns)
        put(o.x, o.y, lanternNames[o.index], (x, y) =>
          diamond(g, x, y, 4, o.index < f.feathers ? '#63ffde' : o.index === f.feathers ? '#ffcc50' : '#a49596'),
        );
  }
}
// Show the actual footprint of nearby construction. Standards and two-way shafts remain legible when zoomed out.
function markWorks({ g, scale, offset, view, w, h, put, small }) {
  if (scale > 0.032) {
    const dx = w / scale, dy = h / scale, side = Math.max(2, TILE * scale);
    eachTile(view.x - dx / 2, view.y + offset - dy / 2, dx, dy, (c) => {
      if (!c.base && !c.tunnel && !c.prop && !c.level) return;
      if (c.prop === 'coffer') {
        put(c.x, c.y, 'Shared chest', (x, y) => sign(g, x, y, '▣', '#72ffe9', small ? 13 : 16));
        return;
      }
      put(c.x, c.y, '', (x, y) => {
        g.fillStyle = c.prop ? '#fac67c' : c.base ? '#d7965d' : c.tunnel ? '#9588b2' : '#926857';
        g.fillRect(x - side / 2, y - side / 2, side, side);
      });
    });
  }
  const home = homePoint();
  for (const c of landmarks.values()) {
    if (c.k === home?.k) {
      put(
        c.x,
        c.y,
        home.name,
        (x, y) => {
          diamond(g, x, y, small ? 7 : 10, '#81ffdc');
          sign(g, x, y - (small ? 10 : 15), '⚑', '#ffdf94', small ? 14 : 19);
        },
        { waypoint: home.id },
      );
      continue;
    }
    if (c.prop === 'bell') {
      const town = townAt(c.k), count = town.tenants.length;
      const label = town.name + ' · ' + ranks[town.rank] + ' · ' + count + (count === 1 ? ' resident' : ' residents');
      put(c.x, c.y, label, (x, y) => sign(g, x, y, '♜', town.rank ? '#ffc964' : '#a0b0be', small ? 15 : 21));
      continue;
    }
    const flag = c.prop === 'flag';
    put(c.x, c.y, flag ? 'Camp standard' : 'Mine shaft', (x, y) =>
      sign(g, x, y, flag ? '⚑' : c.tunnel ? '↑' : '↓', flag ? '#ffc16b' : '#73f3e4', small ? 14 : 18));
  }
}
// Waypoints, shops, lifts and passes.
function markPlaces({ g, scale, small, chart, pocket, put }) {
  const mark = (at, name, text, colour, size) => put(at.x, at.y, name, (x, y) => sign(g, x, y, text, colour, size));
  if (!pocket)
    for (const p of waypoints) {
      const size = small || scale < 0.017 ? 3.8 : 6,
        colour = progress().waypoints.includes(p.id) ? '#8dffe0' : '#8a93a0';
      put(p.x, p.y, p.name, (x, y) => diamond(g, x, y, size, colour), { waypoint: p.id });
    }
  if (chart === 'deep') mark(featherForge, 'Feather Forge', '⚒', kestrel.forge ? '#ffba63' : '#cfbd9f', 14);
  if (chart === 'ground') {
    mark(bellTower, 'Kestrel Bell', '♢', kestrel.bell ? '#8dffe0' : '#ffd37f', 16);
    if (scale > 0.035) mark(southWinch, kestrel.lift ? 'Kestrel lift' : 'South winch', '↕', '#ffda87', 13);
    if (scale > 0.04) for (const c of banditCamps) if (!c.fort) mark(c, 'Red Sash camp', '⚔', '#ff6758', 13);
    if (scale > 0.05) for (const t of traders) mark(t, t.name + ' · trader', '◈', '#ffd477', 13);
    // Shopkeepers and priests, when one looks closely enough.
    if (scale > 0.085)
      for (const p of people)
        if (!p.secret && (p.vendor || p.faith))
          mark(p, `${p.name} · ${p.title}`, p.vendor ? '◈' : '✦', p.vendor ? '#ffd477' : '#d8ccff', 13);
    for (const q of passes) put(q.x, q.y, q.name + ' · Gloamspine crossing', (x, y) => passIcon(g, x, y, q, small ? 0.76 : 1.04));
  }
  if (chart === 'sky' && scale >= 0.075) {
    mark(aeris, aeris.name, '✦', '#c2f6ff', 14);
    mark(launchPad, 'Sky Relay', '⚑', '#fff2a0', 14);
  }
  if (chart === 'deep') for (const exit of ropes) mark(exit, exit.name + ' · Rope to surface', '↑', '#a0f7da', small ? 13 : 16);
  if (chart === 'deep')
    for (const hall of halls)
      if (hall.kind === 'entrance') mark(hall, hall.name + ' · Lift to surface', '↑', '#a0f7da', small ? 13 : 16);
}
// Fights, people with something to say and, close up, foes and soldiers.
function markFolk({ g, scale, small, pocket, plan, layer, put }) {
  const largest = scale < 0.016 ? 3 : 12;
  for (const f of fights())
    for (const [x, y, colour, r = 3, mark, label = ''] of f.marks?.() || [])
      if (!entranceAt(x, y))
        put(x, y, label, (px, py) =>
          mark
            ? sign(g, px, py, mark, colour, scale < 0.02 ? 14 : 19)
            : dot(g, px, py, Math.min(r + (small ? 0 : 1), largest), colour),
        );
  if ((!pocket || pocket === 'tide' || plan) && layer === 'ground')
    for (const [p, m] of questGivers()) put(p.x, p.y, p.name, (x, y) => sign(g, x, y, m, '#ffd23c', small ? 16 : 20));
  if (scale > 0.045)
    for (const e of enemies)
      if (e.hp > 0 && !e.hidden && Math.abs(e.x - player.x) < 1500 && Math.abs(e.y - player.y) < 1200)
        put(e.x, e.y, '', (x, y) =>
          dot(g, x, y, e.kind === 'elite' ? 3.4 : 2.2, e.friend ? (e.side === 'sun' ? '#ffcc73' : '#95ede9') : '#ff4a5c'),
        );
}
// Where the tasks lead, by their number in the list. The active one goes first, others keep clear of it.
function markTasks({ g, X, Y, small, chart, seen, named }) {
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
      g.lineWidth = r.active ? 2.5 : 1.6;
      g.strokeStyle = color;
      g.fillStyle = r.active ? '#083e3a' : '#49301c';
      g.beginPath();
      g.arc(px, py, small ? 6 : 9, 0, Math.PI * 2);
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
// Everything above the mist. known(x, y), in pixels: has this place been discovered?
function overMist(m, known, { realmNames, planSigns }) {
  const { g, X, Y, scale, names, small, chart, pocket, plan, layer } = m;
  // Whatever is put here shows only where the land is known.
  const put = (x, y, ...rest) => known(X(x), Y(y)) && m.put(x, y, ...rest);
  if (surfaceKey(chart) && scale >= 0.033) markCamps(m, known);
  realmNames?.(known);
  planSigns?.(put);
  const charters = chart === 'ground' ? provinceMarks(scale, small) : [];
  drawProvinceMarks(g, charters, put);
  if (names && !pocket && layer === 'ground') writeNames(m, charters, known);
  expeditionPins(g, chart, put, small, scale);
  if (names && !m.surface && !plan) revealHint(m);
  guide(m);
  // Mark a selected public meeting place in the fog without uncovering its surroundings.
  const post = pin.at;
  if (chart === 'ground' && post?.post)
    m.put(post.x, post.y, post.name, (x, y) => {
      const colour = post.post === 'sleet' ? '#9aeeff' : '#ffcf7b';
      diamond(g, x, y, small ? 6 : 10, colour);
      diamond(g, x, y, small ? 2 : 5, '#422333');
      if (names && !known(x, y)) sign(g, x, y - 24, post.name, colour, 16);
    });
  // Visible even through unexplored mist. The danger isn't a new travel destination.
  if (chart === 'ground' && isBreached() && vortex.ready)
    m.put(vortex.x, vortex.y, 'The Unmaking · fatal drop', (x, y) => {
      const radius = small ? 10 : 15;
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.arc(0, 0, radius, 0, 2 * Math.PI);
      g.fillStyle = '#100724';
      g.fill();
      g.lineWidth = 1.5;
      g.strokeStyle = '#efc5ff';
      g.stroke();
      for (let j = 0; j < 4; j++) {
        g.rotate(Math.PI / 2);
        g.beginPath();
        g.moveTo(-3, 0);
        g.quadraticCurveTo(-radius, -radius * 0.46, 2, -radius * 0.89);
        g.lineWidth = small ? 2 : 2.6;
        g.strokeStyle = j % 2 ? '#e684ff' : '#9c72ff';
        g.stroke();
      }
      if (!small && names) {
        g.textAlign = 'center';
        g.font = 'bold 12px Georgia, serif';
        g.lineWidth = 4;
        g.strokeStyle = '#130925';
        g.strokeText('THE UNMAKING', 0, -23);
        g.fillStyle = '#f6caff';
        g.fillText('THE UNMAKING', 0, -23);
      }
      g.restore();
    });
  if (chart === 'ground' && !pocket)
    for (const c of banditCamps)
      if (c.fort) m.put(c.x, c.y, 'Sami the Filthy Throat · Red Sash Hold', (x, y) => sign(g, x, y, '♛', '#ffb852', 19));
  if (player.voyage && !player.voyage.swim) {
    for (const e of fleet.ships) {
      if (e.sunk || range(e, chartPoint(player)) > 3000) continue;
      const q = address(e);
      m.put(q.x, q.y, e.name, (x, y) => diamond(g, x, y, 5, e.hp ? '#ff6164' : '#ffca62'));
    }
  }
  if (player.voyage?.swim) {
    const p = chartPoint(player);
    if (player.voyage.anchor) {
      const q = address(player.voyage.anchor);
      m.put(q.x, q.y, 'Sunfin', (x, y) => diamond(g, x, y, 5, '#ffa23a'));
    }
    for (const e of abyss.pack) {
      if (!e.hp || range(e, p) > 1300 || !nearDepth(player.voyage, e)) continue;
      const q = address(e);
      m.put(q.x, q.y, species[e.kind], (x, y) => dot(g, x, y, e.kind === 'king' ? 5 : 3, '#ff5269'));
    }
  }
  // The party and oneself show in the mist as well.
  for (const s of slots)
    if (s !== localSlot && !s.sim.dead)
      m.put(s.avatar.x, s.avatar.y, s.name, (x, y) => arrow(g, x, y, s.avatar.face || 0, s.color, 6));
  if (m.local) m.put(player.x, player.y, '', (x, y) => arrow(g, x, y, player.face || 0, '#ffffff'));
}
function markCamps({ g, X, Y, scale, small, names, chart, seen, named }, known) {
  for (const o of camps) {
    const x = X(o.x),
      y = Y(o.y);
    if (!seen(x, y) || !onSheet(o.x, o.y, chart) || !known(x, y)) continue;
    const top = y - Math.min(small ? 15 : 24, 7 + 76 * scale);
    campSign(g, x, top, o.fort, small);
    if (names) named.push({ x, y: top, name: o.fort ? 'Enemy stronghold' : 'Enemy camp', camp: o });
  }
}
// The names that are at least partly in view. Those of places also answer to the pointer.
function writeNames({ g, w, h, X, Y, scale, seen, named }, charters, known) {
  const captions = layCaptions(g, X, Y, scale, charters);
  for (const kind of ['zone', 'place', 'city', 'charter'])
    for (const o of captions) {
      if (o.kind !== kind || !known(o.ax, o.ay)) continue;
      if (o.y !== null && o.x + o.half > 0 && o.x - o.half < w && o.y + o.size > 0 && o.y - o.size < h)
        sign(g, o.x, o.y, o.text, o.color, o.size);
      if (kind !== 'zone' && kind !== 'charter' && seen(o.ax, o.ay)) named.push({ x: o.ax, y: o.ay, name: o.text });
    }
}
function revealHint({ g, h }) {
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
// The pin of the player and the way to it: through the passes and along the roads, or to the pier if it is overseas.
function guide({ g, X, Y, chart, local, pocket, plan, layer, offset }) {
  const at = pin.at;
  if (!at) return;
  const here = onSheet(at.x, at.y, chart);
  if (!local) {
    if (here) dot(g, X(at.x), Y(at.y), 6, '#ff9cf0');
    return;
  }
  const lead = (colour, stops) => {
    g.strokeStyle = colour;
    g.lineWidth = 2;
    const line = [player, ...stops].map((p) => [X(p.x), Y(p.y)]);
    g.stroke(dashes(line, [5, 5]));
  };
  if (!here) {
    if (surfaceKey(chart) && onAtlas(at)) lead('#ffd578', [chartTarget(at)]);
    return;
  }
  if (pocket && pocket !== 'tide' && !plan) return;
  const road = roadDirection(at);
  if (road) {
    const way = [];
    for (let i = road.start; i < road.points.length; i += road.stride || 5) way.push(road.points[i]);
    if (!at.post) way.push(at);
    lead('#bffff0', way);
    return;
  }
  let stops = [at];
  if (!pocket && layer !== 'deep') {
    const from = { x: player.x, y: groundY(player.y) },
      to = { x: at.x, y: groundY(at.y) },
      bends = layer === 'ground' ? landingTrail(from, to, roads) : [];
    stops = [...spineRoute(from, bends[0] || to, layer === 'sky' || !watch.open)];
    // The range may stop the guide at a locked gate. Only continue when it actually reaches the Claw.
    const end = stops.at(-1);
    if (bends.length && end?.x === bends[0].x && end.y === bends[0].y) stops.push(...bends.slice(1), to);
    stops = stops.map(({ x, y }) => ({ x, y: y + offset }));
  }
  lead(at.task ? '#bffff0' : '#ff9cf0', stops);
  if (!at.task) dot(g, X(at.x), Y(at.y), 5 + Math.sin(performance.now() / 200), '#ff9cf0');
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
let laid = { key: '', charters: null, captions: [] }; // the last layout, measured from the world's upper left corner
function layCaptions(g, X, Y, scale, charters) {
  const list = captionList(scale, charters),
    key = scale + ' ' + list.join('|');
  if (laid.key !== key || laid.charters !== charters) laid = { key, charters, captions: arrange(g, list, scale, charters) };
  const [left, top] = [X(0), Y(0)];
  return laid.captions.map((c) => ({ ...c, x: c.x + left, y: c.y === null ? null : c.y + top, ax: c.ax + left, ay: c.ay + top }));
}
// What may be written, the most important last: [kind, x, y, text, colour, size, rise, side].
function captionList(scale, charters) {
  return [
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
  ];
}
function arrange(g, list, scale, charters) {
  const right = OVERWORLD_WIDTH * scale,
    bottom = world.h * scale,
    out = [];
  for (const [kind, wx, wy, text, color, size, rise, side = 0] of list) {
    g.font = '900 ' + size + 'px Georgia';
    const half = g.measureText(text).width * 0.5 + 5,
      ax = wx * scale,
      ay = wy * scale,
      x = clamp(ax + side * (half + 13), half + 2, right - half - 2),
      free = (y) =>
        !expeditions().some(({ at }) => Math.abs(at.x * scale - x) < half + 11 && Math.abs(at.y * scale - y) < size * 0.5 + 11) &&
        !charters.some(
          (m) => Math.abs(m.at.x * scale - x) < half + m.size && Math.abs(m.at.y * scale - y) < size * 0.5 + m.size + 1,
        ) &&
        y >= size &&
        y <= bottom - size &&
        !out.some((q) => q.y !== null && Math.abs(y - q.y) < (size + q.size) * 0.5 + 4 && Math.abs(x - q.x) < half + q.half),
      y = [0, -17, 17, -34, 34, -51, 51, -68, 68].map((lift) => ay + rise + lift).find(free) ?? null;
    out.push({ kind, text, color, size, x, y, half, ax, ay });
  }
  return out;
}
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
  if (!area) {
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
const vignetteView = viewCache();
let vignetteCache = null;
export function drawVignette() {
  const w = innerWidth,
    h = innerHeight;
  if (!vignetteCache || vignetteCache.w !== w || vignetteCache.h !== h) {
    const c = stillCanvas(384, Math.max(1, Math.round((384 * h) / w))),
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
  vignetteView(ctx, vignetteCache.c, (g) => g.drawImage(vignetteCache.c, 0, 0, w, h));
  ctx.restore();
}
