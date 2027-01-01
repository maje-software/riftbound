// Live class reference. Costs, cooldowns, final branches and ability icons come from the equipped build.
import { loadShot } from '../items/loadout.js';
import { crest } from './medallions.js';
import { gear, player, skills } from '../core/state.js';
import { classOf } from '../player/origins.js';
import { chargeRange } from '../player/onslaught.js';
import { costFactor, myTrees, pathTalent } from '../player/talents.js';
import { attackFloor, attackSpeedFromLevel, recoveryTime, statTotals } from '../player/progress.js';
import { SIGNATURE, arts, signature } from '../player/signatures.js';
import { ULTIMATE_CD, ultimates } from '../player/ultimates.js';
import { ART_COST, weaponArt } from '../player/armory.js';
import { mastered, releaseReady } from '../player/abilities/hemomancer.js';
import { itemArt } from './icons.js';
import { keyHtml as key, touchControls } from './bindings.js';
import { learned, nextSkill, requirement } from '../player/training.js';
import { safe } from './html.js';

const aimed = (ammo, power) =>
  `Fire ${ammo} for ${Math.round(power * 100)}% of attack damage and direct your wolf. Shatter Rime from frost magic for 35% more damage.`;
const rain = (ammo) =>
  `Rain ${ammo} up to 560 units away for 3s, extinguishing fires and drenching enemies for 4s. Follow with Storm of Talons to chain lightning.`;
