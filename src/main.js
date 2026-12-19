// Entry point: builds the world in order, then starts the loop.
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

// Debug channels first, so `debug.packets` also sees the first messages (joining, the seed).
setupDebugConsole();
setupFpsDebug();
setupPacketDebug();
setupCanvasDebug();
setupExperiments();
setupPositionDebug();
// The order matters: later steps read what earlier steps built (and draw from the same random streams).
setupLandscape();
await askHostForSeed();
setupCanvas();
setupSeed();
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
setupGround();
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
setupFrontierDraw();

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
setupLobby();
setupOrigins();
setupPrologue(profile);
applyProfile();
for (const s of slots) if (s.bot) s.color = PLAYER_COLORS[freeColor(s.id - 1, s)];
netStart();

// Go.
setupLoop();
restoreSavedCampaign();
requestAnimationFrame(loop);
