// Host-side elemental combinations. Only the enemy's expiry clocks and short impact effects cross the wire.
import { pocketAt } from '../core/constants.js';
import { state } from '../core/state.js';
import { gameSfx } from '../core/events.js';
import { canHit } from '../player/combat.js';
import { flashFx, foesNear, strike } from '../player/strike.js';
import { footing } from '../world/footing.js';
import { onGround } from '../world/layers.js';
import { cows } from '../world/map.js';
import { regionAt } from '../world/regions.js';
import { inWater, onBridge } from '../world/rivers.js';
import { heightOf } from './altitude.js';

const duration = 4;

// Weather and attacks can both drench a creature. A short splash cannot shorten a longer storm.
export function soak(e, seconds = duration) {
  if (e.hp > 0 && !e.friend && !e.buried) e.soakedUntil = Math.max(e.soakedUntil || 0, state.time + seconds);
}

export function conductive(e) {
  if (e.soakedUntil > state.time) return true;
  if (!onGround(e) || e.surfaceId || e.alt > 0) return false;
  const location = pocketAt(e.x, e.y);
  if (location) return location === 'tide' && footing(e).ground === 'water';
  // Rivers are solid. Count the wet edge you can actually stand on, but never bridge decks or lava.
  if (!inWater(e.x, e.y, 52) || onBridge(e.x, e.y)) return false;
  const region = regionAt(e.x, e.y).id;
  return region !== 'cinder' && region !== 'ashfall';
}

// Snapshot the links before hitting. An impact can kill the conductor, end a fight or move the caster.
function links(e) {
  return foesNear(e.x, e.y, 218, false, e)
    .filter((t) => t !== e && conductive(t))
    .slice(0, 2);
}

function discharge(origin, nearby, damage, skill, source) {
  for (const t of nearby) {
    if (!canHit(t)) continue;
    const dx = t.x - origin.x,
      dy = t.y - origin.y;
    flashFx('conduction', origin.x, origin.y, Math.hypot(dx, dy), 0.34, {
      dx,
      dy,
      z: origin.z,
      endZ: heightOf(t),
    });
    // A secondary hit never starts another chain. Use the casting slot's damage, aggro and loot path.
    strike(t, damage * 0.45, skill, source);
  }
}

// Share a small cast object across a volley. Every wet target takes the bonus, only one emits a chain.
export function elementHit(e, amount, skill, element, source = skill, cast = null) {
  if (e.hp <= 0) return;
  if (!element || cows.includes(e)) return strike(e, amount, skill, source);
  if (!canHit(e)) return;
  const now = state.time;
  if (element === 'lightning' && conductive(e)) {
    if (cast?.chained) return strike(e, amount * 1.15, skill, source);
    const origin = { x: e.x, y: e.y, z: heightOf(e) },
      nearby = links(e);
    if (cast) cast.chained = true;
    flashFx('surge', e.x, e.y, 46, 0.42, { z: origin.z });
    strike(e, amount * 1.15, skill, source);
    discharge(origin, nearby, amount, skill, source);
    return;
  }
  if(element==='fire' && e.kind==='resident') e.scorched=now+duration;
  const chilled = e.rimeUntil > now;
  if ((element === 'fire' && chilled) || (element === 'frost' && e.emberUntil > now)) {
    // Spend both ingredients. This hit can't also re-prime the next pulse of the same spell.
    e.rimeUntil = e.emberUntil = 0;
    for (const t of foesNear(e.x, e.y, 122, false, e)) soak(t);
    flashFx('steam', e.x, e.y, 122, 0.74, { z: heightOf(e) });
    amount *= 1.35;
  } else if (element === 'impact' && chilled) {
    e.rimeUntil = 0;
    flashFx('shatter', e.x, e.y, 74, 0.55, { z: heightOf(e) });
    if (!cast?.cracked) gameSfx('iceSpike');
    if (cast) cast.cracked = true;
    amount *= 1.35;
  } else if (element === 'fire') e.emberUntil = now + duration;
  else if (element === 'frost') e.rimeUntil = now + duration;
  else if (element === 'water') soak(e);
  strike(e, amount, skill, source);
}
