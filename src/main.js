// Entry point: builds the world in order, then starts the loop.
import { answerBell } from './player/kestrel.js';
import { placeBell } from './world/bellSite.js';
import { clearMasonry } from './world/wallClearance.js';
import { setupBellAction, setupBuildAction, setupDebugGrant } from './core/actions.js';
import { townAction } from './player/settle.js';
import { build, fitting, fittingHint, useFitting } from './player/build.js';
import { setupFittings } from './player/interact.js';
import { lineup } from './encounters/lineup.js';
import { setupFights } from './encounters/fights.js';
import { debugHelix } from './encounters/helix.js';
import { debugGrant } from './items/debug.js';
import { saveTransfer, setupVisitors } from './save/visitors.js';
import { setupBreakables, setupWatchGrove, supplies } from './world/breakables.js';
import { setupReach, setupElites } from './enemies/rares.js';
import { clearGateways, setupPasses } from './world/passes.js';
import { setupLandscape } from './render/landscape.js';
import { setupAudio } from './audio/audio.js';
import { loop, setupLoop } from './core/loop.js';
import { askHostForSeed, setupSeed } from './core/seed.js';
import { PLAYER_COLORS, player, setupState, slots } from './core/state.js';
import { setupBots } from './debug/bots.js';
import { setupCanvasDebug } from './debug/canvas.js';
import { setupDebugConsole } from './debug/console.js';
import { setupExperiments } from './debug/experiments.js';
import { setupPositionDebug } from './debug/position.js';
import { setupWallsDebug } from './debug/walls.js';
import { setupFpsDebug } from './debug/fps.js';
import { setupPacketDebug } from './debug/packets.js';
import { setupOrisonPreview } from './debug/orisonPreview.js';
import { setupTestHook } from './debug/testHook.js';
import { setupArenaDraw } from './encounters/arena.draw.js';
import { setupDungeonDraw } from './encounters/dungeon.draw.js';
import { setupFrontierDraw } from './encounters/frontier.draw.js';
import { setupNullDraw } from './encounters/null.draw.js';
import { setupWar } from './encounters/war.js';
import { netStart } from './net/replication.js';
import { setupProgress } from './player/progress.js';
import { setupCanvas } from './render/canvas.js';
import { setupCreatures } from './render/creatures.js';
import { groundReady, setupGround, setupGroundDetails } from './render/ground.js';
import { setupMonuments } from './render/trees.js';
import { setupCampsites } from './render/campsites.js';
import { setupScene } from './render/scene.js';
import { setupWildDecor } from './render/wildDecor.js';
import { setupWilds } from './render/wilds.js';
import { setupEmberwatchLooks } from './render/emberwatch.js';
import { setupPractice } from './world/practice.js';
import { setupDawnGates } from './world/dawnGate.js';
import { setupHomelands } from './world/homelands.js';
import { prepareHeights } from './world/landforms.js';
import { setupSouthlands } from './world/southlands.js';
import { setupHomelandLooks } from './render/homelands.js';
import { resumeSeed, saveCampaign, restoreSavedCampaign, setupCampaign, beginning } from './save/campaign.js';
import { setupControls, start } from './ui/controls.js';
import { quickPlayRequested } from './ui/campaigns.js';
import { setupDialogue } from './ui/dialogue.js';
import { setupFrontierPanel } from './ui/frontierPanel.js';
import { setupHud } from './ui/hud.js';
import { applyProfile, freeColor, setupLobby, setupOrigins, setupProfile } from './ui/lobby.js';
import { setupPrologue } from './ui/prologue.js';
import { prepareSheet } from './render/minimap.js';
import { setupMapFrame } from './ui/mapFrame.js';
import { setupPanels } from './ui/panels.js';
import { setupCaves, setupUnderlands } from './world/caves.js';
import { finishChests, initCovenantWorld, setupChests } from './world/chests.js';
import { collides, setupCollision } from './world/collision.js';
import { setupDiscoveries } from './world/discoveries.js';
import { setupLedges } from './world/ledges.js';
import { setupBreach } from './world/breach.js';
import { releaseHorrors } from './enemies/horrors.js';
import { setupVortex } from './world/vortexSurvey.js';
import { setupEmberwatch, setupForestBandits, setupSignalCart } from './world/emberwatch.js';
import { respawnPoint, setupMap } from './world/map.js';
import { setupSky } from './world/sky.js';
import { installPostRoad } from './world/postRoad.js';
import { setupWaypoints } from './world/waypoints.js';

