// Permanent borders follow the two ridgelines. Victory on the banner road never annexes a homeland.
import { HEARTHMERE, OVERWORLD_WIDTH, SOUTHLANDS } from '../core/constants.js';
import { passes, spines } from './gloam.js';
import { strongholds } from './strongholds.js';

const rows = [];
for (const line of spines.slice(0, 2))
  for (const { x, y } of line) {
    for (let i = (y - 120) >> 7; i <= (y + 120) >> 7; i++) {
      const range = (rows[i] ??= [Infinity, 0]);
      range[0] = Math.min(range[0], x);
      range[1] = Math.max(range[1], x);
    }
  }
// Continue each lip under its gate even when the crag samples leave a gap at a pass.
for (const { x, y } of passes) {
  const column = x < 28000 ? 0 : 1;
  for (let i = (y - 510) >> 7; i <= (y + 510) >> 7; i++) {
    const pair = (rows[i] ??= [Infinity, 0]);
    pair[column] = x + (i * 128 + 64 - y) * (column ? 2.15 : 0.44);
  }
}
export function stateAt(x, y) {
  const bank = SOUTHLANDS - 790 + Math.cos(x / 1910) * 438 + Math.sin(x / 726) * 227;
  if (x < 0 || x >= OVERWORLD_WIDTH || y < 0 || y >= bank) return '';
  if (Math.hypot(x - HEARTHMERE.x, y - HEARTHMERE.y) < 2420) return '';
  const ridge = rows[y >> 7];
  if (x < (ridge?.[0] ?? (y < 4000 ? 30000 : 28200)) - 140) return 'sun';
  if (x > (ridge?.[1] ?? (y < 4000 ? 32700 : 30300)) + 140) return 'moon';
  return '';
}
export const courtSide = (realm) => (realm === 'highcourt' ? 'sun' : realm === 'mooncourt' ? 'moon' : '');
export const courtName = { sun: 'Stagheart Palace', moon: 'Palace of Tides' };
// Every door stands a little in front of its building. sign: what tells two buildings of one kind apart.
export const offices = strongholds.flatMap(({ side, buildings }) => {
  const sun = side === 'sun';
  const door = (kind, name, building, sign, zone) => {
    const { x, y } = buildings.find((b) => b.kind === building && b.sign === sign);
    return { id: side + '-' + kind, kind, name, side, x, y: y + 40, zone };
  };
  return [
    door('palace', courtName[side], 'keep'),
    door('temple', sun ? 'Saint Orra’s' : 'House of Rain', 'temple'),
    door('library', sun ? 'Crown Archive' : 'The Letter House', 'library', 'LIBRARY'),
    door('barracks', 'Bellwake Isle', 'barracks', 'BARRACKS', 'isle'),
    door('armoury', 'The Glass Weir', 'barracks', 'ARMOURY', 'weir'),
  ];
});
export const crossings = offices.filter((o) => o.zone);
export const palaceDoor = (side) => offices.find((o) => o.kind === 'palace' && o.side === side);
