// Builds, saves and restores the campaign record. Export and import are in ui/frontierPanel.js and ui/campaigns.js.
import { placeBell } from '../world/bellSite.js';
import { saveKestrel } from '../world/kestrel.js';
import { isBreached, restoreBreach } from '../world/breach.js';
import { helix } from '../world/helix.js';
import { setupVortex } from '../world/vortexSurvey.js';
import { returnPrizes } from '../items/field.js';
import { restoreRoutes, saveRoutes } from '../world/prosperity.js';
import { savePost, restorePost } from '../world/cranePost.js';
import { flour, restoreFlour } from '../world/flour.js';
import { readDay, writeDay } from '../world/day.js';
import { readSnowstorm, writeSnowstorm } from '../world/snowstorm.js';
import { restoreWorks, saveWorks } from '../world/earthworks.js';
import { sceneryData, restoreScenery, shelterGrovePlots } from '../world/breakables.js';
import { worldSeed } from '../core/seed.js';
import { JOIN_ROOM, NET, NET_PARAMS, manualMode, terrainLab } from '../core/session.js';
import { player, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { readSeal, writeSeal } from '../encounters/breach.js';
import { voidEncounter } from '../encounters/null.js';
import { ritual } from '../encounters/ritual.js';
import { setupSlot, protectSlot, readSlot, resumeSlot, saveProblem, writeSlot } from './archive.js';
import { atlasData, restoreAtlas } from '../render/survey.js';
import { showToast, updateSkillHud } from '../ui/hud.js';
import { renderBag, renderGear } from '../ui/panels.js';
import { chests, markChestOpened } from '../world/chests.js';
import { arena } from '../world/map.js';
import { heroData, restoreCheckpoint, restoreHero, migrateHero } from './hero.js';

// A new campaign beside a saved one: the page is built once more, for a world of its own, and goes straight into the game.
// The note is good for one page only and not in the address: a reload must not begin yet another campaign, or create another hero.
const BEGIN = 'riftbound.begin';
export const beginning = (() => {
  try {
    const note = sessionStorage.getItem(BEGIN);
    sessionStorage.removeItem(BEGIN);
    return !!note;
  } catch {
    return false;
  }
})();
export function beginElsewhere() {
  try {
    sessionStorage.setItem(BEGIN, '1');
  } catch {
    return false;
  }
  location.reload();
  return true;
}
export let arrival = '';
export function campaignData() {
  return {
    savedAt: Date.now(),
    sun: writeDay(),
    unsealed: isBreached(),
    unmaking: helix.unmaking,
    snow: writeSnowstorm(),
    seal: writeSeal(),
    supplies: saveRoutes(),
    flour: flour.stage,
    cranePost: savePost(),
    kestrel: saveKestrel(),
    atlas: atlasData(),
    works: saveWorks(NET.role !== 'guest'),
    scenery: sceneryData(state.time),
    ...heroData(),
    blood: blood.state === 'defeated',
    horror: ritual.state === 'defeated',
    ritualKills: ritual.kills,
    arenaBest: arena.best,
    voidWins: voidEncounter.victories,
  };
}
export function saveCampaign() {
  if (NET.role === 'guest') return false;
  try {
    return writeSlot(JSON.stringify(campaignData()));
  } catch (e) {
    console.error('The campaign could not be saved', e);
    return false;
  }
}
// Called with every frame of the loop, also with those that draw nothing: a host whose window is hidden still runs the world.
const AUTOSAVE = 15;
let unsaved = 0,
  warned = false;
export function autosave(dt) {
  if (!state.started || NET.role === 'guest' || manualMode) return;
  unsaved += dt;
  if (unsaved < AUTOSAVE) return;
  unsaved = 0;
  if (saveCampaign()) warned = false;
  else if (!warned) {
    warned = true;
    showToast(saveProblem || 'Autosave failed. Export a copy in Options.');
  }
}
// The seed of the saved campaign, for a game that goes on with it, and for the title of one player who has a save: they can go
// on without waiting for a second world (ui/campaigns.js). A new campaign gets a world of its own.
export let titleSeed = null;
export function resumeSeed() {
  if (JOIN_ROOM) return null;
  setupSlot();
  const asked = NET_PARAMS.has('resume');
  if (!asked && (beginning || terrainLab || NET_PARAMS.has('mp') || NET_PARAMS.has('seed'))) return null;
  titleSeed = readSlot()?.seed ?? null;
  return titleSeed;
}
// now: from the title. Otherwise only when the address asks for it.
export function restoreSavedCampaign(now = false) {
  if (!(now || NET_PARAMS.has('resume')) || NET.role === 'guest') return;
  try {
    const d = resumeSlot();
    if (!d || d.seed !== worldSeed) throw Error('Invalid campaign');
    restoreWorks(d.works);
    setupVortex(d.unmaking);
    // Restore felled trees before checking whether the hero can stand at a player-built camp.
    if (d.geography === 2) restoreScenery(d.scenery, state.time);
    shelterGrovePlots();
    restoreHero(migrateHero(d));
    arrival = restoreCheckpoint(d.checkpoint);
    if (d.geography === 2 && d.atlas) restoreAtlas(d.atlas);
    for (const i of d.chests || []) {
      const c = chests.find((c) => c.legacyId === i);
      if (c) markChestOpened(c);
    }
    // Preserve the animated preview. Existing heroes can change cosmetics without rerolling stats.
    if (player.classId)
      document.getElementById('originPicker')?.dispatchEvent(new CustomEvent('campaignRestored', { detail: player }));
    if (d.blood) blood.state = 'defeated';
    returnPrizes(d.earnedDrops);
    if (d.horror) ritual.state = 'defeated';
    ritual.kills = d.ritualKills || 0;
    arena.best = d.arenaBest || 0;
    voidEncounter.victories = d.voidWins || 0;
    state.nextLootItemId = d.nextLootItemId || 1;
    state.expansionItemId = d.expansionItemId || 0;
    // Trees have new locations and ids. Never transfer an old fire to an unrelated grove.
    readDay(d.sun);
    readSnowstorm(d.snow);
    readSeal(d.seal);
    restoreBreach(d);
    restoreRoutes(d.supplies);
    restoreFlour(d.flour);
    restorePost(d.cranePost);
    placeBell(d.kestrel);
    renderBag();
    renderGear();
    updateSkillHud();
    return true;
  } catch (e) {
    const message = 'Campaign could not load. Autosave is off to protect it. Return to the title to import or recover a save.';
    protectSlot(message);
    document.getElementById('sub').textContent = message;
    console.warn('Campaign restore failed', e);
  }
}

// Runs once at startup, called by main.js.
export function setupCampaign() {
  const flush = () => {
    if ((state.started || document.getElementById('overlay').classList.contains('paused')) && NET.role !== 'guest' && !manualMode)
      saveCampaign();
  };
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush();
  });
}
