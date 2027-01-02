// Only the host's successful signature cast can release a seal. Use the same owner, collision and lifespan rules as spells.
import { curSlot, gear, minions, player, state } from '../core/state.js';
import { progress } from '../core/record.js';
import { heightOf } from '../combat/altitude.js';
import { engraving } from '../items/sealPlans.js';
import { loadShot, weaponSignature } from '../items/loadout.js';
import { addZone } from './zones.js';
import { summon } from './minions.js';
import { flashFx } from './strike.js';
import { sealPulse } from './abilities/hemomancer.js';

function extend(field, seconds) {
  player[field] = Math.max(player[field] || 0, state.time + seconds);
}
function barrier(percent) {
  if (!percent) return;
  const before = player.barrierUntil > state.time ? player.barrier || 0 : 0;
  player.barrier = Math.max(before, (player.max * percent) / 100);
  extend('barrierUntil', 5);
}

export function answerSeal(at) {
  const s = progress().classSeal;
  const id = player.classId;
  if (!s || player.hp <= 0 || (gear.trinket?.classSeal !== id && gear.trinket2?.classSeal !== id)) return;
  const { stage, cut } = s;
  const { amount } = engraving(id, stage, cut);
  const power = player.shotDamage;
  let target = player;
  switch (id) {
    case 'warrior':
      extend(cut ? 'parryUntil' : 'riposteUntil', amount);
      break;
    case 'ranger':
      if (cut) {
        extend('instinctUntil', amount);
        for (const m of minions)
          if (m.pid === curSlot.id && m.kind === 'wolf' && m.life > 0) m.hunt = Math.max(m.hunt || 0, amount);
      } else {
        addZone('arrows', at.x, at.y, 110, amount, {
          seal: true,
          damage: power * 0.42,
          ammo: loadShot(gear.mainhand?.weapon).ammo,
          finish: weaponSignature(gear.mainhand, id),
        });
      }
      break;
    case 'shadowstalker':
      if (cut) {
        addZone('smoke', player.x, player.y, 108, amount, { seal: true, damage: power * 0.12 });
        extend('smokeRush', amount);
      } else {
        player.edges = Math.min(5, (player.edgeUntil > state.time ? player.edges || 0 : 0) + amount);
        extend('edgeUntil', 10);
        state.skillCooldowns[4] = Math.max(0, state.skillCooldowns[4] - amount);
      }
      break;
    case 'mage':
      if (cut) {
        state.skillCooldowns[4] = 0;
        barrier(amount);
      } else {
        addZone('meteor', at.x, at.y, 115, 1.8, { seal: true, delay: 0.85, damage: (power * amount) / 100, burn: 0 });
      }
      break;
    case 'necromancer':
      if (cut) {
        extend('leechUntil', amount);
        let allies = 0;
        for (const m of minions) if (m.pid === curSlot.id && m.life > 0) allies++;
        barrier(Math.min(5, allies) * 3);
      } else summon('wraith', 'reliquary', 1, amount, power * 0.14, 1);
      break;
    case 'hemomancer':
      target = sealPulse(cut, amount) || player;
      break;
  }
  flashFx('sealCut', target.x, target.y, 64, 0.85, {
    emblem: id,
    reverse: !!cut,
    tempered: stage === 3,
    z: heightOf(target),
    pid: curSlot.id,
  });
}
