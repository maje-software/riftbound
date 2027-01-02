// Shared slot, weapon and projectile rules for the host, previews and older campaigns.
import { kestrelPlans } from './kestrelPlans.js';

export const paired = (s) => s === 'ring' || s === 'trinket';
export const family = (s) => (s === 'ring2' ? 'ring' : s === 'trinket2' ? 'trinket' : s);
export function destination(worn, s, other = false, target) {
  if (!paired(s)) return s;
  // Explicit character picks stay on the selected finger even if the other slot changes in transit.
  if (target === s || target === s + '2') return target;
  const second = !!worn[s] && !worn[s + '2'];
  return second !== other ? s + '2' : s;
}
export const wears = (worn, s, effect) => worn[s]?.effect === effect || worn[s + '2']?.effect === effect;
export const shots = {
  bow: { ammo: 'arrow', wind: 0.12, velocity: 820, power: 1.16, interval: 1, floor: 0.24 },
  crossbow: { ammo: 'bolt', wind: 0.085, velocity: 970, power: 1.45, interval: 1.25, floor: 0.3 },
  gun: { ammo: 'bullet', wind: 0.052, velocity: 1160, power: 0.99, interval: 5 / 6, floor: 0.2 },
};
export const ranged = (w) => Object.hasOwn(shots, w);
const classForms = {
  warrior: 'sword',
  ranger: 'bow',
  mage: 'staff',
  necromancer: 'skull',
  hemomancer: 'chalice',
  shadowstalker: 'knives',
};
// Existing campaigns and remote looks already carry the weapon family and named variant.
const greatAxes = new Set(['Forester’s Axe', 'Frostwood Hew', 'Moonsplitter', 'Winter’s Divide', 'The Last Watch']);
const greatStaves = new Set(['Tideglass Spire', 'The Long Night', 'Sky Without Stars']);
export function twoHanded(it) {
  return (
    it?.twoHanded === true ||
    it?.weapon === 'hammer' ||
    (it?.weapon === 'axe' && greatAxes.has(it.name)) ||
    (it?.weapon === 'sword' && it.name === 'Masterwork Warblade') ||
    (it?.weapon === 'staff' && greatStaves.has(it.name))
  );
}
const martial = (w) => w === 'sword' || w === 'axe' || w === 'hammer';
const caster = (id) => id === 'mage' || id === 'hemomancer' || id === 'necromancer';
export function canWield(id, w) {
  if (id === 'warrior') return martial(w);
  if (id === 'shadowstalker') return w === 'sword' || w === 'knives';
  if (id === 'ranger') return ranged(w);
  return !id || classForms[id] === w;
}
export const hand = (slot) => slot === 'mainhand' || slot === 'offhand';
export function dual(id, it) {
  if (!hand(it?.equipSlot) || twoHanded(it)) return false;
  return id === 'shadowstalker' ? canWield(id, it.weapon) : id === 'warrior' && martial(it.weapon);
}
export function accessory(it) {
  if (/Shield|Buckler|Cathedral Guard|Wooden Guard/i.test(it.name)) return 'Shield';
  if (/Quiver/i.test(it.name)) return 'Quiver';
  if (/Book of|Tome|Lens|Watchglass/i.test(it.name)) return 'Focus';
  return 'Relic';
}
export const heavyFinisherBonus = 20;
export function handLabel(id, it) {
  if (!hand(it.equipSlot)) return '';
  const w = it.weapon;
  if (!w) return it.equipSlot === 'offhand' ? accessory(it) : 'Main hand';
  const name = { knives: 'Dagger', skull: 'Skull', staff: twoHanded(it) ? 'Staff' : 'Rod' }[w] || w[0].toUpperCase() + w.slice(1);
  if (twoHanded(it)) return name + ' · Two-handed';
  if (dual(id, it)) return name + ' · Either hand';
  return name + (ranged(w) ? ' · Ranged' : ' · Main hand');
}
export function weaponLock(id, it, slot = it.equipSlot, worn) {
  if (!hand(it.equipSlot)) return '';
  if (slot === 'offhand' && twoHanded(worn?.mainhand)) return 'Equip a one-handed weapon first';
  if (slot === 'offhand' && twoHanded(it)) return 'Two-handed weapons require the main hand';
  if (!id) return slot === it.equipSlot ? '' : 'This weapon cannot change hands';
  if (id === 'shadowstalker')
    return dual(id, it) || (slot === 'mainhand' && it.twoHanded && it.weapon === 'sword')
      ? ''
      : 'Shadowstalkers require a dagger or sword';
  if (slot === 'offhand') {
    if (it.weapon || it.equipSlot === 'mainhand') return dual(id, it) ? '' : 'Cannot wield this weapon in the off hand';
    const kind = accessory(it);
    if (kind === 'Shield' && id !== 'warrior') return 'Shields require a Warrior';
    if (kind === 'Quiver' && id !== 'ranger') return 'Quivers require a Ranger';
    if (kind === 'Focus' && !caster(id)) return 'Requires a spellcaster';
    return '';
  }
  if (it.equipSlot === 'offhand' && !dual(id, it)) return 'Off hand only';
  if (canWield(id, it.weapon) || (caster(id) && twoHanded(it) && it.weapon === 'staff')) return '';
  return (
    {
      warrior: 'Warriors require a sword, axe or hammer',
      ranger: 'Rangers require a bow, crossbow or gun',
      mage: 'Mages require a rod or staff',
      necromancer: 'Necromancers require a skull or two-handed staff',
      hemomancer: 'Hemomancers require a chalice or two-handed staff',
    }[id] || 'Wrong weapon class'
  );
}
export function equipmentSlot(id, worn, it, other = false, target) {
  if (hand(it.equipSlot) && hand(target)) return target;
  if (!dual(id, it)) return destination(worn, it.equipSlot, other, target);
  const starter = id === 'warrior' && worn.mainhand?.rarity === 'Poor';
  const second = !starter && dual(id, worn.mainhand) && (!worn.offhand || it.equipSlot === 'offhand');
  return second !== other ? 'offhand' : 'mainhand';
}
export function fitsPicker(id, it, slot, worn) {
  if (hand(slot))
    return (
      hand(it.equipSlot) && !weaponLock(id, it, slot, worn) && (!it.bound || it.bound === id) && (!it.order || it.order === id)
    );
  return it.equipSlot === family(slot);
}
export function gearChange(slot, it) {
  return slot === 'mainhand' && twoHanded(it) ? { mainhand: it, offhand: null } : { [slot]: it };
}
export const spareKnife = {
  name: 'Paring Knife',
  rarity: 'Poor',
  weapon: 'knives',
  equipSlot: 'offhand',
  stats: {},
  bound: 'shadowstalker',
};
// Only the adaptable set sidearms have a dagger model. Ordinary shields,
// tomes, quivers and explicitly typed weapons never turn into knives.
const sidearms = new Set([
  'Ward of the Hollow',
  'The Unfinished Sentence',
  'Halo of the Unfinished',
  'Royal Sunshard',
  'Lumenfall Crescent',
  'Alibi',
]);

