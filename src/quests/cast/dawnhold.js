// The people of Highcrown, city of the Kingdom of Valedorn. Places are relative to the middle of the plaza (world/strongholds.js).
// lines: what they say when there is nothing else to talk about, one set per visit. after: other lines once a task is done (the last one counts). job, vendor, faith: what they offer.
const gold = { coat: '#ad2738', trim: '#ffd27a' };
export const DAWNHOLD = [
  {
    id: 'edda',
    name: 'Queen Edda Voss',
    title: 'Queen of Valedorn',
    job: 'commander', // on the throne of the palace (world/palaces.js)
    voice: 'woman-low',
    look: {
      ...gold,
      skin: '#d9a77c',
      hair: '#8a8d96',
      style: 'braids',
      face: 'scar',
      plate: true,
      hat: 'crown',
      hatColor: '#d9a441',
      eyes: '#4d6f8a',
      royal: 'sun',
      tool: 'shield',
    },
    after: {
      dawn5: [
        [
          'Corvin’s written me eleven pages about what the Ember does to people. I’ve read them twice. Keep it to yourself for now.',
        ],
      ],
      dawn8: [
        [
          'I’m getting the boots off the soldiers and the ploughs out of the sheds. There’s a field up north that hasn’t seen barley in nine years.',
          'Sit down for a while, if you’ve got the time. There’s no hurry any more.',
        ],
      ],
    },
    lines: [
      [
        'What is it? I’ve got a few minutes.',
        'I was a farmer before all this. Barley, mostly. People forget that, and some days I do too.',
      ],
      ['I write to the families myself. It takes most of the night, but they shouldn’t have to hear it from a clerk.'],
      [
        'It’s the Ember that keeps the hall this warm. You get used to it. When I’m away from the city I can’t sleep for the cold.',
      ],
    ],
  },
  {
    id: 'brannic',
    name: 'Old Brannic',
    title: 'Quartermaster',
    x: -680,
    y: -52,
    job: 'stores',
    vendor: 'stores',
    voice: 'man-old',
    look: { coat: '#8a6a3a', trim: '#e8d9b4', hair: '#cfc8bb', beard: '#d8d2c6', style: 'bald', longBeard: true, tool: 'shield' },
    lines: [
      ['Need boots? Everybody asks me for swords, and then they walk to the front with holes in their shoes.'],
      ['I count everything on these shelves twice a day. If something goes missing, I’ll know about it.'],
    ],
  },
  {
    id: 'ilka',
    name: 'Sister Ilka',
    title: 'Voice of the Ember Choir',
    x: -475,
    y: -296,
    faith: 'ember',
    voice: 'woman',
    look: { coat: '#c25a2c', trim: '#fff0c0', hair: '#c0562a', style: 'long', aura: '#ff9a3c', hat: 'flower', tool: 'bell' },
    after: {
      dawn5: [['We still sing, but we sing with the fires low now. It sounds better, to be honest. You can hear everybody.']],
    },
    lines: [
      [
        'The choir practises at noon and at dusk, if you’d like to come and listen. We sing to the Ember.',
        'Last winter it sang back. We all heard it. Nobody knew the language, and I’ve been trying to write it down ever since.',
      ],
    ],
  },
  {
    id: 'corvin',
    name: 'Archivist Corvin',
    title: 'Keeper of the Burned Library',
    x: -352,
    y: -48,
    vendor: 'books',
    voice: 'man-old',
    look: { coat: '#4a4e6b', trim: '#d8c48a', hair: '#e4e0d4', face: 'glasses', style: 'wild', beard: '#e4e0d4', tool: 'scroll' },
    after: {
      dawn7: [
        [
          'I’ve hung Emmerich’s portrait in the hall, where I can see it. I write down one thing about him every day. Today it was that he was afraid of geese.',
        ],
      ],
    },
    lines: [
      [
        'Welcome to the library, or what’s left of it! We pulled these books out of a fire, so I must apologise for the smell, and for the ones that stop halfway through.',
      ],
      [
        'Are you looking for something in particular? I have histories of every war we’ve lost, and a surprisingly good history of bread.',
      ],
    ],
  },
  {
    id: 'hama',
    name: 'Hama Coalhand',
    title: 'Master Smith',
    x: 395,
    y: -50,
    vendor: 'smith',
    voice: 'woman-low',
    look: { coat: '#5c3a2a', trim: '#e0913c', hair: '#2a1c18', skin: '#9a6a48', style: 'bun', tool: 'hammer' },
    lines: [
      ['If something’s broken, leave it on the bench. If you want something new, the prices are on the board. I don’t haggle.'],
      [
        'I made the Queen’s wedding ring, years ago. She still wears it on a chain under her armour. You didn’t hear that from me.',
      ],
    ],
  },
  {
    id: 'rook',
    name: 'Rook Harrow',
    title: 'Stablemaster',
    x: 620,
    y: -50,
    vendor: 'stable',
    voice: 'man',
    look: {
      coat: '#6a5230',
      trim: '#c9a24e',
      hair: '#6a3a1c',
      hat: 'wide',
      hatColor: '#5a4426',
      beard: '#6a3a1c',
      tool: 'satchel',
    },
    lines: [
      ['That’s Biscuit. He’ll eat your sleeve if you stand there.'],
      ['Don’t try to ride into a fight. A horse will throw you off as soon as something hits it, and you can’t really blame it.'],
    ],
  },
  {
    id: 'quill',
    name: 'Factor Quill',
    title: 'Road surveyor',
    x: 640,
    y: 282,
    voice: 'man-high',
    look: { coat: '#2f4a3e', trim: '#f2c84e', hair: '#1f1a18', face: 'glasses', hat: 'cap', tool: 'scroll' },
    lines: [['The only path into the Shadow Wastes leads south through the Nightgate. Listen for the three stones.']],
  },
  {
    id: 'sabatine',
    name: 'Madame Sabatine',
    title: 'The Last Candle',
    x: 200,
    y: 652,
    job: 'tavern',
    voice: 'woman',
    look: { coat: '#7a2a44', trim: '#f0c2a0', hair: '#1c1420', style: 'bun', skin: '#b98660' },
    lines: [
      [
        'Sit wherever you like, except for the corner table. That’s for the lads who haven’t come back yet. We still put their cups out.',
      ],
      [
        'I hear most things in here. If you’re after one of the rare beasts, give me three gold and I’ll tell you where it was last seen.',
      ],
    ],
  },
  {
    id: 'vetch',
    name: 'Vetch',
    title: 'Elixirs & Regrets',
    x: -240,
    y: 296,
    vendor: 'alchemist',
    voice: 'man-high',
    look: { coat: '#4d6a3a', trim: '#b6ff7a', hair: '#8ad06a', style: 'wild', face: 'glasses', aura: '#9aff8a', tool: 'potion' },
    lines: [['Drink it all in one go, and then put the bottle down. They do burst sometimes. It’s rare! It’s fairly rare.']],
  },
  {
    id: 'petra',
    name: 'Petra Vane',
    title: 'Gem Cutter',
    x: 270,
    y: 206,
    vendor: 'gems',
    voice: 'woman',
    look: { coat: '#3d5a86', trim: '#9fe0ff', hair: '#d8b26a', style: 'braids' },
    lines: [
      [
        'I can set a gem in anything you’re wearing. Choose carefully, though. Once it’s in, I can’t get it out again without breaking it.',
      ],
    ],
  },
  {
    id: 'odo',
    name: 'Dice Odo',
    title: 'Games of Skill',
    x: 550,
    y: 361,
    vendor: 'gambler',
    voice: 'man',
    look: { coat: '#6a3a6a', trim: '#ffd27a', hair: '#141214', face: 'patch', hat: 'cap', hatColor: '#2a1c2c' },
    lines: [['Step up and try your luck! Somebody won a legendary blade here only last week. I can’t remember who.']],
  },
  {
    id: 'gerda',
    name: 'Gerda Ironbraid',
    title: 'Guild of Trophies',
    x: 890,
    y: -218,
    vendor: 'hunter',
    voice: 'woman-low',
    look: { coat: '#5a4632', trim: '#dcc9a2', hair: '#b3612c', style: 'braids', face: 'scar', hat: 'horns' },
    lines: [
      [
        'See that empty spot on the wall? That’s for the next one. I’ve hunted six of the rare beasts so far, and I’ve got a scar from every one of them.',
      ],
    ],
  },
  {
    id: 'haldor',
    name: 'Drillmaster Haldor',
    title: 'The Ring',
    x: -395,
    y: 270,
    voice: 'man-low',
    guard: true,
    look: { ...gold, hair: '#5a3a24', beard: '#5a3a24', hat: 'helm', hatColor: '#d9a441' },
    lines: [
      [
        'The circles on the floor are for practice. When one lights up, get out of it. Every big enemy gives you a warning like that, and most people get hurt because they wanted one more swing.',
      ],
    ],
  },
  {
    id: 'pip',
    name: 'Pip',
    title: 'Messenger, age nine',
    x: 90,
    y: 60,
    small: true,
    voice: 'child',
    look: { coat: '#c8862c', trim: '#fff', hair: '#a5561c', hat: 'cap', hatColor: '#8f3420', tool: 'scroll' },
    lines: [
      ['I’m the fastest messenger in the whole city! Only Biscuit’s faster, and he’s a horse, so that doesn’t count.'],
      ['The statue in the square moves at night. I stayed up and watched it! Nobody believes me.'],
    ],
  },
  {
    id: 'mott',
    name: 'Gravekeeper Mott',
    title: 'The Quiet Field',
    x: -800,
    y: -300,
    voice: 'man-low',
    look: { coat: '#3c3f48', trim: '#8a8f9a', hair: '#70737c', hat: 'hood', hatColor: '#2c2f38' },
    lines: [['I read all the names out loud every evening. It takes about two hours. You’re welcome to stay and listen.']],
  },
  {
    id: 'tessaly',
    name: 'Tessaly Rune',
    title: 'Gardener',
    x: 380,
    y: -596,
    voice: 'woman',
    look: { coat: '#4f7a4a', trim: '#ffe0f0', hair: '#e6c478', hat: 'flower', style: 'long' },
    lines: [
      [
        'These roses ought to turn towards the sun, but they all lean towards the Rift. I’ve turned the pots around twice, and by the next morning they’d turned back.',
      ],
    ],
  },
  {
    id: 'bram',
    name: 'Bram the Debtor',
    title: 'In the stocks',
    x: -905,
    y: 104,
    voice: 'man',
    look: { coat: '#7a6a58', trim: '#a89a80', hair: '#4a3a2c', style: 'wild' },
    lines: [
      [
        'I owe Odo forty gold, so he had me locked up until I can pay him. And I can’t earn anything while I’m locked up. I don’t think he’s thought this through.',
      ],
    ],
  },
  {
    id: 'sera',
    name: 'Sera of the Wall',
    title: 'Praetorian, off duty',
    x: 894,
    y: 136,
    voice: 'woman-low',
    guard: true,
    look: { ...gold, hair: '#2c1c14', hat: 'helm', hatColor: '#f0c65c', skin: '#a8744e' },
    lines: [
      [
        'There are nineteen of us guarding this wall. If you ever have to fight one of us, watch the ground. We always mark where we’re going to hit. It’s only fair.',
      ],
    ],
  },
  {
    id: 'nan',
    name: 'Nan Cobb',
    title: 'Pies',
    x: 410,
    y: 361,
    voice: 'woman-old',
    look: { coat: '#a8564a', trim: '#fff0d8', hair: '#efe9de', style: 'bun', tool: 'bread' },
    lines: [['Meat pies, love, fresh this morning. It’s beef. I don’t know why everyone keeps asking.']],
  },
  {
    id: 'ansel',
    name: 'Ansel Grey',
    title: 'Painter',
    x: -100,
    y: 120,
    voice: 'man-high',
    look: { coat: '#8a94a8', trim: '#e86a5a', hair: '#e0d0a8', hat: 'cap', hatColor: '#3f4a6a' },
    lines: [
      [
        'I paint the sunrise from this spot every morning. Last night I put all of this year’s pictures in a row, and the sun gets a little bigger in every one. I thought it was my mistake, so I measured it.',
      ],
    ],
  },
];
