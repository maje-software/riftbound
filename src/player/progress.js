// XP, levels, talents, stats, quests and per-player progress.
import { newProgress } from '../core/progress.js';
import { UNBURNT, ABYSS, HOLLOW, hollowTiers, abyssTiers, unburntTiers, unburntPower } from '../items/sets.js';
import { loadShot } from '../items/loadout.js';
import { orders, pieceCount, attunements } from '../items/regalia.js';
import { specOf, talentPause, applyTalents, cooldownFactor, talentGives } from './talents.js';
import { ROSTER } from '../enemies/roster.js';
import { attributes } from '../items/attributes.js';
import { clearControls } from '../core/actions.js';
import { addDamageNumber, burst, toast, uiChanged } from '../core/events.js';
import { baseStats, curSlot, gear, player, skills, state } from '../core/state.js';
import { frontierSites } from '../encounters/frontier.js';
import { sceneRunning } from '../encounters/rules.js';
import { RATES } from './buffs.js';
import { tonicGives } from '../items/tonics.js';
import { discovered } from '../world/discoveries.js';
import { regionAt, regions } from '../world/regions.js';
import { faithGives, pleases } from './faith.js';
import { classOf, raceOf } from './origins.js';

export { UNBURNT };
// Only paired slots can hold a second copy of a set piece. Avoid allocating a Set in the combat loop.
export function setPieces(name, items = gear) {
  let n = 0;
  for (const slot in items) if (items[slot]?.set === name) n++;
  if (n >= 2) {
    for (const key of ['ring', 'trinket']) {
      const first = items[key],
        second = items[key + '2'];
      if (first?.set === name && second?.set === name && first.name === second.name) n--;
    }
  }
  return n;
}
// A preview uses the same bonuses as a real swap. Attack and health already include the worn items.
export function statTotals(swap = null) {
  const worn = swap ? { ...gear, [swap.equipSlot]: swap } : gear;
  const change = (k) => (swap ? (swap.stats?.[k] || 0) - (gear[swap.equipSlot]?.stats?.[k] || 0) : 0);
  const total = { ...baseStats };
  if (player.classId) {
    const c = classOf(),
      r = raceOf();
    total.defense += c.def + r.def;
    total.haste += c.haste;
    total.crit += c.crit + r.crit;
  }
  const add = (stats) => {
    for (const k in stats) total[k] = (total[k] || 0) + stats[k];
  };
  for (const slot in worn) add(worn[slot]?.stats);
  const n = pieceCount(worn, player.classId);
  if (n >= 2) {
    add(orders[player.classId]?.pair);
    if (n >= 4) add(attunements[specOf()?.id]);
  }
  const hollow = setPieces(HOLLOW, worn),
    abyss = setPieces(ABYSS, worn),
    unburnt = setPieces(UNBURNT, worn);
  if (hollow) for (const tier of hollowTiers) if (hollow >= tier.pieces) add(tier.stats);
  if (abyss) for (const tier of abyssTiers) if (abyss >= tier.pieces) add(tier.stats);
  if (unburnt) for (const tier of unburntTiers) if (tier.stats && unburnt >= tier.pieces) add(tier.stats);
  for (const k of ['defense', 'haste', 'crit']) total[k] += faithGives(k) + tonicGives(k) + talentGives(k);
  const base = player.max - (player.talentHp || 0) + change('vitality');
  total.vitality = swap ? Math.max(1, base + Math.round((base * talentGives('hp')) / 100)) : player.max;
  total.attack = Math.max(1, player.shotDamage + change('attack'));
  for (const k of ['crit', 'haste']) total[k] = Math.min(65, Math.max(0, total[k]));
  return attributes(total, player.classId);
}
// The first attack remains immediate. Only the recovery between primary attacks
// benefits from levels. Haste counts down the raw timer in movement.js, once.
export const attackSpeedFromLevel = () => Math.min(59, Math.max(0, (player.level || 1) - 1));
export const attackFloor = (weapon = gear.mainhand?.weapon) => (player.classId === 'ranger' ? loadShot(weapon).floor : 0.24);
export function rawCooldown(i, haste, weapon = gear.mainhand?.weapon) {
  const base = skills[i].cd * cooldownFactor(i);
  // Final branches use the same recovery for the cast, tooltip and HUD.
  if (skills[i].path === 2 && i === 2) return base * 0.75;
  if (skills[i].path === 2 && i === 4) return base * 0.7;
  if (i !== 0) return base;
  const frenzy = player.frenzyUntil > state.time ? RATES.frenzy : 1;
  const pace = player.classId === 'ranger' ? loadShot(weapon).interval : 1;
  const interval = (base * frenzy * pace) / (1 + attackSpeedFromLevel() / 100);
  // Preserve the impact and recovery of the weapon pose even on a full haste build.
  return Math.max(interval, attackFloor(weapon) * (haste ?? 1 + statTotals().haste / 100));
}
export function recoveryTime(i, haste = 1 + statTotals().haste / 100, weapon) {
  return rawCooldown(i, haste, weapon) / haste;
}
// These modifiers multiply equipment damage. Use the same calculation for combat and the comparison sheet.
export function combatPower(worn = gear) {
  return (
    faithGives('attack') +
    tonicGives('attack') +
    talentGives('dmg') +
    (setPieces(UNBURNT, worn) >= unburntPower.pieces ? unburntPower.power : 0)
  );
}
export function sheetTotals(swap = null) {
  const total = statTotals(swap),
    worn = swap ? { ...gear, [swap.equipSlot]: swap } : gear;
  const round = (n) => Number(n.toFixed(2));
  total.damage = round((100 + total.damage) * (1 + combatPower(worn) / 100) - 100);
  total.reduction = round(100 - (100 - total.reduction) * (1 - Math.min(0.4, talentGives('taken') / 100)));
  total.leech = round(total.leech + faithGives('leech') + talentGives('leech'));
  total.healing = round((100 + total.healing) * (1 + talentGives('heal') / 100) - 100);
  return total;
}
// Every kill gives experience directly (it is not loot): tougher enemies give more.
// Later elite health scales with the party. Keep trivial camps and the starter curve unchanged.
export function huntXp(en, amount, level = player.level) {
  const target = en.kind === 'elite' && ROSTER[en.type];
  if (!target || target.level < 15 || level <= 15) return amount;
  return Math.round(amount * (1 + Math.min(40, level - 15, target.level) / 40));
}
// share: the largest part of a level that one kill may give (more for the first victory in a raid).
export function killXp(en, amount = Math.min(8, 1 + Math.floor((en.max || 0) / 70)), share = 0.35) {
  amount = huntXp(en, amount);
  amount = Math.min(amount, Math.ceil(player.nextXp * share));
  gainXp(amount);
  addDamageNumber({
    x: en.x + 16,
    y: en.y - (en.r || 18) - 24,
    text: `+${amount} XP`,
    life: 1,
    max: 1,
    vy: -26,
    flash: 0,
    color: '#d3a8ff',
  });
}
// Longer campaigns. Avoid giving multiple levels from a single quest, boss or automatic milestone.
export const xpToNext = (level) => Math.round(60 + 12 * level + 0.48 * level * level);
export const milestoneXP = (q) => Math.min(q.xp, Math.round(player.nextXp * 0.1));
// Share level-derived stats with direct testing changes. Gear and permanent rewards stay baked in.
export function changeLevel(level) {
  const delta = level - player.level;
  player.level = level;
  player.nextXp = xpToNext(level);
  player.max = Math.max(1, player.max - (player.talentHp || 0) + 8 * delta) + (player.talentHp || 0);
  if (player.hp > 0) player.hp = Math.min(player.max, player.hp + 28 * Math.max(0, delta));
  player.shotDamage = Math.max(1, player.shotDamage + 4 * delta);
  player.energy = 100;
  applyTalents();
  uiChanged('talents');
}
export function gainXp(amount) {
  player.xp += amount;
  while (player.xp >= player.nextXp) {
    player.xp -= player.nextXp;
    changeLevel(player.level + 1);
    toast(`LEVEL ${player.level} · TALENT POINT +1 · PRESS T`);
    burst(player.x, player.y, '#ffe08a', 24);
  }
}
// Before there is a slot: an empty record. Frozen with everything in it, so that writing to it fails at once instead of getting
// lost.
let nobody;
const frozen = (o) => {
  for (const v of Object.values(o)) if (v && typeof v === 'object') frozen(v);
  return Object.freeze(o);
};
export function progress() {
  return curSlot?.progress || (nobody ??= frozen(newProgress()));
}
export function discoverRegion() {
  const r = regionAt(player.x, player.y),
    p = progress();
  if (!p.visited.includes(r.id)) {
    p.visited.push(r.id);
    gainXp(3);
    pleases('discovery');
    toast('REGION DISCOVERED · ' + r.name.toUpperCase());
    uiChanged('bag');
  }
}
export function legendaryRegen() {
  let legendary = 0;
  for (const slot in gear) if (gear[slot]?.rarity === 'Legendary') legendary++;
  return Math.min(0.24, legendary * 0.04);
}
export let frontQuests;

