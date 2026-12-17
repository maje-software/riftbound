// Shadowstalker: strikes from stealth. Three knives, Smoke Bomb (stealth), Fan of Knives (poison), Blood Frenzy, Shadowstep.
import { player, state } from '../../core/state.js';
import { foeAtCursor, shoot, strike, stun } from '../strike.js';
import { addZone } from '../zones.js';

const OPENER = 2.5; // the first knives thrown out of the shadows
function vanish(seconds) {
  player.stealthUntil = state.time + seconds;
  player.opener = true;
}
export const shadowstalker = [
  function nightblades({ tal }) {
    const bonus = player.opener ? OPENER : 1;
    player.opener = false;
    player.stealthUntil = 0;
    for (const off of [-0.15, 0, 0.15])
      shoot(player.face + off, 640 + tal[1] * 45, {
        life: 0.72,
        r: 8,
        damage: (player.shotDamage + tal[0] * 7 + tal[2] * 5) * 0.3 * bonus,
        skill: 0,
        knife: true,
        bloodBlade: player.bloodWeapon && off === 0,
      });
  },
  function smokeBomb({ tal, power }) {
    addZone('smoke', player.x, player.y, 120 + tal[0] * 25, 3.5 + tal[2] * 0.5, { damage: (6 + tal[1] * 3) * power });
    player.inv = Math.max(player.inv, 0.5);
    vanish(3);
  },
  function fanOfKnives({ tal, power }) {
    const bonus = player.opener ? 1.6 : 1;
    player.opener = false;
    player.stealthUntil = 0;
    for (let i = 0; i < 16; i++)
      shoot(player.face + (i * Math.PI) / 8, 620, {
        life: 0.4 + tal[2] * 0.05,
        r: 9,
        damage: (8 + tal[1] * 4) * power * bonus,
        poison: (4 + tal[1] * 2) * power,
        poisonFor: 4 + tal[0],
        skill: 2,
        knife: true,
      });
  },
  function bloodFrenzy({ heal }) {
    heal(0.6);
    player.leechUntil = state.time + 6;
    player.frenzyUntil = state.time + 6; // Nightblades come back much faster (spells.js)
  },
  function shadowstep({ tal, power, move }) {
    const target = foeAtCursor(300 + tal[0] * 35);
    move();
    vanish(1.2);
    if (target) {
      strike(target, (18 + tal[2] * 8) * power * 1.2, 4);
      stun(target, 0.5);
    }
  },
];
