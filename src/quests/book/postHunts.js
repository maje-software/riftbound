// Regional bounties belong to the local post. A wild sighting of the same beast elsewhere is a separate hunt.
export const postHunts = [
  {
    id: 'huntToll',
    giver: 'toll-local-0',
    level: 14,
    title: 'An Extra Passenger',
    intro: [
      'A carter brought me a wheel this morning. One half burnt to charcoal, the other half frozen solid. His daughter says a man rode home on the axle.',
      'Ashfrost got off just west of Old Toll Fort. Kill him before the next cart comes through. When the marks appear under your feet, keep moving. There are always three.',
    ],
    steps: [
      {
        type: 'slay',
        localHunt: 'huntToll',
        foe: 'twinflame',
        at: [16955, 16784],
        text: 'Slay Ashfrost west of Old Toll Fort',
        journal: 'Keep moving through all three marks. Report back to Ness.',
      },
    ],
    outro: [
      'I’ve made room on the register for a second driver. The girl can write her own name and she counts passengers better than her father.',
    ],
    stats: { attack: 5, crit: 3 },
    lore: 'A little wheel turns on each brass cuff.',
    reward: { xp: 81, coin: 38, relic: ['hands', 'Axlegrip Gloves', 'Rare'] },
  },
  {
    id: 'huntAsh',
    giver: 'ash-local-0',
    level: 18,
    title: 'The Fourth Lamp',
    intro: [
      'We hang three lamps south of Ashguard to guide the night shift home. Last night four came on. I saw a man go up to trim the wick on the fourth.',
      'That light hangs inside Lanternjaw’s mouth. Kill the beast south of here, a little to the east. When it lines up a charge, step sideways.',
    ],
    steps: [
      {
        type: 'slay',
        localHunt: 'huntAsh',
        foe: 'lanternjaw',
        at: [22011, 27970],
        text: 'Slay Lanternjaw southeast of Ashguard',
        journal: 'Sidestep the charge and keep clear of the jaws. Return to Venn.',
      },
    ],
    outro: [
      'He’s alive. Lost a boot and most of his pride. I’ve put red glass in the lamps and issued everyone a pair of these. Try biting through the knee.',
    ],
    stats: { vitality: 22, reduction: 3 },
    lore: 'Felt over chain, with a wedge of polished steel sewn across each knee.',
    reward: { xp: 108, coin: 47, relic: ['legs', 'Lamplighter’s Greaves', 'Rare'] },
  },
  {
    id: 'huntRime',
    giver: 'rime-local-1',
    level: 23,
    title: 'The Walking Stars',
    intro: [
      'I teach the riders to find east by three stars in a crooked line. Two riders followed them onto thin ice last night. Through my lens I saw all three stars bend down to drink.',
      'Ice catches the light on Snowblind’s antlers. Hunt the white stag east of Rimeglass. Watch the gaps in the two waves. The second set turns.',
    ],
    steps: [
      {
        type: 'slay',
        localHunt: 'huntRime',
        foe: 'snowblind',
        at: [42087, 11460],
        text: 'Slay Snowblind east of Rimeglass',
        journal: 'Move to a new gap for the second wave. Return to Alla.',
      },
    ],
    outro: [
      'Both riders made it in. I’ll be giving them a second lesson at sundown. You can keep my old star chart. Fold it around your shoulders when the frost comes.',
    ],
    stats: { haste: 5, vitality: 19 },
    lore: 'Three knots of silver thread mark the east, even in the dark.',
    reward: { xp: 148, coin: 58, relic: ['cloak', 'Alla’s Night Sky', 'Rare'] },
  },
  {
    id: 'huntSilk',
    giver: 'silk-local-1',
    level: 25,
    title: 'Something Blue',
    intro: [
      'My sister’s getting married at the next full moon. I dyed her veil with the first blue of the season. This morning it had put down roots through the floor.',
      'The roots all lead southeast of Silkbank to Old Man Spore. Kill him before he gets into the other vats. When he stamps, the ground breaks under him first, then in a ring around him.',
    ],
    steps: [
      {
        type: 'slay',
        localHunt: 'huntSilk',
        foe: 'oldspore',
        at: [47304, 11378],
        text: 'Slay Old Man Spore southeast of Silkbank',
        journal: 'Dodge the stomp, then step inside the outer ring. Mind the spore pools. Return to Oriel.',
      },
    ],
    outro: [
      'The roots came away in my hands. I’ve got just enough blue left for one good veil. Here, take the ring I made out of the first strand. She says she’s got one coming.',
    ],
    stats: { attack: 7, leech: 3 },
    lore: 'A fine blue root wound so tightly it rings like struck glass.',
    reward: { xp: 165, coin: 66, relic: ['ring', 'First Strand of Silkbank', 'Epic'] },
  },
];
