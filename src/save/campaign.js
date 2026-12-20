// Saving, loading, export and import of a campaign.
import { sceneryData, restoreScenery } from '../world/breakables.js';
import { validStyle } from '../player/appearance.js';
import { meltOldWallet } from '../items/loot.js';
import { worldSeed } from '../core/seed.js';
import { JOIN_ROOM, NET, NET_PARAMS, manualMode } from '../core/session.js';
import { bag, gear, localSlot, lootState, pickups, player, skills, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { voidEncounter } from '../encounters/null.js';
import { ritual } from '../encounters/ritual.js';
import { classOf, nameSkills, refreshAppearance } from '../player/origins.js';
import { progress, xpToNext } from '../player/progress.js';
import { applyTalents } from '../player/talents.js';
import { observeSlot, protectSlot, readSlot, writeSlot } from './archive.js';
import { returnStone } from '../player/death.js';
import { newProgress } from '../player/progress.js';
import { startAtHomeland, homeCamp } from '../world/homelands.js';
import { waypoints } from '../world/waypoints.js';
import { dock } from '../world/tide.js';
import { pocketAt } from '../core/constants.js';
import { atlasData, restoreAtlas } from '../render/survey.js';
import { updateSkillHud } from '../ui/hud.js';
import { renderBag, renderGear } from '../ui/panels.js';
import { chestOpened, chests, markChestOpened } from '../world/chests.js';
import { arena } from '../world/map.js';

export let arrival = '';
function checkpoint() {
  const pocket = pocketAt(player.x, player.y);
  if (pocket === 'tide' || pocket === 'rift') return 'bellhaven-dock';
  return returnStone().id || 'home';
}
function restoreCheckpoint(key) {
  const p = progress(),
    side = p.war?.side;
  // Never accept raw coordinates from a file or resume inside a live encounter.
  const w =
    key === 'bellhaven-dock'
      ? { ...dock, name: 'Bellhaven' }
      : waypoints.find(
          (o) =>
            o.id === key &&
            (p.waypoints.includes(o.id) || o.id === 'hold-' + side) &&
            (!side || !o.id.startsWith('hold-') || o.id === 'hold-' + side) &&
            !collides(o.x, o.y, player.r),
        );
  if (w) {
    player.x = w.x;
    player.y = w.y;
    arrival = w.name;
  } else {
    startAtHomeland();
    arrival = homeCamp(player.raceId)?.name || 'Emberwatch';
  }
  clearFooting(player);
}
export function campaignData() {
  return {
    version: 1,
    seed: worldSeed,
    geography: 2,
    checkpoint: checkpoint(),
    heroName: localSlot.name?.replace(/[<>]/g, ''),
    atlas: atlasData(),
    scenery: sceneryData(state.time),
    avatar: {
      level: player.level,
      xp: player.xp,
      nextXp: player.nextXp,
      max: player.max,
      shotDamage: player.shotDamage,
      bloodWeapon: player.bloodWeapon,
      classId: player.classId,
      raceId: player.raceId,
      bodyId: player.bodyId,
      styleCode: player.styleCode,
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
import { clearFooting, collides } from '../world/collision.js';
export function restoreSavedCampaign() {
  if (!NET_PARAMS.has('resume') || NET.role === 'guest') return;
  try {
    const d = readSlot();
    if (!d || d.seed !== worldSeed) throw Error('Invalid campaign');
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
    // Old saves used a flatter XP curve: keep the level, measure the next one by today's curve.
    player.xp = Math.floor((player.xp * xpToNext(player.level)) / Math.max(1, player.nextXp));
    player.nextXp = xpToNext(player.level);
    player.xp = Math.min(player.xp, player.nextXp - 1);
    player.hp = player.max;
    Object.assign(gear, d.gear);
    if (player.classId === 'lightwarden') {
      player.classId = 'hemomancer';
      player.talentRanks = {};
      player.max = Math.max(1, player.max - 10);
      player.hp = player.max;
      player.shotDamage = Math.max(1, player.shotDamage - 2);
      for (const gearItem of [...d.bag, gear.mainhand])
        if (gearItem?.id === 'gear_origin_lightwarden')
          Object.assign(gearItem, {
            id: 'gear_origin_hemomancer',
            name: 'Ruby Vesper',
            weapon: 'chalice',
            description: classOf().desc,
            icon: '♦',
          });
    }
    const renamed = {
      'shadowstalker.subtlety.shadowstep-range': 'death-mark-range',
      'shadowstalker.subtlety.ice-trail': 'smoke-shroud',
      'shadowstalker.duelist.second-stride': 'relentless',
      'necromancer.legion.ice-trail': 'grave-knell',
      'necromancer.blood.far-walk': 'long-reach',
      'necromancer.blood.ghost-step': 'grave-chill',
      'necromancer.blood.second-stride': 'restless-spirits',
      'ranger.survival.roll-with-it': 'wider-net',
      'ranger.survival.sharp-tumble': 'sharp-barbs',
      'ranger.survival.second-stride': 'quick-draw',
    };
    for (const [old, name] of Object.entries(renamed))
      if (player.talentRanks?.[old]) {
        const id = old.slice(0, old.lastIndexOf('.') + 1) + name;
        player.talentRanks[id] ??= player.talentRanks[old];
        delete player.talentRanks[old];
      }
    bag.splice(0, bag.length, ...d.bag.filter((it) => it.id !== 'item_shard_001')); // Ember Shards are gone from the game
    d.skills.forEach((sk, i) => Object.assign(skills[i], sk));
    Object.assign(lootState, d.lootState);
    localSlot.progress = { ...newProgress(), ...d.progress };
    restoreCheckpoint(d.checkpoint);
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
    // Trees have new locations and ids. Never transfer an old fire to an unrelated grove.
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
