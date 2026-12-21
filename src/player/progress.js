// XP, levels, talents, stats, quests and per-player progress.
import { loadShot } from '../items/loadout.js';
import { orders, pieceCount, attunements } from '../items/regalia.js';
import { specOf, talentPause } from './talents.js';
import { ROSTER } from '../enemies/roster.js';
import { attributes } from '../items/attributes.js';
import { clearControls } from '../core/actions.js';
import { addDamageNumber, burst, toast, uiChanged } from '../core/events.js';
import { baseStats, curSlot, gear, player, skills, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { frontierSites } from '../encounters/frontier.js';
import { tonicGives } from '../items/tonics.js';
import { discovered } from '../world/discoveries.js';
import { regionAt, regions } from '../world/regions.js';
import { faithGives, pleases } from './faith.js';
import { classOf, raceOf } from './origins.js';
import { applyTalents, cooldownFactor, talentGives } from './talents.js';

export const UNBURNT = 'Vestments of the Unburnt';
export const setPieces = (name, items = gear) => Object.values(items).filter((i) => i?.set === name).length;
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
  for (const item of Object.values(worn))
    if (item && item.stats) for (const [k, v] of Object.entries(item.stats)) total[k] = (total[k] || 0) + v;
  const n = pieceCount(worn, player.classId);
  if (n >= 2) {
    for (const bonus of [orders[player.classId]?.pair, n >= 4 && attunements[specOf()?.id]]) {
      if (bonus) for (const [k, v] of Object.entries(bonus)) total[k] = (total[k] || 0) + v;
    }
  }
  const abyss = setPieces('Covenant of the Abyss', worn),
    unburnt = setPieces(UNBURNT, worn); // six pieces: +15% damage (player/combat.js)
  if (abyss >= 2) total.defense += 10;
  if (abyss >= 4) total.haste += 12;
  if (unburnt >= 2) total.defense += 14;
  if (unburnt >= 4) {
    total.haste += 15;
    total.crit += 8;
  }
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
export function rawCooldown(i, haste, weapon = gear.mainhand?.weapon) {
  const base = skills[i].cd * cooldownFactor(i);
  // Final branches use the same recovery for the cast, tooltip and HUD.
  if (skills[i].path === 2 && i === 2) return base * 0.75;
  if (skills[i].path === 2 && i === 4) return base * 0.7;
  if (i !== 0) return base;
  const frenzy = player.frenzyUntil > state.time ? 0.7 : 1;
  const pace = player.classId === 'ranger' ? loadShot(weapon).interval : 1;
  const interval = (base * frenzy * pace) / (1 + attackSpeedFromLevel() / 100);
  // Preserve the impact and recovery of the weapon pose even on a full haste build.
  return Math.max(interval, 0.24 * (haste ?? 1 + statTotals().haste / 100));
}
export function recoveryTime(i, haste = 1 + statTotals().haste / 100, weapon) {
  return rawCooldown(i, haste, weapon) / haste;
}
// These modifiers multiply equipment damage. Use the same calculation for combat and the comparison sheet.
export function combatPower(worn = gear) {
  return faithGives('attack') + tonicGives('attack') + talentGives('dmg') + (setPieces(UNBURNT, worn) >= 6 ? 15 : 0);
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
export function statLine(stats) {
  const labels = {
    strength: 'Strength',
    agility: 'Agility',
    intellect: 'Intellect',
    spirit: 'Spirit',
    damage: 'Damage',
    healing: 'Healing power',
    reduction: 'Damage reduction',
    leech: 'Lifesteal',
    vitality: 'Vitality',
    attack: 'Attack',
    defense: 'Defense',
    haste: 'Haste',
    crit: 'Critical chance',
  };
  return (
    Object.entries(stats || {})
      .filter(([, v]) => v)
      .map(
        ([k, v]) =>
          `+${v}${['damage', 'healing', 'reduction', 'leech', 'haste', 'crit'].includes(k) ? '%' : ''} ${labels[k] || k}`,
      )
      .join(' · ') || 'No stat bonuses'
  );
}
// Every kill gives experience directly (it is not loot): tougher enemies give more.
// Later elite health scales with the party. Keep trivial camps and the starter curve unchanged.
export function huntXp(en, amount, level = player.level) {
  const target = en.kind === 'elite' && ROSTER[en.type];
  if (!target || target.level < 15 || level <= 15) return amount;
  return Math.round(amount * (1 + Math.min(40, level - 15, target.level) / 40));
}
export function killXp(en, amount = Math.min(8, 1 + Math.floor((en.max || 0) / 70))) {
  amount = huntXp(en, amount);
  amount = Math.min(amount, Math.ceil(player.nextXp * 0.35));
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
export function gainXp(amount) {
  player.xp += amount;
  while (player.xp >= player.nextXp) {
    player.xp -= player.nextXp;
    player.level++;
    player.nextXp = xpToNext(player.level);
    player.max += 8;
    player.hp = Math.min(player.max, player.hp + 28);
    player.shotDamage += 4;
    player.energy = 100;
    applyTalents();
    toast(`LEVEL ${player.level} · TALENT POINT +1 · PRESS T`);
    uiChanged('talents');
    burst(player.x, player.y, '#ffe08a', 24);
  }
}
export function newProgress() {
  return {
    discoveries: [],
    visited: ['forest'],
    waypoints: ['home'],
    events: { spore: 0, glass: 0, cinder: 0 },
    chests: 0,
    claimed: [],
    bosses: [],
    voidWins: 0,
    arenaBest: 0,
  };
}
export function progress() {
  return curSlot?.progress || newProgress();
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
  return Math.min(0.24, Object.values(gear).filter((it) => it?.rarity === 'Legendary').length * 0.04);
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
  if (state.shopOpen || !state.started || state.dead || state.won || blood.state === 'summoning') return;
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
