// Warrior: fights up close. Cleave (with a close finisher every third swing), Earthshatter, War Banner, Second Wind, Charge.
import { brush } from '../../quests/callings.js';
import { patrolCounter } from '../patrolCombat.js';
import { smashArea } from '../../world/breakables.js';
import { RATES } from '../buffs.js';
import { cue, wielded } from '../cues.js';
import { startCharge } from '../onslaught.js';
import { burst } from '../../core/events.js';
import { heavyFinisherBonus, twoHanded } from '../../items/loadout.js';
import { curSlot, gear, player, state, stormZones } from '../../core/state.js';
import { flashFx, foesNear, practiceFoes, strike, stun } from '../strike.js';
import { addZone } from '../zones.js';

export const warrior = [
  function cleave({ tal }) {
    const count = player.comboUntil > state.time ? player.combo || 0 : 0;
    const riposte = player.riposteUntil > state.time;
    const finisher = count === 2 || riposte,
      radius = finisher ? 150 + tal[1] * 10 : 115;
    const force = finisher && twoHanded(gear.mainhand) ? 1 + heavyFinisherBonus / 100 : 1;
    const damage = (player.shotDamage + tal[0] * 7 + tal[2] * 5) * (finisher ? RATES.finisher * force : 0.86);
    player.bladeTick = Math.max(player.bladeTick || 0, state.skillCooldowns[0] + 0.05);
    cue(0, { finisher });
    smashArea(player, radius, finisher ? 3 : wielded() === 'axe' ? 2 : 1, false, finisher ? null : player.face);
    let hit = false;
    for (const t of practiceFoes(player.x, player.y, radius, true, player, 'melee')) {
      const offset = Math.atan2(t.y - player.y, t.x - player.x) - player.face;
      if (!finisher && Math.cos(offset) < 0.14) continue;
      strike(t, riposte ? damage * RATES.riposte : damage * (hit ? 0.66 : 1), 0, riposte ? 'counter' : 'cast');
      hit = true;
      if (finisher && t.hp > 0) stun(t, 0.38);
    }
    if (finisher) brush('sweep', player, radius);
    if (riposte && curSlot.patrol && patrolCounter(radius)) hit = true;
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
    if (curSlot.patrol) curSlot.patrol.bannerUntil = 0; // The old banner was pulled up, even if the new one is elsewhere.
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
  function charge({ rush, tal, power }) {
    startCharge(rush, tal, power);
  },
];
