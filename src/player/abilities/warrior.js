// Warrior: fights up close. Cleave (with a close finisher every third swing), Earthshatter, War Banner, Second Wind, Charge.
import { smashArea } from '../../world/breakables.js';
import { cue, wielded } from '../cues.js';
import { groundPoint, canReach } from '../../combat/altitude.js';
import { burst } from '../../core/events.js';
import { segmentHitsCircle } from '../../core/math.js';
import { curSlot, player, state, stormZones } from '../../core/state.js';
import { flashFx, foesNear, push, strike, stun } from '../strike.js';
import { addZone } from '../zones.js';

export const warrior = [
  function cleave({ tal }) {
    const count = player.comboUntil > state.time ? player.combo || 0 : 0;
    const riposte = player.riposteUntil > state.time;
    const finisher = count === 2 || riposte,
      radius = finisher ? 150 + tal[1] * 10 : 115;
    const damage = (player.shotDamage + tal[0] * 7 + tal[2] * 5) * (finisher ? 1.74 : 0.86);
    player.bladeTick = Math.max(player.bladeTick || 0, state.skillCooldowns[0] + 0.05);
    cue(0, { finisher });
    smashArea(player, radius, finisher ? 3 : wielded() === 'axe' ? 2 : 1, false, finisher ? null : player.face);
    let hit = false;
    for (const t of foesNear(player.x, player.y, radius, true, player, 'melee')) {
      const offset = Math.atan2(t.y - player.y, t.x - player.x) - player.face;
      if (!finisher && Math.cos(offset) < 0.14) continue;
      strike(t, riposte ? damage * 1.68 : damage * (hit ? 0.66 : 1), 0, riposte ? 'counter' : 0);
      hit = true;
      if (finisher && t.hp > 0) stun(t, 0.38);
    }
    flashFx('cleave', player.x, player.y, radius, finisher ? 0.4 : 0.24, {
      finisher,
      riposte: riposte && hit,
      face: player.face,
      side: player.swingSide,
    });
    if (riposte && hit) {
      player.riposteUntil = 0;
      burst(player.x, player.y, '#ffeaa2', 22);
    }
    player.combo = finisher ? 0 : count + 1;
    player.comboUntil = state.time + 3;
    if (finisher && hit) player.energy = Math.min(100, player.energy + 6);
  },
  function earthshatter({ dx, dy, tal, power }) {
    addZone('quake', player.x, player.y, 54 + tal[0] * 8, 0.95, {
      dx,
      dy,
      reach: 128,
      done: 0,
      hit: [],
      damage: (30 + tal[1] * 8) * power,
      stun: 0.9 + tal[2] * 0.3,
    });
  },
  function warBanner({ tal, power }) {
    for (let i = stormZones.length - 1; i >= 0; i--)
      if (stormZones[i].pid === curSlot.id && stormZones[i].style === 'banner') stormZones.splice(i, 1);
    addZone('banner', player.x, player.y, 190 + tal[2] * 18, 8 + tal[0], { damage: (6 + tal[1] * 4) * power });
    burst(player.x, player.y, '#ffb36b', 18);
  },
  function secondWind({ heal }) {
    heal(1.2, (player.max - player.hp) * 0.15);
    player.guardUntil = state.time + 5;
    player.parryUntil = state.time + 2;
    for (const t of foesNear(player.x, player.y, 118, false, player, 'melee')) stun(t, 0.55);
    flashFx('shout', player.x, player.y, 110, 0.4);
  },
  function charge({ dx, dy, tal, power, move }) {
    const { x, y, z, surfaceId } = player,
      from = { x, y, z, surfaceId };
    move();
    // Guests move on their own client. Both cases still test the entire impact line for cover.
    const reach = curSlot.remote ? (145 + tal[0] * 35) * 1.55 : Math.hypot(player.x - x, player.y - y);
    for (const t of foesNear(x, y, reach + 60, true, from)) {
      const along = Math.max(0, Math.min(reach, (t.x - x) * dx + (t.y - y) * dy));
      const contact = groundPoint(x + dx * along, y + dy * along, from);
      if (segmentHitsCircle(x, y, x + dx * reach, y + dy * reach, t.x, t.y, (t.r || 18) + 34) && canReach(contact, t, 'melee')) {
        strike(t, (23 + tal[2] * 8) * power + 0.45 * player.shotDamage, 4);
        stun(t, 0.8);
        push(t, x, y, 25);
        player.combo = 2;
        player.comboUntil = state.time + 3;
      }
    }
    flashFx('charge', x, y, reach, 0.35, { z, face: Math.atan2(dy, dx) });
  },
];