const notes = {
  warrior: [
    'Swing in front of you. Chain three attacks within 3s of each other for a full circle smash at 174% damage. Secondary targets take 66%. A connecting finisher staggers foes and restores 6 Ember.',
    'Slam the ground twice in front of you, stunning enemies for 0.9s. Hits each foe once. Shatter Rime from frost magic for 35% more damage.',
    'Plant your banner for 8s. You and allies inside deal 20% more damage and take 20% less. Enemies take a hit each second.',
    'Heal, recover 15% of your missing health and stagger enemies within reach. Take 22% less damage for 5s. Parry the first hit in 2s for another 65% reduction. Land Cleave within 4s for a 292% circular Riposte.',
    'Rush the nearest reachable enemy, even mid-jump. Land in melee range, stun for 0.8s and ready a circular Cleave for 3s. Blocked routes cost no Ember.',
  ],
  mage: [
    'Fire an explosive bolt with a 62-unit splash. Hit a wet foe for 15% more damage and arc to two nearby wet foes for 45% damage each.',
    'Freeze enemies around you for 1.2s and slow them for 3s. Leaves Rime for 4s and puts out fires. Follow with Meteor to drench the group.',
    'Mark the ground up to 620 units away. A meteor lands after 0.85s and leaves burning ground. Combine fire and frost within 4s in either order for 35% more impact damage and a burst of steam.',
    'Heal and absorb 30 damage plus 18% of maximum health for up to 10s. A new ward replaces the old one.',
    'Blink forward. Both ends deal frost damage, slow for 2s, apply Rime for 4s and extinguish fires.',
  ],
  necromancer: [
    'Fire a homing bolt for your attack damage. Face the target first so the bolt can curve towards it.',
    'Raise graves at the cursor up to 430 units away. Hold enemies in a damaging field for 2.6s while your minions close in.',
    'Raise two skeletons for 25s. You can command three at once before talent upgrades.',
    'Drain up to six enemies within 240 units. Each victim increases your heal. Your hits also steal life for 4s.',
    'Send a wraith to the cursor for 6s. Its icy blast slows for 3s, extinguishes fires and leaves 4s of Rime for an ally to shatter.',
  ],
  shadowstalker: [
    'Twin cuts in melee build 2 Edges and hit harder against poisoned foes. At range, throw three knives. Land the centre knife for 1 Edge. A stealth opener adds 1 Edge and deals 2.5× damage, or 1.2× if you already ambushed in the last 9s. Edges last 10s.',
    'Evade for 0.65s, vanish for 3s and run 32% faster for 1.75s. The smoke slows and damages pursuers. Your next Nightblades or Fan of Knives breaks stealth.',
    'Poison a circle with sixteen knives. A point-blank slash builds up to 2 Edges. From stealth, deal 60% more direct damage.',
    'Recall blades from up to six nearby foes. Poisoned foes take extra damage and each restores 4% maximum health, up to 18%. Gain lifesteal for 6s. Drain poison for 2s of 30% shorter Nightblades recovery.',
    'Strike a foe in sight and vanish. Spend up to five Edges for +36% attack damage each. Deal 85% more below 35% health. Shatter Rime for 35% more damage. A kill resets Smoke Bomb and returns 12 Ember.',
  ],
  ranger: [
    'Fire an arrow.', // skillCard() writes this one for the weapon in hand
    rain('arrows'),
    'Call a wolf for 40s. Your shots guide its attacks. Recast to refresh your pack and grant it 50% faster movement and attacks for 4s.',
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
// The spellbook and live action bar share the equipped ammunition and power.
export function skillCard(cl, i) {
  const id = player.classId,
    weapon = gear.mainhand?.weapon;
  const card = { name: cl.names[i], label: cl.labels[i], note: notes[id]?.[i] || cl.labels[i], icon: i };
  if (id !== 'ranger' || i > 1) return card;
  const { ammo, power } = loadShot(weapon);
  if (i === 0) card.note = aimed((ammo === 'arrow' ? 'an ' : 'a ') + ammo, power);
  if (ammo === 'arrow') return card;
  const rifle = weapon === 'gun';
  if (i === 0) {
    card.icon = weapon;
    card.label = 'Aimed Shot · ' + (rifle ? 'a fast rifle shot' : 'a heavy piercing bolt');
  } else {
    card.name = rifle ? 'Lead Rain' : 'Bolt Storm';
    card.icon = rifle ? 'bulletRain' : 'boltRain';
    card.label = card.name + ' · ' + ammo + 's fall at the cursor';
    card.note = rain(ammo + 's');
  }
  return card;
}
const num = (x) => Math.round(x * 100) / 100;
export function spellbook() {
  const id = player.classId || 'warrior',
    cl = classOf(),
    spec = signature(),
    { name, text: info } = ultimates[id],
    w = weaponArt();
  const haste = 1 + statTotals().haste / 100;
  const next = nextSkill();
  const touch = touchControls();
  const attack = key('mouse0');
  const entry = (pic, binding, title, meta, desc, extra = '', slot = -1) => {
    const ability = slot >= 0;
    const locked = ability && !learned(slot);
    const status = locked ? (slot === next ? 'next' : 'locked') : 'learned';
    return (
      (ability ? `<article data-ability="${slot}" data-skill-state="${status}" tabindex="-1">` : '<article>') +
      pic +
      '<div>' +
      (locked
        ? '<strong>' + (slot === next ? 'Up next' : 'Locked') + ' · ' + safe(requirement(slot)) + '</strong>'
        : ability && next >= 0
          ? '<strong>Learned</strong>'
          : '') +
      '<b><kbd>' +
      key(binding) +
      '</kbd> ' +
      title +
      '</b><small>' +
      meta +
      '</small><p>' +
      desc +
      '</p>' +
      (extra ? '<em>' + extra + '</em>' : '') +
      '</div></article>'
    );
  };
  return (
    '<div class="codex"><h3>' +
    cl.name +
    ' · Field manual</h3><p>' +
    (touch
      ? 'Hold your target to aim or hold Attack while moving'
      : 'Hold <kbd>' + (attack === 'LMB' ? 'Left mouse' : attack) + '</kbd> or <kbd>' + key('j') + '</kbd>') +
    ' to repeat ' +
    skillCard(cl, 0).name +
    ' for free. ' +
    (id === 'hemomancer'
      ? (touch ? 'Tap a portrait to select an ally.' : 'Select an ally with ' + key('tab') + ' or click a portrait.') +
        ' In a room your teammates replace Rook and Linnet. Overhealing creates shields and healing builds Blood Energy.'
      : cl.desc) +
    '</p><section>' +
    skills
      .map((sk, i) => {
        const p = pathTalent(i),
          card = skillCard(cl, i),
          pic = crest(card.icon);
        return entry(
          pic,
          String(i + 1),
          card.name,
          releaseReady(i)
            ? 'Free release'
            : (sk.cost ? num(sk.cost * costFactor(i) * (mastered() ? 0.5 : 1)) + ' Ember' : 'Free') +
                ' · ' +
                num(recoveryTime(i, haste)) +
                's',
          card.note + (id === 'warrior' && i === 4 ? ' Range · ' + num(chargeRange(sk.talents)) : ''),
          p && p.name + ' · ' + p.text,
          i,
        );
      })
      .join('') +
    entry(crest(5), 'u', name, 'Ultimate · ' + num(ULTIMATE_CD / haste) + 's · Free', info, '', 5) +
    (w
      ? entry(itemArt(gear.mainhand, 'mainhand'), 'x', w.name, `Legendary · ${num(w.cd / haste)}s · ${ART_COST} Ember`, w.text)
      : '') +
    '</section><aside class="rushRule"><b>Ember Rush</b> Chain 3 kills, keeping each gap under 6 seconds. Within the next 6 seconds, cast a secondary skill for free with half its normal cooldown.</aside>' +
    '<p>Levels 2–60 each add 1% primary attack speed (now +' +
    attackSpeedFromLevel() +
    '%). Haste and talents stack with this bonus. Minimum interval ' +
    attackFloor().toFixed(2) +
    's. Costs and recovery reflect your build. Heavy enemies resist stuns and pushes.</p>' +
    '<h3>Specialisations</h3><p>Spend points with ' +
    (touch ? 'Talents' : key('t')) +
    '. Your leading tree grants one active skill. Ties favour the leftmost tree.</p><section>' +
    myTrees()
      .map((t) => {
        const a = arts[t.id];
        return entry(
          crest(t.id, t.color),
          'v',
          a.name,
          t.name +
            ' · ' +
            (spec?.id === t.id ? 'Active · ' + num(spec.cd / haste) + 's' : num(SIGNATURE.cd / haste) + 's before tree bonuses') +
            ` · ${SIGNATURE.cost} Ember`,
          a.text,
        );
      })
      .join('') +
    '</section><p>Damage meter · ' +
    key('y') +
    ' &nbsp; Click the meter to inspect your skills, companions and periodic damage. Each fight closes after seven seconds without a hit. The party shares one clock. Only health actually removed counts.</p></div>'
  );
}
