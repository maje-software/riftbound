// XP, levels, talents, stats, quests and per-player progress.
import { clearControls } from '../core/actions.js';
import { addDamageNumber, burst, toast, uiChanged } from '../core/events.js';
import { baseStats, curSlot, gear, player, skills, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { frontierSites } from '../encounters/frontier.js';
import { tonicGives } from '../items/tonics.js';
import { faithGives } from './faith.js';
import { classOf, raceOf } from './origins.js';
import { discovered } from '../world/discoveries.js';
import { shards } from '../world/map.js';
import { regionAt, regions } from '../world/regions.js';

export const UNBURNT = 'Vestments of the Unburnt';
export const setPieces = (name) => Object.values(gear).filter((i) => i?.set === name).length;
export function statTotals() {
  const total = { ...baseStats };
  if (player.classId) {
    const c = classOf(),
      r = raceOf();
    total.defense += c.def + r.def;
    total.haste += c.haste;
    total.crit += c.crit + r.crit;
  }
  for (const item of Object.values(gear))
    if (item && item.stats) for (const [k, v] of Object.entries(item.stats)) total[k] = (total[k] || 0) + v;
  const abyss = setPieces('Covenant of the Abyss'),
    unburnt = setPieces(UNBURNT); // six pieces: +15% damage (player/combat.js)
  if (abyss >= 2) total.defense += 10;
  if (abyss >= 4) total.haste += 12;
  if (unburnt >= 2) total.defense += 14;
  if (unburnt >= 4) {
    total.haste += 15;
    total.crit += 8;
  }
  for (const k of ['defense', 'haste', 'crit']) total[k] += faithGives(k) + tonicGives(k);
  total.vitality = player.max;
  total.attack = player.shotDamage;
  return total;
}
export function statLine(stats) {
  const labels = { vitality: 'Vitality', attack: 'Attack', defense: 'Defense', haste: 'Haste', crit: 'Critical chance' };
  return (
    Object.entries(stats || {})
      .filter(([, v]) => v)
      .map(([k, v]) => `${labels[k] || k}: +${v}`)
      .join(' · ') || 'No stat bonuses'
  );
}
// Every kill gives experience directly (it is not loot): tougher enemies give more.
export function killXp(en, amount = Math.min(8, 1 + Math.floor((en.max || 0) / 70))) {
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
export function gainXp(amount) {
  player.xp += amount;
  while (player.xp >= player.nextXp) {
    player.xp -= player.nextXp;
    player.level++;
    player.nextXp += 2;
    player.max += 8;
    player.hp = Math.min(player.max, player.hp + 28);
    player.shotDamage += 4;
    player.energy = 100;
    toast(`LEVEL ${player.level} · EMBER BOLTS GROW STRONGER`);
    burst(player.x, player.y, '#ffe08a', 24);
  }
}
export function count() {
  return shards.filter((s) => s.got).length;
}
export function gainSkillXp(index, amount = 2) {
  const sk = skills[index];
  sk.xp += amount;
  while (sk.xp >= sk.next) {
    sk.xp -= sk.next;
    sk.level++;
    sk.next += 5;
    sk.points++;
    toast(`${sk.name.toUpperCase()} MASTERY ${sk.level} · TALENT POINT +1`);
    burst(player.x, player.y, '#ffe08a', 15);
  }
  uiChanged('skills');
}
export function spendTalent(i, j) {
  if (!Number.isInteger(i) || !Number.isInteger(j) || j < 0 || j > 2) return;
  const sk = skills[i];
  if (sk && sk.points > 0 && sk.talents[j] < 3) {
    sk.points--;
    sk.talents[j]++;
    uiChanged('talents');
    toast(`${sk.name} talent upgraded`);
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
    starfalls: 0,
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
      desc: 'Complete the Verdant Covenant dungeon (level 25–30).',
      goal: 1,
      value: () => +progress().bosses.includes('verdant'),
      xp: 200,
      coins: 120,
    },
    {
      id: 'explore',
      name: 'A World Beyond the Hollow',
      desc: 'Discover all nine regions.',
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
      id: 'warden',
      name: 'A Beacon Rekindled',
      desc: 'Defeat the Rift Warden.',
      goal: 1,
      value: () => +progress().bosses.includes('warden'),
      xp: 38,
      coins: 45,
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
      id: 'starfall',
      name: 'Fragments of the Falling Sky',
      desc: 'Complete three Starfalls.',
      goal: 3,
      value: () => progress().starfalls,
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
      desc: 'Discover all 24 ancient landmarks.',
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
  clearControls();
  uiChanged('openTalents');
}

export function closeTalents() {
  state.talentsPaused = false;
  clearControls();
  uiChanged('closeTalents');
}
