// Saving, loading, export and import of a campaign.
import { worldSeed } from '../core/seed.js';
import { JOIN_ROOM, NET, NET_PARAMS, manualMode } from '../core/session.js';
import { bag, gear, localSlot, lootState, pickups, player, skills, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { voidEncounter } from '../encounters/null.js';
import { ritual } from '../encounters/ritual.js';
import { classOf, nameSkills, raceOf, refreshAppearance } from '../player/origins.js';
import { progress, xpToNext } from '../player/progress.js';
import { applyTalents } from '../player/talents.js';
import { importedCampaignPending } from '../ui/frontierPanel.js';
import { updateSkillHud } from '../ui/hud.js';
import { renderBag, renderGear } from '../ui/panels.js';
import { chestOpened, chests, markChestOpened } from '../world/chests.js';
import { arena } from '../world/map.js';

export function campaignData() {
  return {
    version: 1,
    seed: worldSeed,
    avatar: {
      level: player.level,
      xp: player.xp,
      nextXp: player.nextXp,
      max: player.max,
      shotDamage: player.shotDamage,
      bloodWeapon: player.bloodWeapon,
      classId: player.classId,
      raceId: player.raceId,
      originLocked: player.originLocked,
      talentRanks: player.talentRanks || {},
      talentHp: player.talentHp || 0,
    },
    gear,
    bag,
    skills,
    lootState,
    progress: progress(),
    chestLayout: 'covenant',
    chests: chests.filter((c) => chestOpened(c)).map((c) => c.legacyId),
    blood: blood.state === 'defeated',
    horror: ritual.state === 'defeated',
    ritualKills: ritual.kills,
    arenaBest: arena.best,
    voidWins: voidEncounter.victories,
    nextLootItemId: state.nextLootItemId,
    expansionItemId: state.expansionItemId,
  };
}
export function saveCampaign() {
  if (NET.role === 'guest' || importedCampaignPending) return false;
  try {
    localStorage.setItem('riftbound-mp-campaign-v1', JSON.stringify(campaignData()));
    return true;
  } catch (_) {
    return false;
  }
}
export function resumeSeed() {
  try {
    if (!new URLSearchParams(location.search).has('resume') || JOIN_ROOM) return null;
    const d = JSON.parse(localStorage.getItem('riftbound-mp-campaign-v1'));
    return Number.isInteger(d?.seed) ? d.seed : null;
  } catch (_) {
    return null;
  }
}
export function restoreSavedCampaign() {
  if (!NET_PARAMS.has('resume') || NET.role === 'guest') return;
  try {
    const d = JSON.parse(localStorage.getItem('riftbound-mp-campaign-v1'));
    if (
      d?.version !== 1 ||
      d.seed !== worldSeed ||
      !d.avatar ||
      !Array.isArray(d.bag) ||
      d.bag.length > 10000 ||
      !Array.isArray(d.skills) ||
      d.skills.length !== 5 ||
      !d.gear ||
      !d.progress
    )
      return;
    for (const k of [
      'level',
      'xp',
      'nextXp',
      'max',
      'shotDamage',
      'bloodWeapon',
      'classId',
      'raceId',
      'originLocked',
      'talentRanks',
      'talentHp',
    ])
      if (d.avatar[k] !== undefined) player[k] = d.avatar[k];
    // Old saves used a flatter XP curve: keep the level, measure the next one by today's curve.
    player.nextXp = xpToNext(player.level);
    player.xp = Math.min(player.xp, player.nextXp - 1);
    player.hp = player.max;
    Object.assign(gear, d.gear);
    bag.splice(0, bag.length, ...d.bag.filter((it) => it.id !== 'item_shard_001')); // Ember Shards are gone from the game
    d.skills.forEach((sk, i) => Object.assign(skills[i], sk));
    Object.assign(lootState, d.lootState);
    localSlot.progress = d.progress;
    for (const i of d.chests || []) {
      const c = chests.find((c) => c.legacyId === i);
      if (c) markChestOpened(c);
    }
    if (player.classId) {
      player.originLocked = true;
      nameSkills();
      applyTalents(); // also turns the old per-ability talents of earlier saves back into points
      refreshAppearance();
      const picker = document.getElementById('originPicker');
      if (picker)
        picker.innerHTML =
          '<div class="originHeading">RESUMING · ' +
          raceOf().name.toUpperCase() +
          ' ' +
          classOf().name.toUpperCase() +
          '</div><p class="originDetail">Your saved character retains its original class and race.</p>';
    }
    if (d.blood) {
      blood.state = 'defeated';
      if (!player.bloodWeapon && progress().bosses.includes('blood'))
        pickups.push({ pid: localSlot.id, x: player.x + 24, y: player.y, type: 'bloodChainWeapon', life: 90, bob: 0 });
    }
    if (d.horror) ritual.state = 'defeated';
    ritual.kills = d.ritualKills || 0;
    arena.best = d.arenaBest || 0;
    voidEncounter.victories = d.voidWins || 0;
    state.nextLootItemId = d.nextLootItemId || 1;
    state.expansionItemId = d.expansionItemId || 0;
    renderBag();
    renderGear();
    updateSkillHud();
  } catch (e) {
    console.warn('Campaign restore failed', e);
  }
}

// Runs once at startup, called by main.js.
export function setupCampaign() {
  addEventListener('pagehide', () => {
    if (state.started && NET.role !== 'guest' && !manualMode) saveCampaign();
  });
}
