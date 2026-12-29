// ALL shared game state: state.*, the player slots, the current player bindings and asPlayer().
import { newProgress } from './progress.js';

// Game state shared by the simulation (Phase 2). See MULTIPLAYER_PLAN.md.
export const state = {};
// Everybody who plays, see "Players" below.
export const slots = [];
// An open window stops the world only in a game for one. In co-op it goes on, and with it whatever can hit the reader.
export const worldPaused = () => slots.length === 1 && (state.talentsPaused || state.menuPaused);
export let curSlot = null,
  localSlot = null;
// Player input. The client keeps the live input; each tick the simulation works on a copy (state.input).
// One-off actions (cast, dash, interact, buy...) are queued by input handlers and applied at the start
// of the next tick, before any pause/death checks, so menus can still be closed while the game is paused.
export const input = { keys: {}, holdAttack: false, aimX: 0, aimY: 0 };
state.input = { keys: {}, holdAttack: false, aimX: 0, aimY: 0 };
export let player = {
  z: 0,
  surfaceId: '',
  x: 280,
  y: 810,
  r: 13,
  hp: 100,
  max: 100,
  energy: 100,
  face: 0,
  inv: 0,
  dash: 0,
  dashCd: 0,
  level: 1,
  xp: 0,
  nextXp: 72, // xpToNext(1) in player/progress.js
  shotDamage: 25,
  bloodWeapon: false,
  emberRegenBuff: 0,
  walkCycle: 0,
  walkBlend: 0,
  swordSwing: 0,
  swordAim: 0,
  swingSide: 1,
  bladeTick: 0,
  bladeDrill: 0,
};
export let skills = [
  { name: 'Ember', label: 'Ember Slash', talents: [0, 0, 0], cost: 0, cd: 0.84 },
  { name: 'Frost', label: 'Frost Nova', talents: [0, 0, 0], cost: 10, cd: 1.8 },
  { name: 'Storm', label: 'Storm Chain', talents: [0, 0, 0], cost: 11, cd: 6.5 },
  { name: 'Life', label: 'Verdant Mend', talents: [0, 0, 0], cost: 12.5, cd: 5.5 },
  { name: 'Void', label: 'Riftstep', talents: [0, 0, 0], cost: 9, cd: 3.0 },
];
state.selectedSkill = 0;
state.skillCooldowns = [0, 0, 0, 0, 0];
export const baseStats = { vitality: 100, attack: 10, defense: 0, haste: 0, crit: 5 };
export let gear = {
  head: null,
  hands: null,
  shoulders: null,
  cloak: {
    id: 'gear_cloak_001',
    name: 'Mended Roadcloak',
    rarity: 'Poor',
    equipSlot: 'cloak',
    type: 'Equipment',
    stats: {},
    lore: 'A borrowed cloak. The initials sewn under the collar are not yours.',
  },
  ring: null,
  trinket: null,
  neck: null,
  offhand: null,
  chest: {
    id: 'gear_tunic_001',
    name: 'Patched Linen',
    rarity: 'Poor',
    stats: { defense: 1 },
    lore: 'A crooked stitch holds one sleeve on.',
  },
  legs: { id: 'gear_boots_001', name: 'Frayed Breeches', rarity: 'Poor', stats: {}, lore: 'Barley husks in the pockets.' },
  mainhand: { id: 'gear_ice_katana_001', name: 'Work Knife', rarity: 'Poor', stats: {} },
};
export let bag = [
  {
    id: 'item_potion_001',
    name: 'Minor Healing Potion',
    type: 'Consumable',
    description: 'A small vial that restores a little vitality.',
    lore: 'Brewed by village healers from bitterroot and emberleaf.',
    stats: { vitality: 10 },
  },
];
state.started = false;
state.dead = false;
state.time = 0;
state.moveTarget = null;
state.talentsPaused = false; // the current player has a window open
state.rockHop = 0;
state.rockHopPhase = 0;
export let lootState = { coins: 0, materials: 0, counts: {} };
state.nextLootItemId = 1;
export const projectiles = [],
  enemyShots = [],
  pickups = [],
  particles = [],
  damageNumbers = [],
  frostNovaFx = [],
  stormZones = [],
  minions = [],
  bloodArcFx = [];
