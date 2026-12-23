// Builds, saves and restores the campaign record. Export and import are in ui/frontierPanel.js and ui/campaigns.js.
import { returnSpoils } from '../items/field.js';
import { restoreRoutes, saveRoutes } from '../world/prosperity.js';
import { readDay, writeDay } from '../world/day.js';
import { readSnowstorm, writeSnowstorm } from '../world/snowstorm.js';
import { sceneryData, restoreScenery } from '../world/breakables.js';
import { validStyle } from '../player/appearance.js';
import { meltOldWallet } from '../items/loot.js';
import { worldSeed } from '../core/seed.js';
import { JOIN_ROOM, NET, NET_PARAMS, manualMode } from '../core/session.js';
import { bag, gear, localSlot, lootState, player, skills, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { voidEncounter } from '../encounters/null.js';
import { ritual } from '../encounters/ritual.js';
import { nameSkills, refreshAppearance } from '../player/origins.js';
import { newProgress } from '../core/progress.js';
import { applyTalents } from '../player/talents.js';
import { observeSlot, protectSlot, readSlot, writeSlot } from './archive.js';
import { atlasData, restoreAtlas } from '../render/survey.js';
import { updateSkillHud } from '../ui/hud.js';
import { renderBag, renderGear } from '../ui/panels.js';
import { chests, markChestOpened } from '../world/chests.js';
import { arena } from '../world/map.js';

import { heroData, restoreCheckpoint, migrateHero } from './hero.js';
export let arrival = '';
export function campaignData() {
  return {
    sun: writeDay(),
    snow: writeSnowstorm(),
    supplies: saveRoutes(),
    atlas: atlasData(),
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
  } catch {
    return false;
  }
}
export function resumeSeed() {
  if (!NET_PARAMS.has('resume') || JOIN_ROOM) return null;
  return readSlot()?.seed ?? null;
}
export function restoreSavedCampaign() {
  if (!NET_PARAMS.has('resume') || NET.role === 'guest') return;
  try {
    const d = readSlot();
    if (!d || d.seed !== worldSeed) throw Error('Invalid campaign');
    migrateHero(d);
    for (const k of [
      'level',
      'xp',
      'nextXp',
      'max',
      'shotDamage',
      'bloodWeapon',
      'classId',
      'raceId',
      'bodyId',
      'originLocked',
      'talentRanks',
      'talentHp',
    ])
      if (d.avatar[k] !== undefined) player[k] = d.avatar[k];
    if (d.avatar.styleCode !== undefined) player.styleCode = validStyle(d.avatar.styleCode);
    player.hp = player.max;
    Object.assign(gear, d.gear);
    bag.splice(0, bag.length, ...d.bag);
    d.skills.forEach((sk, i) => Object.assign(skills[i], sk));
    Object.assign(lootState, d.lootState);
    localSlot.progress = { ...newProgress(), ...d.progress };
    arrival = restoreCheckpoint(d.checkpoint);
    if (d.geography === 2 && d.atlas) restoreAtlas(d.atlas);
    meltOldWallet(d.progress.war);
    for (const i of d.chests || []) {
      const c = chests.find((c) => c.legacyId === i);
      if (c) markChestOpened(c);
    }
    if (player.classId) {
      player.originLocked = true;
      nameSkills();
      applyTalents(); // also turns the old per-ability talents of earlier saves back into points
      refreshAppearance();
      // Preserve the animated preview. Existing heroes can change cosmetics without rerolling stats.
      document.getElementById('originPicker')?.dispatchEvent(new CustomEvent('campaignRestored', { detail: player }));
    }
    if (d.blood) blood.state = 'defeated';
    returnSpoils();
    if (d.horror) ritual.state = 'defeated';
    ritual.kills = d.ritualKills || 0;
    arena.best = d.arenaBest || 0;
    voidEncounter.victories = d.voidWins || 0;
    state.nextLootItemId = d.nextLootItemId || 1;
    state.expansionItemId = d.expansionItemId || 0;
    // Trees have new locations and ids. Never transfer an old fire to an unrelated grove.
    readDay(d.sun);
    readSnowstorm(d.snow);
    restoreRoutes(d.supplies);
    if (d.geography === 2) restoreScenery(d.scenery, state.time);
    renderBag();
    renderGear();
    updateSkillHud();
  } catch (e) {
    const message = 'Campaign could not load. Autosave is off to protect it. Return to the title to import or recover a save.';
    protectSlot(message);
    document.getElementById('sub').textContent = message;
    console.warn('Campaign restore failed', e);
  }
}

// Runs once at startup, called by main.js.
export function setupCampaign() {
  observeSlot();
  const flush = () => {
    if ((state.started || document.getElementById('overlay').classList.contains('paused')) && NET.role !== 'guest' && !manualMode)
      saveCampaign();
  };
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush();
  });
}
