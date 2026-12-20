// Two clock faces with upper and lower dynamo floors. Live power extends the shared hot-metal gantry.
import { rooms, wings, closed } from './annexes.js';
export const hatch = { x: 13020, y: 10980 };
export const floors = rooms.mine,
  forgeY = floors[0].y;
export const lift = { x: floors[0].x - 380, y: forgeY };
export const switches = wings.mine.filter((b) => b.use === 'switch');
export const works = { mode: 'idle', power: 0, recovered: 0, hazards: [], text: '' };
export const metalWall = (x, y, r) => closed('mine', +(works.power === 3), x, y, r);
