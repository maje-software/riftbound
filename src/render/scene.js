// draw(): the whole frame, in order. Minimap and vignette.
import { encounterActive } from '../encounters/rules.js';
import { townLife } from './townsfolk.js';
import { drawSpans } from './spans.js';
import { drawPeople } from './quests.js';
import { lightsForView, lightLandscape, lightBudget, lightActors } from './sunlight.js';
import { drawTidalSpans } from './rivers.js';
import { drawDanger } from './shapes.js';
import { drawRoadStop } from '../encounters/roadwatch.draw.js';
import { drawChasms } from './chasms.js';
import { drawBanks } from './terraceArt.js';
import { locatePointer } from './pointer.js';
import { drawHover } from './hover.js';
import { drawWardLandmarks } from './wardArt.js';
import { drawHarbour } from './harbours.js';
import { drawScarps } from './scarps.js';
import { drawScenery } from './destruction.js';
import { treeSites } from '../world/breakables.js';
import { beginLandscape, projectLandscape, recoverLandscape } from './hills.js';
import { terrainZ } from '../world/elevation.js';
import { drawElevationDebug } from '../debug/elevation.js';
import { drawSkybreak } from './skybreak.js';
import { nightAir } from './veil.js';
import { tideScene } from '../encounters/tide.draw.js';
import { details } from './field.js';
import { lap } from '../debug/fps.js';
import { debugOn } from '../debug/console.js';
import { drawBelfry } from '../encounters/belfry.draw.js';
import { drawWarren } from '../encounters/warren.draw.js';
import { warrenGate } from '../world/warren.js';
import { drawRelief, wildlife } from './wilds.js';
import { atSea, belfryGate } from '../world/relief.js';
import { ABYSS_BORDER, NORTH_EXPANSION, OVERWORLD_WIDTH, far, pocketAt, world } from '../core/constants.js';
import { terrainSmooth } from '../core/math.js';
import { player, state } from '../core/state.js';
import { frontierEncounter } from '../encounters/frontier.js';
import { blood, worldBloodAmount } from '../encounters/blood.js';
import { drawDungeonScene } from '../encounters/dungeon.draw.js';
import { dungeonEntrance, dungeonInside } from '../encounters/dungeon.js';
import { drawGate } from '../encounters/gate.draw.js';
import { drawMawScene } from '../encounters/maw.draw.js';
import { landClear } from '../world/city.js';
import { layerOf } from '../world/layers.js';
import { npcs, structures, trees } from '../world/map.js';
import { drawCombat, drawCrossing, drawParty, drawTradersAndChests } from './actors.js';
import { H, W, cam, ctx, canvas } from './canvas.js';
import { drawDeepScene } from './caves.js';
import { drawCity } from './city.js';
import { drawEmberwatch } from './emberwatch.js';
import { cameraImpact, shake } from './effects.js';
import { encounterArt } from './encounterArt.js';
import { drawContinuousGround } from './ground.js';
import { drawVignette } from './minimap.js';
import { drawMountain } from './mountain.js';
import { drawCaveMouths, drawLifts, drawLedges } from './outlands.js';
import { drawPerson } from './people.js';
import { drawRivers } from './rivers.js';
import { drawCloudVeil, drawSkyScene } from './sky.js';
import { drawFloatingMonument } from './trees.js';
import { depthSource, drawDepth } from './depth.js';
import { drawLightning, drawWeather } from './weather.js';
import { drawAmbience, drawAurora } from './ambience.js';
import { hatch } from '../world/works.js';
import { worksScene } from '../encounters/works.draw.js';

