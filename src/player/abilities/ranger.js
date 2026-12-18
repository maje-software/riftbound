// Ranger: a hunter with a bow and a wolf. Aimed Shot (fast, heavy arrow; the wolf goes for its target), Rain of Arrows
// (at the cursor), Call Wolf, Survival Instinct (heal, run faster), Tumble Shot (roll forward, loose a fan).
import { player, state } from '../../core/state.js';
import { summon } from '../minions.js';
import { aimPoint, shoot } from '../strike.js';
import { addZone } from '../zones.js';

export const wolfDamage = (tal, power) => (8 + tal[1] * 5) * power;
export const ranger = [
  function aimedShot({ tal }) {
    shoot(player.face, 820 + tal[1] * 45, {
      life: 1.05,
      r: 8,
      arrow: true,
      damage: (player.shotDamage + tal[0] * 7 + tal[2] * 5) * 1.05,
      skill: 0,
      bloodBlade: player.bloodWeapon,
    });
  },
  function rainOfArrows({ tal, power }) {
    const at = aimPoint(560);
    addZone('arrows', at.x, at.y, 120 + tal[0] * 20, 3 + tal[2] * 0.6, { damage: (10 + tal[1] * 5) * power });
  },
  function callWolf({ tal, power }) {
    // One wolf (two with the third upgrade); it stays for a long hunt.
    summon('wolf', 1, 40 + tal[0] * 10, wolfDamage(tal, power), 1 + tal[2]);
  },
  function survivalInstinct({ heal }) {
    heal(0.9);
    player.instinctUntil = state.time + 4; // runs 25 % faster (player/movement.js)
  },
  function tumbleShot({ tal, power, move }) {
    move();
    for (let i = -2; i <= 2; i++)
      shoot(player.face + i * 0.16, 700, { life: 0.7, r: 7, arrow: true, damage: (9 + tal[2] * 6) * power, skill: 4 });
  },
];
