// Shared floor plan, flight windows and objective positions for the Helix Engine.
import { floorPlan, hallFloor, onSpan, rail } from './helixPlans.js';
import { OVERWORLD_WIDTH, SKY, SOUTHLANDS, far, pocketAt } from '../core/constants.js';

export const uplink = { x: far(10550) + 2350, y: SKY + SOUTHLANDS / 2, r: 446, kind: 'helix', seed: 2 };
export const orbit = (c, a, d) => ({ x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d });
export const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const pylons = [0, 1, 2].map((i) => orbit(uplink, (i * Math.PI * 2) / 3 - Math.PI / 2, 309));
export const aboard = (p) => pocketAt(p.x, p.y) === 'helix';
export const towers = [
  ['Launch Control', 'Signal Chase', 'Black Box', 'Kestrel', '#58efff', 'escort', 'key'],
  ['Foundry Nine', 'Smelter', 'Pressure Locks', 'Molt', '#ff984b', 'vent', 'circuit'],
  ['Mirror Lab', 'Refraction', 'Glass Circuit', 'The Twins', '#e58aff', 'mirror', 'switch'],
  ['The Choir', 'Echo Vault', 'Organ Pipes', 'Cantor', '#ffe280', 'code', 'silence'],
  ['Seed Archive', 'Gene Splice', 'Cold Storage', 'The Gardener', '#87ffaf', 'plant', 'thaw'],
  ['Time Division', 'Rewind', 'Causal Loop', 'Janus', '#8db3ff', 'rewind', 'echo'],
  ['God Machine', 'Last Firewall', 'Root Access', 'ORISON', '#ff5578', 'firewall', 'root'],
];
export const frames = ['ASSAULT', 'SIEGE', 'SERAPH', 'ANNIHILATION'];
export const helix = {
  mode: 'idle',
  unsealed: false,
  voidSites: [],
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
  return [west, mid, boss].map((name, j) => ({
    ...floorPlan(i, j, j === 2 ? (i === 6 ? 1060 : 886) : 720, OVERWORLD_WIDTH),
    name,
    title,
    color,
    task: [a, b, 'boss'][j],
    deck: i,
    index: i * 3 + j,
  }));
});
export const roomAt = (step = helix.step) => decks[Math.floor(step / 3)][step % 3];
// Keep the evacuation prompt off the west terminal and the moving objective's path.
export function checkpoint() {
  const c = roomAt(),
    a = c.task === 'boss' ? Math.PI : Math.PI * 0.75;
  return orbit(c, a, rail(c, a) - (c.task === 'boss' ? 88 : 58));
}
export const elevator = () => orbit(roomAt(), 0, rail(roomAt(), 0) - 120);
export function gate(c, to = c.spans[0][1]) {
  const a = Math.atan2(to.y - c.y, to.x - c.x);
  return orbit(c, a, rail(c, a) - 10);
}
export const flightWindow = () => helix.purge > 0 || helix.lift > 0;
export const node = (c, i) => orbit(c, (i * Math.PI) / 2 - Math.PI / 2, 368);
export function objective(c = roomAt()) {
  const h = helix;
  if (h.mode === 'district') return nextRelay();
  if (h.mode === 'cleared' || h.mode === 'lift') return elevator();
  if (h.mode === 'ready' || c.task === 'boss') return c;
  if (c.task === 'escort') {
    return orbit(c, (h.hits * Math.PI) / 2 + 0.53 + Math.sin(h.timer * 0.85) * 0.5, h.hits % 2 ? 404 : 260);
  }
  if (c.task === 'rewind') return node(c, [3, 0, 1, 2, 1, 0, 3][h.hits] ?? 3);
  if (c.task === 'echo') return node(c, [2, 1, 0, 2, 1, 0][h.hits] ?? 0);
  if (c.task === 'root' && h.hits === 4) return c;
  if (c.task === 'plant' && !h.held) return c;
  if (c.task === 'mirror' || c.task === 'firewall' || c.task === 'thaw') {
    for (let i = 0; i < 4; i++) if (!(h.locks & (1 << i))) return node(c, i);
    return c;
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
    if (hallFloor(c, p, r)) return false;
    if (c.index < helix.step && onSpan(c, p, r)) return false;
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

export const quotas = {
  escort: 4,
  key: 2,
  vent: 3,
  circuit: 6,
  mirror: 4,
  switch: 6,
  code: 4,
  silence: 4,
  plant: 3,
  thaw: 4,
  rewind: 7,
  echo: 6,
  firewall: 4,
  root: 5,
};
export const priority = (task) => ['mirror', 'thaw', 'firewall'].includes(task);
export const manual = (task) => ['vent', 'code', 'silence', 'root'].includes(task);
export const needsSweep = (task) => ['escort', 'key', 'vent', 'code', 'echo', 'root'].includes(task);
export const commands = {
  vent: 'Open furnace vent',
  code: 'Transmit note',
  silence: 'Mute organ pipe',
  root: 'Override lock',
};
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
        vent: 'E · Vent heat into the pack',
        mirror: 'Break the four mirror sentries',
        silence: 'E · Silence the pipes',
        plant: h.held ? 'Deliver seed to the pod' : 'Pick up a seed at centre',
        thaw: 'Shatter four cryo cores',
        rewind: h.hits >= 4 ? 'Retrace your steps' : 'Leave a trail in time',
        echo: 'Run the three notes twice',
        firewall: 'Kill the firewall nodes',
        root: h.hits === 4 ? 'E · Take root access' : 'E · Unlock the terminals',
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
