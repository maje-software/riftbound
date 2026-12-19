// Live class reference. Costs, cooldowns, final branches and ability icons come from the equipped build.
import { player, skills } from '../core/state.js';
import { classOf, CLASS_DEFS } from '../player/origins.js';
import { cooldownFactor, costFactor, myTrees, pathTalent } from '../player/talents.js';
import { statTotals } from '../player/progress.js';
import { arts, signature } from '../player/signatures.js';
import { ultimates } from '../player/ultimates.js';
import { weaponArt } from '../player/armory.js';
import { mastered, releaseReady } from '../player/abilities/hemomancer.js';
import { icon } from './icons.js';
import { prettyKey } from './bindings.js';

export const notes = {
  warrior: [
    'Sweep the arc in front of you. Every third swing sends a cutting wave beyond melee range for 80% of the swing damage.',
    'Split the ground in a line 380 units long. Enemies caught along the fault take damage and are stunned for 0.9s.',
    'Plant a banner at your feet for 8s. Allies near it deal 20% more damage. Planting a second banner replaces the first.',
    'Heal yourself, recovering an extra 15% of missing health. Push nearby foes back and take 22% less damage for 5s.',
    'Rush forward. Enemies along the path take damage, are pushed away and are stunned for 0.8s.',
  ],
  mage: [
    'Fire a straight bolt that explodes in a 62-unit radius on impact. Aim at the front of a tight group.',
    'Freeze enemies around you for 1.2s and slow them for 3s. Use the opening to line up a Meteor.',
    'Mark the ground up to 620 units away. A meteor lands after 0.85s and leaves burning ground. Lead moving enemies.',
    'Heal and absorb 30 damage plus 18% of maximum health for up to 10s. A new ward replaces the old one.',
    'Blink forward, damaging nearby enemies and slowing them for 2s. Cast through a pack to escape.',
  ],
  necromancer: [
    'Fire a homing bolt for your attack damage. Face the target first so the bolt can curve towards it.',
    'Raise graves at the cursor up to 430 units away. Hold enemies in a damaging field for 2.6s while your minions close in.',
    'Raise two skeletons for 25s. You can command three at once before talent upgrades.',
    'Drain up to six enemies within 240 units. Each victim increases your heal. Your hits also steal life for 4s.',
    'Send a wraith to the cursor for 6s, strike the surrounding area and slow enemies for 3s.',
  ],
  shadowstalker: [
    'Throw three knives in a narrow spread. All three can hit close targets. A stealth opener deals 2.5 times damage.',
    'Drop smoke at your feet, evade for 0.5s and vanish for 3s. Prepare a stronger Nightblades or Fan of Knives.',
    'Throw sixteen blades in every direction and poison victims for 4s. Opening from stealth adds 60% impact damage.',
    'Heal yourself, steal life with attacks and reduce the Nightblades cooldown by 30% for 6s.',
    'Strike the enemy near the cursor, briefly stun it and vanish. The hit is strongest against targets below 35% health.',
  ],
  ranger: [
    'Draw the bow and release a single arrow along your aim for 105% of attack damage. Lead moving targets. Firing directs your wolf.',
    'Rain arrows on a circle up to 560 units away for 3s. Use Barbed Volley to hold enemies inside it.',
    'Call a wolf to fight for 40s. Your arrows guide its attacks. The pack grows with Beast Mastery talents.',
    'Heal yourself and move 25% faster for 4s. Use the speed to open a shooting lane.',
    'Pin enemies in a circle up to 530 units away. The volley stuns for 1.4s and slows for 4s.',
  ],
  hemomancer: [
    'Send a healing orb to your selected ally. Aim at an enemy to direct a companion attack. Smart chooses a wounded ally.',
    'Channel healing into one ally for 3s. Start the stream before a heavy hit to keep healing through it.',
    'Shield your target for 28% of maximum health before bonuses. Use this before a boss lands a telegraphed blow.',
    'Link the target and the most wounded other ally for 14s. Each receives 40% of healing given to the other.',
    'Place a reservoir up to 310 units away. It stores excess healing for 20s. Cast again for free to heal nearby allies with the stored power.',
  ],
};
const num = (x) => Math.round(x * 100) / 100;
const key = (k) => prettyKey(k).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
export function spellbook() {
  const id = player.classId || 'warrior',
    cl = classOf(),
    row = Object.keys(CLASS_DEFS).indexOf(id),
    spec = signature(),
    [name, info, art] = ultimates[id],
    w = weaponArt();
  const haste = 1 + Math.min(0.65, statTotals().haste / 100);
  const entry = (pic, binding, title, meta, desc, extra = '') =>
    '<article>' +
    pic +
    '<div><b><kbd>' +
    key(binding) +
    '</kbd> ' +
    title +
    '</b><small>' +
    meta +
    '</small><p>' +
    desc +
    '</p>' +
    (extra ? '<em>' + extra + '</em>' : '') +
    '</div></article>';
  return (
    '<div class="codex"><h3>' +
    cl.name +
    ' · Field manual</h3><p>' +
    (id === 'hemomancer'
      ? 'Select an ally with ' +
        key('tab') +
        ' or click a portrait. In a room your teammates replace Rook and Linnet. Overhealing creates shields and healing builds Blood Energy.'
      : cl.desc) +
    ' Hold ' +
    key('mouse0') +
    ' to repeat your first ability. Costs and recovery reflect your current build. Descriptions use base values. Heavy enemies resist stuns and pushes.</p><section>' +
    skills
      .map((sk, i) => {
        const p = pathTalent(i),
          pic =
            id === 'hemomancer'
              ? '<i class="treeSpell" data-blood="' + i + '"></i>'
              : '<i class="treeSpell" style="background-position:' + i * 25 + '% ' + row * 20 + '%"></i>';
        return entry(
          pic,
          String(i + 1),
          cl.names[i],
          releaseReady(i)
            ? 'Free release'
            : num(sk.cost * costFactor(i) * (mastered() ? 0.5 : 1)) +
                ' Ember · ' +
                num((sk.cd * cooldownFactor(i)) / haste) +
                's',
          notes[id][i],
          p && p.name + ' · ' + p.text,
        );
      })
      .join('') +
    entry(icon(art), 'u', name, 'Ultimate · 60s · Free', info) +
    (w ? entry(icon(w[2]), 'x', w[0], 'Legendary · ' + w[3] + 's · 14 Ember', w[1]) : '') +
    '</section><h3>Specialisations</h3><p>Spend points with ' +
    key('t') +
    '. Your leading tree grants one active skill. Ties favour the leftmost tree.</p><section>' +
    myTrees()
      .map((t) => {
        const a = arts[t.id];
        return entry(
          icon(a[2]),
          'v',
          a[0],
          t.name + ' · ' + (spec?.id === t.id ? 'Active · ' + spec.cd + 's' : '18s base') + ' · 18 Ember',
          a[1],
        );
      })
      .join('') +
    '</section><p>Damage meter · ' +
    key('y') +
    ' &nbsp; Each fight closes after seven seconds without a hit. The party shares one clock. Only health actually removed counts.</p></div>'
  );
}
