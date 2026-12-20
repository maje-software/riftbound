// Warrior: fights up close. Cleave (with a wave every third swing), Earthshatter, War Banner, Second Wind, Charge.
import { groundPoint, canReach } from '../../combat/altitude.js';
import { burst } from '../../core/events.js';
import { segmentHitsCircle } from '../../core/math.js';
import { curSlot, player, state, stormZones } from '../../core/state.js';
import { flashFx, foesNear, push, shoot, strike, stun } from '../strike.js';
import { addZone } from '../zones.js';

export const warrior = [
  function cleave({ tal }) {
    const damage = (player.shotDamage + tal[0] * 7 + tal[2] * 5) * 0.72;
    for (const t of foesNear(player.x, player.y, 118, true, player, 'melee')) {
      const off = Math.atan2(t.y - player.y, t.x - player.x) - player.face;
      if (Math.cos(off) > 0.35) strike(t, damage, 0);
    }
    flashFx('cleave', player.x, player.y, 118, 0.22, { face: player.face, side: player.swingSide });
    player.combo = ((player.combo || 0) + 1) % 3;
    if (player.combo === 0)
      shoot(player.face, 520 + tal[1] * 45, {
        life: 0.75,
        r: 18,
        damage: damage * 0.8,
        skill: 0,
        bloodBlade: player.bloodWeapon,
      });
  },
  function earthshatter({ dx, dy, tal, power }) {
    addZone('quake', player.x, player.y, 54 + tal[0] * 8, 0.95, {
      dx,
      dy,
      reach: 380,
      done: 0,
      hit: [],
      damage: (20 + tal[1] * 8) * power,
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
    for (const t of foesNear(player.x, player.y, 95)) push(t, player.x, player.y, 70);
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
        strike(t, (20 + tal[2] * 8) * power, 4);
        stun(t, 0.8);
        push(t, x, y, 55);
      }
    }
    flashFx('charge', x, y, reach, 0.35, { z, face: Math.atan2(dy, dx) });
  },
];
