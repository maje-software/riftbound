// The Cleansing Maw is a nave above a cloud sea. The same floor plan defines movement, both maps and the illuminated marble.
import { RAID_BOUNDS } from '../core/constants.js';

export const mawState = {};
const X = (RAID_BOUNDS.left + RAID_BOUNDS.right) / 2;
export const MAW_START = { x: X, y: RAID_BOUNDS.bottom - 340 };
export const MAW_CHOIR = { x: X, y: 9470, r: 810 };
export const MAW_ARENA = { x: X, y: 7420, r: 1090 };
export const MAW_CHAPELS = [
  { x: X - 1360, y: 10570, r: 552, name: 'The Censer Court', guard: 'Keeper of Ash', color: '#ff9763' },
  { x: X + 1360, y: 10570, r: 552, name: 'The Drowned Font', guard: 'Sister of Rain', color: '#6ce3ff' },
  { x: X - 1510, y: 8500, r: 536, name: 'Reliquary of Thorns', guard: 'Marshal of Briars', color: '#eb89da' },
  { x: X + 1510, y: 8500, r: 536, name: 'Gallery of the Sun', guard: 'The Last Witness', color: '#ffe67e' },
];
// Straight halls: [left, top, right, bottom], relative to the middle.
export const MAW_HALLS = [
  [-245, 9470, 245, RAID_BOUNDS.bottom - 60],
  [-156, 7420, 156, 9470],
  [-1360, 10439, 1360, 10701],
  [-1510, 8490, 1510, 8710],
];
// The middle lines of the two cross halls, the lower one first.
export const MAW_CROSSINGS = MAW_HALLS.slice(2).map(([, top, , bottom]) => (top + bottom) / 2);
const chambers = [MAW_CHOIR, MAW_ARENA, ...MAW_CHAPELS];
// The room that is shut while somebody fights in it, or null.
export const sealedRoom = () =>
  mawState.vigil >= 0
    ? MAW_CHAPELS[mawState.vigil]
    : mawState.mode === 'choir'
      ? MAW_CHOIR
      : ['waking', 'fight'].includes(mawState.mode)
        ? MAW_ARENA
        : null;
export function raidWall(x, y, r = 0) {
  for (const room of chambers) if ((x - room.x) ** 2 + (y - room.y) ** 2 < (room.r - r) ** 2) return false;
  for (const [x1, y1, x2, y2] of MAW_HALLS) if (x > X + x1 + r && x < X + x2 - r && y > y1 + r && y < y2 - r) return false;
  return true;
}
