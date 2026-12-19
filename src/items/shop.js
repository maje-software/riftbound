// Vesper: offers and buying.
import { goldPrice } from './loot.js';
import { clearControls } from '../core/actions.js';
import { gameSfx, toast, uiChanged } from '../core/events.js';
import { state } from '../core/state.js';
import { encounterActive } from '../encounters/rules.js';
import { addRelic, equipmentBases } from './gear.js';
import { lootItems, pay } from './loot.js';
import { VENDORS, spend } from './vendors.js';

export let offers;
export function costText(c) {
  return goldPrice(c) + ' gold';
}
// vendor: a name from items/vendors.js, or 'vesper' for the traders who sell the offers below.
export function openShop(vendor = 'vesper') {
  if (!state.started || state.dead || state.won || state.talentsPaused || encounterActive('dungeon')) {
    toast('THE TRADER WILL NOT DEAL DURING AN ENCOUNTER');
    return;
  }
  state.shopOpen = vendor;
  state.talentsPaused = true;
  clearControls();
  uiChanged('openShop');
}
export function closeShop() {
  state.shopOpen = false;
  state.talentsPaused = false;
  clearControls();
  uiChanged('closeShop');
}
export function buyOffer(i) {
  if (!state.shopOpen) return;
  if (VENDORS[state.shopOpen]) return buyWare(VENDORS[state.shopOpen].wares[i]);
  const o = offers[i];
  if (!o || !pay(o.cost)) return;
  addRelic(equipmentBases[o.base], o.rarity);
  gameSfx('loot');
  toast('PURCHASED · ' + o.name);
  uiChanged('shop');
}

function buyWare(w) {
  if (!w) return;
  const no = w.can?.();
  if (no) return toast(no.toUpperCase());
  if (!spend(w.cost)) return toast('YOU CANNOT AFFORD THAT');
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
      cost: { coin: 7, hide: 2 },
      base: 7,
      rarity: 'Rare',
    },
    {
      name: 'Rare Nightreaver Gauntlets',
      desc: '+6 Vitality, +8 Attack (approx. before class bonuses)',
      cost: { coin: 8, bone: 2 },
      base: 6,
      rarity: 'Rare',
    },
    {
      name: 'Rare Black Death Cuirass',
      desc: '+21 Vitality, +3 Attack (approx. before class bonuses)',
      cost: { coin: 15, bone: 4 },
      base: 5,
      rarity: 'Rare',
    },
    {
      name: 'Rare Obsidian Heart',
      desc: '+15 Vitality, +6 Attack (approx. before class bonuses)',
      cost: { coin: 24, frostCrystal: 3 },
      base: 8,
      rarity: 'Rare',
    },
    {
      name: 'Rare Voidforged Hellfrost',
      desc: '+5 Vitality, +18 Attack (approx. before class bonuses)',
      cost: { coin: 19, bone: 3, frostCrystal: 1 },
      base: 9,
      rarity: 'Rare',
    },
  ]; // talent points come only from levels (player/talents.js)
}
