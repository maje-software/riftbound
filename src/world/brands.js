// Each ward wakes one shared garrison. Every visitor can take the extinguished brand and claim one shroud.
import { player } from '../core/state.js';
import { burst, gameSfx, toast } from '../core/events.js';
import { enemies } from './map.js';
import { guardMob } from './sky.js';
import { progress } from '../player/progress.js';
import { grantPattern } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { citadel, wards } from './citadel.js';

const near = (q, r) => Math.hypot(player.x - q.x, player.y - q.y) < r;
const sentries = new Set();
const remaining = (q) => enemies.filter((e) => e.blackwakeGuard === q.bit && e.hp > 0).length;
const garrisons = [
  [
    ['caveCrawler', -154, 26, 315],
    ['caveCrawler', 128, -47, 315],
    ['crystalGolem', 0, 165, 710],
  ],
  [
    ['gloomSeer', -165, 64, 338],
    ['gloomSeer', 108, 74, 338],
    ['caveCrawler', -42, -147, 405],
  ],
  [
    ['crystalGolem', 125, 60, 986],
    ['gloomSeer', -130, 81, 342],
  ],
];
export function watchBrands() {
  if (!near(citadel, 2600)) return;
  for (const [i, q] of wards.entries()) {
    if (!near(q, 630) || sentries.has(q.bit) || progress().brands & q.bit) continue;
    sentries.add(q.bit);
    for (const [kind, dx, dy, hp] of garrisons[i]) {
      const tank = kind === 'crystalGolem';
      const e = guardMob(kind, q.x + dx, q.y + dy, hp, {
        blackwakeGuard: q.bit,
        respawnDelay: -1,
        damage: tank ? 28 : 19,
        ...(tank ? { r: 32, speed: 75 } : {}),
        ...(kind === 'gloomSeer' ? { range: 224, shotCd: 1.5 } : {}),
      });
      enemies.push(e);
    }
  }
}
const ward = () => wards.find((q) => near(q, 93));
const atHold = () => near(citadel, 108);
export function brandHint() {
  if (!near(citadel, 2100)) return '';
  const p = progress();
  if (atHold()) {
    if (p.blackwake) return 'E · READ THE KING’S EPITAPH';
    return p.brands === 7 ? 'E · CLAIM THE BLACKWAKE SHROUD' : 'E · INSPECT THE THREE SEALS';
  }
  const q = ward();
  if (!q) return '';
  if (p.brands & q.bit) return 'E · READ THE COLD BRAND';
  const left = remaining(q);
  return left
    ? 'BLACKWAKE · ' + left + ' GUARD' + (left === 1 ? '' : 'S') + ' REMAIN'
    : 'E · SEIZE THE BRAND OF ' + q.name.toUpperCase();
}
function where(p) {
  const n = wards.findIndex((q) => !(q.bit & p.brands));
  return n < 0 ? 'RETURN TO BLACKWAKE HOLD' : ['WEST · CINDER KILN', 'NORTHEAST · THE SILENT CAGE', 'SOUTH · WELL OF NAMES'][n];
}
export function takeBrand() {
  const p = progress();
  if (atHold()) {
    if (p.blackwake) return toast('HERE LIES THE LAST KING · THE FIRE REMEMBERS HIS NAME');
    if (p.brands !== 7) return toast('STEAL THREE BRANDS · ' + where(p));
    p.blackwake = true;
    grantPattern(
      {
        name: 'Blackwake Shroud',
        equipSlot: 'cloak',
        icon: '♜',
        stats: { vitality: 8, haste: 3, reduction: 2 },
        lore: 'It drinks the light of the three captive fires.',
      },
      'Rare',
    );
    grantCurrency('coin', 65);
    burst(citadel.x, citadel.y - 68, '#ffd986', 34);
    gameSfx('victory');
    return toast('BLACKWAKE SHROUD · +65 GOLD');
  }
  const q = ward();
  if (!q) return;
  if (p.brands & q.bit) return toast(p.blackwake ? 'THE FIRES ARE FREE' : where(p));
  watchBrands();
  if (remaining(q)) return toast('DEFEAT THE WARD GUARDS FIRST');
  p.brands = (p.brands || 0) | q.bit;
  gameSfx('bell' + wards.indexOf(q));
  burst(q.x, q.y - 40, q.colour, 18);
  const n = wards.filter((w) => w.bit & p.brands).length;
  toast(n + ' / 3 BRANDS · ' + where(p));
}
