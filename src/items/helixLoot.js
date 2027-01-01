// The encounter calls these in the recipient's asPlayer context. Patterns attune to that hero on the host.
import { gameSfx, toast } from '../core/events.js';
import { unlockEclipse } from '../player/mounts.js';
import { progress } from '../player/progress.js';
import { awardTreasure, bossFell, grantPattern } from './gear.js';
import { guardianFind } from './raidTreasures.js';
import { grantCurrency } from './loot.js';

function pattern(equipSlot, name, icon, stats, lore, rarity = 'Epic') {
  return { equipSlot, name, icon, stats, lore, rarity };
}

export const engineRelics = [
  pattern('shoulders', 'Kestrel’s Pinions', '▲', { attack: 14, haste: 8, vitality: 29 }, 'The feathers hum before a storm.'),
  pattern('hands', 'Molt’s Crucible', '✊', { attack: 22, defense: 12, crit: 6 }, 'There is still a handprint in the slag.'),
  pattern('ring', 'Prism of the Twins', '◌', { crit: 10, haste: 6, damage: 7 }, 'Each facet carries a different reflection.'),
  pattern('neck', 'Cantor’s Voice Coil', '◇', { damage: 9, healing: 15, vitality: 38 }, 'The last note takes a century to fade.'),
  pattern('head', 'The Gardener’s Trellis', '♜', { vitality: 49, attack: 17, leech: 4 }, 'The tiny spiders keep the ivy alive.'),
  pattern(
    'chest',
    'Janus’s Paradox',
    '⬟',
    { vitality: 72, attack: 21, defense: 18, haste: 9 },
    'A scar in the plate closes just before the blade strikes.',
    'Legendary',
  ),
  pattern(
    'mainhand',
    'God Machine',
    '⚔',
    { attack: 69, damage: 14, haste: 12, crit: 9 },
    'It remembers every weapon raised against the Engine.',
    'Legendary',
  ),
  pattern(
    'trinket',
    'ORISON’s Heart',
    '✧',
    { vitality: 56, damage: 12, haste: 9, reduction: 5 },
    'One pulse for each of the three bodies. They beat together.',
    'Legendary',
  ),
];

export const voidRelic = pattern(
  'ring',
  'The Sound of Nothing',
  '◉',
  { damage: 12, crit: 10, leech: 4, vitality: 36 },
  'In the moment between two heartbeats, something answers.',
  'Legendary',
);
export function bindShard(i, count) {
  const p = progress();
  if (p.voidSeals & (1 << i)) return;
  p.voidSeals = (p.voidSeals || 0) | (1 << i);
  const reward = p.voidSeals === (1 << count) - 1 ? give(voidRelic).toUpperCase() : 'VOID SHARD BOUND';
  toast(reward + ' · +' + grantCurrency('coin', 375) + ' GOLD');
  gameSfx('loot');
}
export const cacheRelics = [
  pattern(
    'legs',
    'Slipstream Sabatons',
    '♟',
    { vitality: 27, haste: 7, defense: 8 },
    'Magnetic soles grip the underside of a skyship.',
  ),
  pattern(
    'chest',
    'Foundry Carapace',
    '⬟',
    { vitality: 41, defense: 11, reduction: 3 },
    'The oldest workers cast these shells themselves.',
  ),
  pattern('neck', 'Lens of the Relay', '◇', { attack: 11, haste: 8, crit: 5 }, 'A beam of light has been trapped within.'),
  pattern('trinket', 'Choirbox', '✧', { healing: 14, vitality: 34, damage: 7 }, 'Turn the key and a mechanical bird bows.'),
  pattern(
    'ring',
    'Seed Vault Seal',
    '◌',
    { leech: 3, attack: 11, vitality: 26 },
    'The last living root on the station lies under the glass.',
  ),
  pattern('cloak', 'Yesterday’s Wake', '◈', { vitality: 29, damage: 8, crit: 7 }, 'The hem moves a heartbeat late.'),
];

function give(pattern) {
  return grantPattern(pattern, pattern.rarity).name;
}
export function helixLoot(deck) {
  const final = deck === 6;
  const gold = grantCurrency('coin', final ? 2000 : 280 + 80 * deck);
  const reward = give(engineRelics[deck]);
  if (!final) {
    toast(reward.toUpperCase() + ' · +' + gold + ' GOLD');
    awardTreasure(guardianFind[deck]);
    return;
  }
  const first = bossFell('orison');
  const heart = give(engineRelics[7]);
  const mount = unlockEclipse();
  toast(reward.toUpperCase() + ' · ' + heart.toUpperCase() + ' · +' + gold + ' GOLD' + (mount ? ' · ECLIPSE STRIDER' : ''));
  if (!first) awardTreasure(guardianFind[deck]);
}

export function salvage(i) {
  const gold = grantCurrency('coin', 150 + 30 * i);
  const { bosses } = progress();
  // Keep a personal first-find stamp alongside the other discoveries. Only bossIds count as victories.
  const stamp = 'helix-cache-' + i;
  const first = !bosses.includes(stamp);
  if (first) bosses.push(stamp);
  toast((first ? give(cacheRelics[i]).toUpperCase() : 'SALVAGE') + ' · +' + gold + ' GOLD');
  gameSfx('loot');
}
