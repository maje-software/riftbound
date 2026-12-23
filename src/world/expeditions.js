// Keep live gate positions so world generation can move the entrances before discovery.
import { DUNGEON_GATE, MAW_GATE } from '../core/constants.js';
import { dens } from './bellCaves.js';
import { archiveDoor } from './archive.js';
import { belfryGate } from './relief.js';
import { gate } from './tide.js';
import { throne, watch } from './umbrage.js';
import { warrenGate } from './warren.js';
import { wayhouseList } from './wayhouses.js';
import { hatch } from './works.js';

// How wide the picture of each gate stands in the world (render/doorways.js).
export const GATE_WIDTH = {
  green: 444,
  bell: 385,
  lamp: 341,
  gear: 400,
  crown: 525,
  pearl: 370,
  glass: 347,
  mirror: 373,
  kiln: 634,
};
let catalogue; // { id, at: the gate, name, kind, hint(): how to get in }
export function expeditions() {
  return (catalogue ??= [
    ['green', DUNGEON_GATE, 'Verdant Covenant', 'Dungeon', 'Three wings lie beyond the arch.'],
    ['bell', belfryGate, 'Drowned Belfry', 'Dungeon', 'Walk east through the flooded halls.'],
    [
      'lamp',
      warrenGate,
      'Lantern Warren',
      'Dungeon',
      'Go east to wake the wardens. Each victory opens a bridge for the whole party.',
    ],
    ['gear', hatch, 'Cinderclock Works', 'Dungeon', 'Enter the lift and power the bridge.'],
    ['maw', MAW_GATE, 'The Cleansing Maw', 'Raid', 'Gather at the gate to begin the raid.'],
    [
      'crown',
      throne,
      'The Sunken Crown',
      'Raid',
      () => (watch.open ? 'Enter the buried throne with E.' : 'Clear the guards at Nightgate.'),
    ],
    ['pearl', gate, 'Pearl Vault', 'Vault', 'Light all three beacons to open the vault.'],
    ['archive', archiveDoor, 'The Hollow Archive', 'Mythic', 'Mythic · Enter through the hourglass seal.'],
    ...dens.map((d) =>
      d.index === 2
        ? ['kiln', d.gate, d.name, 'Mythic', 'A dragon sleeps beyond the gate. Enter with E.']
        : [['glass', 'mirror'][d.index], d.gate, d.name, 'Trial', 'Approach the cavern and enter with E.'],
    ),
    ...wayhouseList.map((w) => [w.id, w.gate, w.name, 'Dungeon', w.legend]),
  ].map(([id, at, name, kind, hint]) => ({ id, at, name, kind, hint: typeof hint === 'function' ? hint : () => hint })));
}
export function entranceAt(x, y) {
  return expeditions().find(({ at }) => at.x === x && at.y === y);
}
// Whether something at (x, y) would stand in a gate's picture or on the steps before it.
export function atGate(x, y) {
  return expeditions().some(({ id, at }) => {
    if (id === 'maw') return Math.abs(x - at.x) < 334 && Math.abs(y - at.y) < 174;
    const wide = GATE_WIDTH[id];
    return !!wide && ((x - at.x) / (0.53 * wide)) ** 2 + ((y - at.y - 42) / (0.42 * wide)) ** 2 < 1;
  });
}
