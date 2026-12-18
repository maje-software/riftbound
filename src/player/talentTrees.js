// The talent trees: three specs per class, seven tiers each (a tier opens after 5 points in that tree), one point per level.
// A talent's `gives` (per rank) is read by player/talents.js:
//   stats: crit, haste, defense (points) · percentages: hp (max health), dmg (all damage), critDmg (crit multiplier),
//   heal (healing you get), leech (damage dealt that heals you), taken (less damage taken), lowTaken (less, below 35 %
//   health), move (walking speed), regen (Ember), stunned (more damage to stunned or slowed foes), bleed (crits leave a
//   bleed of that share over 4 s), poison (poison damage), minion (minion damage), cdAll / costAll (all abilities)
//   ability i: cd<i> / cost<i> (% shorter / cheaper), tal: [i, slot] (one rank of that ability's upgrade, see
//   player/abilities/*), path: [i, 1 | 2] (one of the ability's two final branches: player/armory.js extraCast; an ability
//   takes only one of them).

// t(name, ranks, text, gives): text says what one rank does, or the whole talent when ranks is 1.
const t = (name, ranks, text, gives) => ({ name, ranks, text, gives });
const tal = (i, slot) => ({ tal: [i, slot] });
const path = (i, n) => ({ path: [i, n] });

const tree = (id, name, role, color, icon, tiers) => ({ id, name, role, color, icon, tiers });

