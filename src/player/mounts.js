// Mounts: which ones a player has, getting on (Z) and off, how fast they are. Their drawing: render/horses.js, render/riding.js.
import { pocketAt } from '../core/constants.js';
import { burst, gameSfx, toast, uiChanged } from '../core/events.js';
import { curSlot, player, state } from '../core/state.js';
import { engaged } from '../encounters/rules.js';
import { faithGives } from './faith.js';
import { airborne, canFly } from './flight.js';
import { progress } from './progress.js';
import { present } from './ready.js';
import { onGround } from '../world/layers.js';

// speed: percent faster than walking. look: render/horses.js.
export const MOUNTS = {
  glasswing: { name: 'Tavi’s Glasswing', look: 'glasswing', speed: 65, from: 'Tavi Reed in Moonglass Reach · The Second Moon' },
  boar: { name: 'Briarback Tusker', look: 'boar', speed: 56, from: 'Farrier Dunstan' },
  lynx: { name: 'Nightglass Lynx', look: 'lynx', speed: 76, from: 'Farrier Dunstan' },
  courser: { name: 'Hearthmere Courser', look: 'courser', speed: 45, from: 'Farrier Dunstan in Hearthmere' },
  ember: { name: 'Cinder, the Ember Mare', look: 'ember', speed: 65, from: 'the story of the Kingdom of Valedorn, chapter 5' },
  veil: { name: 'Left Ear, the Veil Hart', look: 'veil', speed: 65, from: 'the story of the Principality of Caelune, chapter 5' },
  bear: { name: 'The Third Cub', look: 'bear', speed: 60, from: 'somebody who counts cubs, in the snow' },
  cow: { name: 'Commander Buttercup', look: 'cow', speed: 50, from: 'nobody. There is nothing to see in the plains. Moo' },
  eclipse: { name: 'Eclipse Strider', look: 'eclipse', speed: 100, from: 'ORISON in the Helix Engine' },
  deathcharger: {
    name: 'Solis, the Divine Deathcharger',
    look: 'saint',
    speed: 100,
    from: 'Squire Anselm, in the Deathless March',
  },
};
export const CAST = 1.1; // seconds standing still to get on
const known = (id) => typeof id === 'string' && Object.hasOwn(MOUNTS, id);
const CALM = 5; // seconds without a fight
// A stable belongs to this character's progress, including when restored for a returning guest.
export function stable() {
  const p = progress();
  if (!Array.isArray(p.stable?.have)) p.stable = { have: [], use: null, shoes: 0 };
  const s = p.stable;
  if (!s.have.includes(s.use) || !known(s.use)) {
    s.use = s.have.find(known) ?? null;
  }
  return s;
}
// The host calls this inside the recipient's asPlayer. Repeat clears keep their current choice.
export function unlockEclipse() {
  if (stable().have.includes('eclipse')) return false;
  learnMount('eclipse');
  return true;
}
export function learnMount(id) {
  if (!known(id)) return;
  const s = stable();
  if (!s.have.includes(id)) s.have.push(id);
  chooseMount(id);
  toast(`NEW MOUNT · ${MOUNTS[id].name.toUpperCase()} · PRESS Z TO RIDE`);
  gameSfx('victory');
  burst(player.x, player.y, '#ffe08a', 40);
}
export const fought = () => (player.foughtAt = state.time);
const inFight = () => state.time - (player.foughtAt ?? -99) < CALM || engaged();
function cannot() {
  if (!stable().use) return 'YOU HAVE NO MOUNT YET · ASK FARRIER DUNSTAN IN HEARTHMERE';
  if (pocketAt(player.x, player.y)) return 'NO MOUNT WILL FOLLOW YOU IN HERE';
  if (!onGround(player) || airborne()) return 'MOUNTS STAY ON THE GROUND';
  if (inFight()) return 'YOU CANNOT MOUNT DURING A FIGHT';
  return '';
}
export function toggleMount() {
  if (!present()) return;
  if (player.mount || player.mounting > 0) return dismount();
  const why = cannot();
  if (why) return toast(why);
  player.mounting = CAST;
  gameSfx('wind');
}
export function dismount(thrown = false) {
  if (!player.mount && !player.mounting) return;
  if (player.mount) burst(player.x, player.y + 6, '#d8c8a8', 12);
  player.mount = null;
  player.mounting = 0;
  if (thrown) toast('THROWN OFF YOUR MOUNT');
}
// Only a successful action interrupts the whistle. A seated hero draws their weapon in place.
export function beginCast() {
  if (player.mounting > 0) dismount();
  if (player.mount || player.alt > 0) player.castAt = state.time;
}
export function chooseMount(id) {
  const s = stable();
  if (!known(id) || !s.have.includes(id)) return;
  s.use = id;
  if (player.mount) {
    if (airborne() && id !== 'eclipse') dismount();
    else player.mount = id;
  }
  curSlot.privDirty = true;
  uiChanged('frontRefresh');
}
// Host, once per tick for each living player.
export function tickMount(dt) {
  if (!player.mount && !(player.mounting > 0)) return;
  // A Strider may follow an already winged rider. All flight limits remain in player/flight.js.
  const flying = player.mount === 'eclipse' && player.alt > 0 && canFly();
  if ((!flying && (airborne() || !onGround(player))) || pocketAt(player.x, player.y) || player.dash > 0) return dismount();
  if (!(player.mounting > 0)) return;
  if (player.walkBlend > 0.35 || cannot()) return dismount();
  player.mounting -= dt;
  if (player.mounting > 0) return;
  player.mounting = 0;
  player.mount = stable().use;
  burst(player.x, player.y, '#ffe9c0', 20);
  gameSfx('dash');
}
// How much faster than on foot. A guest works it out for its own player from the same numbers.
export function rideFactor() {
  const m = MOUNTS[player.mount];
  if (!m || !curSlot) return 1;
  return 1 + (m.speed + (stable().shoes || 0) * 4 + faithGives('ride')) / 100;
}
