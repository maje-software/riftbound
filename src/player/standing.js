// Reputation with the homeland factions (beside the war's two sides): standing ranks, earning it, the quartermasters' locks.
import { gameSfx, toast, uiChanged } from '../core/events.js';
import { progress } from './progress.js';

// home: the district (world/relief.js) where the faction lives; its quartermaster stands at that camp.
export const HOME_FACTIONS = {
  wardens: {
    name: 'Emberwatch Wardens',
    home: 'ember',
    color: '#ffc46a',
    desc: 'The people who keep the fire at Emberwatch burning for whoever wakes in the clearing.',
  },
  circle: {
    name: 'The Thornglade Circle',
    home: 'glade',
    color: '#9fe07a',
    desc: 'Sylvan keepers of the old thorn-trees, who listen to what the roots remember.',
  },
  cairn: {
    name: 'The Cairnmoor Clans',
    home: 'cairn',
    color: '#c9c3b4',
    desc: 'Stonekin families who raise a cairn for every winter they survive on the moor.',
  },
  kindred: {
    name: 'The Ashen Kindred',
    home: 'ashfall',
    color: '#ff9468',
    desc: 'Dreadborn exiles who built a home in the one valley nobody else wanted.',
  },
  tide: {
    name: 'The Tidewardens',
    home: 'isle',
    color: '#7fe6d9',
    desc: 'Tidekin ferry-folk of Gullrest Isle. They light the beacons and pull drowned sailors out of the bay.',
  },
  foxfire: {
    name: 'The Foxholt Lodge',
    home: 'claw',
    color: '#ffb35c',
    desc: 'Trappers and storytellers of the Crooked Claw. A good rumour buys as much as a winter pelt.',
  },
  hearth: {
    name: 'Free Folk of Hearthmere',
    home: null,
    color: '#e8c987',
    desc: 'The townsfolk of the one city that takes no side in the war.',
  },
};
// The ranks, from the reputation they start at.
export const RANKS = [
  { at: 0, name: 'Neutral' },
  { at: 300, name: 'Friendly' },
  { at: 1000, name: 'Honored' },
  { at: 2500, name: 'Revered' },
  { at: 5000, name: 'Exalted' },
];
// Kills alone lift a faction's opinion only so far: the rest takes deeds (quests).
const KILL_CAP = 1000;
export const reputation = () => (progress().rep ??= {});
export function standing(id) {
  const value = reputation()[id] || 0;
  let i = 0;
  while (i + 1 < RANKS.length && value >= RANKS[i + 1].at) i++;
  return { value, rank: i, name: RANKS[i].name, next: RANKS[i + 1] || null };
}
export const factionOfHome = (home) => Object.keys(HOME_FACTIONS).find((id) => HOME_FACTIONS[id].home === home);
export function addRep(id, n) {
  if (!HOME_FACTIONS[id] || !n) return;
  const before = standing(id).rank;
  reputation()[id] = (reputation()[id] || 0) + n;
  const after = standing(id);
  if (after.rank > before) {
    toast(`${HOME_FACTIONS[id].name.toUpperCase()} · YOU ARE NOW ${after.name.toUpperCase()}`);
    gameSfx('victory');
  }
  uiChanged('bag');
}
// A foe killed in a homeland: its people are glad of it (up to Honored).
export function repForKill(district) {
  const id = factionOfHome(district);
  if (id && (reputation()[id] || 0) < KILL_CAP) addRep(id, 4);
}
// A quartermaster's ware that needs a rank: why it can't be bought yet, or ''.
export const lacksStanding = (id, rank) =>
  standing(id).rank < RANKS.findIndex((r) => r.name === rank) ? `${HOME_FACTIONS[id].name}: ${rank} needed` : '';
