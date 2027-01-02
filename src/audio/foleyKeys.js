// Resolve presentation cues to stable bank keys for ranged weapons, movement and encounters.
import { dispatchCues } from './dispatch.js';
import { kestrelCues } from './kestrel.js';
import { bossCues } from './encounterCues.js';
import { kilnCues } from './kiln.js';
import { stepKey } from './steps.js';
import { figCues } from './fig.js';
import { postCues } from './post.js';
export const volume = {
  spoolCast: 0.49,
  wireSnap: 0.48,
  shutterCast: 0.43,
  shutterFlash: 0.41,
  inkCast: 0.5,
  inkWash: 0.36,
  callingStep: 0.38,
  callingStar: 0.48,
  callingMiss: 0.32,
  kestrelBell: 0.59,
  chimeWindup: 0.38,
  kestrelHit: 0.26,
  bellBrace: 0.51,
  forgeLight: 0.48,
  forgeMiss: 0.38,
  forgeHigh: 0.36,
  forgeLow: 0.46,
  cableRide: 0.47,
  cableLatch: 0.42,
  postCall: 0.27,
  postFlight: 0.41,
  postMoon: 0.33,
  postSun: 0.26,
  postWing: 0.39,
  postSlip: 0.36,
  postSeal: 0.45,
  postClip: 0.39,
  postWire: 0.53,
  figTrail: 0.26,
  figSnare: 0.58,
  figBell: 0.36,
  figBray: 0.48,
  figBread: 0.45,
  figSeed: 0.33,
  starDive: 0.46,
  cursePulse: 0.56,
  stormBurst: 0.59,
  thornBurst: 0.62,
  flowerBurst: 0.63,
  draw: 0.181,
  quarry: 0.49,
  hew: 0.48,
  townBell: 0.53,
  latch: 0.52,
  shovel: 0.53,
  rivet: 0.56,
  chop: 0.64,
  shatter: 0.71,
  crackle: 0.34,
  ignite: 0.64,
  lostTrail: 0.34,
  windup: 0.59,
  enemyAttack: 0.59,
  enemyHit: 0.49,
  kill: 0.47,
  hit: 0.55,
  impact: 0.69,
  loot: 0.44,
  ultimate: 1.11,
  legendary: 1,
};
const types = ['sword', 'axe', 'bow', 'gun', 'crossbow', 'knives', 'hammer', 'staff', 'skull', 'chalice'];
export const spells = {
  warrior: ['sword', 'quake', 'banner', 'wind', 'rush', 'iron'],
  ranger: ['bow', 'rain', 'wolf', 'instinct', 'briars', 'flight'],
  shadowstalker: ['knives', 'smoke', 'fan', 'pulse', 'mark', 'midnight'],
  necromancer: ['skull', 'graves', 'raise', 'drain', 'pact', 'crypt'],
  mage: ['staff', 'frost', 'fall', 'ward', 'blink', 'stars'],
  hemomancer: ['chalice', 'stream', 'shell', 'bond', 'reservoir', 'eclipse'],
};
const aliases = {
  hit: 'hit.sword',
  iceslash: 'swing.sword',
  ember: 'swing.staff',
  frost: 'frost',
  raise: 'raise',
  wave: 'banner',
  dash: 'dash',
  ram: 'ram',
  void: 'blink',
  slam: 'quake',
  hurt: 'hurt',
  heal: 'mend',
  storm: 'storm',
  loot: 'loot',
  kill: 'kill',
  meteor: 'meteor',
  iceSpike: 'spike',
  deepFreeze: 'freeze',
  chain: 'chain',
  roar: 'roar',
  wyrmRoar: 'wyrmRoar',
  wyrmFire: 'wyrmFire',
  wyrmDeath: 'wyrmDeath',
  ...kilnCues,
  ...bossCues,
  ...figCues,
  ...postCues,
  ...kestrelCues,
  ...dispatchCues,
  bearRoar: 'bear',
  spiritRoar: 'spirit',
};
function enemy(kind = '') {
  if (/guard|knight|soldier|armor|sentinel|warden/i.test(kind)) return 'iron';
  if (/bone|undead|skeleton|lich|skull/i.test(kind)) return 'bone';
  return 'beast';
}
export function cue(name, e) {
  const kit = Object.hasOwn(spells, e.classId) ? spells[e.classId] : spells.warrior;
  const weapon = types.includes(e.weapon) ? e.weapon : kit[0];
  switch (name) {
    case 'swing':
      return (e.finisher ? 'finish.' : 'swing.') + weapon;
    case 'draw':
      return weapon === 'gun' || weapon === 'crossbow' ? 'cock' : 'draw';
    case 'release':
      return 'swing.' + weapon;
    case 'impact':
      return e.weapon || e.classId ? (e.crit ? 'crit.' : 'hit.') + weapon : 'smash';
    case 'cast':
      if (e.slot === 0) return 'swing.' + weapon;
      if (e.slot === 5) return 'art.' + weapon;
      if (e.slot === 6) return 'signature.' + kit[5];
      if (e.slot === 7) return 'ultimate.' + kit[5];
      return kit[e.slot] || 'ward';
    case 'legendary':
      return 'art.' + weapon;
    case 'ultimate':
      return 'ultimate.' + kit[5];
    case 'lostTrail':
      return ['pack', 'marksman', 'sentinel'].includes(e.kind) ? name + '.' + e.kind : null;
    case 'windup':
      return ['pounce', 'lance', 'crush', 'scythe'].includes(e.kind) ? name + '.' + e.kind : null;
    case 'enemyAttack':
    case 'enemyHit':
      return name + '.' + enemy(e.kind);
    case 'footstep':
      return stepKey(e);
    case 'chop':
    case 'shatter':
    case 'fell':
      return name + '.' + (['crate', 'cask', 'urn'].includes(e.kind) ? e.kind : 'tree');
    case 'quarry':
    case 'hew':
    case 'shovel':
    case 'rivet':
    case 'townBell':
    case 'latch':
    case 'ignite':
    case 'crackle':
      return name;
    default:
      return Object.hasOwn(aliases, name) ? aliases[name] : null;
  }
}
