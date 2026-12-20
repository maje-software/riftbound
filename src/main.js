// Entry point: builds the world in order, then starts the loop.
import { setupMasonry } from './render/masonry.js';
import { mountEastTravel } from './ui/eastTravel.js';
import { startEastTest } from './ui/eastStart.js';
import { prepareAtlas } from './render/minimap.js';
import { setupMarch } from './world/eastRoad.js';
import { prepareSummons } from './render/retinue.js';
import { setupCourt } from './render/easternCourt.js';
import { setupSilva } from './render/silva.js';
import { setupVisitors } from './save/visitors.js';
import { setupBreakables } from './world/breakables.js';
import { setupReach } from './enemies/rares.js';
import { setupPasses } from './world/passes.js';
import { setupLandscape } from './render/landscape.js';
import { setupAudio } from './audio/audio.js';
import { loop, setupLoop } from './core/loop.js';
import { askHostForSeed, setupSeed } from './core/seed.js';
import { PLAYER_COLORS, setupState, slots } from './core/state.js';
import { setupBots } from './debug/bots.js';
import { setupCanvasDebug } from './debug/canvas.js';
import { setupDebugConsole } from './debug/console.js';
import { setupExperiments } from './debug/experiments.js';
import { setupPositionDebug } from './debug/position.js';
import { setupFpsDebug } from './debug/fps.js';
import { setupPacketDebug } from './debug/packets.js';
import { setupTestHook } from './debug/testHook.js';
import { setupArenaDraw } from './encounters/arena.draw.js';
import { setupBloodDraw } from './encounters/blood.draw.js';
import { setupDungeonDraw } from './encounters/dungeon.draw.js';
import { setupFrontierDraw } from './encounters/frontier.draw.js';
import { setupNullDraw } from './encounters/null.draw.js';
import { setupWar } from './encounters/war.js';
import { setupDogmonkeys } from './enemies/dogmonkeys.js';
import { setupElites } from './enemies/rares.js';
import { setupShop } from './items/shop.js';
import { netStart } from './net/replication.js';
import { setupProgress } from './player/progress.js';
import { setupCanvas } from './render/canvas.js';
import { setupCreatures } from './render/creatures.js';
import { setupGround, setupGroundDetails } from './render/ground.js';
import { setupTreeCycles, setupTrees } from './render/trees.js';
import { setupScene } from './render/scene.js';
import { setupWilds } from './render/wilds.js';
import { setupEmberwatchLooks } from './render/emberwatch.js';
import { setupHomelands } from './world/homelands.js';
import { setupSouthlands } from './world/southlands.js';
import { setupHomelandLooks } from './render/homelands.js';
import { restoreSavedCampaign, setupCampaign } from './save/campaign.js';
import { setupControls } from './ui/controls.js';
import { setupDialogue } from './ui/dialogue.js';
import { setupFrontierPanel } from './ui/frontierPanel.js';
import { setupHud } from './ui/hud.js';
import { applyProfile, freeColor, profile, setupLobby, setupOrigins, setupProfile } from './ui/lobby.js';
import { setupPrologue } from './ui/prologue.js';
import { setupMapFrame } from './ui/mapFrame.js';
import { setupPanels } from './ui/panels.js';
import { setupCaves } from './world/caves.js';
import { initCovenantWorld, setupChests } from './world/chests.js';
import { setupCollision } from './world/collision.js';
import { setupDiscoveries } from './world/discoveries.js';
import { setupLedges } from './world/ledges.js';
import { setupEmberwatch } from './world/emberwatch.js';
import { setupMap } from './world/map.js';
import { setupSky } from './world/sky.js';
import { setupWaypoints } from './world/waypoints.js';

import { setupCuttings } from './world/cuttings.js';
// Debug channels first, so `debug.packets` also sees the first messages (joining, the seed).
setupDebugConsole();
setupFpsDebug();
setupPacketDebug();
setupCanvasDebug();
setupExperiments();
setupPositionDebug();
// The order matters: later steps read what earlier steps built (and draw from the same random streams).
setupLandscape();
// Let the browser paint the title before the next batch of synchronous world building.
// A hidden host must not depend on animation frames to finish joining.
const loading = document.getElementById('realmLoad');
async function buildStage(text, fraction) {
  loading.querySelector('strong').textContent = text;
  loading.querySelector('.realmBar div').style.transform = 'scaleX(' + fraction + ')';
  if (!globalThis.__fastGround) await new Promise((resolve) => setTimeout(resolve, 20));
}
if (new URLSearchParams(location.search).has('mp')) loading.querySelector('strong').textContent = 'Connecting to the party';
await askHostForSeed();
await buildStage('Charting the coast', 0.12);
setupCanvas();
setupSeed();
// Decode the shared scenery and summon sheets while building the world.
if (globalThis.__eastTest) prepareSummons();
const courtReady = Promise.all([setupMasonry(), setupSilva(), setupCourt(), prepareAtlas()]);
setupDungeonDraw();
setupPanels();

// World: placement, then collision (later steps ask what is blocked).
setupMap();
setupCollision();

// Input, audio and waves.
setupControls();
setupBloodDraw();
setupAudio();
setupDogmonkeys();

// Baked art: terrain, trees, creatures, boss scenery.
await buildStage('Carving the valleys', 0.28);
await setupGround();
await courtReady;
await buildStage('Growing the wilds', 0.52);
setupTrees();
setupGroundDetails();
setupTreeCycles();
setupScene();
setupWilds();
setupEmberwatchLooks();
setupHomelandLooks();
setupCreatures();
setupShop();
setupArenaDraw();
setupNullDraw();

// World content that needs collision: waypoints, quests, chests, discoveries.
setupWaypoints();
setupProgress();
setupChests();
setupDiscoveries();
await buildStage('Raising the strongholds', 0.72);
setupFrontierDraw();
await buildStage('Lighting the waystones', 0.93);

// Interface and saving.
setupHud();
setupFrontierPanel();
setupMapFrame();
setupDialogue();

setupCampaign();

// Players: player 1 adopts everything built above.
setupState();
setupProfile();
setupBots();
setupTestHook();

// Final world pass, title screen, network.
initCovenantWorld();
setupLedges();
setupCaves();
setupSky();
setupWar();
setupElites();
setupPasses();
setupEmberwatch();
setupHomelands();
setupSouthlands();
setupReach();
setupBreakables();
setupCuttings();
setupMarch();
loading.remove();
setupLobby();
setupOrigins();
setupPrologue(profile);
applyProfile();
for (const s of slots) if (s.bot) s.color = PLAYER_COLORS[freeColor(s.id - 1, s)];
setupVisitors();
netStart();

// Go.
setupLoop();
if (globalThis.__eastTest) {
  startEastTest();
  mountEastTravel();
} else restoreSavedCampaign();
requestAnimationFrame(loop);
