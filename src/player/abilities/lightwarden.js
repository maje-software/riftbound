// Lightwarden: a holy knight. Hammer of Light (arc that heals you), Judgement (seeking light that stuns), Consecration
// (ground that burns foes and heals allies), Holy Light (heals you and every ally near), Radiant Step (dash, shield).
import { alivePlayers } from '../../core/party.js';
import { burst } from '../../core/events.js';
import { player, state } from '../../core/state.js';
import { flashFx, foesNear, shoot, strike } from '../strike.js';
import { talentGives } from '../talents.js';
import { addZone } from '../zones.js';

// Heals another player (the host owns everyone's health); returns what it restored.
export function mendAlly(avatar, amount) {
  amount *= 1 + talentGives('healOthers') / 100;
  const restored = Math.min(amount, Math.max(0, avatar.max - avatar.hp));
  avatar.hp += restored;
  if (restored > 0) burst(avatar.x, avatar.y, '#ffe9a0', 10);
  return restored;
}
export const lightwarden = [
  function hammerOfLight({ tal }) {
    const damage = (player.shotDamage + tal[0] * 7 + tal[2] * 5) * 0.7;
    let hits = 0;
    for (const t of foesNear(player.x, player.y, 112)) {
      const off = Math.atan2(t.y - player.y, t.x - player.x) - player.face;
      if (Math.cos(off) > 0.3) {
        strike(t, damage, 0);
        hits++;
      }
    }
    // Each foe struck mends you a little (more with the second upgrade).
    if (hits) player.hp = Math.min(player.max, player.hp + Math.min(4, hits) * (1.5 + tal[1] * 1.2));
    flashFx('cleave', player.x, player.y, 112, 0.24, { face: player.face, side: player.swingSide, holy: true });
  },
  function judgement({ tal, power }) {
    shoot(player.face, 520, {
      life: 1.6,
      r: 12,
      homing: 4.2,
      holy: true,
      damage: (22 + tal[1] * 8) * power,
      stunFor: 0.9 + tal[2] * 0.3,
      skill: 1,
    });
  },
  function consecration({ tal, power }) {
    addZone('consecrate', player.x, player.y, 150 + tal[2] * 18, 6 + tal[0], {
      damage: (7 + tal[1] * 4) * power,
      mend: (4 + tal[1] * 2) * Math.max(1, power * 0.8),
    });
  },
  function holyLight({ heal }) {
    heal(1.1);
    // Allies within 340 get the same light (a healer's spell: the third upgrade reaches them too).
    for (const s of alivePlayers())
      if (s.avatar !== player && Math.hypot(s.avatar.x - player.x, s.avatar.y - player.y) < 340)
        mendAlly(s.avatar, 22 + s.avatar.max * 0.16);
    flashFx('shout', player.x, player.y, 340, 0.5, { holy: true });
  },
  function radiantStep({ tal, power, move }) {
    const x = player.x,
      y = player.y;
    move();
    for (const t of foesNear(x, y, 80)) strike(t, (12 + tal[2] * 8) * power, 4);
    player.barrier = Math.round(18 + tal[2] * 8 + player.max * 0.1);
    player.barrierUntil = state.time + 5;
    burst(player.x, player.y, '#ffe39a', 16);
  },
];
