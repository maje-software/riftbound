// Shared slot, weapon and projectile rules for the host, previews and older campaigns.
export const paired = (s) => s === 'ring' || s === 'trinket';
export const family = (s) => (s === 'ring2' ? 'ring' : s === 'trinket2' ? 'trinket' : s);
export function destination(worn, s, other = false) {
  if (!paired(s)) return s;
  const second = !!worn[s] && !worn[s + '2'];
  return second !== other ? s + '2' : s;
}
export const wears = (worn, s, effect) => worn[s]?.effect === effect || worn[s + '2']?.effect === effect;
export const shots = {
  bow: { ammo: 'arrow', wind: 0.12, velocity: 820, power: 1.16, interval: 1 },
  crossbow: { ammo: 'bolt', wind: 0.085, velocity: 970, power: 1.45, interval: 1.24 },
  gun: { ammo: 'bullet', wind: 0.052, velocity: 1160, power: 0.99, interval: 0.85 },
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
      : /fire|war|tide|hellfrost|winter/i.test(name)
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
