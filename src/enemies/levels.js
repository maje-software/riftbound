// The level a creature shows to the player who looks at it. Only a few carry one: the rest have a strength that follows their
// place, their health or whoever fights them, and this says the same as a number.
import { clamp } from '../core/math.js';
import { player } from '../core/state.js';
import { fightOf } from '../encounters/fights.js';
import { LEVEL_CAP } from './elites.js';
import { fieldStrength } from './mobs.js';
import { ROSTER } from './roster.js';

// A hero's damage grows like 28 + 4 per level (healthFor() in elites.js). `strength` times the health of a level 1 creature
// therefore lasts as long at the level that this returns.
const matching = (strength) => clamp(Math.round((32 * strength - 28) / 4), 1, LEVEL_CAP);
const HEALTH = 2.4 * 32; // that a new hero takes off in a second
// Bosses that are equally strong for every hero. Their level is where one hero needs a minute.
const FIXED = new Set(['dungeon', 'ancient', 'matriarch', 'helix']);
// Fights that follow the heroes only from or up to a level.
const LEAST = { hemon: 55, archive: 55, war: 10 },
  MOST = { war: 60, disputes: 65 };
export function levelOf(e) {
  if (e.practice) return 0;
  if (e.level > 0) return Math.round(e.level);
  if (e.kind === 'elite') return clamp(player.level, ROSTER[e.type]?.level || 1, LEVEL_CAP);
  const id = fightOf(e)?.id;
  if (!id || e.wild || e.raidPost) return matching(e.fieldLevel || fieldStrength(e));
  if (FIXED.has(id)) return matching(e.max / (HEALTH * 60));
  return clamp(player.level, LEAST[id] || 1, MOST[id] || LEVEL_CAP);
}
