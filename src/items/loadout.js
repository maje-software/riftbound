// Shared slot, weapon and projectile rules for the host, previews and older campaigns.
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
export const canWield = (id, w) => (id === 'shadowstalker' ? w === 'knives' : id !== 'ranger' || ranged(w));
export const hand = (slot) => slot === 'mainhand' || slot === 'offhand';
export const dual = (id, it) => id === 'shadowstalker' && hand(it?.equipSlot) && it.weapon === 'knives';
export function weaponLock(id, it) {
  if (!hand(it.equipSlot)) return '';
  if (id === 'shadowstalker' && !dual(id, it)) return 'Shadowstalkers require a dagger in either hand';
  if (it.equipSlot === 'mainhand' && !canWield(id, it.weapon)) return 'Rangers require a bow, crossbow or gun';
  return '';
}
export function equipmentSlot(id, worn, it, other = false, target) {
  if (!dual(id, it)) return destination(worn, it.equipSlot, other, target);
  if (hand(target)) return target;
  const second = worn.mainhand?.weapon === 'knives' && (!worn.offhand || it.equipSlot === 'offhand');
  return second !== other ? 'offhand' : 'mainhand';
}
export function fitsPicker(id, it, slot) {
  if (id === 'shadowstalker' && hand(slot))
    return dual(id, it) && (!it.bound || it.bound === id) && (!it.order || it.order === id);
  return it.equipSlot === family(slot);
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
// A legacy world drop has no authored subtype. Ranger versions are ranged before they bind.
// Never convert an explicit sword, staff or axe picked up by the player.
export function fitDrop(it, id) {
  if (it.weapon) return;
  if (id === 'shadowstalker' && (it.equipSlot === 'mainhand' || (it.equipSlot === 'offhand' && sidearms.has(it.name)))) {
    it.weapon = 'knives';
    return;
  }
  if (id !== 'ranger' || it.equipSlot !== 'mainhand') return;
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

// Migrate only the current hero. Keep the item serial, stat rolls and upgrades
// on every displaced weapon. A deliberately empty second hand stays empty.
export function fitDaggers(a, worn, pack) {
  if (a.classId !== 'shadowstalker') return;
  for (const it of pack) if (!it.bound || it.bound === a.classId) fitDrop(it, a.classId);
  for (const slot of ['mainhand', 'offhand']) {
    const old = worn[slot];
    if (old) {
      old.equipSlot ??= slot;
      if (!old.bound || old.bound === a.classId) fitDrop(old, a.classId);
      if (fitsPicker(a.classId, old, slot)) continue;
      pack.push(old);
    } else if (slot === 'offhand') continue;
    const i = pack.findIndex((it) => fitsPicker(a.classId, it, slot));
    const next =
      i >= 0
        ? pack.splice(i, 1)[0]
        : slot === 'offhand'
          ? null
          : {
              id: 'gear_origin_shadowstalker',
              name: 'Kitchen Knife',
              rarity: 'Poor',
              weapon: 'knives',
              equipSlot: 'mainhand',
              stats: {},
            };
    const delta = (k) => (next?.stats?.[k] || 0) - (old?.stats?.[k] || 0);
    a.shotDamage = Math.max(1, a.shotDamage + delta('attack'));
    a.max = Math.max(1, a.max + delta('vitality'));
    if (Number.isFinite(a.hp)) a.hp = Math.min(a.hp, a.max);
    worn[slot] = next;
    if (slot === 'mainhand') a.awakeCasts = 0;
  }
}

// The creation dummy and legacy untyped drops inherit the class weapon.
const classForms = { ranger: 'bow', mage: 'staff', necromancer: 'skull', hemomancer: 'chalice', shadowstalker: 'knives' };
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
  ['Hushblade', 'moon'],
  ['Alibi', 'shade'],
  ['Briarwatch Longbow', 'leaf'],
  ['Choirbreaker', 'fire'],
  ['Celestial Axis', 'star'],
  ['Last Chorister', 'soul'],
  ['Grail of Mercy', 'blood'],
  ['Last Moon', 'moon'],
  ['Singularity Edge', 'soul'],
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
