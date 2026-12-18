// Weapon arts and the two final branches in each spell tree. The host owns costs, upgrades and hits.
import { gear, player, state, skills } from '../core/state.js';
import { toast, burst, gameSfx, uiChanged } from '../core/events.js';
import { airborne } from './flight.js';
import { dismount } from './mounts.js';
import { flashFx, foesNear, shoot, strike, stun, slow } from './strike.js';
import { blood } from '../encounters/blood.js';
import { voidEncounter } from '../encounters/null.js';
import { encounterActive } from '../encounters/rules.js';

export const weapons = [
  { id: 'axe', name: 'Coalbreaker', art: 6, stats: { attack: 12, vitality: 6 }, rarity: 'Rare', cost: { coin: 6, hide: 2 } },
  { id: 'bow', name: 'Galestring', art: 9, stats: { attack: 10, crit: 6 }, rarity: 'Rare', cost: { coin: 9, bone: 2 } },
  {
    id: 'staff',
    name: 'Tideglass Spire',
    art: 7,
    stats: { attack: 13, haste: 5 },
    rarity: 'Epic',
    cost: { coin: 16, frostCrystal: 2 },
  },
  {
    id: 'knives',
    name: 'Blackthorn Twins',
    art: 8,
    stats: { attack: 11, crit: 7 },
    rarity: 'Epic',
    cost: { coin: 16, bone: 5, hide: 3 },
  },
  { id: 'hammer', name: 'Bell of the Drowned', art: 10, stats: { attack: 16, vitality: 12, defense: 5 }, rarity: 'Legendary' },
];
export const arts = {
  sword: ['Rift cut', 'Fire a cutting wave that bursts on hit.', 5, 5],
  axe: ['Furnace spin', 'Smash every foe within 165 and stun for 1 s.', 6, 7],
  bow: ['Gale volley', 'Loose five arrows in a tight fan.', 9, 6],
  staff: ['Starfall', 'Three seeking orbs explode in a 92 radius.', 7, 8],
  knives: ['Night venom', 'Throw seven poisoned knives in a wide arc.', 8, 7],
  hammer: ['Death knell', 'Slam a 220 radius. Stun foes and recover up to 18% health.', 10, 10],
  skull: ['Soul flare', 'Fire a seeking bolt that poisons its target.', 11, 5],
};
export const weaponType = (it) =>
  Object.hasOwn(arts, it?.weapon)
    ? it.weapon
    : { gear_origin_mage: 'staff', gear_origin_shadowstalker: 'knives', gear_origin_necromancer: 'skull' }[it?.id] || 'sword';
