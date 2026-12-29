// Shared floor plan, flight windows and objective positions for the Helix Engine.
import { OVERWORLD_WIDTH, SKY, SOUTHLANDS, far, pocketAt } from '../core/constants.js';

export const uplink = { x: far(10550) + 2350, y: SKY + SOUTHLANDS / 2, r: 446, kind: 'helix', seed: 2 };
export const orbit = (c, a, d) => ({ x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d });
export const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const pylons = [0, 1, 2].map((i) => orbit(uplink, (i * Math.PI * 2) / 3 - Math.PI / 2, 309));
export const aboard = (p) => pocketAt(p.x, p.y) === 'helix';
export const towers = [
  ['Launch Control', 'Signal Chase', 'Black Box', 'Kestrel', '#58efff', 'escort', 'key'],
  ['Foundry Nine', 'Smelter', 'Pressure Locks', 'Molt', '#ff984b', 'hold', 'circuit'],
  ['Mirror Lab', 'Refraction', 'Glass Circuit', 'The Twins', '#e58aff', 'switch', 'escort'],
  ['The Choir', 'Echo Vault', 'Organ Pipes', 'Cantor', '#ffe280', 'code', 'hold'],
  ['Seed Archive', 'Gene Splice', 'Cold Storage', 'The Gardener', '#87ffaf', 'circuit', 'key'],
  ['Time Division', 'Rewind', 'Causal Loop', 'Janus', '#8db3ff', 'escort', 'code'],
  ['God Machine', 'Last Firewall', 'Root Access', 'ORISON', '#ff5578', 'switch', 'circuit'],
];
export const frames = ['ASSAULT', 'SIEGE', 'SERAPH', 'ANNIHILATION'];
export const helix = {
  mode: 'idle',
  unsealed: false,
  shields: 7,
  step: 0,
  timer: 0,
  pulse: 0,
  wave: 0,
  strength: 0,
  reserves: 0,
  remaining: 0,
  hits: 0,
  held: 0,
  scoreAt: 0,
  radio: '',
  radioAt: 0,
  knocks: 0,
  purge: 0,
  lift: 0,
  target: 0,
  next: 0,
  phase: 0,
  morph: 0,
  alert: 0,
  fallX: 0,
  fallY: 0,
  locks: 0,
  caches: 0,
  route: 0,
};
export const deckOf = (y) => Math.max(0, Math.min(6, Math.round((y - 27800) / 3000)));
export const decks = towers.map(([title, west, mid, boss, color, a, b], i) => {
  const y = 27800 + i * 3000;
  return [west, mid, boss].map((name, j) => ({
    x: OVERWORLD_WIDTH + 12200 + j * 2800,
    y: y + (j === 1 ? (i % 2 ? 365 : -365) : 0),
    r: j === 2 ? (i === 6 ? 1060 : 886) : 672,
    name,
    title,
    color,
    task: [a, b, 'boss'][j],
    deck: i,
    index: i * 3 + j,
  }));
});
export const roomAt = (step = helix.step) => decks[Math.floor(step / 3)][step % 3];
export const checkpoint = () => orbit(roomAt(), Math.PI, roomAt().r - 112);
export const elevator = () => orbit(roomAt(), 0, roomAt().r - 120);
export const gate = (c) => orbit(c, Math.atan2(roomAt(c.index + 1).y - c.y, 2800), c.r - 10);
export const flightWindow = () => helix.purge > 0 || helix.lift > 0;
export const node = (c, i) => orbit(c, (i * Math.PI) / 2 - Math.PI / 2, 368);
export function objective(c = roomAt()) {
  const h = helix;
  if (h.mode === 'district') return nextRelay();
  if (h.mode === 'cleared' || h.mode === 'lift') return elevator();
  if (h.mode === 'ready' || c.task === 'boss') return c;
  if (c.task === 'escort') {
    const turn = c.deck === 5 ? -1 : 1;
    return orbit(c, ((h.wave + h.hits * turn) * Math.PI) / 2 + 0.53, h.hits % 2 ? 433 : 260);
  }
  if (c.task === 'circuit' && h.hits % 2) return c;
  if (c.task === 'key' && h.held) return c;
  return node(c, h.target);
}
export function helixWall(x, y, r = 0) {
  if (helix.mode === 'district' && districtFloor(x, y, r)) return false;
  const rooms = decks[deckOf(y)],
    p = { x, y };
  for (const c of rooms) {
    if (c.index > helix.step) break;
    if (gap(c, p) <= c.r - r) return false;
    if (c.index === helix.step || c.task === 'boss' || x < c.x || x > c.x + 2800) continue;
    const dy = roomAt(c.index + 1).y - c.y;
    if (Math.abs(y - c.y - (dy * (x - c.x)) / 2800) < 135 - r) return false;
  }
  return true;
}
// Damage cannot skip a transformation, even when multiple heroes land hits on the same tick.
export function mechDamage(e, amount) {
  if (e.model === 3 && !e.purged) return Math.min(amount, Math.max(0, e.hp - e.max * 0.45));
  if (e.model !== 6) return amount;
  if (e.morph > 0) return 0;
  if (e.phase === 2 && !e.purged) return Math.min(amount, Math.max(0, e.hp - Math.round(e.max * 0.32)));
  if (e.phase === 3 && !e.critical) return Math.min(amount, Math.max(0, e.hp - Math.floor(e.max * 0.1)));
  return Math.min(amount, Math.max(0, e.hp - Math.round((e.max * (3 - e.phase)) / 4)));
}