// Trees never change after the map is built, so the ones that are drawn at all (not at sea, not on a dungeon gate) are
// sorted once into a grid of cells; each frame looks only at the cells in view, in the trees' original order.
const CELL = 512;
let treeGrid = null;
function treesInView() {
  if (!treeGrid) {
    treeGrid = new Map();
    trees.forEach((t, i) => {
      if (Math.hypot(t.x - hatch.x, t.y - hatch.y) < 146) return;
      if (atSea(t.x, t.y) || Math.hypot(t.x - belfryGate.x, t.y - belfryGate.y) <= 98) return;
      if (Math.hypot(t.x - warrenGate.x, t.y - warrenGate.y) <= 140) return;
      const k = Math.floor(t.x / CELL) * 4096 + Math.floor(t.y / CELL);
      if (!treeGrid.has(k)) treeGrid.set(k, []);
      treeGrid.get(k).push([i, t]);
    });
  }
  const found = [];
  // A tree reaches up to 335 x its scale above its foot and 175 to the side (scale stays under 2).
  for (let cx = Math.floor((cam.x - 360) / CELL); cx <= Math.floor((cam.x + W + 360) / CELL); cx++)
    for (let cy = Math.floor((cam.y - 80) / CELL); cy <= Math.floor((cam.y + H + 680) / CELL); cy++)
      for (const it of treeGrid.get(cx * 4096 + cy) || []) {
        const t = it[1];
        if (
          t.x + 175 * t.scale >= cam.x - 10 &&
          t.x - 175 * t.scale <= cam.x + W + 10 &&
          t.y + 30 * t.scale >= cam.y - 10 &&
          t.y - 335 * t.scale <= cam.y + H + 170
        )
          found.push(it);
      }
  return found.sort((a, b) => a[0] - b[0]).map((it) => it[1]);
}
// The Abyss's decorations stand where the land is clear; that never changes, so it is asked once per decoration.
const abyssSpots = new Map();
function abyssClear(i, x, y, r) {
  let ok = abyssSpots.get(i);
  if (ok === undefined) abyssSpots.set(i, (ok = landClear(x, y, r)));
  return ok;
}
// A stationary camera may reuse the painted ground and architecture for a few animation ticks.
// No entities, projectiles, targeting rings, HUD or combat warnings are baked into this surface.
let backdrop, background, reuse, take, lastGround, still, storedBounds;
function stillScene() {
  const enabled =
    cam.x >= 0 &&
    cam.x + W < OVERWORLD_WIDTH + 1 &&
    cam.y >= 0 &&
    !encounterActive() &&
    !shake &&
    !pocketAt(player.x, player.y) &&
    layerOf(player.y) === 'ground' &&
    !frontierEncounter.active &&
    !frontierEncounter.starfall &&
    !worldBloodAmount();
  if (!enabled) {
    take = still = lastGround = null;
    return false;
  }
  const match =
    still &&
    still.x === cam.x &&
    still.y === cam.y &&
    still.w === canvas.width &&
    still.h === canvas.height &&
    still.W === W &&
    still.H === H &&
    player.x === still.px &&
    player.y === still.py;
  if (!match) {
    still = { x: cam.x, y: cam.y, w: canvas.width, h: canvas.height, W, H, px: player.x, py: player.y };
    take = lastGround = null;
    return false;
  }
  take = true;
  return lastGround !== null && state.time >= lastGround && state.time - lastGround < 0.084;
}
function storeScenery() {
  if (!backdrop) {
    backdrop = document.createElement('canvas');
    background = backdrop.getContext('2d', { alpha: false });
  }
  if (backdrop.width !== canvas.width) backdrop.width = canvas.width;
  if (backdrop.height !== canvas.height) backdrop.height = canvas.height;
  background.drawImage(canvas, 0, 0);
  lastGround = state.time;
}
export function draw() {
  locatePointer();
  // On the islands, paint only the ground as a surface. Every structure stands at a single height.
  reuse = stillScene();
  if (!reuse && pocketAt(player.x, player.y) !== 'tide') beginLandscape();
  try {
    scene();
  } finally {
    recoverLandscape();
  }
  if (import.meta.env.DEV || import.meta.env.MODE === 'skybreak') drawElevationDebug();
  drawHover();
}
function scene() {
  lap('draw.prep');
  if (reuse) {
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(backdrop, 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    lightBudget();
    lightActors();
    return drawForeground(Object.values(encounterArt()), storedBounds);
  }
  if (['tide', 'rift'].includes(pocketAt(player.x, player.y))) {
    tideScene();
    drawVignette();
    return;
  }
  if (pocketAt(player.x, player.y) === 'mine') {
    worksScene();
    drawVignette();
    return;
  }
  if (pocketAt(player.x, player.y) === 'belfry') {
    drawBelfry();
    drawVignette();
    return;
  }
  if (pocketAt(player.x, player.y) === 'warren') {
    drawWarren();
    drawVignette();
    return;
  }
  if (dungeonInside(player.x, player.y)) {
    drawDungeonScene();
    return;
  }
  if (pocketAt(player.x, player.y) === 'maw') {
    drawMawScene();
    drawVignette();
    return;
  }
  const layer = layerOf(player.y);
  if (layer !== 'ground') {
    if (layer === 'sky') drawSkyScene();
    else drawDeepScene();
    drawVignette();
    return;
  }
  if (W > world.w || H > world.h || shake > 0) {
    ctx.fillStyle = '#07111d';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.save();
  if (shake > 0) cameraImpact(ctx);
  ctx.translate(-cam.x, -cam.y);
  lightsForView();
  drawContinuousGround();
  drawBanks();
  lap('draw.ground');
  drawRivers();
  lap('draw.rivers');
  drawRelief();
  drawTidalSpans();
  lap('draw.relief');
  details();
  lap('draw.details');
  drawCity();
  drawEmberwatch();
  lap('draw.towns');
  if (Math.abs(dungeonEntrance.x - cam.x - W / 2) < W / 2 + 400 && Math.abs(dungeonEntrance.y - cam.y - H / 2) < H / 2 + 480)
    drawGate(dungeonEntrance.x, dungeonEntrance.y);
  const art = Object.values(encounterArt());
  for (const a of art) a.ground?.();
  drawMountain();
  drawCaveMouths();

  lap('draw.landmarks');
  // NEW NORTHERN BIOME: the Crimson-Frost Abyss, a scorched red-and-blue demon realm.
  const hellTop = Math.max(0, cam.y - 40),
    hellBottom = Math.min(ABYSS_BORDER, cam.y + H + 40);
  if (hellBottom > hellTop) {
    for (let i = 0; i < 78; i++) {
      const x = 160 + ((i * 487) % far(6100)),
        y = 80 + ((i * 173) % far(1040));
      if (x < cam.x - 100 || x > cam.x + W + 100 || y < hellTop - 80 || y > hellBottom + 80 || !abyssClear(i, x, y, 50)) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((i % 5) * 0.37);
      ctx.strokeStyle = worldBloodAmount() > 0.5 ? '#f52c49' : i % 2 ? '#ff3e59' : '#48b9ff';
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 5 + (i % 3) * 2;
      ctx.shadowBlur = 18;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.beginPath();
      ctx.moveTo(-54, 0);
      ctx.lineTo(-18, -12);
      ctx.lineTo(8, 10);
      ctx.lineTo(48, -6);
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 126; i++) {
      const x = 95 + ((i * 311) % far(6200)),
        y = 55 + ((i * 251) % far(1090));
      if (x < cam.x - 70 || x > cam.x + W + 70 || y < hellTop - 70 || y > hellBottom + 70 || !abyssClear(1000 + i, x, y, 25))
        continue;
      const r = 12 + ((i * 7) % 18);
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = worldBloodAmount() > 0.5 ? '#6f1428' : i % 3 === 0 ? '#3b9fc5' : '#261d35';
      ctx.strokeStyle = worldBloodAmount() > 0.5 ? '#ef4964' : i % 3 === 0 ? '#83e3ff' : '#a83b50';
      ctx.lineWidth = 2;
      ctx.shadowBlur = 12;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, r * 0.65);
      ctx.lineTo(-r * 0.28, -r * 0.7);
      ctx.lineTo(0, -r * 1.35);
      ctx.lineTo(r * 0.38, -r * 0.55);
      ctx.lineTo(r * 0.8, r * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 25px Georgia';
    ctx.fillStyle = '#ff8292';
    ctx.shadowBlur = 18;
    ctx.shadowColor = '#ff244c';
    ctx.fillText('THE CRIMSON-FROST ABYSS', far(3150), 72);
    ctx.font = 'bold 12px Georgia';
    ctx.fillStyle = '#8fdfff';
    ctx.fillText('WHERE EMBERS FREEZE AND DEMONS STIR', far(3150), 96);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(0, NORTH_EXPANSION);
  let viewL = Math.max(0, Math.floor(cam.x / 64) * 64 - 64),
    viewT = Math.max(0, Math.floor((cam.y - NORTH_EXPANSION) / 64) * 64 - 64);
  let viewR = Math.min(world.w, cam.x + W + 64),
    viewB = Math.min(world.h, cam.y + H - NORTH_EXPANSION + 64);
  let inView = (x, y, pad = 80) => x + pad >= viewL && x - pad <= viewR && y + pad >= viewT && y - pad <= viewB;
  // Seamless terrain is drawn once above, including naturally blended wet soil.
  const smoothBlend = terrainSmooth;
  ctx.fillStyle = '#b9c0c8';
  ctx.font = 'bold 19px Georgia';
  ctx.textAlign = 'center';

  ctx.save();
  ctx.font = 'bold 18px Georgia';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f0c77f';
  ctx.fillStyle = '#b7cad8';
  ctx.restore();

  ctx.restore();
  viewL = Math.max(0, Math.floor(cam.x / 64) * 64 - 64);
  viewT = Math.max(0, Math.floor(cam.y / 64) * 64 - 64);
  viewR = Math.min(world.w, cam.x + W + 64);
  viewB = Math.min(world.h, cam.y + H + 64);
  inView = (x, y, pad = 80) => x + pad >= viewL && x - pad <= viewR && y + pad >= viewT && y - pad <= viewB;
  // Shifted city structures, forest and rocks are rendered in their new world positions.
  // Emberfall city and the Ashen Keep landmark silhouettes
  for (const b of structures) {
    if (!inView(b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) + 240)) continue;
    if (b.type === 'wall' || b.type === 'gate') {
      ctx.fillStyle = '#514d50';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = '#91817a';
      ctx.fillRect(b.x, b.y, b.w, 5);
      if (b.type === 'gate') {
        ctx.fillStyle = '#211e2b';
        ctx.fillRect(b.x + 105, b.y - 5, b.w - 210, b.h + 10);
        ctx.strokeStyle = '#c19a67';
        ctx.lineWidth = 4;
        ctx.strokeRect(b.x + 105, b.y - 5, b.w - 210, b.h + 10);
        ctx.fillStyle = '#d9b77d';
        ctx.fillRect(b.x + 105, b.y - 5, 8, b.h + 10);
        ctx.fillRect(b.x + b.w - 113, b.y - 5, 8, b.h + 10);
      } else {
        ctx.fillStyle = '#b9a18b';
        for (let k = 8; k < b.w - 4; k += 24) ctx.fillRect(b.x + k, b.y - 7, 12, 8);
      }
    } else {
      drawFloatingMonument(b);
    }
  }
  lap('draw.abyss+structures');
  // Trees, wild decor, mountains, Emberwatch's houses: all upright scenery in one pass, ordered by where each stands.
  for (const a of art) a.above?.();
  projectLandscape();
  drawScarps();
  drawChasms();
  drawLifts();
  drawWardLandmarks();
  drawHarbour(false);
  drawLedges();
  drawDepth();
  drawSkybreak();
  lap('draw.depth');
  drawSpans();
  if (take) {
    lightLandscape(false, true);
    storedBounds = inView;
    storeScenery();
    lightActors();
  } else lightLandscape();
  drawForeground(art, inView);
}
function drawForeground(art, inView) {
  townLife();
  drawPeople(true);
  drawTradersAndChests(inView);
  drawRoadStop(inView);
  // The people of the Keep and of Hearthmere
  for (const n of npcs)
    if (inView(n.x, n.y, 200)) {
      ctx.save();
      ctx.translate(0, -terrainZ(n.x, n.y));
      drawPerson(n);
      ctx.restore();
    }
  lap('draw.people');
  drawCrossing();
  drawCombat(inView);
  lap('draw.combat');
  if (blood.state === 'defeated' && blood.after > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, blood.after / 3);
    ctx.strokeStyle = '#e24d7577';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(blood.deathX, blood.deathY, (6 - blood.after) * 70 + i * 32, 0, 6.283);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawParty(true);
  lap('draw.party');
  wildlife();
  lap('draw.wildlife');
  if (!debugOn.noweather) drawAmbience();
  eastAir();
  drawDanger();
  lap('draw.ambience');
  ctx.restore();
  if (!debugOn.noweather) {
    drawWeather();
    drawAurora();
    drawLightning();
    drawCloudVeil();
  }
  lap('draw.weather');
  nightAir();
  for (const a of art) a.screen?.();
  drawVignette();

  lap('draw.overlay');
}

// Runs once at startup, called by main.js: the map's trees join the depth-sorted pass (render/depth.js).
import { eastAir } from './easternCourt.js';
export function setupScene() {
  depthSource((add) => {
    for (const t of treesInView()) add(t.y, drawScenery, treeSites.get(t));
  });
}
