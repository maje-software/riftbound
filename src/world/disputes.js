// World-space shores, ferry berths and floodgates shared by movement, combat, scenery and the atlas.
import { OVERWORLD_WIDTH } from '../core/constants.js';
import { insideOutline } from '../core/math.js';

const center = OVERWORLD_WIDTH + 2400;
const island = [
  [-1540, -175],
  [-1410, -292],
  [-1370, -435],
  [-1525, -570],
  [-1590, -784],
  [-1480, -885],
  [-1290, -902],
  [-1120, -742],
  [-904, -690],
  [-799, -817],
  [-847, -1005],
  [-1004, -1089],
  [-1100, -1301],
  [-949, -1426],
  [-733, -1402],
  [-617, -1180],
  [-439, -1234],
  [-287, -1330],
  [-264, -1544],
  [-126, -1659],
  [58, -1532],
  [147, -1248],
  [281, -1147],
  [447, -1178],
  [474, -1310],
  [682, -1396],
  [737, -1295],
  [697, -1093],
  [758, -945],
  [867, -935],
  [944, -1045],
  [1060, -1110],
  [1246, -1072],
  [1383, -980],
  [1349, -804],
  [1198, -750],
  [1181, -566],
  [1346, -475],
  [1467, -521],
  [1606, -433],
  [1712, -213],
  [1635, 56],
  [1496, 215],
  [1331, 244],
  [1232, 389],
  [1246, 534],
  [1360, 544],
  [1518, 459],
  [1698, 528],
  [1665, 774],
  [1501, 862],
  [1371, 788],
  [1202, 811],
  [1095, 932],
  [1020, 1236],
  [861, 1293],
  [700, 1138],
  [559, 1130],
  [484, 1320],
  [548, 1490],
  [459, 1571],
  [226, 1524],
  [97, 1359],
  [16, 1119],
  [-217, 1081],
  [-406, 1277],
  [-493, 1553],
  [-672, 1596],
  [-825, 1486],
  [-851, 1240],
  [-1006, 1121],
  [-1256, 1076],
  [-1354, 925],
  [-1281, 802],
  [-1081, 777],
  [-1036, 604],
  [-1211, 502],
  [-1354, 525],
  [-1558, 720],
  [-1690, 617],
  [-1641, 375],
  [-1515, 278],
  [-1638, 141],
  [-1644, 2],
];
// The western bank has a low overflow basin. The east bank is cut by the old mill races.
// The three stone spans overlap both banks, so no seam can catch a foot or a charge.
const west = [
  [-1738, -520],
  [-1573, -780],
  [-1648, -1150],
  [-1498, -1395],
  [-1180, -1380],
  [-1020, -1620],
  [-750, -1740],
  [-570, -1650],
  [-372, -1720],
  [-293, -1550],
  [-387, -1330],
  [-280, -1100],
  [-292, -822],
  [-321, -615],
  [-407, -487],
  [-389, -267],
  [-284, -178],
  [-284, 152],
  [-371, 264],
  [-394, 498],
  [-311, 605],
  [-286, 1052],
  [-416, 1235],
  [-254, 1446],
  [-428, 1646],
  [-698, 1484],
  [-857, 1726],
  [-1286, 1628],
  [-1314, 1426],
  [-1526, 1322],
  [-1698, 1100],
  [-1675, 701],
  [-1536, 552],
  [-1725, 349],
  [-1777, -48],
];
const east = [
  [258, -1420],
  [389, -1693],
  [750, -1620],
  [982, -1465],
  [1191, -1490],
  [1306, -1710],
  [1516, -1553],
  [1697, -1347],
  [1548, -1108],
  [1580, -790],
  [1761, -566],
  [1658, -334],
  [1727, 77],
  [1640, 302],
  [1493, 445],
  [1506, 731],
  [1698, 964],
  [1740, 1346],
  [1500, 1412],
  [1328, 1322],
  [1145, 1570],
  [862, 1600],
  [676, 1740],
  [434, 1666],
  [352, 1413],
  [422, 1227],
  [279, 1112],
  [317, 648],
  [393, 525],
  [345, 297],
  [287, 213],
  [290, -198],
  [416, -401],
  [309, -581],
  [297, -1034],
  [366, -1184],
];
function field(id, y, shape) {
  const isle = id === 'isle',
    x = center;
  const at = (u, v) => ({ x: x + u, y: y + v });
  const sites = [
    { name: isle ? 'The Storm Bell' : 'The Regulator', ...at(0, 0) },
    { name: isle ? 'Crown Battery' : 'West Sluice', ...at(-980, -280) },
    { name: isle ? 'Moth Battery' : 'East Sluice', ...at(980, -280) },
    { name: 'Crown Infirmary', ...at(-710, 840) },
    { name: 'Moth Infirmary', ...at(710, 840) },
  ];
  const obstacles = sites.slice(1).map((s, i) => ({ x: s.x, y: s.y - (i < 2 ? 75 : 80), r: i < 2 ? 59 : 64 }));
  if (!isle) sites.push({ name: 'North Escort Seal', ...at(0, -820) }, { name: 'South Escort Seal', ...at(0, 820) });
  for (const s of [-1, 1]) {
    if (isle) obstacles.push({ ...at(s * 280, -254), r: 66 }, { ...at(s * 286, 258), r: 58, low: true });
    else obstacles.push({ ...at(s * 595, -284), r: 55 }, { ...at(s * 595, 284), r: 55 });
  }
  return {
    id,
    name: isle ? 'Bellwake Isle' : 'The Glass Weir',
    x,
    y,
    bounds: { left: x - 2020, right: x + 2020, top: y - 2430, bottom: y + 2430 },
    landings: { sun: at(-1292, 0), moon: at(1292, 0) },
    exits: { sun: at(-1410, 0), moon: at(1410, 0) },
    sites,
    obstacles,
    banks: shape.map((bank) => bank.map(([u, v]) => [x + u, y + v])),
    bridges: isle ? [] : [-820, 0, 820].map((v, index) => ({ ...at(0, v), w: 920, h: 250, index })),
  };
}
export const disputes = { isle: field('isle', 37200, [island]), weir: field('weir', 43600, [west, east]) };
const fields = [disputes.isle, disputes.weir];
export function disputeAt(x, y) {
  for (const { id, bounds: b } of fields) if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) return id;
  return '';
}
const initial = () => ({
  supplies: { sun: 0, moon: 0 },
  escortUntil: 0,
  convoy: null,
  meter: 0,
  owner: null,
  guns: [0, 0],
  rounds: [],
  seals: [0, 0],
  flow: 0,
  flowUntil: 0,
  planted: null,
  plantUntil: 0,
});
export const disputeState = { isle: initial(), weir: initial() };
export const bridgeOpen = (index) => index === 1 || index === disputeState.weir.flow;
// Only the two broken southern drums have an intact walkable floor.
// Use their projected masonry footprint, not the full radius of the painted shadow.
export const DRUM_HEIGHT = 45;
const DRUM_X = 66,
  DRUM_Y = 31;