// These districts share their western access road with the defeated guardian's room.
// Blocks are [left, top, width, depth] relative to the centre of the district.
export const districts = ['Freight Meridian', 'The Lattice Wilds', 'Mount Crucible'];
export const districtId = () => Math.floor(helix.step / 6);
export const districtStart = () => ({ x: roomAt().x + 1430, y: roomAt().y });
export const district = (i = districtId()) => {
  const c = decks[i * 2 + 1][2],
    x = c.x + 3650,
    y = c.y;
  const at = ([u, v]) => ({ x: x + u, y: y + v });
  const blocks = [
    [
      [-1720, -1410, 610, 1000],
      [-790, -1360, 1160, 400],
      [765, -1700, 540, 1250],
      [-1220, 380, 390, 1330],
      [-460, 780, 1100, 500],
      [1050, 280, 610, 1120],
      [-330, -310, 560, 500],
    ],
    [
      [-1560, -1670, 650, 660],
      [-520, -870, 890, 1520],
      [960, -1350, 420, 1260],
      [-1620, 360, 780, 590],
      [-570, 1310, 1150, 470],
      [1210, 600, 500, 1060],
    ],
    [
      [-2340, -1370, 3590, 330],
      [-1180, -530, 3520, 340],
      [-2340, 530, 3520, 320],
      [-1290, 1340, 3630, 310],
    ],
  ][i];
  const sites = [
    [
      [145, -1750],
      [-1520, 1310],
      [1780, 20],
      [1780, -1630],
      [400, 1660],
    ],
    [
      [-1390, 1530],
      [1630, -1560],
      [1530, 220],
      [-1860, -1820],
      [790, 1640],
    ],
    [
      [-1690, -887],
      [1770, -1630],
      [0, -1820],
      [1810, 1110],
      [-1740, 1800],
    ],
  ][i].map(at);
  return { x, y, blocks, sites, i, name: districts[i] };
};
const plans = districts.map((_, i) => district(i));
export const zone = () => plans[districtId()];
export const nextRelay = () => zone().sites[!(helix.locks & 1) ? 0 : !(helix.locks & 2) ? 1 : 2];
function districtFloor(x, y, r) {
  const d = zone(),
    u = x - d.x,
    v = y - d.y;
  if (u < -2210 && u > -3650 && Math.abs(v) < 145 - r) return true;
  if (Math.abs(u) > 2340 - r || Math.abs(v) > 2060 - r) return false;
  return !d.blocks.some(([a, b, w, h]) => u > a - r && v > b - r && u < a + w + r && v < b + h + r);
}

export const quotas = { key: 2, switch: 6, code: 4, circuit: 6, escort: 4, hold: 1 };
export function taskText() {
  const c = roomAt(),
    h = helix;
  switch (h.mode) {
    case 'ready':
      return 'Reach ' + c.name + ' · move to the centre';
    case 'fall':
      return 'The seals are failing';
    case 'throne':
      return 'Listen to ORISON';
    case 'battle':
      return h.purge > 0 ? 'Hold Space · spread your wings' : c.deck === 6 ? 'ORISON · ' + frames[h.phase] : 'Defeat ' + c.name;
    case 'lift':
      return 'Take the east lift · E';
    case 'cleared':
      return 'Engine offline · east lift to Skyreach';
    case 'district':
      return h.locks === 3 ? 'Take the district lift · E' : 'Shut down both relays · E';
    case 'trial': {
      const quota = quotas[c.task];
      if (h.hits >= quota) return 'Destroy remaining machines';
      const task = {
        hold: 'Capture the pad',
        key: h.held ? 'Deliver core to centre' : 'Collect the core',
        circuit: h.hits % 2 ? 'Ground at centre' : 'Link the lit pad',
        code: 'Transmit on lit pad · E',
        escort: 'Chase the carrier',
        switch: 'Run through lit pads',
      }[c.task];
      return task + (quota ? ' · ' + h.hits + '/' + quota : '');
    }
  }
  return '';
}

// Seconds from the moment the party takes its place below the throne.
export const address = [1.6, 5.65, 11.25, 16.7, 23, 28.8, 35.4, 42, 46.8, 52.7, 58.3];
export const knocking = [48.94, 49.92, 51.13];
export const addressEnd = 64.6;
// The downbeat follows the last word of the phase change. Used by the animation and the score.
export const annihilationLead = 4.35;
export const inAudience = (p) => (helix.mode === 'throne' || helix.mode === 'fall') && aboard(p);
export const throneHeight = (t) => 276 * (1 + Math.cos(Math.PI * Math.min(1, t / (addressEnd - 4))));
