// What elite enemies leave behind (enemies/roster.js): trophies, grave dust, sometimes gear.
import { findEvidence } from './field.js';
import { player } from '../core/state.js';
import { moonPool } from './reach.js';
import { toast } from '../core/events.js';
import { simRng } from '../core/seed.js';
import { addRelic, awardTreasure, equipmentBases } from './gear.js';
import { eliteSource } from './eliteTreasures.js';
import { grantCurrency } from './loot.js';
import { pleases } from '../player/faith.js';
import { progress } from '../player/progress.js';
import { activeQuests, didDeed, killCounts, stepOf } from '../quests/journey.js';

function randomRelic(e, rarity) {
  const it = addRelic(equipmentBases[Math.floor(simRng() * equipmentBases.length)], rarity, e);
  toast(`${rarity.toUpperCase()} · ${it.name.toUpperCase()}`);
}
// Runs for everybody who took part.
export function eliteDrops(e, data) {
  // Check the active step before killCounts advances it. Two factions can be hunting the same Cantor.
  const id = eliteSource(e);
  const eligible =
    id &&
    (!e.quest ||
      activeQuests().some((q) => {
        const step = stepOf(q);
        return step?.type === 'slay' && step.foe === e.type;
      }));
  killCounts(e);
  findEvidence(e);
  pleases('elite');
  standardDrops(e, data);
  if (eligible) awardTreasure(id, e);
}
function standardDrops(e, data) {
  if (['lenskeeper', 'shardling', 'glassmoth'].includes(e.type)) {
    const boss = e.type === 'lenskeeper';
    if (boss || simRng() < 0.32) {
      const rarity = boss ? (simRng() < 0.09 ? 'Epic' : 'Rare') : simRng() < 0.22 ? 'Rare' : 'Common';
      const pool = moonPool(player.classId);
      const it = addRelic(pool[Math.floor(simRng() * pool.length)], rarity, e);
      toast(it.name.toUpperCase());
    }
    if (boss) grantCurrency('trophy', 2);
    return;
  }
  const grave = e.march;
  if (e.horror) {
    grantCurrency('graveDust', 2);
    if (simRng() < 0.22) randomRelic(e, 'Epic');
  } else if (e.rare) {
    const seen = (progress().rares ??= {});
    seen[e.type] = (seen[e.type] || 0) + 1;
    didDeed('rare');
    pleases('rare');
    grantCurrency('trophy', data.level >= 50 ? 3 : data.level >= 20 ? 2 : 1);
    randomRelic(e, simRng() < 0.06 ? 'Epic' : 'Rare');
  } else if (e.side) {
    grantCurrency('trophy', data.level >= 45 ? 3 : 1);
    if (simRng() < (data.level >= 45 ? 0.15 : 0.04)) randomRelic(e, 'Rare');
  } else if (grave) {
    grantCurrency('graveDust', data.xp >= 20 ? 2 : 1);
    if (simRng() < 0.006) randomRelic(e, 'Epic');
  }
}
