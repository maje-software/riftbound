// Permanent borders follow the two ridgelines. Victory on the banner road never annexes a homeland.
import { HEARTHMERE, OVERWORLD_WIDTH, SOUTHLANDS } from '../core/constants.js';
import { spines } from './gloam.js';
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
for (const [x, y] of [
  [23620, 16100],
  [33150, 16760],
]) {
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
export const offices = strongholds.flatMap(({ side, at }) => {
  const sun = side === 'sun';
  const door = (kind, name, u, v, zone) => ({ id: side + '-' + kind, kind, name, side, ...at(u, v), zone });
  return [
    door('palace', courtName[side], -70, -360),
    door('temple', sun ? 'Saint Orra’s' : 'House of Rain', -560, -290),
    door('library', sun ? 'Crown Archive' : 'The Letter House', -440, -38),
    door('barracks', 'Bellwake Isle', -790, -42, 'isle'),
    door('armoury', 'The Glass Weir', -720, 600, 'weir'),
  ];
});
export const crossings = offices.filter((o) => o.zone);
export const palaceDoor = (side) => offices.find((o) => o.kind === 'palace' && o.side === side);
