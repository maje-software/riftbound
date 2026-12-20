// The sunken cathedral seals its transepts and central passage with the nave.
import { rooms, closed } from './annexes.js';
export const belfry = { mode: 'idle', stage: 0, run: 0, hazards: [], level: 1, scale: 1, recovered: 0 };
export const bells = rooms.belfry;
export const stairs = { x: bells[0].x - 376, y: bells[0].y };
export const bellDoor = { open: 0 };
export const belfryWall = (x, y, r) => closed('belfry', bellDoor.open, x, y, r);
