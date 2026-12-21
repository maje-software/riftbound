// Keep live gate positions so world generation can move the entrances before discovery.
import { DUNGEON_GATE, MAW_GATE } from '../core/constants.js';
import { dens } from './aerie.js';
import { archiveDoor } from './archive.js';
import { belfryGate } from './relief.js';
import { gate } from './tide.js';
import { throne } from './umbrage.js';
import { warrenGate } from './warren.js';
import { wayhouseList } from './wayhouses.js';
import { hatch } from './works.js';

let catalogue;
export function expeditions() {
  return (catalogue ??= [
    [`green`, DUNGEON_GATE, `Verdant Covenant`],
    [`bell`, belfryGate, `Drowned Belfry`],
    [`lamp`, warrenGate, `Lantern Warren`],
    [`gear`, hatch, `Cinderclock Works`],
    [`maw`, MAW_GATE, `The Cleansing Maw`, `Raid`],
    [`crown`, throne, `The Sunken Crown`, `Raid`],
    [`pearl`, gate, `Pearl Vault`, `Vault`],
    [`archive`, archiveDoor, `The Hollow Archive`, `Mythic`],
    ...dens.map((e) => [[`glass`, `mirror`, `kiln`][e.index], e.gate, e.name, e.index === 2 ? `Mythic` : `Trial`]),
    ...wayhouseList.map((e) => [e.id, e.gate, e.name]),
  ].map(([e, t, n, r = `Dungeon`]) => ({ id: e, at: t, name: n, kind: r })));
}
export function entranceAt(x, y) {
  return expeditions().find((n) => n.at.x === x && n.at.y === y);
}
