// draw(): the whole frame, in order. Minimap and vignette.
import { kestrelObjects } from './kestrel.js';
import { drawWorks, showWork } from './homestead.js';
import { building, drawBuilding } from '../ui/construction.js';
import { breachedEarth, breachScenery } from './breachedEarth.js';
import { drawVortex } from './vortex.js';
import { drawAbyss } from './abyssGround.js';
import { newFrame } from './tiles.js';
import { arrangeCanopies, drawOutcrops } from './landscape.js';
import { drawQueuedGates } from './doorways.js';
import { inKiln } from './kiln.js';
import { drawKeepWall } from './roadStone.js';
import { drawWatch } from './watch.js';
import { provinceGround, provinceObjects } from './provinces.js';
import { swallowPosts } from './swallowPosts.js';
import { drawPostActors, drawPostTrail } from './craneRoad.js';
import { drawFlourTracks, drawFlourActors, flourObjects } from './flourTrail.js';
import { drawHelix } from './helixScene.js';
import { drawBloodCourt } from '../encounters/hemon.draw.js';
import { drawArchiveScene } from '../encounters/archive.draw.js';
import { drawCorsairDeck } from './corsairDeck.js';
import { civicScene, drawCivicScene } from './civicScene.js';
import { wayhouses } from '../world/wayhouses.js';
import { drawRefuge, outsideWayhouses } from '../encounters/refuges.draw.js';
import { drawAerie } from '../encounters/wyrm.draw.js';
import { drawSpans } from './spans.js';
import { townLabels } from './players.js';
import { drawPeople } from './quests.js';
import { lightsForView, lightLandscape } from './sunlight.js';
import { drawTidalSpans, drawRivers } from './rivers.js';
import { drawOutposts } from './outposts.js';
import { drawRoadStop } from '../encounters/roadwatch.draw.js';
import { drawChasms } from './chasms.js';
import { locatePointer } from './pointer.js';
import { finishDropFrame } from './fieldDrops.js';
import { drawHover } from './hover.js';
import { drawWardLandmarks } from './wardArt.js';
import { drawHarbour } from './harbours.js';
import { drawScarps } from './scarps.js';
import { drawScenery } from './destruction.js';
import { worked } from '../world/earthworks.js';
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
import { drawRelics, drawWaystones } from './wildDecor.js';
import { drawRelief, wildlife } from './wilds.js';
import { atSea } from '../world/relief.js';
import { pocketAt, world } from '../core/constants.js';
import { withFrameEnemies } from './frameEnemies.js';
import { indexSites } from '../world/siteIndex.js';
import { player } from '../core/state.js';
import { drawDungeonScene } from '../encounters/dungeon.draw.js';
import { dungeonEntrance } from '../encounters/dungeon.js';
import { drawGate } from '../encounters/gate.draw.js';
import { drawMawScene } from '../encounters/maw.draw.js';
import { layerOf } from '../world/layers.js';
import { npcs, structures, trees } from '../world/map.js';
import { drawCombat, drawCrossing, drawMember, drawParty, drawTradersAndChests, grazingAnimals } from './actors.js';
import { drawGore } from './gore.js';
import { H, W, cam, ctx, inView as visible } from './canvas.js';
import { solidSection } from '../world/shafts.js';
import { focus as scoutFocus } from '../core/scout.js';
import { underwater, gauge } from './pelagic.js';
import { westernWater, drawPassage, openPassage, compass } from './passage.js';
import { paintSection } from './shaftView.js';
import { rememberRim } from './descent.js';
import { drawDeepScene } from './caves.js';
import { drawCity } from './city.js';
import { drawHearths, hearthStandards } from './hearth.js';
import { drawFlight, drawLanterns, passingShadow } from './lark.js';
import { dawnWalls, dawnRoads } from './dawnGate.js';
import { drawEmberwatch } from './emberwatch.js';
import { openView, shake } from './effects.js';
import { encounterArt } from './encounterArt.js';
import { drawContinuousGround } from './ground.js';
import { drawVignette } from './minimap.js';
import { drawMountain } from './mountain.js';
import { drawCaveMouths, drawMouthNames, drawLifts, drawLedges } from './outlands.js';
import { drawPerson } from './people.js';
import { drawCloudVeil, drawSkyScene } from './sky.js';
import { drawFloatingMonument } from './trees.js';
import { depthSource, drawDepth, liftOf } from './depth.js';
import { drawLightning, drawWeather } from './weather.js';
import { drawAmbience } from './ambience.js';
import { worksScene } from '../encounters/works.draw.js';
import { turnPage } from './pictures.js';