const drums = disputes.isle.obstacles.filter((o) => o.low);
export function drumAt(x, y, pad = 0) {
  if (Math.abs(y - drums[0].y) > DRUM_Y + pad) return; // both stand on one line: this runs for every step taken anywhere
  return drums.find((o) => ((x - o.x) / (DRUM_X + pad)) ** 2 + ((y - o.y) / (DRUM_Y + pad)) ** 2 <= 1);
}
export function disputeSolid(id, x, y, r = 0, vaulted = false) {
  const field = disputes[id];
  if (!field || disputeAt(x, y) !== id) return true;
  for (const o of field.obstacles)
    if (o.low ? !vaulted && drumAt(x, y, r) : (x - o.x) ** 2 + (y - o.y) ** 2 < (r + o.r) ** 2) return true;
  if (id === 'isle') return !insideOutline(field.banks[0], x, y, r);
  for (const b of field.bridges)
    if (bridgeOpen(b.index) && Math.abs(x - b.x) <= b.w / 2 - r && Math.abs(y - b.y) <= b.h / 2 - r) return false;
  return !insideOutline(field.banks[Number(x > field.x)], x, y, r);
}

export const highTide = (time) => time % 96 < 48;
// Numbers of the fight (encounters/disputes.js) that its pictures and the orders on screen show as well.
export const captureRadius = 175; // whoever stands so close to the middle holds it
export const FLIGHT = 1.9, // seconds that a shell is on its way
  BURST = 0.65; // and that its impact stays
export const ESCORT = 10, // seconds that somebody has to guard a convoy before it leaves
  RALLY = ESCORT + 2, // the standard stays up a little longer than that
  DEPARTS = ESCORT + 1; // the carts are gone so long after they left