// Runs once at startup, called by main.js.
export function setupProgress() {
  frontQuests = [
    {
      id: 'verdant',
      name: 'Heart of the Wild',
      desc: 'Clear the Verdant Covenant at any level.',
      goal: 1,
      value: () => +progress().bosses.includes('verdant'),
      xp: 200,
      coins: 120,
    },
    {
      id: 'explore',
      name: 'A World Beyond the Hollow',
      desc: 'Explore nine different regions.',
      goal: 9,
      value: () => progress().visited.length,
      xp: 40,
      coins: 36,
    },
    {
      id: 'treasure',
      name: 'The Gilded Path',
      desc: 'Open eight treasure chests.',
      goal: 8,
      value: () => progress().chests,
      xp: 25,
      coins: 36,
    },
    {
      id: 'god',
      name: 'Blood and Silence',
      desc: 'Defeat Amathis and N’Zhaloth.',
      goal: 2,
      value: () => +progress().bosses.includes('blood') + +progress().bosses.includes('horror'),
      xp: 88,
      coins: 75,
    },
    {
      id: 'matriarch',
      name: 'A Mother’s Wrath',
      desc: 'Defeat the Armored Matriarch in the Pale Exile.',
      goal: 1,
      value: () => +progress().bosses.includes('matriarch'),
      xp: 100,
      coins: 75,
    },
    {
      id: 'arena',
      name: 'Black Death Champion',
      desc: 'Clear arena wave five.',
      goal: 5,
      value: () => progress().arenaBest,
      xp: 63,
      coins: 60,
    },
    ...frontierSites.map((s) => ({
      id: s.id,
      name: s.title,
      desc: 'Complete ' + s.name + '.',
      goal: 1,
      value: () => progress().events[s.id],
      xp: 55,
      coins: 48,
    })),
    {
      id: 'fieldLetters',
      name: 'Dead Letters',
      desc: 'Find three different quest items on fallen enemies.',
      goal: 3,
      value: () => Object.keys(progress().story?.finds || {}).length,
      xp: 60,
      coins: 60,
    },
    {
      id: 'null',
      name: 'Beyond the Event Horizon',
      desc: 'Defeat NULL three times.',
      goal: 3,
      value: () => progress().voidWins,
      xp: 163,
      coins: 120,
    },
    {
      id: 'relic8',
      name: 'Echoes of a Broken World',
      desc: 'Discover eight ancient landmarks with E.',
      goal: 8,
      value: () => discovered().length,
      xp: 60,
      coins: 54,
    },
    {
      id: 'relic24',
      name: 'Chronicler of the Expanse',
      desc: 'Discover 24 ancient landmarks.',
      goal: 24,
      value: () => discovered().length,
      xp: 150,
      coins: 120,
    },
    {
      id: 'roads',
      name: 'Beyond the Long Road',
      desc: 'Attune 18 waypoints.',
      goal: 18,
      value: () => progress().waypoints.length,
      xp: 88,
      coins: 72,
    },
    ...regions.map((r) => ({
      id: 'survey-' + r.id,
      name: r.name + ' · Survey',
      desc: 'Discover the three relics in this region.',
      goal: 3,
      value: () => discovered().filter((id) => id.startsWith(r.id + '-')).length,
      xp: 30,
      coins: 27,
    })),
  ];
}

export function openTalents() {
  if (state.shopOpen || !state.started || state.dead || sceneRunning()) return;
  state.talentsPaused = true;
  talentPause(true);
  clearControls();
  uiChanged('openTalents');
}

export function closeTalents() {
  state.talentsPaused = false;
  talentPause(false);
  clearControls();
  uiChanged('closeTalents');
}
