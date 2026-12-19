// Vesper: offers and buying.
import { clearControls } from '../core/actions.js';
import { gameSfx, toast, uiChanged } from '../core/events.js';
import { state } from '../core/state.js';
import { encounterActive } from '../encounters/rules.js';
import { addRelic, equipmentBases } from './gear.js';
import { lootItems, pay } from './loot.js';
import { VENDORS, spend } from './vendors.js';

export let offers;
export function costText(c) {
  return Object.entries(c)
    .map(([k, v]) =>
      k === 'marks'
        ? v + ' War Marks'
        : k === 'trophy' && v !== 1
          ? v + ' Hunter’s Trophies'
          : v + ' ' + lootItems[k].name + (v === 1 || k === 'graveDust' ? '' : 's'),
    )
    .join(' · ');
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
      desc: '+12 Vitality, +5 Attack (equipment stats)',
      cost: { coin: 7, hide: 2 },
      base: 3,
      rarity: 'Rare',
    },
    {
      name: 'Rare Nightreaver Gauntlets',
      desc: '+6 Vitality, +8 Attack (equipment stats)',
      cost: { coin: 8, bone: 2 },
      base: 2,
      rarity: 'Rare',
    },
    {
      name: 'Rare Black Death Cuirass',
      desc: '+21 Vitality, +3 Attack (equipment stats)',
      cost: { coin: 15, bone: 4 },
      base: 1,
      rarity: 'Rare',
    },
    {
      name: 'Rare Obsidian Heart',
      desc: '+15 Vitality, +6 Attack (equipment stats)',
      cost: { coin: 24, frostCrystal: 3 },
      base: 4,
      rarity: 'Rare',
    },
    {
      name: 'Rare Voidforged Hellfrost',
      desc: '+5 Vitality, +18 Attack (equipment stats)',
      cost: { coin: 19, bone: 3, frostCrystal: 1 },
      base: 5,
      rarity: 'Rare',
    },
  ]; // talent points come only from levels (player/talents.js)
}
