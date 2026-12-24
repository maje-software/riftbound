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
export const canWield = (id, w) => id !== 'ranger' || ranged(w);
export const loadShot = (w) => (ranged(w) ? shots[w] : shots.bow);
// A legacy world drop has no authored subtype. Ranger versions are ranged before they bind.
// Never convert an explicit sword, staff or axe picked up by the player.
export function fitDrop(it, id) {
  if (id !== 'ranger' || it.equipSlot !== 'mainhand' || it.weapon) return;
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
  ['Fang of the Hollow', 'shade'],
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
