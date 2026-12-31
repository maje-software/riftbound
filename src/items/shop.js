// Host-validated shopping, capital prices and the wandering traders' stock.
import { relicName } from './identities.js';
import { marketDiscount } from '../world/prosperity.js';
import { clearControls } from '../core/actions.js';
import { gameSfx, toast, uiChanged } from '../core/events.js';
import { fitDrop, hand, weaponLock } from './loadout.js';
import { bag, player, state } from '../core/state.js';
import { BAG_LIMIT } from '../core/validation.js';
import { inFight } from '../encounters/rules.js';
import { present } from '../player/ready.js';
import { addRelic, equipmentBases, POWER } from './gear.js';
import { goldPrice, pay } from './loot.js';
import { VENDORS } from './vendors.js';

// What the wandering traders sell: rare pieces of ordinary gear.
const rare = (slot, gold) => ({
  cost: { coin: gold },
  rarity: 'Rare',
  get base() {
    return equipmentBases.find((b) => b.equipSlot === slot);
  },
  get name() {
    return relicName(this.base.name, this.rarity);
  },
  get desc() {
    const stats = Object.entries(this.base.stats).map(
      ([k, v]) => `+${Math.round(v * POWER.Rare)} ${k[0].toUpperCase()}${k.slice(1)}`,
    );
    return stats.join(', ') + ' (approx. before class bonuses)';
  },
});
export const offers = [rare('legs', 24), rare('hands', 26), rare('chest', 31), rare('offhand', 36), rare('mainhand', 44)];
export function costText(c) {
  return goldPrice(c) + ' gold';
}
// The same wares are sold on several continents. Only a validated capital NPC
// supplies a side. A gambling stake must never become cheaper than its expected payout.
export function shopDiscount() {
  return state.shopOpen && state.shopSide ? marketDiscount(state.shopSide) : 0;
}
export function shopPrice(cost) {
  const gold = goldPrice(cost);
  return gold - Math.round((gold * shopDiscount()) / 100);
}
// vendor: a name from items/vendors.js, or 'vesper' for the traders who sell the offers below.
export function openShop(vendor = 'vesper', side = null) {
  if (!present()) return;
  if (inFight()) return toast('THE TRADER WILL NOT DEAL DURING AN ENCOUNTER');
  state.shopOpen = vendor;
  state.shopSide = vendor === 'gambler' ? null : side;
  state.talentsPaused = true;
  clearControls();
  uiChanged('openShop');
}
export function closeShop() {
  state.shopOpen = false;
  state.shopSide = null;
  state.talentsPaused = false;
  clearControls();
  uiChanged('closeShop');
}
// A weapon can be bought for later use. Check the class, independent of the current grip.
export function offerLock(offer) {
  const reason = offer.can?.();
  const base = offer.base || offer;
  if (bag.length >= BAG_LIMIT) {
    const tonic = offer.tonic || offer.bundleTonic;
    if (base.equipSlot || offer.randomGear || (tonic && !bag.some((it) => it.tonic === tonic))) return 'Bag full';
  }
  if (reason || !hand(base.equipSlot)) return reason || '';
  const item = { ...base, name: offer.name };
  fitDrop(item, player.classId);
  return weaponLock(player.classId, item);
}
export function buyOffer(i, quote) {
  if (state.dead || !state.shopOpen || !Number.isInteger(i)) return;
  const vendor = VENDORS[state.shopOpen];
  const o = (vendor?.wares || offers)[i];
  if (!o) return;
  // The host always computes the amount. Reject a stale click if a convoy
  // reached the city or a route expired while the purchase was in flight.
  const cost = { coin: shopPrice(o.cost) };
  if (quote !== undefined && quote !== cost.coin) {
    uiChanged('shop');
    return toast('PRICE CHANGED · CHECK THE NEW PRICE BEFORE BUYING');
  }
  const reason = offerLock(o);
  if (reason) return toast(reason.toUpperCase());
  if (vendor) return buyWare(o, cost);
  if (!pay(cost)) return;
  addRelic(o.base, o.rarity);
  gameSfx('loot');
  toast('PURCHASED · ' + o.name);
  uiChanged('shop');
}

function buyWare(w, cost) {
  if (!pay(cost)) return toast('YOU CANNOT AFFORD THAT');
  w.give();
  gameSfx('loot');
  uiChanged('shop');
}
