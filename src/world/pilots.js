// Fixed landmarks on the cable road. The same coordinates drive scenery (render/pilots.js), E prompts, the atlas and quests.
import { west, dock } from './tide.js';
const point = (x, y, name) => ({ x: west + 2 * x, y: 2 * y, name });
export const lineHouse = { x: dock.x + 255, y: dock.y + 85, name: 'Bellhaven winch' };
export const stations = [
  point(2570, 5030, 'The Honey Exchange'),
  point(4470, 4050, 'Kite Hill'),
  point(3740, 7130, 'The Old Ropewalk'),
  point(6210, 5430, 'Glassworks No. 4'),
  point(8450, 5670, 'Greyhook Point'),
];
export const station = (i, dx, dy, name) => ({ x: stations[i].x + dx, y: stations[i].y + dy, name });
export const lifts = stations.map((s, i) => station(i, -152, 141, s.name));

const lines = [
  [station(0, 0, 0, 'Lower the flour sacks')],
  [station(1, -160, -43, 'West kite'), station(1, 163, -47, 'East kite'), station(1, 5, -125, 'North kite')],
  [station(2, -128, -32, 'Loosen the brake'), station(2, 118, 25, 'Raise the diving bell')],
  [station(3, -171, 0, 'Blue shutter'), station(3, 0, -102, 'Gold shutter'), station(3, 171, 0, 'Red shutter')],
  [station(4, 0, 0, 'Launch the lifeboat')],
];
export const actions = [
  ['flour', 'pilottoll', 'YARA', [0], 'SACKS DELIVERED'],
  ['wind', 'pilotkite', 'NIX', [0, 1, 2], 'THE KITES ARE FLYING', 'LINES TANGLED · WEST, EAST, NORTH'],
  ['dive', 'pilotdiver', 'MARN', [0, 1], 'DIVER RESCUED', 'CHAIN JAMMED · RELEASE THE BRAKE FIRST'],
  ['lens', 'pilotshutters', 'LUA', [1, 2, 0], 'LENS ANNEALED', 'TOO COLD · GOLD, RED, BLUE'],
  ['releaseBoat', 'pilotgreyhook', 'DAL', [0], 'CREW ABOARD'],
].map(([id, quest, giver, order, success, retry], i) => ({ id, quest, i, points: lines[i], giver, order, retry, success }));
export const pilotMark = (id) => actions.find((a) => a.id === id);
export const patrols = [
  ['swarm', 3410, 6490, 126, 20],
  ['swarm', 3450, 5200, 128, -55],
  ['skate', 4110, 6210, 140, -36],
  ['skate', 5120, 7680, -125, 48],
  ['urchin', 5750, 5710, 102, -60],
  ['urchin', 7140, 6200, -116, -8],
  ['squall', 6570, 6870, -104, -64],
  ['squall', 8040, 4510, 145, 30],
].map(([type, x, y, dx, dy], id) => ({
  ...point(
    x,
    y,
    ['Harvest Cart', 'The Long Bell', 'Fish Dryers', 'The Raft', 'Spilled Ore', 'Salt Pump', 'Broken Arch', 'Star Well'][id],
  ),
  type,
  dx,
  dy,
  id,
}));
// The paths to the stations: [station, the village it starts in, whether the road lies between the two]. Across the road the path
// goes on from where the village's own comes out (world/coast.js).
export const townPaths = [
  [0, 1],
  [1, 3],
  [2, 2],
  [3, 4, true],
  [4, 5, true],
];
