// Personal spoils from the three postal roads. The fight calls once per living participant on the host.
import { toast, uiChanged } from '../core/events.js';
import { NET } from '../core/session.js';
import { awardTreasure, bossFell } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { killXp } from './progress.js';

const purse = {
  spool: [151, 55, 30],
  shutter: [223, 78, 43],
  inkwake: [319, 116, 64],
};
export function dispatchVictory(id, enemy) {
  if (NET.role === 'guest' || !Object.hasOwn(purse, id)) return;
  const [xp, gold, repeat] = purse[id];
  const first = bossFell(id);
  killXp(enemy, first ? xp : repeat, first ? 0.45 : 0.14);
  const coins = grantCurrency('coin', first ? gold : Math.round(gold / 3));
  if (!awardTreasure(id, enemy)) toast('BOUNTY · ' + coins + ' GOLD');
  uiChanged('frontRefresh');
}
