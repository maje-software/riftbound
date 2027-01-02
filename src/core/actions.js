// Everything a player can ask for (cast, dash, buy...): the queue, the table of actions and what holds each of them back.
import { useHeirloom } from '../items/heirlooms.js';
import { rejectLocked } from '../player/training.js';
import { guideAction } from '../player/firstFlight.js';
import { pay } from '../items/loot.js';
import { fitShip, price, rank, upgrades } from '../world/privateers.js';
import { helmAction } from '../world/navigation.js';
import { recallCourt } from '../encounters/hemon.js';
import { NET } from './session.js';
import { torch } from '../world/breakables.js';
import { syncSupport } from '../world/elevation.js';
import { mapJump } from '../player/mapJump.js';
import { useArt } from '../player/armory.js';
import { chooseBoon } from '../encounters/boons.js';
import { gameSfx, toast } from './events.js';
import { clearControls } from './input.js';
export { clearControls, clearInput } from './input.js';
import { mouseWorld, bag, curSlot, localSlot, player, state } from './state.js';
import { frontAction } from '../items/forge.js';
import { equipRelic, removeAccessory, removeCloak, usePotion } from '../items/gear.js';
import { buyOffer, closeShop } from '../items/shop.js';
import { interact } from '../player/interact.js';
import { chooseMount, toggleMount } from '../player/mounts.js';
import { cursorPoint, dash, strikeForward } from '../player/movement.js';
import { jump } from '../player/jump.js';
import { chooseOrigin } from '../player/origins.js';
import { closeTalents, openTalents } from '../player/progress.js';
import { learnTalent, refundTalent, resetTalents } from '../player/talents.js';
import { chooseSeal } from '../items/classSeals.js';
import { debugStrike, toggleGodMode } from '../player/cheats.js';
import { dazed } from '../player/ready.js';
import { cast, castSlot } from '../player/spells.js';
import { ultimate } from '../player/ultimates.js';
import { focusAlly } from '../player/abilities/hemomancer.js';
import { unleash } from '../player/signatures.js';
import { chooseInTalk } from '../quests/talk.js';

// The bag may have changed since the click: an item is named by its place and its id.
const inBag = (a) => (a.id === undefined || bag[a.index]?.id === a.id ? a.index : -1);
const validAim = (p) => Number.isFinite(p?.x) && Number.isFinite(p.y);
// What each action does, as the current player. Whether the hero is free to act at all is asked in the functions themselves
// (player/ready.js). Flags:
//   own      happens on the player's own machine only; a guest never sends it
//   aims     goes where the cursor points: a guest sends that place along
//   steady   impossible while stunned
//   travels  (or a function that says so) leads somewhere else: impossible while falling
//   testing  only in a room where testing is on
const ACTIONS = {
  __proto__: null, // the names come from other machines: nothing but this list
  firstFlight: { run: guideAction },
  character: { run: (a) => chooseOrigin(a.classId, a.raceId, true, a.bodyId, a.styleCode) },
  cast: { run: (a) => castSlot(a.slot, a.moved, curSlot.remote && validAim(a.aim)), aims: true, steady: true },
  attack: { run: () => cast(), aims: true, steady: true },
  signature: { run: unleash, aims: true, steady: true },
  weapon: { run: useArt, aims: true, steady: true },
  ultimate: { run: ultimate, aims: true, steady: true },
  torch: { run: torch, aims: true },
  helm: {
    run: (a) => {
      if (state.shopOpen || state.talentsPaused || state.dead || !player.voyage) return;
      const v = player.voyage;
      if (a.upgrade !== undefined) {
        const i = a.upgrade,
          p = curSlot.progress;
        if (v.swim || !Number.isInteger(i) || i < 0 || i >= upgrades.length || rank(p, i) >= 3 || a.level !== rank(p, i)) return;
        if (!pay({ coin: price(p, i) })) return toast('NOT ENOUGH GOLD');
        p.shipRanks = upgrades.map((_, j) => rank(p, j) + Number(i === j));
        fitShip(v, p);
        gameSfx('sea-rig');
        return;
      }
      if (a.style !== undefined) {
        if (!v.swim && Number.isInteger(a.style) && a.style >= 0 && a.style < 4096) {
          v.style = curSlot.progress.sunfin = a.style;
          gameSfx('sea-rig');
        }
      } else if (a.skill === 0 && v.swim) v.pulse = true;
      else if (a.skill === 1) v.launch = true;
      else if (a.fire) v.fire = true;
      else if (a.skill === undefined && !a.fire) {
        if (a.boost && v.cool <= 0) gameSfx(v.swim ? 'sea-surge' : 'sea-sail');
        // The discrete pilot toggle can arrive before the next steering sample with released keys.
        if (curSlot.remote && !a.boost) curSlot.helmKeys = 0;
        helmAction(player, !!a.boost);
      }
    },
  },
  jump: { run: jump, own: true, steady: true },
  dash: { run: (a) => dash(a.allowSkip !== false), steady: true },
  moveTo: { run: (a) => (state.moveTarget = a.x == null ? null : { x: a.x, y: a.y }), own: true },
  focus: { run: (a) => focusAlly(a.index) },
  interact: { run: (a) => interact(a.receipt), travels: true },
  recallCourt: { run: () => recallCourt(), travels: true },
  mapJump: { run: mapJump, travels: true, testing: true },
  talk: { run: chooseInTalk, travels: (a) => a.op === 'civic' && (a.id === 'ride' || a.id === 'deploy') },
  frontAction: { run: frontAction, travels: (a) => a.op === 'travel' },
  equip: { run: (a) => state.dead || equipRelic(inBag(a), !!a.other, a.slot) },
  removeCloak: { run: () => removeCloak() },
  removeAccessory: { run: (a) => removeAccessory(a.slot) },
  usePotion: { run: (a) => usePotion(inBag(a)) },
  quickHeal: {
    run: () => state.talentsPaused || state.shopOpen || usePotion(bag.findIndex((it) => it.id === 'item_potion_001')),
  },
  buy: { run: (a) => buyOffer(a.index, a.quote) },
  closeShop: { run: () => state.shopOpen && closeShop() },
  talent: { run: (a) => learnTalent(a.id) },
  refundTalent: { run: (a) => refundTalent(a.id) },
  resetTalents: { run: () => resetTalents() },
  chooseSeal: { run: (a) => chooseSeal(a.cut) },
  openTalents: { run: () => openTalents() },
  closeTalents: { run: () => closeTalents() },
  boon: { run: chooseBoon },
  mount: { run: () => toggleMount() },
  heirloom: { run: useHeirloom },
  chooseMount: { run: (a) => chooseMount(a.id) },
  menuPause: {
    run(a) {
      state.talentsPaused = !!a.open;
      if (!a.open || a.leaveTown) curSlot.boxKey = curSlot.townKey = null;
      clearControls();
    },
  },
  debugStrike: { run: (a) => debugStrike(a.x, a.y), testing: true },
  godMode: { run: () => toggleGodMode(), testing: true },
};
// The building rules consult the world and player motion. Wire them here after both have loaded.
export function setupBellAction(run) {
  ACTIONS.kestrel = { run, steady: true, travels: true };
}
export function setupBuildAction(run, town) {
  ACTIONS.build = { run, steady: true };
  ACTIONS.town = { run: town, steady: true, travels: (a) => a.op === 'ring' };
}
// Register after module loading so the action table needn't import the entire reward catalogue.
export function setupDebugGrant(run, helix) {
  ACTIONS.debugHelix = { run: helix, testing: true, travels: true };
  ACTIONS.debugGrant = { run, testing: true };
}
export const guestMay = (type) => !!ACTIONS[type] && !ACTIONS[type].own;
export const aims = (type) => !!ACTIONS[type]?.aims;
export const stopped = (type) => !!ACTIONS[type]?.steady && dazed();
const travels = (a) => {
  const t = ACTIONS[a.type]?.travels;
  return typeof t === 'function' ? t(a) : !!t;
};

