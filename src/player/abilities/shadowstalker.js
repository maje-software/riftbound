// Nightblades build Edges by landing hits. Death Mark cashes them in and prepares the next ambush.
import { brush, paperTarget, strikePaper } from '../../quests/callings.js';
import { patrolFan } from '../patrolCombat.js';
import { weaponSignature } from '../../items/loadout.js';
import { elementHit } from '../../combat/elements.js';
import { heightOf } from '../../combat/altitude.js';
import { curSlot, gear, player as a, state } from '../../core/state.js';
import { RATES } from '../buffs.js';
import { cue } from '../cues.js';
import { protect } from '../damage.js';
import {
  classShot,
  learnTechnique,
  foeAtCursor,
  shoot,
  strike,
  stun,
  foesNear,
  practiceFoes,
  flashFx,
  poison,
} from '../strike.js';
import { addZone } from '../zones.js';

export function edges() {
  return a.edgeUntil > state.time ? a.edges || 0 : 0;
}
function build(n = 1) {
  a.edges = Math.min(5, edges() + n);
  a.edgeUntil = state.time + 10;
}
export function bladeHit(p) {
  if (p.edge && a.classId === 'shadowstalker') build(p.edge);
}
function vanish(seconds) {
  a.stealthUntil = state.time + seconds;
  a.opener = true;
}
function open() {
  const bonus = a.opener && a.stealthUntil > state.time;
  a.opener = false;
  a.stealthUntil = 0;
  return bonus;
}
export function markTarget(tal) {
  const r = 440 + tal[0] * 50;
  const paper = paperTarget('mark', r);
  if (paper?.aimed) return paper;
  return foeAtCursor(r) || foesNear(a.x, a.y, r, false, a, 'spell')[0] || paper;
}
export const shadowstalker = [
  function nightblades({ tal, scenery }) {
    const victim = practiceFoes(a.x, a.y, 99, false, a, 'melee').find(
      (t) => Math.cos(Math.atan2(t.y - a.y, t.x - a.x) - a.face) > 0.05,
    );
    const second = gear.offhand?.weapon === 'knives' || gear.offhand?.weapon === 'sword';
    const heavy = gear.mainhand?.twoHanded;
    const empowered = open(),
      ambush = empowered && !(a.ambushRest > state.time);
    if (ambush) a.ambushRest = state.time + 9;
    if (empowered) brush('ambush', a, 99);
    // Active twin cuts replace incidental blade contact on this swing.
    a.bladeTick = Math.max(a.bladeTick || 0, state.skillCooldowns[0] + 0.05);
    const d = (a.shotDamage + tal[0] * 7 + tal[2] * 5) * (ambush ? 2.5 : empowered ? RATES.opener : 1);
    if (victim && !scenery) {
      const face = Math.atan2(victim.y - a.y, victim.x - a.x);
      cue(0, { aim: face, close: true });
      flashFx('ambush', victim.x, victim.y, 58, 0.31, { face, empowered, single: !second, z: heightOf(victim) });
      const poisoned = victim.poison?.left > 0;
      const follow = poisoned ? 0.365 : 0.3;
      strike(victim, d * ((ambush ? 0.5 : 0.46) + (heavy ? follow : 0)), 0, 'cast');
      if (second && victim.hp > 0) strike(victim, d * follow, 0, 'cast');
      build(empowered ? 3 : 2);
      return;
    }
    cue(0);
    for (const off of second ? [-0.145, 0, 0.145] : [0])
      shoot(a.face + off, 690 + tal[1] * 45, {
        life: 0.71,
        r: 8,
        damage: d * (heavy ? 0.95 : off === 0 ? 0.51 : 0.22),
        skill: 0,
        [classShot]: true,
        knife: true,
        ...(off < 0 ? { finish: weaponSignature(gear.offhand, a.classId) } : {}),
        ...(scenery && off === 0 ? { site: scenery.id } : {}),
        edge: off === 0 ? (empowered ? 2 : 1) : 0,
        bloodBlade: a.bloodWeapon && off === 0,
      });
  },
  function smokeBomb({ tal, power }) {
    addZone('smoke', a.x, a.y, 120 + tal[0] * 25, 3.5 + tal[2] * 0.5, { damage: (6 + tal[1] * 3) * power });
    protect(0.65);
    a.smokeRush = state.time + 1.75;
    vanish(3);
    learnTechnique('power');
  },
  function fanOfKnives({ tal, power }) {
    const bonus = open() ? 1.6 : 1;
    // Damage at the hub stops enemies slipping through the gaps between the thrown blades.
    const radius = 110;
    if (curSlot.patrol) patrolFan(radius);
    brush('fan', a, radius);
    const near = foesNear(a.x, a.y, radius, false, a, 'melee');
    for (const t of near) {
      strike(t, (10 + tal[1] * 4) * power * bonus, 2);
      if (t.hp > 0) poison(t, (5 + tal[1] * 2) * power, 4 + tal[0]);
    }
    if (near.length) build(Math.min(2, near.length));
    for (let i = 0; i < 16; i++)
      shoot(a.face + (i * Math.PI) / 8, 620, {
        life: 0.4 + tal[2] * 0.05,
        r: 9,
        damage: (12 + tal[1] * 4) * power * bonus,
        poison: (5 + tal[1] * 2) * power,
        poisonFor: 4 + tal[0],
        skill: 2,
        knife: true,
      });
  },
  function crimsonRecall({ heal, power }) {
    brush('recall', a, 300);
    const prey = foesNear(a.x, a.y, 300, false, a).slice(0, 6);
    const to = prey.map((t) => [t.x, t.y, heightOf(t)]);
    let venom = 0;
    for (const t of prey) {
      const infected = t.poison?.left > 0;
      if (infected) venom++;
      strike(t, power * (infected ? 29 : 12), 3);
    }
    flashFx('siphon', a.x, a.y, 300, 0.65, { to });
    heal(0.65, Math.min(0.18, 0.04 * venom) * a.max);
    a.leechUntil = state.time + 6;
    if (venom) a.frenzyUntil = state.time + 2;
  },
  function deathMark({ tal, power, marked }) {
    // The target is validated before spending Ember or starting the cooldown.
    const e = marked,
      points = edges(),
      execute = e.hp / e.max < 0.35;
    const face = Math.atan2(e.y - a.y, e.x - a.x);
    flashFx('reap', e.x, e.y, 115, 0.82, { face, points, execute, z: heightOf(e) });
    flashFx('fork', a.x, a.y, 640, 0.32, { dx: e.x - a.x, dy: e.y - a.y, endZ: heightOf(e), color: '#cd76ff', look: 'shade' });
    a.edges = 0;
    a.edgeUntil = 0;
    if (strikePaper(e)) return vanish(1.4 + tal[1] * 0.45);
    elementHit(e, ((23 + tal[2] * 8) * power + points * a.shotDamage * 0.36) * (execute ? 1.85 : 1), 4, 'impact');
    if (e.hp > 0) stun(e, 0.5 + points * 0.12);
    else {
      state.skillCooldowns[1] = 0;
      a.energy = Math.min(100, a.energy + 12);
    }
    vanish(1.4 + tal[1] * 0.45);
  },
];