// Trees never change after the map is built, so those that are drawn at all (not at sea) are sorted once into a grid of
// cells; each frame looks only at the cells in view, in the trees' original order.
let treeGrid;
function treesInView() {
  if (!treeGrid) {
    arrangeCanopies(trees);
    treeGrid = indexSites(trees.filter((t) => !atSea(t.x, t.y)));
  }
  return treeGrid(cam.x - 360, cam.y - 80, cam.x + W + 360, cam.y + H + 680).filter(
    (t) =>
      t.x + 175 * t.scale >= cam.x - 10 &&
      t.x - 175 * t.scale <= cam.x + W + 10 &&
      t.y + 30 * t.scale >= cam.y - 10 &&
      t.y - 335 * t.scale <= cam.y + H + 170,
  );
}
// Places apart from the open country and what paints each. flat: straight onto the screen, without a surface to lay on hills.
const PLACES = {
  helix: { paint: () => drawHelix(), flat: true },
  hemon: { paint: () => drawBloodCourt(), flat: true },
  archive: { paint: () => drawArchiveScene(), flat: true },
  corsair: { paint: () => drawCorsairDeck(), flat: true },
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
  finishDropFrame();
}
function drawFrame() {
  newFrame();
  turnPage();
  locatePointer();
  const v = !scoutFocus() && player.voyage;
  if (!v?.swim || v.metres < 8) surface();
  if (v?.swim && v.metres > 0) {
    underwater(drawMember, encounterArt().starless.submerged);
    if (v.metres >= 8) drawVignette();
  }
  if (v && !v.swim) encounterArt().privateers.sailing(v);
  if (v) compass();
  if (v?.swim) gauge(v);
  openView(ctx);
  drawBuilding();
  showWork();
  ctx.restore();
}
function surface() {
  const realm = pocketAt(player.x, player.y),
    place = placeOf(realm);
  if (!scoutFocus() && openPassage(player)) {
    drawPassage({ drawMember, drawParty, drawCombat, drawContinuousGround, drawRelief });
    drawVignette();
    return;
  }
  if (player.dive && solidSection(player.dive)) {
    openView(ctx);
    paintSection();
    ctx.restore();
    drawVignette();
    return;
  }
  if (!place?.flat && !inKiln(player)) beginLandscape();
  try {
    scene(realm, place);
  } finally {
    recoverLandscape();
  }
  if (import.meta.env.DEV || import.meta.env.MODE === 'skybreak') drawElevationDebug();
  drawHover(building());
}
function scene(realm, place) {
  lap('draw.prep');
  if (place) {
    if (shake > 0) {
      ctx.fillStyle = '#07111d';
      ctx.fillRect(0, 0, W, H);
    }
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
  openView(ctx);
  lightsForView();
  drawContinuousGround();
  breachedEarth();
  lap('draw.ground');
  drawRivers();
  lap('draw.rivers');
  drawRelief();
  westernWater();
  drawTidalSpans();
  lap('draw.relief');
  details();
  provinceGround();
  lap('draw.details');
  drawCity();
  drawEmberwatch();
  dawnRoads();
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
    if (b.type !== 'wall' && b.type !== 'gate') drawFloatingMonument(b);
  }
  lap('draw.abyss+structures');
  // Trees, wild decor, mountains, Emberwatch's houses: all upright scenery in one pass, ordered by where each stands.
  for (const a of art) if (!a.rigid) a.above?.();
  projectLandscape();
  // Landed drops have already been projected at impact. Keep them beneath trees, buildings and raised warnings.
  drawGore(inView, true);
  drawOutcrops(cam.x, cam.y, W, H);
  drawScarps();
  drawChasms();
  drawLifts();
  drawWardLandmarks();
  drawHarbour(false);
  drawLedges();
  // Drape only the terrain. Each rigid decal translates once to its own support.
  drawHearths();
  passingShadow();
  drawRelics();
  drawWaystones();
  for (const a of art)
    if (a.rigid) {
      a.ground?.();
      a.above?.();
    }
  drawFlourTracks();
  drawPostTrail();
  drawDepth();
  drawFlourActors();
  drawPostActors();
  drawVortex();
  outsideWayhouses();
  drawSkybreak();
  lap('draw.depth');
  drawSpans();
  drawOutposts(inView);
  lightLandscape();

  drawLanterns();
  const labels = townLabels();
  drawPeople(true, labels);
  drawWatch(inView);
  drawTradersAndChests(inView, labels);
  drawRoadStop(inView);
  // The people of the Keep and of Hearthmere
  for (const n of npcs)
    if (inView(n.x, n.y, 200)) {
      ctx.save();
      const z = terrainZ(n.x, n.y);
      ctx.translate(0, -z);
      drawPerson(n, '', labels, z);
      ctx.restore();
    }
  lap('draw.people');
  drawCrossing();
  drawCombat(inView, { stains: false, grazersDrawn: true });
  lap('draw.combat');
  rememberRim();
  drawMouthNames();
  if (player.dive) paintSection();
  else drawParty(true, labels);
  drawFlight();
  for (const a of art) a.front?.();
  lap('draw.party');
  wildlife();
  lap('draw.wildlife');
  if (!debugOn.noweather) drawAmbience();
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
  depthSource((add) => drawWorks(null, true, add));
  depthSource(grazingAnimals);
  depthSource(drawQueuedGates);
  depthSource(dawnWalls);
  depthSource((add) => {
    for (const b of structures) {
      if (b.type !== 'wall' && b.type !== 'gate') continue;
      if (visible(b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) / 2 + 240))
        add(b.y + b.h, drawKeepWall, b, liftOf(b, b.y + b.h));
    }
  });
  depthSource(hearthStandards);
  depthSource(provinceObjects);
  depthSource(swallowPosts);
  depthSource(kestrelObjects);
  depthSource(flourObjects);
  depthSource(breachScenery);
  depthSource((add) => {
    for (const t of treesInView()) {
      const site = treeSites.get(t);
      if (site?.down && worked(t.x, t.y)) continue;
      add(t.y, drawScenery, site, liftOf(site), true);
    }
  });
}
