// What elite enemies leave behind (enemies/roster.js): trophies, grave dust, sometimes gear.
import { toast } from '../core/events.js';
import { simRng } from '../core/seed.js';
import { addRelic, equipmentBases } from './gear.js';
import { grantCurrency } from './loot.js';
import { pleases } from '../player/faith.js';
import { progress } from '../player/progress.js';
import { didDeed, killCounts } from '../quests/journey.js';

function dropRelic(rarity, name) {
  const it = addRelic(equipmentBases[Math.floor(simRng() * equipmentBases.length)], rarity);
  if (name) it.name = name;
  toast(`${rarity.toUpperCase()} · ${it.name.toUpperCase()}`);
}
// Runs for everybody who took part.
export function eliteDrops(e, data) {
  killCounts(e);
  pleases('elite');
  const grave = e.march;
  if (e.rare) {
    const seen = (progress().rares ??= {});
    seen[e.type] = (seen[e.type] || 0) + 1;
    didDeed('rare');
    grantCurrency('trophy', data.level >= 50 ? 3 : data.level >= 20 ? 2 : 1);
    dropRelic(data.level >= 20 && simRng() < 0.35 ? 'Legendary' : 'Epic');
  } else if (e.side) {
    grantCurrency('trophy', data.level >= 45 ? 3 : 1);
    if (simRng() < (data.level >= 45 ? 1 : 0.25)) dropRelic(data.level >= 45 ? 'Legendary' : 'Epic');
  } else if (grave) {
    grantCurrency('graveDust', data.xp >= 20 ? 2 : 1);
    if (simRng() < 0.05) dropRelic('Epic');
  }
}
