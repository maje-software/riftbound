// Queue of player actions (cast, dash, buy...) and the switch that applies them.
import {recallCourt} from '../encounters/hemon.js';
import { NET } from './session.js';
import { torch } from '../world/breakables.js';
import { syncSupport } from '../world/elevation.js';
import { mapJump } from '../player/mapJump.js';
import { useArt } from '../player/armory.js';
import { chooseBoon } from '../encounters/boons.js';
import { emit, toast } from './events.js';
import { mouseWorld, bag, curSlot, localSlot, player, state } from './state.js';
import { frontAction } from '../items/forge.js';
import { equipRelic, removeAccessory, removeCloak, usePotion } from '../items/gear.js';
import { buyOffer, closeShop } from '../items/shop.js';
import { interact } from '../player/interact.js';
import { chooseMount, toggleMount } from '../player/mounts.js';
import { dash } from '../player/movement.js';
import { jump } from '../player/jump.js';
import { chooseOrigin } from '../player/origins.js';
import { closeTalents, openTalents } from '../player/progress.js';
import { learnTalent, refundTalent, resetTalents } from '../player/talents.js';
import { debugStrike, toggleGodMode } from '../player/cheats.js';
import { cast, castSlot } from '../player/spells.js';
import { ultimate } from '../player/ultimates.js';
import { focusAlly } from '../player/abilities/hemomancer.js';
import { unleash } from '../player/signatures.js';
import { chooseInTalk } from '../quests/talk.js';

// queueAction() adds to a player's own queue (default: the local player); applyActions() runs the current player's.
let interactionSerial = 0;
export function queueAction(a, slot = localSlot) {
  // A guest can start falling between movement packets. Reject the input locally as well as at execution.
  if (NET.role === 'guest' && slot.avatar.fallT && changesLocation(a)) return toast('CANNOT TRAVEL WHILE FALLING');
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
function changesLocation(a) {
  return a.type==='recallCourt'||a.type === 'interact' || a.type === 'mapJump' ||
    (a.type==='talk'&&a.op==='civic'&&(a.id==='ride'||a.id==='deploy')) ||
    (a.type === 'frontAction' && a.op === 'travel');
}
function applyAction(a) {
  if(player.bloodDaze>state.time && ['cast','attack','jump','dash','signature','weapon','ultimate'].includes(a.type))return;
  if (player.fallT && changesLocation(a)) return toast('CANNOT TRAVEL WHILE FALLING');
  if (NET.role !== 'solo' && !NET.testing &&
      (a.type === 'mapJump' || a.type === 'godMode' || a.type === 'debugStrike')) return toast('ROOM TESTING IS OFF');
  if (curSlot.remote && a.aim && Number.isFinite(a.aim.x) && Number.isFinite(a.aim.y)) {
    Object.assign(mouseWorld, { x: a.aim.x, y: a.aim.y, known: true });
    player.face = Math.atan2(a.aim.y - player.y, a.aim.x - player.x);
  }
  switch (a.type) {
    case 'character':
      chooseOrigin(a.classId, a.raceId, true, a.bodyId, a.styleCode);
      break;
    case 'cast':
      castSlot(a.slot);
      break;
    case 'attack':
      if (a.aim) player.face = Math.atan2(a.aim.y - player.y, a.aim.x - player.x);
      cast();
      break;
    case 'jump':
      jump();
      break;
    case 'dash':
      dash(a.allowSkip !== false);
      break;
    case 'torch':
      torch();
      break;
    case 'recallCourt': return recallCourt();
    case 'interact':
      interact(a.receipt);
      break;
    case 'moveTo':
      state.moveTarget = a.x == null ? null : { x: a.x, y: a.y };
      break;
    case 'removeCloak':
      removeCloak();
      break;
    case 'removeAccessory':
      removeAccessory(a.slot);
      break;
    case 'equip':
      if (!state.dead && !state.won) equipRelic(a.index, !!a.other);
      break;
    case 'buy':
      buyOffer(a.index, a.quote);
      break;
    case 'focus':
      focusAlly(a.index);
      break;
    case 'ultimate':
      ultimate();
      break;
    case 'signature':
      unleash();
      break;
    case 'weapon':
      useArt();
      break;
    case 'talent':
      learnTalent(a.id);
      break;
    case 'mapJump':
      mapJump(a);
      break;
    case 'debugStrike':
      debugStrike(a.x, a.y);
      break;
    case 'godMode':
      toggleGodMode();
      break;
    case 'refundTalent':
      refundTalent(a.id);
      break;
    case 'resetTalents':
      resetTalents();
      break;
    case 'openTalents':
      openTalents();
      break;
    case 'closeTalents':
      closeTalents();
      break;
    case 'closeShop':
      if (state.shopOpen) closeShop();
      break;
    case 'boon':
      chooseBoon(a);
      break;
    case 'quickHeal':
      if (!state.talentsPaused && !state.shopOpen && !state.won) usePotion(bag.findIndex((it) => it.id === 'item_potion_001'));
      break;
    case 'usePotion':
      usePotion(a.index);
      break;
    case 'talk':
      chooseInTalk(a);
      break;
    case 'mount':
      toggleMount();
      break;
    case 'chooseMount':
      chooseMount(a.id);
      break;
    case 'frontAction':
      frontAction(a);
      break;
    case 'menuPause':
      state.talentsPaused = !!a.open;
      clearControls();
      break;
  }
}
export function clearInput(slot = localSlot) {
  slot.live.keys = {};
  slot.live.holdAttack = false;
}
// Simulation-side: clears this tick's input copy and the move target, and tells the client to drop its live input.
export function clearControls() {
  state.input.keys = {};
  state.input.holdAttack = false;
  state.moveTarget = null;
  emit({ type: 'clearInput' });
}