export const loadShot = (w) => (ranged(w) ? shots[w] : shots.bow);
// Untyped world drops take their class form before they bind.
// Never convert an explicit sword, staff or axe picked up by the player.
export function fitDrop(it, id) {
  if (it.weapon) return;
  if (it.twoHanded) {
    it.weapon = id === 'ranger' ? 'bow' : caster(id) ? 'staff' : 'sword';
    return;
  }
  if (id === 'shadowstalker' && (it.equipSlot === 'mainhand' || (it.equipSlot === 'offhand' && sidearms.has(it.name)))) {
    it.weapon = 'knives';
    return;
  }
  if (it.equipSlot !== 'mainhand') return;
  if (id !== 'ranger') {
    if (classForms[id]) it.weapon = classForms[id];
    return;
  }
  const name = it.name || '';
  it.weapon =
    it.id === 'gear_origin_ranger' || /bow|thorn|waxwing/i.test(name)
      ? 'bow'
      : /fire|war|tide|hellfrost|winter|frostwake|solstice of ice/i.test(name)
        ? 'gun'
        : 'crossbow';
}
// Preserve existing investments. Stow an incompatible explicit weapon, promote a compatible
// one from the pack and adjust only the stats already baked into the old character.
export function fitRanger(a, worn, pack) {
  if (a.classId !== 'ranger') return;
  const old = worn.mainhand;
  // Keep stored items unchanged. A secondary slot is materialised when first filled.
  if (old?.id === 'gear_origin_ranger') old.weapon = 'bow';
  if (ranged(old?.weapon)) return;
  const i = pack.findIndex(
    (it) =>
      it.equipSlot === 'mainhand' &&
      ranged(it.weapon) &&
      (!it.bound || it.bound === 'ranger') &&
      (!it.order || it.order === 'ranger'),
  );
  const next =
    i < 0
      ? { id: 'gear_origin_ranger', name: 'Bent Hunting Bow', rarity: 'Poor', stats: {}, weapon: 'bow', equipSlot: 'mainhand' }
      : pack.splice(i, 1)[0];
  if (old) pack.push({ ...old, equipSlot: 'mainhand' });
  const delta = (k) => (next.stats?.[k] || 0) - (old?.stats?.[k] || 0);
  a.shotDamage = Math.max(1, a.shotDamage + delta('attack'));
  a.max = Math.max(1, a.max + delta('vitality'));
  if (Number.isFinite(a.hp)) a.hp = Math.min(a.max, a.hp);
  a.awakeCasts = 0;
  worn.mainhand = next;
}

