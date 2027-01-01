// Host authority for a visitor at a dwelling, bell or shared chest. The client submits a choice, never an item or a price.
import { bag, curSlot, player, state } from '../core/state.js';
import { NET } from '../core/session.js';
import { burst, emit, gameSfx, toast, uiChanged } from '../core/events.js';
import { pocketAt } from '../core/constants.js';
import { BAG_LIMIT } from '../core/validation.js';
import { inFight, sceneRunning } from '../encounters/rules.js';
import { pay } from '../items/loot.js';
import { giveTonic } from '../items/tonics.js';
import { tile, deposit, TILE } from '../world/earthworks.js';
import { chestAt, chestChanged, ensureChest, CAPACITY, sameStack, storable } from '../world/coffers.js';
import { houseAt, priceAt, residentPose, residents, townAt } from '../world/towns.js';
import { safeTravel } from '../world/waypoints.js';
import { collides } from '../world/collision.js';
import { teleportTo } from './teleport.js';

const within = (c, r) => Math.hypot(c.x - player.x, c.y - player.y) <= r;
export function nearbyResident(range = 80) {
  let closest;
  for (const h of residents()) {
    if (h.problem || !within(h.bed, h.route.length * TILE + range)) continue;
    const pose = residentPose(h, state.time, collides);
    const d = Math.hypot(player.x - pose.x, player.y - pose.y);
    if (d < range) {
      range = d;
      closest = h.bed;
    }
  }
  return closest;
}
function reachable(c) {
  if (
    !c ||
    !state.started ||
    !player.originLocked ||
    state.dead ||
    state.downed ||
    state.shopOpen ||
    player.fallT ||
    player.voyage ||
    player.dive ||
    player.rising ||
    player.shaftUntil ||
    player.alt ||
    player.jumpT ||
    pocketAt(c.x, c.y) !== pocketAt(player.x, player.y) ||
    inFight() ||
    sceneRunning()
  )
    return false;
  if (within(c, 90)) return true;
  if (c.prop !== 'bed') return false;
  const h = houseAt(c.k);
  return !h.problem && (within(h.route[0], 96) || within(residentPose(h, state.time, collides), 96));
}
export function openStation(c) {
  if (!reachable(c)) return toast('Stand close and finish the encounter first');
  curSlot.townKey = c.k;
  curSlot.boxKey = c.prop === 'coffer' ? c.k : null;
  if (c.prop === 'coffer') ensureChest(c.k);
  emit({ type: 'ui', what: 'town', k: c.k, prop: c.prop });
  gameSfx(c.prop === 'coffer' ? 'latch' : c.prop === 'bell' ? 'townBell' : 'folio');
}
function move(source, index, destination, limit, one) {
  const it = source[index];
  if (!storable(it)) return false;
  const other = destination.findIndex((o) => sameStack(o, it));
  if (other === -1 && destination.length >= limit) return false;
  const qty = it.qty || 1;
  const amount = one && it.tonic ? 1 : qty;
  if (other >= 0) {
    const stack = destination[other];
    const count = (stack.qty || 1) + amount;
    if (!Number.isSafeInteger(count)) return false;
    destination[other] = { ...stack, qty: count };
  } else destination.push(amount === qty ? it : { ...it, qty: amount });
  if (amount === qty) source.splice(index, 1);
  else source[index] = { ...it, qty: qty - amount };
  return true;
}
function feedback(text) {
  emit({ type: 'toast', station: curSlot.townKey, text });
}
// Both participants must still see the quoted revision. Repeated or racing clicks cannot take a replacement item.
function transfer(a, commit) {
  const box = chestAt(a.k);
  if (!box || curSlot.boxKey !== a.k || box.version !== a.version) return feedback('The chest changed. Choose again.');
  const before = box.items.slice(),
    oldBag = bag.slice();
  const storing = a.op === 'store',
    src = storing ? bag : box.items,
    dest = storing ? box.items : bag;
  let count = 0;
  if (a.op === 'takeAll') {
    for (let i = src.length - 1; i >= 0; i--) if (move(src, i, dest, BAG_LIMIT, false)) count++;
  } else if (storing || a.op === 'take') {
    const it = src[a.index];
    if (!Number.isInteger(a.index) || !it || it.id !== a.id || it.name !== a.name || (it.qty || 1) !== a.qty)
      return feedback('That item changed. Choose again.');
    if (!storable(it)) return feedback('Story items stay with their hero');
    if (move(src, a.index, dest, storing ? CAPACITY : BAG_LIMIT, a.one === true)) count++;
  } else return;
  if (!count) return feedback(storing ? 'Chest full' : 'No room in your bag');
  // Host and guest inventories live in separate saves. Keep the old arrays until both records have been written.
  if (!commit(curSlot)) {
    box.items = before;
    bag.length = 0;
    for (const it of oldBag) bag.push(it);
    return feedback('Could not save the transfer. Your items stayed in place.');
  }
  chestChanged(box);
  if (a.op === 'takeAll' && src.length) feedback('Bag full · Remaining items stayed in the chest');
  else feedback(storing ? 'Stored in the shared chest' : 'Moved to your bag');
  uiChanged('bag');
  gameSfx('latch');
}
export function townAction(a, commit) {
  if (NET.role === 'guest' || curSlot.townKey !== a.k || !Number.isInteger(a.k)) return;
  const c = tile(a.k);
  if (!reachable(c) || c.prop !== a.prop) return feedback('Return to the building to use it');
  if (c.prop === 'coffer') return transfer(a, commit);
  const town = c.prop === 'bell' ? townAt(c.k) : null;
  if (a.op === 'ring' && town?.rank >= 3 && safeTravel()) {
    const dest = townAt(a.to);
    if (!dest || dest === town || dest.rank < 3 || pocketAt(dest.x, dest.y) || collides(dest.x, dest.y, 16))
      return feedback('Route unavailable');
    teleportTo(dest.x, dest.y);
    state.talentsPaused = false;
    curSlot.townKey = null;
    burst(dest.x, dest.y - 12, '#a2ffe5', 32);
    gameSfx('townBell');
    toast('WELCOME TO ' + dest.name.toUpperCase());
    uiChanged('frontClose');
    return;
  }
  if (a.op === 'ring') return feedback('Ring from a town with three residents when safe outside encounters');
  if (a.op !== 'buy') return;
  const h = houseAt(a.bed);
  if (
    !h ||
    h.problem ||
    (town ? h.town !== town : c.prop !== 'bed' || h.bed.k !== c.k) ||
    h.bed.trade !== a.trade ||
    a.price !== priceAt(h)
  )
    return feedback('The town changed. Check its offers.');
  const t = h.trade;
  if (t.tonic && bag.length >= BAG_LIMIT && !bag.some((it) => it.tonic === t.tonic)) return feedback('Bag full');
  if (!pay({ coin: priceAt(h) })) return feedback('Not enough gold');
  if (t.stock) deposit(t.stock);
  else giveTonic(t.tonic);
  feedback(t.stock ? 'Delivered to world stores' : 'Added to your bag');
  gameSfx('rivet');
}
