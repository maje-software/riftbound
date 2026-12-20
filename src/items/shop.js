// Host-validated shopping, capital prices and the wandering traders' stock.
import { marketDiscount } from '../world/prosperity.js';
import { clearControls } from '../core/actions.js';
import { gameSfx, toast, uiChanged } from '../core/events.js';
import { state } from '../core/state.js';
import { encounterActive } from '../encounters/rules.js';
import { addRelic, equipmentBases } from './gear.js';
import { goldPrice, pay } from './loot.js';
import { VENDORS, spend } from './vendors.js';

export let offers;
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
  return gold - Math.round(gold * shopDiscount() / 100);
}
// vendor: a name from items/vendors.js, or 'vesper' for the traders who sell the offers below.
export function openShop(vendor = 'vesper', side = null) {
  if (!state.started || state.dead || state.won || state.talentsPaused || encounterActive('dungeon')) {
    toast('THE TRADER WILL NOT DEAL DURING AN ENCOUNTER');
    return;
  }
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
export function buyOffer(i, quote) {
  if (!state.shopOpen || !Number.isInteger(i)) return;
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
  if (vendor) return buyWare(o, cost);
  if (!pay(cost)) return;
  addRelic(equipmentBases[o.base], o.rarity);
  gameSfx('loot');
  toast('PURCHASED · ' + o.name);
  uiChanged('shop');
}

function buyWare(w, cost) {
  const no = w.can?.();
  if (no) return toast(no.toUpperCase());
  if (!spend(cost)) return toast('YOU CANNOT AFFORD THAT');
  w.give();
  gameSfx('loot');
  uiChanged('shop');
}

// Runs once at startup, called by main.js.
export function setupShop() {
  offers = [
    {
      name: 'Rare Gravewalker Greaves',
      desc: '+12 Vitality, +5 Attack (approx. before class bonuses)',
      cost: { coin: 24 },
      base: 7,
      rarity: 'Rare',
    },
    {
      name: 'Rare Nightreaver Gauntlets',
      desc: '+6 Vitality, +8 Attack (approx. before class bonuses)',
      cost: { coin: 26 },
      base: 6,
      rarity: 'Rare',
    },
    {
      name: 'Rare Black Death Cuirass',
      desc: '+21 Vitality, +3 Attack (approx. before class bonuses)',
      cost: { coin: 31 },
      base: 5,
      rarity: 'Rare',
    },
    {
      name: 'Rare Obsidian Heart',
      desc: '+15 Vitality, +6 Attack (approx. before class bonuses)',
      cost: { coin: 36 },
      base: 8,
      rarity: 'Rare',
    },
    {
      name: 'Rare Voidforged Hellfrost',
      desc: '+5 Vitality, +18 Attack (approx. before class bonuses)',
      cost: { coin: 44 },
      base: 9,
      rarity: 'Rare',
    },
  ]; // talent points come only from levels (player/talents.js)
}
