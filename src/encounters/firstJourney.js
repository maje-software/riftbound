// First discoveries along the roads out of Hearthmere. The host awards them to individual heroes.
import { addDamageNumber } from '../core/events.js';
import { player } from '../core/state.js';
import { gainXp, progress } from '../player/progress.js';

export const stoneXP = { salt: 24, fen: 33, reach: 45 };
export const passageXP = { ring: 30, free: 36, vent: 40, switch: 22 };
export const clearXP = { belfry: 80, warren: 95, mine: 115 };

// These are exploration awards. They don't change the XP of an enemy or a repeated run.
function discovery(label, amount) {
  if (!amount) return;
  gainXp(amount);
  addDamageNumber({
    x: player.x,
    y: player.y - 95,
    personal: true,
    text: label + ' · +' + amount + ' XP',
    life: 1.8,
    max: 1.8,
    vy: -29,
    flash: 0,
    color: '#ffdf98',
  });
}
export function discoverStone(w) {
  discovery(w.name, stoneXP[w.id]);
}
export function discoverPassage(key, wing) {
  if (!passageXP[wing.use]) return;
  const id = 'passage-' + key + '-' + wing.k;
  const { claimed } = progress();
  if (claimed.includes(id)) return;
  claimed.push(id);
  discovery(wing.name, passageXP[wing.use]);
}
// Use the existing boss record so a hero who cleared it in an older campaign still has that history.
export function firstClear(key) {
  discovery('First clear', clearXP[key]);
}
