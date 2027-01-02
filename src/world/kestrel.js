// The Kestrel Bell shares its ruins, forge and cable across the world. Each hero carries their own resonators.
import { DEEP } from '../core/constants.js';

export const tower = { x: 5370, y: 15360 };
export const forge = { x: tower.x, y: tower.y + DEEP };
export const landing = { x: 5370, y: 15870 };
export const LIFT_TIME = 1.4;
const fresh = { bell: false, forge: false, lift: false, site: 0, bank: 0 };
const live = { rung: -1, depart: -1, south: false, won: -1 };
export const kestrel = { ...fresh, ...live };
const offsets = [0, -60, 60, -120, 120, -180, 180, -240, 240, -300, -360];
const validOffset = (i) => Number.isInteger(i) && i >= 0 && i < offsets.length;
export function validKestrel(k) {
  return (
    !!k &&
    validOffset(k.site) &&
    validOffset(k.bank) &&
    ['bell', 'forge', 'lift'].every((key) => typeof k[key] === 'boolean') &&
    (!k.lift || (k.bell && k.forge))
  );
}
export function saveKestrel() {
  const { bell, forge, lift, site, bank } = kestrel;
  return { bell, forge, lift, site, bank };
}
function place() {
  forge.x = tower.x = 5370 + offsets[kestrel.site];
  landing.x = 5370 + offsets[kestrel.bank];
}
export function readKestrel(delta) {
  Object.assign(kestrel, delta);
  place();
}
// Do this after scenery and earlier buildings have loaded. Pristine sites have priority, never clear a player structure.
export function setupKestrel(clear, saved) {
  Object.assign(kestrel, fresh, live);
  if (validKestrel(saved)) Object.assign(kestrel, saved);
  else {
    const choose = (dest, other, first = 0) => {
      for (const radius of [36, 20])
        for (let i = 0; i < offsets.length; i++) {
          const n = (first + i) % offsets.length,
            x = 5370 + offsets[n];
          if (clear(x, dest.y, radius) && (!other || clear(x, other.y, radius))) return n;
        }
      return first;
    };
    kestrel.site = choose(tower, forge);
    kestrel.bank = choose(landing, null, kestrel.site);
  }
  place();
}
export function nearKestrel(x, y) {
  return [tower, landing, forge].some((p) => Math.abs(x - p.x) < 54 && Math.abs(y - p.y) < 54);
}
export function liftPosition(now) {
  const q = kestrel.depart < 0 ? 1 : Math.min(1, Math.max(0, (now - kestrel.depart) / LIFT_TIME));
  const f = q * q * (3 - 2 * q),
    t = kestrel.south ? f : 1 - f;
  return { x: tower.x + (landing.x - tower.x) * t, y: tower.y + (landing.y - tower.y) * t, rise: 192 * t * (1 - t) };
}

// Resonators left unused survive a reload. One weapon and at most one lift contribution per hero.
export function validRinger(r) {
  return (
    !!r &&
    (r.route === undefined || ['ridge', 'rope', 'deck'].includes(r.route)) &&
    Number.isSafeInteger(r.wins) &&
    r.wins >= 0 &&
    ['bell', 'forge', 'landing', 'weapon', 'lift'].every((k) => typeof r[k] === 'boolean') &&
    Number(r.weapon) + Number(r.lift) <= r.wins
  );
}
export const resonators = (r) => Math.min(r.wins - Number(r.weapon) - Number(r.lift), Number(!r.weapon) + Number(!kestrel.lift));