export let mouseWorld = { x: 0, y: 0, known: false };
state.deathAge = 0;
state.deathSequence = false;
state.ritualRetryAt = 0;
state.dogmonkeyWaveIn = 0; // until the next hounds of the violet seal
// The open shop window and whose it is, and the number of the last item made.
state.shopOpen = false;
state.shopSide = null;
state.expansionItemId = 0;
// ---- Players (Phase 3) ----------------------------------------------------------------------------------
// Every player has a slot. Game code always runs "as" one player: the bindings player / skills / gear / bag /
// lootState / mouseWorld and the per-player state fields below point at the current slot (curSlot).
// asPlayer(slot, fn) runs fn as another player and switches back afterwards. Outside of that, the
// current player is the local one (the player sitting at this screen).
state.downed = false;
state.downedAge = 0;
state.reviveProgress = 0;
const PER_PLAYER_STATE = [
  'downed',
  'downedAge',
  'reviveProgress',
  'dead',
  'deathAge',
  'deathSequence',
  'talentsPaused',
  'shopOpen',
  'shopSide',
  'selectedSkill',
  'skillCooldowns',
  'moveTarget',
  'rockHop',
  'rockHopPhase',
  'input',
];
function setContext(slot) {
  curSlot = slot;
  player = slot.avatar;
  skills = slot.skills;
  gear = slot.gear;
  bag = slot.bag;
  lootState = slot.lootState;
  mouseWorld = slot.mouseWorld;
}
let named = 0; // how deep inside asPlayer(): outside of it the current player is only the default, nobody was meant
export const inPlayer = () => named > 0;
export function asPlayer(slot, fn) {
  const prev = curSlot;
  named++;
  if (prev !== slot) setContext(slot);
  try {
    return fn();
  } finally {
    named--;
    if (prev !== slot) setContext(prev);
  }
}
export function slotById(id) {
  return slots.find((s) => s.id === id);
}
export const PLAYER_COLORS = ['#ff5a5f', '#5ab4ff', '#ffd166', '#8bffb0'];
export function makeSlot(id, name, parts) {
  const slot = {
    id,
    name,
    color: PLAYER_COLORS[(id - 1) % PLAYER_COLORS.length],
    actions: [],
    live: parts.live,
    sim: parts.sim,
    avatar: parts.avatar,
    skills: parts.skills,
    gear: parts.gear,
    bag: parts.bag,
    lootState: parts.lootState,
    mouseWorld: parts.mouseWorld,
    progress: newProgress(),
  };
  slots.push(slot);
  return slot;
}
// Player 1 adopts the objects the game was built with.
const firstSim = {};
export let newPlayerTemplate;
// Adds another player next to the spawn point (local co-op testing now, network guests in Phase 4).
let respawnPoint;
let lastId = 1; // never given twice: guests and those who lost their connection remember them
export function addPlayer(name) {
  const t = structuredClone(newPlayerTemplate),
    id = (lastId = Math.max(lastId, ...slots.map((s) => s.id)) + 1);
  t.avatar.x = respawnPoint.x + 40 * (slots.length + 1); // beside those who are here
  t.avatar.y = respawnPoint.y + 30;
  return makeSlot(id, name || 'Player ' + id, {
    ...t,
    mouseWorld: { x: 0, y: 0, known: false },
    live: { keys: {}, holdAttack: false, aimX: 0, aimY: 0 },
  });
}

// Runs once at startup, called by main.js.
export function setupState(spawn) {
  respawnPoint = spawn;
  for (const k of PER_PLAYER_STATE) {
    firstSim[k] = state[k];
    delete state[k];
  }
  for (const k of PER_PLAYER_STATE)
    Object.defineProperty(state, k, {
      get() {
        return curSlot.sim[k];
      },
      set(v) {
        curSlot.sim[k] = v;
      },
      enumerable: true,
    });
  // Fresh copies for players who join later (taken before any play happens).
  newPlayerTemplate = structuredClone({ avatar: player, skills, gear, bag, lootState, sim: firstSim });
  localSlot = makeSlot(1, 'Player 1', { avatar: player, skills, gear, bag, lootState, mouseWorld, sim: firstSim, live: input });
  setContext(localSlot);
}