export const weaponArt = () => arts[weaponType(gear.mainhand)];
export const weaponBase = (w) => ({ equipSlot: 'mainhand', weapon: w.id, icon: '⚔', name: w.name, stats: w.stats });
export function useArt() {
  if (
    !state.started ||
    state.dead ||
    state.won ||
    state.shopOpen ||
    state.talentsPaused ||
    airborne() ||
    blood.state === 'summoning' ||
    voidEncounter.state === 'summoning'
  )
    return;
  const k = weaponType(gear.mainhand),
    [name, , , cd] = arts[k];
  if ((player.artReady || 0) > state.time) return;
  if (player.energy < 14) return toast('NEED 14 EMBER');
  if (player.mount || player.mounting > 0) dismount();
  player.artReady = state.time + cd;
  player.energy -= 14;
  player.swordSwing = 0.24;
  player.swordAim = player.face;
  player.swingSide *= -1;
  const d = player.shotDamage;
  if (k === 'hammer' || k === 'axe') {
    const r = k === 'axe' ? 165 : 220;
    const group = foesNear(player.x, player.y, r, false);
    flashFx('shout', player.x, player.y, r, 0.44);
    for (const t of group) {
      stun(t, k === 'axe' ? 1 : 1.65);
      strike(t, d * (k === 'axe' ? 1.65 : 2.15), 0);
    }
    if (k === 'hammer') player.hp = Math.min(player.max, player.hp + Math.min(3, group.length) * 0.06 * player.max);
    burst(player.x, player.y, k === 'axe' ? '#ff9c3e' : '#71ecff', 25);
    gameSfx('slam');
  } else {
    const shot = (off, mul, extras = {}) =>
      shoot(player.face + off, 670, { life: 1, r: 11, damage: d * mul, skill: 0, ...extras });
    if (k === 'bow') for (let i = -2; i <= 2; i++) shot(i * 0.115, 0.64, { knife: true });
    if (k === 'knives') for (let i = -3; i <= 3; i++) shot(i * 0.245, 0.52, { knife: true, poison: d * 0.24, poisonFor: 4 });
    if (k === 'staff') for (let i = -1; i <= 1; i++) shot(i * 0.42, 0.72, { splash: 92, homing: 4 });
    if (k === 'skull') shot(0, 1.35, { homing: 5, poison: d * 0.28, poisonFor: 4, r: 16 });
    if (k === 'sword') shot(0, 1.85, { splash: 128, r: 24, bloodBlade: true });
    gameSfx('iceslash');
  }
  toast(name.toUpperCase());
}
export const paths = [
  [
    ['Forked edge', 'Two side bolts for 22% attack.', 17],
    ['Kindling', 'Refund 2 Ember per cast.', 20],
  ],
  [
    ['Cold snap', 'Chill nearby enemies for 2 s.', 16],
    ['Aftershock', 'Shock nearby foes for 45% attack.', 22],
  ],
  [
    ['Convergence', 'Launch two seeking bolts for 42% attack.', 23],
    ['Quick ritual', 'Reduce this cooldown by 25%.', 24],
  ],
  [
    ['Last light', 'Restore another 8% of max HP.', 18],
    ['Reprisal', 'Remove 3 s from your weapon cooldown.', 6],
  ],
  [
    ['Ice trail', 'Stun enemies at departure for 1 s.', 21],
    ['Second stride', 'Reduce this cooldown by 30%.', 19],
  ],
];
export const spent = (sk) => sk.talents.reduce((a, b) => a + b, 0);
export const eligible = (sk, n) => !sk.path && spent(sk) >= 4 && sk.talents[1] > 0 && sk.talents[n === 1 ? 0 : 2] > 0;
export function specialise(i, n) {
  if (!Number.isInteger(i) || i < 0 || i >= skills.length || state.dead || !state.talentsPaused) return;
  const sk = skills[i];
  if (n === 0) {
    if (state.time - (player.foughtAt ?? -99) < 6 || encounterActive()) return toast('LEAVE COMBAT TO RESET TALENTS');
    sk.points += spent(sk) + (sk.path ? 1 : 0);
    sk.talents = [0, 0, 0];
    sk.path = 0;
  } else {
    if (![1, 2].includes(n) || sk.points <= 0 || !eligible(sk, n)) return;
    sk.path = n;
    sk.points--;
    toast(paths[i][n - 1][0].toUpperCase() + ' LEARNED');
  }
  uiChanged('talents');
  uiChanged('skills');
}
export function extraCast(i, path, x, y) {
  if (!path) return;
  if (i === 0 || i === 2) {
    if (path === 1)
      for (const a of [-0.32, 0.32])
        shoot(player.face + a, 580, {
          life: 0.84,
          r: 7,
          skill: i,
          damage: player.shotDamage * (i === 0 ? 0.22 : 0.42),
          homing: i === 2 ? 5 : 0,
        });
    else if (i === 0) player.energy = Math.min(100, player.energy + 2);
    else state.skillCooldowns[i] *= 0.75;
  }
  if (i === 1) {
    for (const t of foesNear(x, y, 180, false))
      if (path === 1) slow(t, 2);
      else strike(t, player.shotDamage * 0.45, 1);
    flashFx('arcane', x, y, 180, 0.29);
  }
  if (i === 3) {
    if (path === 1) player.hp = Math.min(player.max, player.hp + player.max * 0.08);
    else player.artReady = Math.max(state.time, (player.artReady || 0) - 3);
  }
  if (i === 4) {
    if (path === 1) {
      for (const t of foesNear(x, y, 108, false)) stun(t, 1);
      flashFx('arcane', x, y, 108, 0.35);
    } else state.skillCooldowns[i] *= 0.7;
  }
}
