// draw(): the whole frame, in order. Minimap and vignette.
import { drawAbyss } from './abyssGround.js';
import { arrangeCanopies,drawOutcrops } from './landscape.js';
import { atGate, drawQueuedGates } from './doorways.js';
import { inKiln } from './kiln.js';
import { drawBridge } from './roadStone.js';
import { drawWatch } from './watch.js';
import { provinceGround, provinceObjects } from './provinces.js';
import { drawBloodCourt } from '../encounters/hemon.draw.js';
import { drawArchiveScene } from '../encounters/archive.draw.js';
import { civicScene, drawCivicScene } from './civicScene.js';
import { wayhouses } from '../world/wayhouses.js';
import { drawRefuge, outsideWayhouses } from '../encounters/refuges.draw.js';
import { drawAerie } from '../encounters/wyrm.draw.js';
import { drawSpans } from './spans.js';
import { drawPeople } from './quests.js';
import { lightsForView, lightLandscape } from './sunlight.js';
import { drawTidalSpans, drawRivers } from './rivers.js';
import { drawDanger } from './shapes.js';
import { drawOutposts } from './outposts.js';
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
import { drawWalls } from '../debug/walls.js';
import { drawBelfry } from '../encounters/belfry.draw.js';
import { drawWarren } from '../encounters/warren.draw.js';
import { warrenGate } from '../world/warren.js';
import { drawRelief, wildlife } from './wilds.js';
import { atSea, belfryGate } from '../world/relief.js';
import { pocketAt, world } from '../core/constants.js';
import { withFrameEnemies } from './frameEnemies.js';
import { indexSites } from '../world/siteIndex.js';
import { player } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { drawDungeonScene } from '../encounters/dungeon.draw.js';
import { dungeonEntrance } from '../encounters/dungeon.js';
import { drawGate } from '../encounters/gate.draw.js';
import { drawMawScene } from '../encounters/maw.draw.js';
import { layerOf } from '../world/layers.js';
import { npcs, structures, trees } from '../world/map.js';
import { drawCombat, drawCrossing, drawParty, drawTradersAndChests } from './actors.js';
import { H, W, cam, ctx } from './canvas.js';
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
import { drawCloudVeil, drawSkyScene } from './sky.js';
import { drawFloatingMonument } from './trees.js';
import { depthSource, drawDepth } from './depth.js';
import { drawLightning, drawWeather } from './weather.js';
import { drawAmbience } from './ambience.js';
import { hatch } from '../world/works.js';
import { worksScene } from '../encounters/works.draw.js';

// Trees never change after the map is built, so the ones that are drawn at all (not at sea, not on a dungeon gate) are
// sorted once into a grid of cells; each frame looks only at the cells in view, in the trees' original order.
let treeGrid;
function treesInView() {
  if (!treeGrid) {
    arrangeCanopies(trees);
    treeGrid = indexSites(trees.filter((t) => {
      if (atGate(t.x, t.y)) return false;
      if (Math.hypot(t.x - wayhouses.briar.gate.x, t.y - wayhouses.briar.gate.y) < 118) return false;
      if (Math.hypot(t.x - hatch.x, t.y - hatch.y) < 146) return false;
      if (atSea(t.x, t.y) || Math.hypot(t.x - belfryGate.x, t.y - belfryGate.y) <= 98) return false;
      return Math.hypot(t.x - warrenGate.x, t.y - warrenGate.y) > 140;
    }));
  }
  return treeGrid(cam.x - 360, cam.y - 80, cam.x + W + 360, cam.y + H + 680).filter((t) =>
    t.x + 175 * t.scale >= cam.x - 10 &&
    t.x - 175 * t.scale <= cam.x + W + 10 &&
    t.y + 30 * t.scale >= cam.y - 10 &&
    t.y - 335 * t.scale <= cam.y + H + 170
  );
}
// Places apart from the open country and what paints each. flat: straight onto the screen, without a surface to lay on hills.
const PLACES = {
  hemon: { paint: () => drawBloodCourt(), flat: true },
  archive: { paint: () => drawArchiveScene(), flat: true },
  tide: { paint: () => tideScene(), flat: true },
  rift: { paint: () => tideScene() },
  aerie: { paint: () => drawAerie() },
  mine: { paint: () => worksScene() },
  belfry: { paint: () => drawBelfry() },
  warren: { paint: () => drawWarren() },
  maw: { paint: () => drawMawScene() },
  verdant: { paint: () => drawDungeonScene(), bright: true }, // without the dark edges of the screen
};
const COURT = { paint: (realm) => drawCivicScene(realm), flat: true },
  REFUGE = { paint: (realm) => drawRefuge(wayhouses[realm]), flat: true };