export const TREES = {
  warrior: [
    tree('arms', 'Arms', 'Heavy blows, bleeding wounds and the killing stroke.', '#e0a15a', 0, [
      [t('Honed Edge', 3, 'Cleave deals +7 damage.', tal(0, 0)), t('Weapon Mastery', 5, '+2% damage.', { dmg: 2 })],
      [
        t('Deep Wounds', 3, 'Critical hits leave a bleed for 8% of the hit over 4 s.', { bleed: 8 }),
        t('Rolling Wave', 2, 'Cleave’s wave flies faster.', tal(0, 1)),
      ],
      [
        t('Shattering Blows', 3, 'Earthshatter deals +8 damage.', tal(1, 1)),
        t('Precision', 3, '+2 critical chance.', { crit: 2 }),
        t('Second Edge', 3, 'Cleave deals +5 more damage.', tal(0, 2)),
      ],
      [t('Impale', 3, 'Critical hits deal +10% more.', { critDmg: 10 }), t('Ram', 2, 'Charge deals +8 damage.', tal(4, 2))],
      [
        t('Forked Edge', 1, 'Cleave also throws two side bolts for 22% of your attack.', path(0, 1)),
        t('Executioner', 3, '+6% damage to stunned or slowed foes.', { stunned: 6 }),
      ],
      [
        t('Sweeping Strikes', 2, 'Cleave’s cooldown is 8% shorter.', { cd0: 8 }),
        t('Aftershock', 1, 'Earthshatter shocks foes near you for 45% of your attack.', path(1, 2)),
        t('Iron Will', 3, '+3% max health.', { hp: 3 }),
      ],
      [t('Mortal Edge', 1, '+10% damage and +5 critical chance.', { dmg: 10, crit: 5 })],
    ]),
    tree('fury', 'Fury', 'Speed, rage and lifesteal behind a war banner.', '#ff6a4d', 2, [
      [
        t('Battle Trance', 5, '+2 haste.', { haste: 2 }),
        t('Bloodthirst', 3, '1% of the damage you deal heals you.', { leech: 1 }),
      ],
      [
        t('Banner of War', 3, 'War Banner batters foes for +4 damage.', tal(2, 1)),
        t('Long March', 2, 'War Banner lasts 1 s longer.', tal(2, 0)),
      ],
      [
        t('Unbridled Wrath', 3, '+5% Ember regeneration.', { regen: 5 }),
        t('Kindling', 1, 'Cleave gives back 2 Ember.', path(0, 2)),
        t('Flurry', 3, '+2% damage.', { dmg: 2 }),
      ],
      [t('Wide Standard', 3, 'War Banner covers a wider area.', tal(2, 2)), t('Enrage', 3, '+2 critical chance.', { crit: 2 })],
      [
        t('Rampage', 3, 'Charge goes further.', tal(4, 0)),
        t('Quick Muster', 1, 'War Banner’s cooldown is 25% shorter.', path(2, 2)),
      ],
      [
        t('Swift Charge', 1, 'Charge’s cooldown is 30% shorter.', path(4, 2)),
        t('Battle Cry', 3, 'All abilities cost 4% less Ember.', { costAll: 4 }),
        t('Thirst for Blood', 2, '1% more of your damage heals you.', { leech: 1 }),
      ],
      [t('Berserker', 1, '+12 haste and +5% walking speed.', { haste: 12, move: 5 })],
    ]),
    tree('guardian', 'Guardian', 'Armour, health and a wall the party stands behind.', '#7fb6e6', 3, [
      [t('Toughness', 5, '+3 defense.', { defense: 3 }), t('Iron Body', 5, '+2% max health.', { hp: 2 })],
      [t('Second Wind', 3, 'Second Wind heals 12 more.', tal(3, 0)), t('Hold the Line', 3, 'Take 2% less damage.', { taken: 2 })],
      [
        t('Last Stand', 3, 'Below 35% health, take 5% less damage.', { lowTaken: 5 }),
        t('Rally', 2, 'Second Wind gives 5 Ember.', tal(3, 1)),
        t('Tremor', 3, 'Earthshatter cracks a wider line.', tal(1, 0)),
      ],
      [
        t('Deep Breath', 3, 'Second Wind heals 20% more.', tal(3, 2)),
        t('Unshakeable', 2, 'Charge keeps you untouchable longer.', tal(4, 1)),
      ],
      [
        t('Last Light', 1, 'Second Wind restores another 8% of your max health.', path(3, 1)),
        t('Concussion', 3, 'Earthshatter stuns longer.', tal(1, 2)),
      ],
      [
        t('Shockwave', 1, 'Charge stuns foes where you set off.', path(4, 1)),
        t('Stoneskin', 3, '+4 defense and 2% more healing.', { defense: 4, heal: 2 }),
        t('Guarded', 2, 'Second Wind’s cooldown is 10% shorter.', { cd3: 10 }),
      ],
      [t('Bulwark', 1, '+10% max health and 5% less damage taken.', { hp: 10, taken: 5 })],
    ]),
  ],
  necromancer: [
    tree('death', 'Death', 'Soulbolts, rot and plague that spreads.', '#9be37a', 0, [
      [t('Soul Fire', 3, 'Soulbolt deals +7 damage.', tal(0, 0)), t('Grave Chill', 5, '+2% damage.', { dmg: 2 })],
      [
        t('Rot', 3, 'Critical hits rot for 8% of the hit over 4 s.', { bleed: 8 }),
        t('Swift Souls', 2, 'Soulbolt flies faster.', tal(0, 1)),
      ],
      [
        t('Virulence', 3, 'Poison and rot deal 10% more.', { poison: 10 }),
        t('Dark Insight', 3, '+2 critical chance.', { crit: 2 }),
        t('Hungry Souls', 3, 'Soulbolt deals +5 more damage.', tal(0, 2)),
      ],
      [
        t('Bone Spikes', 3, 'Bone Graves deal +4 damage.', tal(1, 1)),
        t('Marked for Death', 3, '+6% damage to held or slowed foes.', { stunned: 6 }),
      ],
      [
        t('Forked Souls', 1, 'Soulbolt also throws two side bolts.', path(0, 1)),
        t('Withering', 3, 'Critical hits deal +10% more.', { critDmg: 10 }),
      ],
      [
        t('Aftershock', 1, 'Bone Graves shock everything nearby.', path(1, 2)),
        t('Bonefire', 2, 'Soulbolt’s cooldown is 8% shorter.', { cd0: 8 }),
        t('Unlife', 3, '+3% max health.', { hp: 3 }),
      ],
      [t('Lord of Rot', 1, '+10% damage and poison and rot deal 20% more.', { dmg: 10, poison: 20 })],
    ]),
    tree('legion', 'Legion', 'An army of skeletons and wraiths.', '#c3d6a8', 2, [
      [t('Bone Lords', 5, 'Minions deal 4% more.', { minion: 4 }), t('Long Service', 3, 'Skeletons stay 5 s longer.', tal(2, 0))],
      [
        t('Sharpened Bones', 3, 'Skeletons deal +4 damage.', tal(2, 1)),
        t('Grave Ground', 3, 'Bone Graves cover a wider area.', tal(1, 0)),
      ],
      [t('Lingering Graves', 3, 'Bone Graves last longer.', tal(1, 2)), t('Necrotic Haste', 5, '+2 haste.', { haste: 2 })],
      [
        t('Third Skeleton', 1, 'Raise Dead raises one more skeleton.', tal(2, 2)),
        t('Lasting Wraith', 3, 'Soulwalk’s wraith stays 2 s longer.', tal(4, 2)),
        t('Command', 3, 'Minions deal 5% more.', { minion: 5 }),
      ],
      [
        t('Convergence', 1, 'Raise Dead also sends two seeking bolts.', path(2, 1)),
        t('Dark Pact', 3, '+5% Ember regeneration.', { regen: 5 }),
      ],
      [
        t('Grave Haste', 2, 'Raise Dead’s cooldown is 10% shorter.', { cd2: 10 }),
        t('Ice Trail', 1, 'Soulwalk stuns foes where you set off.', path(4, 1)),
        t('Grim Resolve', 3, '+3 defense.', { defense: 3 }),
      ],
      [t('Army of the Dead', 1, 'Minions deal 20% more and Raise Dead costs 20% less.', { minion: 20, cost2: 20 })],
    ]),
    tree('blood', 'Blood', 'Drain life, outlast everything.', '#e0546a', 3, [
      [
        t('Vampiric Touch', 3, '1% of the damage you deal heals you.', { leech: 1 }),
        t('Thick Blood', 5, '+2% max health.', { hp: 2 }),
      ],
      [t('Harvest', 3, 'Soul Harvest heals 12 more.', tal(3, 0)), t('Pale Skin', 5, '+2 defense.', { defense: 2 })],
      [
        t('Bloodsoaked', 3, 'Soul Harvest heals 20% more.', tal(3, 2)),
        t('Undying', 3, 'Below 35% health, take 5% less damage.', { lowTaken: 5 }),
      ],
      [
        t('Soul Thief', 2, 'Soul Harvest gives 5 Ember.', tal(3, 1)),
        t('Far Walk', 3, 'Soulwalk goes further.', tal(4, 0)),
        t('Sanguine', 3, '2% more healing.', { heal: 2 }),
      ],
      [
        t('Last Light', 1, 'Soul Harvest restores another 8% of your max health.', path(3, 1)),
        t('Ghost Step', 2, 'Soulwalk keeps you untouchable longer.', tal(4, 1)),
      ],
      [
        t('Second Stride', 1, 'Soulwalk’s cooldown is 30% shorter.', path(4, 2)),
        t('Crimson Ward', 3, 'Take 2% less damage.', { taken: 2 }),
        t('Blood Price', 2, 'All abilities cost 4% less Ember.', { costAll: 4 }),
      ],
      [t('Blood Lord', 1, '+10% max health and 2% more of your damage heals you.', { hp: 10, leech: 2 })],
    ]),
  ],
  mage: [
    tree('arcane', 'Arcane', 'Endless bolts and a mind that never runs dry.', '#b98cff', 0, [
      [
        t('Arcane Focus', 3, 'Arcane Bolt deals +7 damage.', tal(0, 0)),
        t('Arcane Mind', 5, '+5% Ember regeneration.', { regen: 5 }),
      ],
      [
        t('Swift Bolts', 2, 'Arcane Bolt flies faster.', tal(0, 1)),
        t('Clearcasting', 3, 'All abilities cost 3% less Ember.', { costAll: 3 }),
      ],
      [t('Arcane Power', 3, 'Arcane Bolt deals +5 more damage.', tal(0, 2)), t('Quickened Mind', 5, '+2 haste.', { haste: 2 })],
      [
        t('Ward Weaving', 3, 'Arcane Ward heals and shields 12 more.', tal(3, 0)),
        t('Presence of Mind', 3, '+2% damage.', { dmg: 2 }),
      ],
      [
        t('Forked Bolt', 1, 'Arcane Bolt also throws two side bolts.', path(0, 1)),
        t('Mana Spring', 2, 'Arcane Ward gives 5 Ember.', tal(3, 1)),
        t('Far Blink', 3, 'Blink goes further.', tal(4, 0)),
      ],
      [
        t('Kindling Ward', 1, 'Arcane Ward takes 3 s off your weapon art.', path(3, 2)),
        t('Temporal Shift', 2, 'All cooldowns are 4% shorter.', { cdAll: 4 }),
      ],
      [t('Archmage', 1, '+10% damage and +10% Ember regeneration.', { dmg: 10, regen: 10 })],
    ]),
    tree('fire', 'Fire', 'Meteors, burning crits and ash.', '#ff8a3d', 2, [
      [t('Molten Rock', 3, 'Meteor deals +15 damage.', tal(2, 1)), t('Searing Heat', 5, '+2 critical chance.', { crit: 2 })],
      [
        t('Ignite', 3, 'Critical hits burn for 8% of the hit over 4 s.', { bleed: 8 }),
        t('Lasting Flames', 3, 'Meteor’s fire burns 1 s longer.', tal(2, 0)),
      ],
      [
        t('Wide Impact', 3, 'Meteor hits a wider area.', tal(2, 2)),
        t('Combustion', 3, 'Critical hits deal +10% more.', { critDmg: 10 }),
      ],
      [t('Fire Power', 5, '+2% damage.', { dmg: 2 }), t('Pyre', 2, 'Meteor’s cooldown is 10% shorter.', { cd2: 10 })],
      [
        t('Convergence', 1, 'Meteor also sends two seeking bolts.', path(2, 1)),
        t('Blazing Speed', 3, '+3% walking speed.', { move: 3 }),
      ],
      [
        t('Fireward', 3, 'Take 2% less damage.', { taken: 2 }),
        t('Hot Streak', 2, '+3 critical chance.', { crit: 3 }),
        t('Kindling', 1, 'Arcane Bolt gives back 2 Ember.', path(0, 2)),
      ],
      [t('Phoenix Flame', 1, '+8 critical chance and critical hits deal +20% more.', { crit: 8, critDmg: 20 })],
    ]),
    tree('frost', 'Frost', 'Freeze them, shatter them, never be caught.', '#7fd6ff', 1, [
      [t('Ice Shards', 3, 'Deep Freeze deals +8 damage.', tal(1, 1)), t('Frost Armor', 5, '+3 defense.', { defense: 3 })],
      [
        t('Bitter Cold', 3, 'Deep Freeze reaches further.', tal(1, 0)),
        t('Shatter', 3, '+8% damage to frozen or slowed foes.', { stunned: 8 }),
      ],
      [
        t('Permafrost', 3, 'Deep Freeze holds longer.', tal(1, 2)),
        t('Glacial Ward', 3, 'Arcane Ward heals and shields 12 more.', tal(3, 0)),
        t('Ice Barrier', 3, '+2% max health.', { hp: 2 }),
      ],
      [
        t('Frost Burst', 3, 'Blink’s frost burst deals +8 damage.', tal(4, 2)),
        t('Cold Snap', 1, 'Deep Freeze also chills foes for 2 s.', path(1, 1)),
      ],
      [
        t('Ice Trail', 1, 'Blink stuns foes where you set off.', path(4, 1)),
        t('Ice Floes', 2, 'Blink’s cooldown is 10% shorter.', { cd4: 10 }),
        t('Winter’s Chill', 3, '+2% damage.', { dmg: 2 }),
      ],
      [
        t('Frozen Core', 3, 'Below 35% health, take 5% less damage.', { lowTaken: 5 }),
        t('Brain Freeze', 2, 'Deep Freeze’s cooldown is 8% shorter.', { cd1: 8 }),
      ],
      [t('Winter’s Heart', 1, '+15% damage to frozen or slowed foes and 5% less damage taken.', { stunned: 15, taken: 5 })],
    ]),
  ],
  shadowstalker: [
    tree('assassination', 'Assassination', 'Poison on every blade.', '#8fe36b', 2, [
      [t('Venom', 3, 'Fan of Knives poisons 1 s longer.', tal(2, 0)), t('Lethality', 5, '+2 critical chance.', { crit: 2 })],
      [
        t('Deadly Poison', 5, 'Poison deals 6% more.', { poison: 6 }),
        t('Sharpened Knives', 3, 'Nightblades deal +7 damage.', tal(0, 0)),
      ],
      [
        t('Toxic Blades', 3, 'Fan of Knives deals +4 damage and poisons harder.', tal(2, 1)),
        t('Seal Fate', 3, 'Critical hits leave a bleed for 8% of the hit over 4 s.', { bleed: 8 }),
      ],
      [t('Long Reach', 2, 'Fan of Knives flies further.', tal(2, 2)), t('Vile Strikes', 3, '+2% damage.', { dmg: 2 })],
      [
        t('Convergence', 1, 'Fan of Knives also sends two seeking bolts.', path(2, 1)),
        t('Cut to the Chase', 2, 'Fan of Knives’ cooldown is 10% shorter.', { cd2: 10 }),
      ],
      [
        t('Master Poisoner', 3, 'Poison deals 6% more.', { poison: 6 }),
        t('Forked Blades', 1, 'Nightblades also throw two side bolts.', path(0, 1)),
      ],
      [t('Kingsbane', 1, 'Poison deals 25% more and +8% damage.', { poison: 25, dmg: 8 })],
    ]),
    tree('subtlety', 'Subtlety', 'Strike from the smoke, step through shadows.', '#b48cff', 1, [
      [
        t('Shadow Smoke', 3, 'Smoke Bomb covers more ground.', tal(1, 0)),
        t('Opportunity', 5, 'Critical hits deal +4% more.', { critDmg: 4 }),
      ],
      [
        t('Choking Smoke', 3, 'Smoke Bomb deals +3 damage.', tal(1, 1)),
        t('Shadowstep Range', 3, 'Shadowstep reaches further.', tal(4, 0)),
      ],
      [
        t('Lingering Smoke', 3, 'Smoke Bomb lasts longer.', tal(1, 2)),
        t('Find Weakness', 3, '+6% damage to stunned or slowed foes.', { stunned: 6 }),
      ],
      [
        t('Ambush', 3, 'Shadowstep’s strike deals +8 damage.', tal(4, 2)),
        t('Night Vision', 3, '+2 critical chance.', { crit: 2 }),
      ],
      [
        t('Ice Trail', 1, 'Shadowstep stuns foes where you set off.', path(4, 1)),
        t('Cloak', 3, 'Take 2% less damage.', { taken: 2 }),
        t('Fleet', 3, '+2% walking speed.', { move: 2 }),
      ],
      [
        t('Aftershock', 1, 'Smoke Bomb shocks everything nearby.', path(1, 2)),
        t('Vanish', 2, 'Smoke Bomb’s cooldown is 10% shorter.', { cd1: 10 }),
      ],
      [t('Shadow Dance', 1, 'Critical hits deal +25% more and +5 critical chance.', { critDmg: 25, crit: 5 })],
    ]),
    tree('duelist', 'Duelist', 'Fast hands, blood frenzy and never standing still.', '#ffb347', 3, [
      [t('Lightning Reflexes', 5, '+2 haste.', { haste: 2 }), t('Quick Knives', 2, 'Nightblades fly faster.', tal(0, 1))],
      [
        t('Frenzy', 3, 'Blood Frenzy heals 12 more.', tal(3, 0)),
        t('Bloodlust', 3, '1% of the damage you deal heals you.', { leech: 1 }),
      ],
      [
        t('Twin Knives', 3, 'Nightblades deal +5 more damage.', tal(0, 2)),
        t('Adrenaline', 2, 'Blood Frenzy gives 5 Ember.', tal(3, 1)),
        t('Footwork', 3, '+2% walking speed.', { move: 2 }),
      ],
      [
        t('Blood Rush', 3, 'Blood Frenzy heals 20% more.', tal(3, 2)),
        t('Combat Potency', 3, '+5% Ember regeneration.', { regen: 5 }),
      ],
      [t('Kindling', 1, 'Nightblades give back 2 Ember.', path(0, 2)), t('Riposte', 3, '+2% damage.', { dmg: 2 })],
      [
        t('Second Stride', 1, 'Shadowstep’s cooldown is 30% shorter.', path(4, 2)),
        t('Evasion', 3, 'Below 35% health, take 5% less damage.', { lowTaken: 5 }),
        t('Killing Spree', 2, 'All cooldowns are 4% shorter.', { cdAll: 4 }),
      ],
      [t('Blade Flurry', 1, '+12 haste and 2% more of your damage heals you.', { haste: 12, leech: 2 })],
    ]),
  ],
};

// Every talent gets an id (class.tree.name) and its tier; done the first time a class's trees are asked for.
export function treesOf(cls) {
  if (!Object.hasOwn(TREES, cls)) cls = 'warrior'; // no class chosen yet: the warrior's trees
  const trees = TREES[cls];
  for (const tr of trees)
    tr.talents ??= tr.tiers.flatMap((row, tier) =>
      row.map((x, col) =>
        Object.assign(x, { id: `${cls}.${tr.id}.${x.name.toLowerCase().replace(/[^a-z]+/g, '-')}`, tier, col, tree: tr.id }),
      ),
    );
  return trees;
}
