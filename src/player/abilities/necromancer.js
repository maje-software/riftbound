// Necromancer: commands the dead. Soulbolt (homing, marks a target for the minions), Bone Graves, Raise Dead,
// Soul Harvest, Grave Pact (a slowing blast and a wraith).
import { brush } from '../../quests/callings.js';
import { elementHit } from '../../combat/elements.js';
import { quenchArea } from '../../world/breakables.js';
import { player, skills, state } from '../../core/state.js';
import { summon } from '../minions.js';
import { classShot, flashFx, foesNear, shoot, slow, strike } from '../strike.js';
import { addZone } from '../zones.js';

const minionDamage = (tal, power) => (6 + tal[1] * 4) * power;
export const necromancer = [
  function soulbolt({ tal, scenery }) {
    shoot(player.face, 400 + tal[1] * 45, {
      life: 1.7,
      r: 10,
      homing: 3.4,
      damage: player.shotDamage + tal[0] * 7 + tal[2] * 5,
      skill: 0,
      [classShot]: true,
      ...(scenery ? { site: scenery.id, homing: 0 } : {}),
      bloodBlade: player.bloodWeapon,
    });
  },
  function boneGraves({ tal, power, at }) {
    addZone('graves', at.x, at.y, 100 + tal[0] * 22, 2.6 + tal[2] * 0.5, { damage: (8 + tal[1] * 4) * power });
  },
  function raiseDead({ tal, power }) {
    summon('skeleton', 'dead', 2 + tal[2], 25 + tal[0] * 5, minionDamage(tal, power), 3 + tal[2]);
    flashFx('raise', player.x, player.y, 80, 0.7);
  },
  function soulHarvest({ heal, power }) {
    brush('harvest', player, 240);
    const prey = foesNear(player.x, player.y, 240).slice(0, 6);
    for (const t of prey) strike(t, 11 * power, 3);
    flashFx('harvest', player.x, player.y, 240, 0.5, { to: prey.map((t) => [Math.round(t.x), Math.round(t.y)]) });
    heal(0.55 + prey.length * 0.22);
    player.leechUntil = state.time + 4;
  },
  function pact({ tal, power, at }) {
    const { x, y } = at;
    summon('wraith', 'pact', 1, 6 + tal[2] * 2, minionDamage(skills[2].talents, power) * 1.1, 2, x, y);
    brush('pact', at, 148);
    quenchArea(at, 148);
    for (const e of foesNear(x, y, 148, false, at)) {
      slow(e, 3 + tal[1]);
      elementHit(e, player.shotDamage * 0.82, 4, 'frost');
    }
    flashFx('crest', x, y, 148, 0.62, { arms: 7, color: '#51eeaa' });
  },
];
