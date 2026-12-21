// An active skill for each leading talent tree. All share one cooldown, even after changing specialisation.
import { elementHit } from '../combat/elements.js';
import { quenchArea, smashArea } from '../world/breakables.js';
import { cue } from './cues.js';
import { canReach, heightOf, spaceDistance } from '../combat/altitude.js';
import { player as a, state } from '../core/state.js';
import { toast, burst } from '../core/events.js';
import { specOf, spentIn, talentGives } from './talents.js';
import { aimPoint, foesNear, flashFx, slow, stun, poison, push } from './strike.js';
import { dismount } from './mounts.js';
import { airborne } from './flight.js';
import { bloodArt } from './abilities/hemomancer.js';
import { summon } from './minions.js';
import { blood } from '../encounters/blood.js';
import { voidEncounter } from '../encounters/null.js';

export const arts = {
  arms: ['Sundering Arc', 'Cleave nearby enemies. Double damage below 35% health.', 6, 180],
  fury: ['Battle Trance', 'Strike nearby enemies. Cleave recovers in 30% less time for 7s.', 5, 160],
  guardian: ['Iron Bastion', 'Stun nearby enemies and take 22% less damage for 6s.', 1, 158],
  death: ['Soul Harvest', 'Rot enemies under the cursor for 5s and recover up to 25 Ember.', 11, 150, true],
  legion: ['Grave Call', 'Raise two wraiths for 7s and slow foes at your cursor.', 19, 110, true],
  blood: ['Red Tithe', 'Drain enemies around you, healing 6% per enemy, up to 24%.', 8, 200],
  arcane: [
    'Star Chain',
    'Lightning hits up to five enemies and arcs between wet foes. Recover 2s of spell cooldowns.',
    7,
    206,
    true,
  ],
  fire: ['Sunfall', 'Blast a group for double damage at the center. Rime erupts into steam.', 15, 154, true],
  frost: ['Winterglass', 'Freeze for 2s, slow for 5s and leave Rime. Hot foes burst into steam.', 14, 175, true],
  assassination: ['Widow’s Kiss', 'Poison a group at the cursor for 6s. Poisoned enemies take a heavier strike.', 8, 145, true],
  subtlety: ['Vanish', 'Stun nearby foes, enter stealth for 4s and prepare an opener.', 18, 174],
  duelist: ['Riposte', 'Cut down nearby foes, dodge for 1s and refresh dash.', 5, 156],
  pulse: ['Heart Song', 'Heal allies in sight within 570 for 12% of maximum health.', 12, 200],
  aegis: ['Ruby Mantle', 'Shield allies in sight within 570 for 20% of maximum health.', 4, 207],
  covenant: ['Full Heart', 'Fill Blood Energy and grant 6s of Blood Memory to allies in sight within 570.', 8, 170],
  marksmanship: ['Heartseeker', 'Hit the enemy nearest your cursor for four times attack damage. Shatters Rime.', 9, 125, true],
  beastmastery: ['Wild Hunt', 'Call a pair of spirit wolves for 10s and slow their prey.', 23, 180, true],
  survival: ['Briar Burst', 'Stun nearby enemies, shove them away and refresh dash.', 20, 177],
};
export function signature() {
  const tree = specOf();
  return tree ? { ...tree, art: arts[tree.id], cd: 18 - Math.min(6, Math.floor(spentIn(tree) / 5)) } : null;
}
export function unleash() {
  if (
    state.dead ||
    state.won ||
    state.shopOpen ||
    !state.started ||
    state.talentsPaused ||
    airborne() ||
    blood.state === 'summoning' ||
    voidEncounter.state === 'summoning'
  )
    return;
  const skill = signature();
  if (!skill) return toast('PRESS T · LEARN A TALENT FIRST');
  if ((a.sigReady || 0) > state.time) return;
  if (a.energy < 18) return toast('NEED 18 EMBER');
  const {
      id,
      color,
      art: [name, , , r, target],
      cd,
    } = skill,
    centre = target ? aimPoint(530) : a,
    { x, y } = centre,
    power = a.shotDamage;
  if (target && !canReach(a, centre)) return toast('TERRAIN BLOCKS THE CAST');
  if (id === 'fire') smashArea(centre, r, 2, true);
  if (id === 'frost') quenchArea(centre, r);
  let group = foesNear(x, y, r, false, centre);
  if (id === 'marksmanship' || id === 'arcane') group = group.filter((t) => canReach(a, t));
  if (id === 'marksmanship' && !group.length) return toast('AIM NEAR A FOE');
  if (a.mount || a.mounting > 0) dismount();
  a.energy -= 18;
  a.sigReady = state.time + cd;
  a.swordSwing = 0.24;
  a.swordAim = Math.atan2(y - a.y, x - a.x);
  a.foughtAt = state.time;
  if (id === 'guardian') a.guardUntil = Math.max(state.time + 6, a.guardUntil || 0);
  if (id === 'fury') a.frenzyUntil = state.time + 7;
  if (id === 'legion') summon('wraith', 2, 7, power * 0.2, 4, a.x, a.y);
  if (id === 'beastmastery') summon('wolf', 2, 10, power * 0.22, 4, a.x, a.y);
  if (id === 'death') a.energy = Math.min(100, a.energy + Math.min(5, group.length) * 5);
  if (a.classId === 'hemomancer') bloodArt(id);
  if (id === 'blood')
    a.hp = Math.min(
      a.max,
      a.hp + a.max * (id === 'holy' ? 0.22 : 0.06 * Math.min(4, group.length)) * (1 + talentGives('heal') / 100),
    );
  if (id === 'arcane') state.skillCooldowns.forEach((v, i) => (state.skillCooldowns[i] = Math.max(0, v - 2)));
  if (id === 'protection') {
    a.barrier = Math.max(a.barrierUntil > state.time ? a.barrier : 0, 0.25 * a.max);
    a.barrierUntil = state.time + 8;
  }
  if (id === 'duelist' || id === 'survival') a.dashCd = 0;
  if (id === 'duelist') a.inv = Math.max(a.inv, 1);
  if (id === 'subtlety') {
    a.stealthUntil = state.time + 4;
    a.opener = true;
  }
  const struck = group.slice(0, id === 'marksmanship' ? 1 : id === 'arcane' ? 5 : 12);
  const element = { fire: 'fire', frost: 'frost', arcane: 'lightning', marksmanship: 'impact' }[id];
  const cast = {};
  for (const e of struck) {
    let m = 1.4;
    switch (id) {
      case 'arms':
        m = e.hp / e.max < 0.35 ? 4 : 2;
        break;
      case 'guardian':
      case 'subtlety':
        stun(e, 1.7);
        m = 0.8;
        break;
      case 'survival':
      case 'protection':
        stun(e, id === 'survival' ? 1.8 : 0.3);
        push(e, x, y, 95);
        m = 0.85;
        break;
      case 'death':
        poison(e, power * 0.34, 5);
        break;
      case 'assassination':
        m = e.poison?.left > 0 ? 2.3 : 1;
        poison(e, power * 0.36, 6);
        break;
      case 'frost':
        stun(e, 2);
        slow(e, 5);
        break;
      case 'fire':
        m = spaceDistance(centre, e) < r * 0.45 ? 3.5 : 1.75;
        break;
      case 'arcane':
        m = 1.9;
        break;
      case 'retribution':
        m = 1.75 + Math.floor((1 - a.hp / a.max) * 10) * 0.25;
        break;
      case 'marksmanship':
        m = 4;
        break;
      case 'duelist':
        m = 2;
        break;
      case 'legion':
      case 'beastmastery':
        slow(e, 3);
        m = 0.5;
        break;
    }
    elementHit(e, power * m, 0, element, 0, cast);
    flashFx('fork', a.x, a.y, 775, 0.32, { color, dx: e.x - a.x, dy: e.y - a.y, endZ: heightOf(e) });
  }
  flashFx('crest', x, y, r, 0.71, { color, arms: id === 'fire' ? 12 : id === 'frost' ? 6 : id === 'holy' ? 4 : 8 });
  burst(x, y, color, 21);
  cue(6);
  toast(name.toUpperCase());
}
