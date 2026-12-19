// Loot attunes to the finder. Previews and combat use the same conversions.
const schools = {
  warrior: 'strength',
  shadowstalker: 'agility',
  ranger: 'agility',
  mage: 'intellect',
  necromancer: 'intellect',
  hemomancer: 'spirit',
};
export function affinity(it, id) {
  const k = schools[id];
  if (!k) return;
  const n = { Common: 1, Rare: 3, Epic: 5, Legendary: 7 }[it.rarity] || 1;
  it.primary = k;
  it.stats[k] = Math.max(n, it.stats[k] || 0);
  if (['chest', 'mainhand', 'shoulders', 'neck'].includes(it.equipSlot)) it.bound = id;
  if (id === 'necromancer' && it.equipSlot === 'offhand') it.stats.spirit = n;
  if (id === 'hemomancer' && it.equipSlot === 'offhand') it.stats.intellect = n;
}
export function attributes(t, id) {
  const k = schools[id] || 'strength',
    n = t[k] || 0;
  t[k] = n;
  t.damage = (t.damage || 0) + n + (id === 'hemomancer' ? t.intellect || 0 : 0);
  t.healing = (t.healing || 0) + (t.spirit || 0) * 2;
  t.leech = Math.min(25, (t.leech || 0) + (id === 'necromancer' ? t.spirit || 0 : 0));
  if (k === 'agility') t.crit = Math.min(65, t.crit + Math.floor(n / 4));
  if (k === 'intellect') t.haste = Math.min(65, t.haste + Math.floor(n / 4));
  if (k === 'strength') t.defense += Math.floor(n / 3);
  t.reduction = Math.min(75, Math.round((100 - 10000 / (100 + 2 * Math.max(0, t.defense)) + (t.reduction || 0)) * 100) / 100);
  return t;
}