import { setupCuttings } from './world/cuttings.js';
import { setupDens } from './encounters/wyrm.js';
import { setupOutposts, outposts } from './world/outposts.js';
import { setupBurrows } from './world/burrows.js';
import { setupRefuges } from './world/refuges.js';
import { setupWayhouses } from './encounters/refuges.js';
setupFights(lineup);
// Debug channels first, so `debug.packets` also sees the first messages (joining, the seed).
setupDebugConsole();
setupFpsDebug();
setupPacketDebug();
setupCanvasDebug();
setupExperiments();
setupPositionDebug();
setupWallsDebug();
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
setupSeed(resumeSeed());
setupDungeonDraw();
setupPanels();

// World: placement, then collision (later steps ask what is blocked).
setupMap();
setupCollision();

// Input, audio and waves.
setupControls();
setupAudio();

// Baked art: terrain, trees, creatures, boss scenery.
await buildStage('Carving the valleys', 0.28);
setupGround();
await buildStage('Growing the wilds', 0.52);
setupMonuments();
setupGroundDetails();
setupCampsites();
setupScene();
setupWilds();
setupEmberwatchLooks();
setupHomelandLooks();
setupCreatures();
setupArenaDraw();
setupNullDraw();

// World content that needs collision: waypoints, quests, chests, discoveries.
setupWaypoints();
setupProgress();
setupChests();
setupDiscoveries();
await buildStage('Raising the strongholds', 0.72);
setupWildDecor();
installPostRoad();
setupFrontierDraw();
await buildStage('Lighting the waystones', 0.93);

// Interface and saving.
setupHud();
setupFrontierPanel();
setupMapFrame();
setupDialogue();

setupCampaign();

// Players: player 1 adopts everything built above.
setupState(respawnPoint);
setupDebugGrant(debugGrant, debugHelix);
setupBellAction((a) => answerBell(a, (slot) => saveTransfer(slot, saveCampaign)));
setupBuildAction(build, (order) => townAction(order, (slot) => saveTransfer(slot, saveCampaign)));
setupFittings(fitting, fittingHint, useFitting);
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
setupDens();
setupOutposts();
setupRefuges();
setupWayhouses();
setupBurrows();
setupUnderlands();
finishChests();
clearGateways();
setupForestBandits(outposts);
setupVortex();
setupDawnGates(outposts);
clearMasonry();
setupWatchGrove();
setupPractice(collides);
setupSignalCart(supplies);
setupBreach(releaseHorrors);
placeBell();
await buildStage('Painting the ground', 0.97);
await groundReady();
loading.remove();
setupLobby(start);
setupOrigins();
setupPrologue();
applyProfile();
for (const s of slots) if (s.bot) s.color = PLAYER_COLORS[freeColor(s.id - 1, s)];
setupVisitors();
netStart();

// Go.
setupLoop();
if (import.meta.env.DEV || import.meta.env.MODE === 'orison') setupOrisonPreview();
const quickPlay = quickPlayRequested();
const restored = restoreSavedCampaign();
if (beginning || (quickPlay && restored && player.originLocked)) start();
requestAnimationFrame(loop);
prepareSheet();
// While the title is up: the heights of the sky and the caves, or the first trip there would stop the game for a moment.
const whenIdle = globalThis.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500));
whenIdle(function next() {
  if (prepareHeights()) whenIdle(next);
});
