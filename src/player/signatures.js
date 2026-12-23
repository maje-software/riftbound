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
import { protect } from './damage.js';
import { airborne } from './flight.js';
import { receiveHealing } from './healing.js';
import { mayAct } from './ready.js';
import { bloodArt } from './abilities/hemomancer.js';
import { summon } from './minions.js';

// What one costs, and how long it takes to come back before the points in its tree shorten that.
export const SIGNATURE = { cost: 18, cd: 18 };
// radius: around the hero, or (aimed) around the cursor.
export const arts = {
  arms: { name: 'Sundering Arc', text: 'Cleave nearby enemies. Double damage below 35% health.', radius: 180 },
  fury: { name: 'Battle Trance', text: 'Strike nearby enemies. Cleave recovers in 30% less time for 7s.', radius: 160 },
  guardian: { name: 'Iron Bastion', text: 'Stun nearby enemies and take 22% less damage for 6s.', radius: 158 },
  death: {
    name: 'Soul Harvest',
    text: 'Rot enemies under the cursor for 5s and recover up to 25 Ember.',
    radius: 150,
    aimed: true,
  },
  legion: { name: 'Grave Call', text: 'Raise two wraiths for 7s and slow foes at your cursor.', radius: 110, aimed: true },
  blood: { name: 'Red Tithe', text: 'Drain enemies around you, healing 6% per enemy, up to 24%.', radius: 200 },
  arcane: {
    name: 'Star Chain',
    text: 'Lightning hits up to five enemies and arcs between wet foes. Recover 2s of spell cooldowns.',
    radius: 206,
    aimed: true,
  },
  fire: {
    name: 'Sunfall',
    text: 'Blast a group for double damage at the center. Rime erupts into steam.',
    radius: 154,
    aimed: true,
  },
  frost: {
    name: 'Winterglass',
    text: 'Freeze for 2s, slow for 5s and leave Rime. Hot foes burst into steam.',
    radius: 175,
    aimed: true,
  },
  assassination: {
    name: 'Widow’s Kiss',
    text: 'Poison a group at the cursor for 6s. Poisoned enemies take a heavier strike.',
    radius: 145,
    aimed: true,
  },
  subtlety: { name: 'Vanish', text: 'Stun nearby foes, enter stealth for 4s and prepare an opener.', radius: 174 },
  duelist: { name: 'Riposte', text: 'Cut down nearby foes, dodge for 1s and refresh dash.', radius: 156 },
  pulse: { name: 'Heart Song', text: 'Heal allies in sight within 570 for 12% of maximum health.', radius: 200 },
  aegis: { name: 'Ruby Mantle', text: 'Shield allies in sight within 570 for 20% of maximum health.', radius: 207 },
  covenant: {
    name: 'Full Heart',
    text: 'Fill Blood Energy and grant 6s of Blood Memory to allies in sight within 570.',
    radius: 170,
  },
  marksmanship: {
    name: 'Heartseeker',
    text: 'Hit the enemy nearest your cursor for four times attack damage. Shatters Rime.',
    radius: 125,
    aimed: true,
  },
  beastmastery: {
    name: 'Wild Hunt',
    text: 'Call a pair of spirit wolves for 10s and slow their prey.',
    radius: 180,
    aimed: true,
  },
  survival: { name: 'Briar Burst', text: 'Stun nearby enemies, shove them away and refresh dash.', radius: 177 },
};
export function signature() {
  const tree = specOf();
  return tree ? { ...tree, art: arts[tree.id], cd: SIGNATURE.cd - Math.min(6, Math.floor(spentIn(tree) / 5)) } : null;
}
export function unleash() {
  if (!mayAct() || airborne()) return;
  const skill = signature();
  if (!skill) return toast('PRESS T · LEARN A TALENT FIRST');
  if ((a.sigReady || 0) > state.time) return;
  if (a.energy < SIGNATURE.cost) return toast(`NEED ${SIGNATURE.cost} EMBER`);
  const {
      id,
      color,
      art: { name, radius: r, aimed },
      cd,
    } = skill,
    centre = aimed ? aimPoint(530) : a,
    { x, y } = centre,
    power = a.shotDamage;
  if (aimed && !canReach(a, centre)) return toast('TERRAIN BLOCKS THE CAST');
  if (id === 'fire') smashArea(centre, r, 2, true);
  if (id === 'frost') quenchArea(centre, r);
  let group = foesNear(x, y, r, false, centre);
  if (id === 'marksmanship' || id === 'arcane') group = group.filter((t) => canReach(a, t));
  if (id === 'marksmanship' && !group.length) return toast('AIM NEAR A FOE');
  if (a.mount || a.mounting > 0) dismount();
  a.energy -= SIGNATURE.cost;
  a.sigReady = state.time + cd;
  a.swordSwing = 0.24;
  a.swordAim = aimed ? Math.atan2(y - a.y, x - a.x) : a.face;
  a.foughtAt = state.time;
  if (id === 'guardian') a.guardUntil = Math.max(state.time + 6, a.guardUntil || 0);
  if (id === 'fury') a.frenzyUntil = state.time + 7;
  if (id === 'legion') summon('wraith', 'call', 2, 7, power * 0.2, 4);
  if (id === 'beastmastery') summon('wolf', 'hunt', 2, 10, power * 0.22, 4);
  if (id === 'death') a.energy = Math.min(100, a.energy + Math.min(5, group.length) * 5);
  if (a.classId === 'hemomancer') bloodArt(id);
  if (id === 'blood') receiveHealing(a.max * 0.06 * Math.min(4, group.length) * (1 + talentGives('heal') / 100));
  if (id === 'arcane') state.skillCooldowns.forEach((v, i) => (state.skillCooldowns[i] = Math.max(0, v - 2)));
  if (id === 'duelist' || id === 'survival') a.dashCd = 0;
  if (id === 'duelist') protect(1);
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
        stun(e, 1.8);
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
  flashFx('crest', x, y, r, 0.71, { color, arms: id === 'fire' ? 12 : id === 'frost' ? 6 : 8 });
  burst(x, y, color, 21);
  cue(6);
  toast(name.toUpperCase());
}
