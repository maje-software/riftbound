// Ranger: a hunter with a bow and a wolf. Aimed Shot (fast, heavy arrow; the wolf goes for its target), Rain of Arrows
// (at the cursor), Call Wolf, Survival Instinct (heal, run faster), Barbed Volley (pin a group).
import { curSlot, mouseWorld, player, state } from '../../core/state.js';
import { summon } from '../minions.js';
import { shoot, foesNear, strike, stun, slow, flashFx } from '../strike.js';
import { addZone } from '../zones.js';

export const wolfDamage = (tal, power) => (8 + tal[1] * 5) * power;
// Nock on the host. Keep facing fixed through release, including when the archer strafes.
export function releaseArrow() {
  const q = curSlot.drawnArrow;
  if (!q || state.time < q.at) return;
  curSlot.drawnArrow = null;
  if (player.tp !== q.tp || state.time - q.at > 0.3 || player.mount || player.alt > 0) return;
  shoot(q.aim, q.speed, q.shot, q.cursor);
}
export const ranger = [
  function aimedShot({ tal }) {
    player.bowAt = state.time;
    player.bowAim = player.face;
    curSlot.drawnArrow = {
      at: state.time + 0.12,
      tp: player.tp,
      aim: player.face,
      cursor: { ...mouseWorld },
      speed: 820 + tal[1] * 45,
      shot: {
        life: 1.05,
        r: 8,
        arrow: true,
        damage: (player.shotDamage + tal[0] * 7 + tal[2] * 5) * 1.05,
        skill: 0,
        bloodBlade: player.bloodWeapon,
      },
    };
  },
  function rainOfArrows({ tal, power, at }) {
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
  function briar({ tal, power, at }) {
    const { x, y } = at;
    for (const e of foesNear(x, y, 135 + tal[0] * 24, false, at)) {
      strike(e, (18 + tal[2] * 6) * power, 4);
      stun(e, 1.4 + tal[1] * 0.55);
      slow(e, 4);
    }
    flashFx('crest', x, y, 135 + tal[0] * 24, 0.67, { color: '#dde98a', arms: 13 });
  },
];
