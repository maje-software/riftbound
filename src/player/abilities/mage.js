// Mage: area magic from a distance. Arcane Bolt (splash), Deep Freeze, Meteor, Arcane Ward (shield), Blink.
import { brush, crossRing } from '../../quests/callings.js';
import { patrolFreeze } from '../patrolCombat.js';
import { heightOf } from '../../combat/altitude.js';
import { elementHit } from '../../combat/elements.js';
import { quenchArea } from '../../world/breakables.js';
import { curSlot, player, state } from '../../core/state.js';
import { classShot, flashFx, foesNear, practiceFoes, shoot, slow, stun } from '../strike.js';
import { addZone } from '../zones.js';

export const deepFreezeRadius = (tal) => (115 + tal[0] * 25) * 1.3;

export const mage = [
  function arcaneBolt({ tal, scenery }) {
    shoot(player.face, 560 + tal[1] * 45, {
      life: 1.3,
      r: 10,
      splash: 62,
      damage: (player.shotDamage + tal[0] * 7 + tal[2] * 5) * 1.24,
      skill: 0,
      [classShot]: true,
      ...(scenery ? { site: scenery.id, homing: 0 } : {}),
      bloodBlade: player.bloodWeapon,
    });
  },
  function deepFreeze({ tal, power }) {
    const radius = deepFreezeRadius(tal);
    if (curSlot.patrol) patrolFreeze(radius);
    brush('freeze', player, radius);
    quenchArea(player, radius);
    for (const t of practiceFoes(player.x, player.y, radius)) {
      elementHit(t, (18 + tal[1] * 8) * power, 1, 'frost', 'cast');
      stun(t, 1.2 + tal[2] * 0.25);
      slow(t, 3 + tal[2] * 0.5);
    }
    flashFx('frost', player.x, player.y, radius, 0.55);
  },
  function meteor({ tal, power, at }) {
    addZone('meteor', at.x, at.y, 150 + tal[2] * 18, 4 + tal[0], {
      delay: 0.85,
      damage: (64 + tal[1] * 15) * power,
      burn: (9 + tal[1] * 3) * power,
    });
  },
  function arcaneWard({ heal, tal }) {
    heal(0.55);
    player.barrier = Math.round(30 + tal[0] * 12 + player.max * 0.18);
    player.barrierUntil = state.time + 10;
  },
  function blink({ tal, power, move }) {
    const blast = (at) => {
      const radius = 85 + tal[2] * 10;
      quenchArea(at, radius);
      for (const t of foesNear(at.x, at.y, radius, true, at)) {
        elementHit(t, (15 + tal[2] * 8) * power, 4, 'frost');
        slow(t, 2);
      }
      flashFx('frost', at.x, at.y, radius, 0.4, { z: heightOf(at) });
    };
    blast(player); // a burst of frost where you were, and another where you appear
    const from = { x: player.x, y: player.y, z: heightOf(player), surfaceId: player.surfaceId };
    const to = move();
    blast(to);
    crossRing(from, to);
  },
];
