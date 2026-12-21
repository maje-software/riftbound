// Ranger: a hunter with a bow, crossbow or firearm and a wolf. The pack pursues targets marked by Aimed Shot.
import { cue } from '../cues.js';
import { loadShot } from '../../items/loadout.js';
import { gear, curSlot, minions, mouseWorld, player, state } from '../../core/state.js';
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
  cue(0, { name: 'release', aim: q.aim, weapon: q.weapon });
  shoot(q.aim, q.speed, q.shot, q.cursor);
}
export const ranger = [
  function aimedShot({ tal, scenery }) {
    const weapon = gear.mainhand?.weapon || 'bow',
      profile = loadShot(weapon);
    player.bowAt = state.time;
    player.bowAim = player.face;
    curSlot.drawnArrow = {
      at: state.time + profile.wind,
      weapon,
      tp: player.tp,
      aim: player.face,
      cursor: scenery ? { x: scenery.x, y: scenery.y, known: true } : { ...mouseWorld },
      speed: profile.velocity + tal[1] * 45,
      shot: {
        life: (1.05 * 820) / profile.velocity,
        ammo: profile.ammo,
        r: 8,
        arrow: true,
        ...(scenery ? { site: scenery.id } : {}),
        damage: (player.shotDamage + tal[0] * 7 + tal[2] * 5) * profile.power,
        skill: 0,
        bloodBlade: player.bloodWeapon,
      },
    };
  },
  function rainOfArrows({ tal, power, at }) {
    addZone('arrows', at.x, at.y, 120 + tal[0] * 20, 3 + tal[2] * 0.6, {
      ammo: loadShot(gear.mainhand?.weapon).ammo,
      damage: (14 + tal[1] * 5) * power,
    });
  },
  function callWolf({ tal, power }) {
    // Refresh the permanent pack in place. Short-lived wolves from Storm of Talons keep their own timers.
    const pack = minions.filter((m) => m.pid === curSlot.id && m.companion && m.life > 0);
    const life = 40 + tal[0] * 10,
      damage = wolfDamage(tal, power),
      count = 1 + tal[2];
    for (const m of pack) {
      m.life = life;
      m.damage = damage;
      m.hitIn = 0;
      m.hunt = 4;
      flashFx('crest', m.x, m.y, 67, 0.46, { color: '#b9ff8d', arms: 6, z: m.z });
    }
    const start = minions.length;
    if (pack.length < count) summon('wolf', count - pack.length, life, damage, 4);
    for (let i = start; i < minions.length; i++) minions[i].companion = true;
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