const placeOf = (realm) => PLACES[realm] || (civicScene(realm) ? COURT : wayhouses[realm] ? REFUGE : undefined);
export function draw() {
  withFrameEnemies(drawFrame);
}
function drawFrame() {
  locatePointer();
  const realm = pocketAt(player.x, player.y),
    place = placeOf(realm);
  if (!place?.flat && !inKiln(player)) beginLandscape();
  try {
    scene(realm, place);
  } finally {
    recoverLandscape();
  }
  if (import.meta.env.DEV || import.meta.env.MODE === 'skybreak') drawElevationDebug();
  drawHover();
}
function scene(realm, place) {
  lap('draw.prep');
  if (place) {
    place.paint(realm);
    if (!place.bright) drawVignette();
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
  provinceGround();
  lap('draw.details');
  drawCity();
  drawEmberwatch();
  lap('draw.towns');
  if (Math.abs(dungeonEntrance.x - cam.x - W / 2) < W / 2 + 410 && Math.abs(dungeonEntrance.y - cam.y - H / 2) < H / 2 + 680)
    drawGate(dungeonEntrance.x, dungeonEntrance.y);
  const art = Object.values(encounterArt());
  for (const a of art) if (!a.rigid) a.ground?.();
  drawMountain();
  drawCaveMouths();

  lap('draw.landmarks');
  drawAbyss();
  const viewL = Math.max(0, Math.floor(cam.x / 64) * 64 - 64),
    viewT = Math.max(0, Math.floor(cam.y / 64) * 64 - 64),
    viewR = Math.min(world.w, cam.x + W + 64),
    viewB = Math.min(world.h, cam.y + H + 64);
  const inView = (x, y, pad = 80) => x + pad >= viewL && x - pad <= viewR && y + pad >= viewT && y - pad <= viewB;
  // Shifted city structures, forest and rocks are rendered in their new world positions.
  // Emberfall city and the Ashen Keep landmark silhouettes
  for (const b of structures) {
    if (!inView(b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) + 240)) continue;
    if (b.type === 'wall' || b.type === 'gate') {
      drawBridge(b);
    } else {
      drawFloatingMonument(b);
    }
  }
  lap('draw.abyss+structures');
  // Trees, wild decor, mountains, Emberwatch's houses: all upright scenery in one pass, ordered by where each stands.
  for (const a of art) if (!a.rigid) a.above?.();
  projectLandscape();
  drawOutcrops(cam.x,cam.y,W,H);
  drawScarps();
  drawChasms();
  drawLifts();
  drawWardLandmarks();
  drawHarbour(false);
  drawLedges();
  // Drape only the terrain. Each rigid decal translates once to its own support.
  for(const a of art) if(a.rigid){a.ground?.();a.above?.();}
  drawDepth();
  outsideWayhouses();
  drawSkybreak();
  lap('draw.depth');
  drawSpans();
  drawOutposts(inView);
  lightLandscape();

  drawPeople(true);
  drawWatch(inView);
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
  drawDanger();
  drawWalls();
  lap('draw.ambience');
  ctx.restore();
  if (!debugOn.noweather) {
    drawWeather();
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
export function setupScene() {
  depthSource(drawQueuedGates);
  depthSource(provinceObjects);
  depthSource((add) => {
    for (const t of treesInView()) add(t.y, drawScenery, treeSites.get(t), true);
  });
}
