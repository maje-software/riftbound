// Quests carried by enemies. The giver receives the evidence at the end.
export const FINDS = [
  {
    id: 'redCollar',
    title: 'A Very Good Dog',
    giver: 'hale',
    level: 2,
    find: {
      name: 'Chewed Collar',
      kinds: [
        'stalker',
        'rareStalker',
        'prairieProwler',
        'ashStalker',
        'moorStalker',
        'mossStalker',
        'duneProwler',
        'lynxProwler',
        'dogmonkey',
      ],
      after: 1,
    },
    intro: [
      'Chewed Collar · The brass tag reads “Biscuit, night watch”. Someone has scratched a tally on the back. Eight little teeth marks, one for each missing sentry.',
    ],
    steps: [
      { type: 'kill', match: 'ember', count: 3, text: 'Drive three enemies away from the watch at Emberwatch' },
      { type: 'gather', at: [6300, 6880], count: 1, look: 'shoe', text: 'Follow the paw prints and pick up the abandoned boot' },
    ],
    outro: [
      'He came back this morning with eight men and seven pairs of boots. I was going to put him up for a medal. Mind if I have his collar back?',
    ],
    reward: { xp: 16, coin: 9, relic: ['neck', 'Night Watch Tag', 'Common'] },
  },
  {
    id: 'fletching',
    title: 'Two Sides of a Letter',
    giver: 'sorrel',
    level: 5,
    find: { name: 'Hollow Arrow', kinds: ['archer', 'skeletonArcher', 'demonArcher', 'cityPatrol'], after: 5 },
    intro: [
      'Hollow Arrow · Inside the shaft are two letters, one in each army’s hand. Both say “Leave the west gate open at dusk.” Both bear the same thumbprint.',
    ],
    steps: [
      {
        type: 'talk',
        who: 'oren',
        text: 'Have Scribe Oren check the seals at Hearthmere',
        pages: [
          'Hold it over the candle. See the little ridge through the ink? Both seals were struck with a copper penny.',
          'The last man I knew who could carve that small was a clockmaker. Ask Nels.',
        ],
      },
      {
        type: 'talk',
        who: 'nels',
        text: 'Show the hollow shaft to Nels Reed',
        pages: [
          'I made that for a boy who wanted to write to his brother across the lines. The gate they mean is in their mother’s garden.',
          'Give it to Sorrel. She can still get a message through.',
        ],
      },
    ],
    outro: ['I know the house. There’s a pear tree on either side of the wall. I’ll take the long way home tonight.'],
    reward: { xp: 26, coin: 19 },
  },
  {
    id: 'rollcall',
    title: 'Present, Sir',
    giver: 'quartermasterBram',
    level: 12,
    find: { name: 'Melted Dog Tag', kinds: ['brute', 'rareBrute', 'boneguard', 'demon'], after: 6 },
    intro: [
      'Melted Dog Tag · Two names have fused together in the heat. A faint voice answers each time your thumb brushes the metal.',
    ],
    steps: [
      {
        type: 'gather',
        at: [9860, 26600],
        spread: 310,
        count: 4,
        look: 'mote',
        text: 'Recover four voices from the ash in the Cinder Sea',
      },
      {
        type: 'kill',
        match: 'cinder',
        count: 5,
        text: 'Break the siege around the voices by defeating five enemies in the Cinder Sea',
      },
    ],
    outro: [
      'I’ve called those names every morning for nine years. Sit with me a minute. I’d like someone else to hear them answer.',
    ],
    reward: { xp: 55, coin: 32, relic: ['ring', 'Band of the Missing', 'Rare'] },
  },
  {
    id: 'mothcase',
    title: 'A Minute in Glass',
    giver: 'nels',
    level: 24,
    find: { name: 'Ticking Chrysalis', kinds: ['glassmoth', 'shardling', 'lenskeeper'], after: 5 },
    intro: ['Ticking Chrysalis · A tiny moth is beating its wings once a second. When it stops, so does your pulse.'],
    steps: [
      {
        type: 'gather',
        at: [21440, 14620],
        spread: 430,
        count: 3,
        look: 'mote',
        text: 'Catch three motes of moonlight in Moonglass Reach',
      },
      {
        type: 'talk',
        who: 'mira',
        text: 'Ask Mira to help the moth hatch',
        pages: [
          'Keep the shell out of the light until it starts to split. Now open your hand.',
          'There she goes. Funny, the shell’s still ticking. Nels could use that.',
        ],
      },
    ],
    outro: ['It loses a minute every full moon. I think it’s waiting for her to come back.'],
    reward: { xp: 82, coin: 46, relic: ['trinket', 'Clockwork Cocoon', 'Rare'] },
  },
];