// queueAction() adds to a player's own queue (default: the local player); applyActions() runs the current player's.
let interactionSerial = 0;
export function queueAction(a, slot = localSlot) {
  if (slot.avatar.voyage && (a.type === 'jump' || a.type === 'dash')) a = { type: 'helm', boost: a.type === 'dash' };
  if (slot.avatar.voyage) {
    if (a.type === 'cast' && (a.slot === 0 || a.slot === 1)) a = { type: 'helm', skill: a.slot };
    if (a.type === 'attack') a = { type: 'helm', fire: true };
  }
  // A guest can start falling between movement packets. Reject the input locally as well as at execution.
  if (NET.role === 'guest' && slot.avatar.fallT && travels(a)) return toast('CANNOT TRAVEL WHILE FALLING');
  // Host receipt order, never a client-supplied priority or timestamp.
  if (NET.role === 'host' && a.type === 'interact') a = { type: 'interact', receipt: ++interactionSerial };
  slot.actions.push(a);
}
export function applyActions() {
  for (const a of curSlot.actions.splice(0)) {
    const { x, y } = player;
    applyAction(a);
    // Taking a ferry and firing in one tick must launch from the arrival shore.
    if (x !== player.x || y !== player.y) syncSupport(player);
  }
}
function applyAction(a) {
  const action = ACTIONS[a.type];
  if (!action || stopped(a.type)) return;
  if (player.cable && a.type !== 'menuPause') return;
  if (player.voyage && (action.aims || ['jump', 'dash', 'mount', 'moveTo'].includes(a.type))) return;
  if (player.fallT && travels(a)) return toast('CANNOT TRAVEL WHILE FALLING');
  if (action.testing && NET.role !== 'solo' && !NET.testing) return toast('ROOM TESTING IS OFF');
  if (action.aims && rejectLocked(a)) return;
  if (a.type === 'attack' && Number.isFinite(a.heading)) return strikeForward(a.heading);
  // A moving rider or glider can fire back over their shoulder with the keyboard too.
  // Resolve a stationary pointer against the moving camera, just as the guest does.
  const tracking = action.aims && (player.mount || player.alt > 0) && mouseWorld.known;
  const aim = curSlot.remote || a.type === 'attack' ? a.aim : tracking ? a.aim || cursorPoint() : null;
  if (validAim(aim)) {
    Object.assign(mouseWorld, { x: aim.x, y: aim.y, known: true });
    player.face = Math.atan2(aim.y - player.y, aim.x - player.x);
  }
  action.run(a);
}
