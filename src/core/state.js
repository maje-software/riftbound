// ALL shared game state: state.*, the player slots, the current player bindings and asPlayer().
import { newProgress } from '../player/progress.js';
import { respawnPoint } from '../world/map.js';

// Game state shared by the simulation (Phase 2). See MULTIPLAYER_PLAN.md.
export const state = {};
// Simulation -> presentation events. Game logic never touches the DOM, audio, particles or screen shake
// directly: it emits events and the client applies them in flushEvents(). In multiplayer the host sends these to guests.
// Player slots (Phase 3), declared early because emit() and the event code use them. See "Players" below.
export const slots = [];
export let curSlot = null,
  localSlot = null;
// Player input. The client keeps the live input; each tick the simulation works on a copy (state.input).
// One-off actions (cast, dash, interact, buy...) are queued by input handlers and applied at the start
// of the next tick, before any pause/death checks, so menus can still be closed while the game is paused.
export const input = { keys: {}, holdAttack: false, aimX: 0, aimY: 0 };
state.input = { keys: {}, holdAttack: false, aimX: 0, aimY: 0 };
export let player = {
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
  attackCd: 0,
  level: 1,
  xp: 0,
  nextXp: 3,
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
  { name: 'Ember', label: 'Ember Slash', xp: 0, level: 1, next: 8, points: 0, talents: [0, 0, 0], cost: 6.5, cd: 0.34 },
  { name: 'Frost', label: 'Frost Nova', xp: 0, level: 1, next: 8, points: 0, talents: [0, 0, 0], cost: 10, cd: 1.8 },
  { name: 'Storm', label: 'Storm Chain', xp: 0, level: 1, next: 8, points: 0, talents: [0, 0, 0], cost: 11, cd: 6.5 },
  { name: 'Life', label: 'Verdant Mend', xp: 0, level: 1, next: 8, points: 0, talents: [0, 0, 0], cost: 12.5, cd: 5.5 },
  { name: 'Void', label: 'Riftstep', xp: 0, level: 1, next: 8, points: 0, talents: [0, 0, 0], cost: 9, cd: 3.0 },
];
state.selectedSkill = 0;
state.skillCooldowns = [0, 0, 0, 0, 0];
export const baseStats = { vitality: 100, attack: 10, defense: 0, haste: 0, crit: 5 };
export let gear = {
  head: {
    id: 'gear_hood_001',
    name: 'Wayfarer Hood',
    description: 'A simple cloth hood, worn soft by long journeys.',
    lore: 'A road-worn hood favoured by travellers who prefer the quiet edges of the realm.',
    stats: { defense: 2, vitality: 3 },
  },
  chest: {
    id: 'gear_tunic_001',
    name: 'Emberwoven Tunic',
    description: 'A basic shirt reinforced with ember-thread.',
    lore: 'Its faint warmth remains even after the fire has gone cold.',
    stats: { defense: 4, vitality: 8 },
  },
  hands: {
    id: 'gear_gloves_001',
    name: 'Scout Gloves',
    description: 'Simple leather gloves for grip and protection.',
    lore: 'The fingertips are stained with charcoal and old map ink.',
    stats: { attack: 1, crit: 1 },
  },
  legs: {
    id: 'gear_boots_001',
    name: 'Trail Boots',
    description: 'Basic boots made for rough ground.',
    lore: 'Their soles carry the dust of roads that no longer appear on maps.',
    stats: { defense: 2, haste: 1 },
  },
  mainhand: {
    id: 'gear_ice_katana_001',
    name: 'Azure Hellfrost',
    description:
      'A violet hellfire katana that releases crescent slashes and drills enemies touching its blade. Contact damage is shared, with +20% total damage per additional target.',
    lore: 'Forged in a flame so cold it freezes the soul.',
    stats: { attack: 5, crit: 2 },
  },
  offhand: null,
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
  {
    id: 'item_shard_001',
    name: 'Dull Ember Shard',
    type: 'Quest Item',
    description: 'A dull fragment of crystallised ember.',
    lore: 'It pulses faintly when brought near an ancient shrine.',
    stats: { attack: 1 },
  },
  {
    id: 'item_scrap_001',
    name: 'Iron Scrap',
    type: 'Material',
    description: 'A piece of ordinary iron scrap. Useful for simple crafting.',
    lore: 'No maker’s mark remains.',
    stats: { defense: 1 },
  },
];
state.started = false;
state.won = false;
state.dead = false;
state.time = 0;
state.moveTarget = null;
state.talentsPaused = false;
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
// BLACK DEATH EXPANSION — bounded waves, permanent chest rewards and a real currency sink.
state.shopOpen = false;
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
export function asPlayer(slot, fn) {
  const prev = curSlot;
  if (prev === slot) return fn();
  setContext(slot);
  try {
    return fn();
  } finally {
    setContext(prev);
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
export function addPlayer(name) {
  const t = structuredClone(newPlayerTemplate),
    id = slots.length ? Math.max(...slots.map((s) => s.id)) + 1 : 1;
  t.avatar.x = respawnPoint.x + 40 * id;
  t.avatar.y = respawnPoint.y + 30;
  return makeSlot(id, name || 'Player ' + id, {
    ...t,
    mouseWorld: { x: 0, y: 0, known: false },
    live: { keys: {}, holdAttack: false, aimX: 0, aimY: 0 },
  });
}

// Runs once at startup, called by main.js.
export function setupState() {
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