// One migration for the host and returning visitors. Never auto-fill an empty off hand.
// Keep every serial and upgrade, and correct baked stats once for the whole swap.
export function fitHands(a, worn, pack, starter) {
  const id = a.classId;
  if (!starter) return;
  fitRanger(a, worn, pack);
  for (const it of pack) if ((!it.bound || it.bound === id) && (!it.order || it.order === id)) fitDrop(it, id);
  let attack = 0,
    vitality = 0;
  for (const slot of ['mainhand', 'offhand']) {
    const old = worn[slot];
    if (old) {
      old.equipSlot ??= slot;
      if (!old.bound || old.bound === id) fitDrop(old, id);
      if (fitsPicker(id, old, slot, worn)) continue;
      pack.push(old);
    } else if (slot === 'offhand') continue;
    const i = slot === 'offhand' && id !== 'shadowstalker' ? -1 : pack.findIndex((it) => fitsPicker(id, it, slot, worn));
    const next =
      i >= 0
        ? pack.splice(i, 1)[0]
        : slot === 'offhand'
          ? null
          : { ...starter, id: 'gear_origin_' + id, rarity: 'Poor', equipSlot: 'mainhand', stats: {} };
    attack += (next?.stats?.attack || 0) - (old?.stats?.attack || 0);
    vitality += (next?.stats?.vitality || 0) - (old?.stats?.vitality || 0);
    worn[slot] = next;
    if (slot === 'mainhand') a.awakeCasts = 0;
  }
  a.shotDamage = Math.max(1, a.shotDamage + attack);
  a.max = Math.max(1, a.max + vitality);
  if (Number.isFinite(a.hp)) a.hp = Math.min(a.hp, a.max);
}

// The creation dummy and legacy untyped drops inherit the class weapon.
export function heldForm(item, id) {
  const starter = !item || item.id === 'gear_ice_katana_001' || item.id?.startsWith('gear_origin_');
  return (!starter && item.weapon) || classForms[id] || 'sword';
}

// Only this public, cosmetic signature travels with a shot. A swap after drawing
// a bow or firing a volley must not change the missiles already in flight.
const tones = {
  bow: 'leaf',
  crossbow: 'sun',
  gun: 'fire',
  staff: 'star',
  skull: 'soul',
  knives: 'shade',
  chalice: 'blood',
  sword: 'sun',
  hammer: 'storm',
  axe: 'fire',
};
const forged = new Map([
  ...Array.from(kestrelPlans, ([name, plan]) => [name, plan.tone]),
  ['Hushblade', 'moon'],
  ['Alibi', 'shade'],
  ['Briarwatch Longbow', 'leaf'],
  ['Choirbreaker', 'fire'],
  ['Celestial Axis', 'star'],
  ['Last Chorister', 'soul'],
  ['Grail of Mercy', 'blood'],
  ['Last Moon', 'moon'],
  ['Singularity Edge', 'soul'],
  ['God Machine', 'machine'],
  ['The Unfinished Sentence', 'fire'],
  ['Fang of the Hollow', 'shade'],
  ['Ward of the Hollow', 'moon'],
  ['Winter Iron', 'ice'],
  ['Daybreaker', 'sun'],
  ['Frostwake', 'ice'],
  ['Voidforged Hellfrost', 'shade'],
  ['Solstice of Ice', 'ice'],
  ['Starfire Carbine', 'fire'],
  ['Stormstring', 'storm'],
  ['Bough of Starlight', 'moon'],
  ['Seraphel’s Last Tooth', 'fire'],
  ['Moonpiercer', 'moon'],
  ['Waxwing', 'sun'],
  ['Evensong', 'sun'],
  ['Cometfall', 'fire'],
  ['Nightjar Arbalest', 'shade'],
  ['Long Night Musket', 'storm'],
  ['Thornlock', 'leaf'],
  ['Moonsplitter', 'ice'],
  ['The Last Watch', 'moon'],
  ['Firekeeper’s Blade', 'fire'],
  ['Tideglass Spire', 'ice'],
  ['The Long Night', 'shade'],
  ['Bell of the Drowned', 'storm'],
  ['Cup of Quiet Waters', 'moon'],
  ['Tidecaller', 'storm'],
  ['The Forty-First Winter', 'ice'],
  ['Thorn of the First Tree', 'leaf'],
  ['Blackthorn Twins', 'leaf'],
  ['Gatehouse Bell', 'sun'],
]);
export function weaponSignature(item, classId) {
  const tier = item?.awakened || item?.rarity === 'Legendary' ? 3 : item?.rarity === 'Epic' ? 2 : item?.rarity === 'Rare' ? 1 : 0;
  if (!tier) return;
  const form = heldForm(item, classId);
  const tone = forged.get(item.name?.replace(/^(Rare|Epic|Legendary) /, '')) || tones[form];
  if (tone) return { tone, tier };
}
