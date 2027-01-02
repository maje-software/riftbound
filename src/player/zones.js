// Ground effects of abilities: Earthshatter, War Banner, Bone Graves, Rain of Arrows, Meteor, Smoke Bomb.
import { tagInk, touchInk } from '../quests/callings.js';
import { patrolField, trial } from './patrolCombat.js';
import { elementHit } from '../combat/elements.js';
import { supportAlly } from './assists.js';
import { quenchArea, smashArea } from '../world/breakables.js';
import { burst, gameSfx, shakeAtLeast } from '../core/events.js';
import { alivePlayers, ownerOf } from '../core/party.js';
import { closeEnough, canReach, groundPoint } from '../combat/altitude.js';
import { asPlayer, curSlot, player, state, stormZones } from '../core/state.js';
import { eidOf } from '../core/ids.js';
import { foesNear, practiceFoes, push, slow, strike, stun } from './strike.js';

export function addZone(style, x, y, radius, duration, extra) {
  // A banner or meteor stays on the chosen surface after its caster walks away.
  const point = groundPoint(x, y, player);
  const z = { pid: curSlot.id, style, ...point, radius, duration, age: 0, tickIn: 0, ...extra };
  if (curSlot.patrol && (style === 'banner' || style === 'meteor')) z[trial] = curSlot.patrol;
  tagInk(z);
  stormZones.push(z);
}
const ZONES = {
  // Eruptions running away from the warrior, one every 64 units as far as it reaches.
  quake(z) {
    const cast = {};
    while (!z.stopped && (z.done + 1) * 64 <= z.reach && z.age >= 0.06 + z.done * 0.09) {
      const n = z.done + 1,
        x = z.x + z.dx * n * 64,
        y = z.y + z.dy * n * 64,
        next = groundPoint(x, y, z);
      // Propagate over slopes one eruption at a time, stopping at the first wall or cliff.
      const previous = n === 1 ? z : groundPoint(x - z.dx * 64, y - z.dy * 64, z);
      if (!canReach(previous, next, 'area')) {
        z.stopped = true;
        break;
      }
      z.done++;
      touchInk(z, next);
      smashArea(next, z.radius, 2);
      for (const t of practiceFoes(x, y, z.radius, true, next)) {
        if (z.hit.includes(eidOf(t))) continue;
        z.hit.push(eidOf(t));
        elementHit(t, z.damage, 1, 'impact', 'cast', cast);
        stun(t, z.stun);
      }
      burst(x, y, '#d8a868', 7);
      gameSfx('slam');
    }
  },
  // Allies inside hit harder and take less; foes inside are battered once a second.
  banner(z) {
    for (const s of alivePlayers()) {
      if (!closeEnough(z, s.avatar, z.radius, 'area')) continue;
      supportAlly(s.avatar);
      s.avatar.bannerUntil = state.time + 0.25;
    }
    if (!due(z, 1)) return;
    touchInk(z);
    if (z[trial]) patrolField(z);
    for (const t of foesNear(z.x, z.y, z.radius, true, z)) strike(t, z.damage, 2);
  },
  // Skeletal hands hold everything that isn't a boss.
  graves(z) {
    if (!due(z, 0.5)) return;
    touchInk(z);
    for (const t of practiceFoes(z.x, z.y, z.radius, true, z)) {
      strike(t, z.damage, 1, 'cast');
      stun(t, 0.6);
    }
  },
  // Arrows fall all over the circle, a volley every 0.4 s.
  arrows(z) {
    if (!due(z, 0.4)) return;
    touchInk(z);
    quenchArea(z, z.radius);
    if (!z.battered) {
      smashArea(z, z.radius, 2);
      z.battered = true;
    }
    for (const t of practiceFoes(z.x, z.y, z.radius, true, z)) elementHit(t, z.damage * 0.4, 1, 'water', 'cast');
  },
  meteor(z) {
    if (z.age < z.delay) return;
    if (!z.landed) {
      z.landed = true;
      touchInk(z);
      if (z[trial]) patrolField(z);
      smashArea(z, z.radius, 2, true);
      z.tickIn = 1;
      for (const t of foesNear(z.x, z.y, z.radius, true, z)) {
        elementHit(t, z.damage, 2, 'fire');
        push(t, z.x, z.y, 45);
      }
      burst(z.x, z.y, '#ffb45e', 30);
      gameSfx('meteor');
      shakeAtLeast(9);
    } else if (due(z, 1)) for (const t of foesNear(z.x, z.y, z.radius * 0.75, true, z)) strike(t, z.burn, 2);
  },
  smoke(z) {
    if (!due(z, 0.5)) return;
    for (const t of foesNear(z.x, z.y, z.radius, true, z)) {
      strike(t, z.damage, 1);
      slow(t, 0.8);
    }
  },
};
let zoneDt = 0;
function due(z, every) {
  z.tickIn -= zoneDt;
  if (z.tickIn > 0) return false;
  z.tickIn += every;
  return true;
}
export function updateZones(dt) {
  zoneDt = dt;
  for (let i = stormZones.length - 1; i >= 0; i--) {
    const z = stormZones[i];
    z.age += dt;
    const owner = ownerOf(z);
    if (owner) asPlayer(owner, () => ZONES[z.style]?.(z));
    if (!owner || z.age >= z.duration) stormZones.splice(i, 1);
  }
}
