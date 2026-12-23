// The people of Lumenfall, city of the Principality of Caelune. Places are relative to the plaza, mirrored (world/strongholds.js).
const night = { coat: '#125369', trim: '#bcf1ef' };
export const VEILSPIRE = [
  {
    id: 'ysolde',
    name: 'Princess Ysolde',
    title: 'Sovereign of Caelune',
    job: 'commander', // on the throne of the palace (world/palaces.js)
    voice: 'woman',
    look: {
      ...night,
      skin: '#cdb6c8',
      hair: '#f0ecff',
      style: 'long',
      hat: 'crown',
      eyes: '#8a6ae0',
      aura: '#62e1eb',
      royal: 'moon',
      tool: 'bell',
    },
    after: {
      veil4: [
        ['There’s a letter on the table that I haven’t opened. I know who it isn’t from, and I still can’t throw it away.'],
      ],
      veil8: [
        [
          'No post today. I’ve started going for a walk at that hour instead.',
          'Edda is coming for dinner on Sunday. She’ll complain about the chairs.',
        ],
      ],
    },
    lines: [
      [
        'Do come in. I was just reading my post.',
        'My husband writes to me every week. It’s a funny thing, his handwriting used to be much worse than this.',
      ],
      ['Edda Voss and I were friends once. She was at my wedding and I was at hers. I don’t suppose she mentions it.'],
      ['People keep telling me that nine years is long enough to grieve. I ask them to leave, usually.'],
    ],
  },
  {
    id: 'moth',
    name: 'Moth',
    title: 'Keeper of Stores',
    x: -680,
    y: -52,
    job: 'stores',
    vendor: 'stores',
    voice: 'man-high',
    look: { coat: '#3d3a52', trim: '#b9adff', face: 'moth', hair: '#5a5478' },
    lines: [
      ['Everybody asks about the mask. I like the mask. Now, what do you need?'],
      ['What you’ve earned is on the third shelf. Please don’t touch the fourth shelf. That’s where I sleep.'],
    ],
  },
  {
    id: 'nocturne',
    name: 'Mother Nocturne',
    title: 'Hands of the Pale Mother',
    x: -475,
    y: -296,
    faith: 'mother',
    voice: 'woman-old',
    look: {
      coat: '#dcd4ea',
      trim: '#8a7ad0',
      hair: '#ffffff',
      hat: 'hood',
      hatColor: '#efeaf8',
      aura: '#d8d0ff',
      tool: 'beacon',
    },
    after: { veil5: [['Keep your voice down, dear, they’re still eating. I’ve had to borrow chairs from all over the city.']] },
    lines: [
      [
        'Hello, dear. The Pale Mother keeps a place for all of our dead, you know. I lay the table for them every evening.',
        'It’s been very quiet lately. I’m sure it’s nothing. Don’t mention it to the Princess, she has enough to worry about.',
      ],
    ],
  },
  {
    id: 'noname',
    name: 'The Librarian',
    title: 'Keeper of the books',
    x: -352,
    y: -48,
    vendor: 'books',
    voice: 'man-low',
    look: { coat: '#2a2c4c', trim: '#9aa0d8', face: 'mask', hair: '#16182c', hat: 'hood', hatColor: '#20223c' },
    after: { veil2: [['Do call me Wilhelmina. I’ve put it on the door and on all my books, in case it happens again.']] },
    lines: [
      [
        'Can I help you find something? I’m the librarian. I’d tell you my name, but it’s been taken.',
        'If you meet anybody who’s using it, please let me know.',
      ],
    ],
  },
  {
    id: 'ferrix',
    name: 'Ferrix Moonhammer',
    title: 'Master Smith',
    x: 395,
    y: -50,
    vendor: 'smith',
    voice: 'man-low',
    look: { coat: '#3a3f5c', trim: '#9fc6ff', hair: '#b9c4d8', beard: '#b9c4d8', skin: '#a9a0c0', longBeard: true },
    lines: [
      [
        'We can’t have open flames in this city, so I work the metal cold. It takes three times as long and it’s three times as loud. My neighbours hate me.',
      ],
    ],
  },
  {
    id: 'sorrelwind',
    name: 'Lady Sorrelwind',
    title: 'Mistress of Horse',
    x: 620,
    y: -50,
    vendor: 'stable',
    voice: 'woman',
    look: { coat: '#5a4c86', trim: '#ded6ff', hair: '#c08a5a', style: 'braids', hat: 'horns' },
    lines: [
      [
        'Please keep your voice down near the stalls, they’re sensitive animals. That one still hasn’t forgiven me for cutting her mane.',
      ],
    ],
  },
  {
    id: 'hush',
    name: 'Mister Hush',
    title: 'Road surveyor',
    x: 640,
    y: 282,
    voice: 'man',
    look: { coat: '#24242f', trim: '#c9c9d8', hair: '#101018', hat: 'wide', hatColor: '#1c1c26', skin: '#b8b4c4' },
    lines: [['The only path into the Shadow Wastes leads south through the Nightgate. Listen for the three stones.']],
  },
  {
    id: 'velvet',
    name: 'Old Velvet',
    title: 'The Sunken Moon',
    x: 200,
    y: 652,
    job: 'tavern',
    voice: 'woman-old',
    look: { coat: '#5c2a5a', trim: '#f0c0e0', hair: '#8a86a0', style: 'bun', skin: '#c9a8a8' },
    lines: [
      ['What’ll you have? Oh, don’t sit there, that’s Harald’s seat. Yes, I know you can’t see him.'],
      ['You hear all sorts behind a bar. Give me three gold and I’ll tell you where one of the rare beasts has been seen.'],
    ],
  },
  {
    id: 'umbra',
    name: 'Doctor Umbra',
    title: 'Tinctures',
    x: -240,
    y: 296,
    vendor: 'alchemist',
    voice: 'man-high',
    look: { coat: '#33304e', trim: '#8fffe0', face: 'mask', hair: '#1c1a2c', hat: 'wide', hatColor: '#26243c', aura: '#8fffe0' },
    lines: [['Everything on this table has been tested. Some of it was tested on me. I’m fine, my hair was always like this.']],
  },
  {
    id: 'opaline',
    name: 'Opaline',
    title: 'Gem Cutter',
    x: 270,
    y: 206,
    vendor: 'gems',
    voice: 'woman',
    look: { coat: '#6a7ab0', trim: '#ffffff', hair: '#bfe6ff', style: 'long', skin: '#d8cce0' },
    lines: [
      [
        'I can fit a gem to anything you’re wearing, but I can’t take it out again, so do be sure about it. People never are, and then they come back here and shout at me.',
      ],
    ],
  },
  {
    id: 'twin',
    name: 'The Laughing Twin',
    title: 'Fair odds',
    x: 550,
    y: 361,
    vendor: 'gambler',
    voice: 'man-high',
    look: { coat: '#8a3a6a', trim: '#ffe0f4', face: 'mask', hair: '#f0f0f0', hat: 'cap', hatColor: '#4a2048' },
    lines: [['I used to run this stall with my brother. He was the honest one. So, do you want to play?']],
  },
  {
    id: 'vae',
    name: 'Huntress Vae',
    title: 'Guild of Trophies',
    x: 890,
    y: -218,
    vendor: 'hunter',
    voice: 'woman-low',
    look: { coat: '#2f4a52', trim: '#a8e0e0', hair: '#101820', style: 'braids', face: 'patch' },
    lines: [
      [
        'If you’re going after the rare beasts, work on your footwork first. They’re quicker than they look, and they won’t run away from you.',
      ],
    ],
  },
  {
    id: 'cassian',
    name: 'Cassian Dusk',
    title: 'Duelling Master',
    x: -395,
    y: 270,
    voice: 'man',
    guard: true,
    look: { ...night, hair: '#1c1830', hat: 'helm', hatColor: '#6f6ab0' },
    lines: [
      ['When the floor lights up, move. It sounds obvious, and I still have to carry two or three students home every week.'],
    ],
  },
  {
    id: 'lark',
    name: 'Lark',
    title: 'Page, age ten',
    x: 90,
    y: 60,
    small: true,
    voice: 'child',
    look: { coat: '#6a5ab8', trim: '#fff', hair: '#3a2a50', style: 'braids' },
    after: { veil5: [['Gran came by to say goodbye, the real one. She got my name right! She also said I need a haircut.']] },
    lines: [
      [
        'My gran died last year, but she talks to me through the mirror on Tuesdays.',
        'Last Tuesday she called me Lars. My name’s Lark. She’s the one who picked it!',
      ],
    ],
  },
  {
    id: 'ossian',
    name: 'Ossian Pale',
    title: 'Candle-lighter of the dead',
    x: -800,
    y: -300,
    voice: 'man-old',
    look: { coat: '#4a4a5c', trim: '#ffe0a0', hair: '#d8d8e4', beard: '#d8d8e4', hat: 'hood', hatColor: '#33334a' },
    after: {
      veil3: [
        ['I’ve stopped writing to the stones. I just sit with her grave for a bit in the evening and tell her about my day.'],
      ],
    },
    lines: [
      [
        'I light a candle on every grave. There are a lot more graves than there used to be, so I have to start earlier. Mind the wax.',
      ],
    ],
  },
  {
    id: 'isolde',
    name: 'Wisteria',
    title: 'Night gardener',
    x: 380,
    y: -596,
    voice: 'woman',
    look: { coat: '#5a5a9c', trim: '#e0b8ff', hair: '#9a7ad0', style: 'long', hat: 'flower' },
    lines: [
      [
        'These flowers only open after midnight, and only when nobody’s watching. I’ve been growing them for six years and I’ve never seen one open.',
      ],
    ],
  },
  {
    id: 'fenwick',
    name: 'Fenwick',
    title: 'In the stocks',
    x: -905,
    y: 104,
    voice: 'man-high',
    look: { coat: '#6a6478', trim: '#9a94a8', hair: '#8a6a4a', style: 'wild' },
    after: {
      veil4: [
        [
          'The Princess came down here herself last night. She said that I was right, and she’d have me out by Friday. She didn’t say which Friday.',
        ],
      ],
    },
    lines: [
      [
        'I told the Princess that somebody was forging her letters. She put me in here to think about what I’d said. I’ve thought about it, and I still say they’re forged.',
      ],
    ],
  },
  {
    id: 'ravenna',
    name: 'Ravenna',
    title: 'Reaver, off duty',
    x: 894,
    y: 136,
    voice: 'woman-low',
    guard: true,
    look: { ...night, hair: '#0c0a18', hat: 'helm', hatColor: '#8a7ad0' },
    lines: [
      [
        'When we fight, we step through the veil and come out behind you. It’s freezing in there. But lately there’s been one warm spot, and none of us want to go near it.',
      ],
    ],
  },
  {
    id: 'crumb',
    name: 'Auntie Crumb',
    title: 'Black bread',
    x: 410,
    y: 361,
    voice: 'woman-old',
    look: { coat: '#4a3a4c', trim: '#e8dcd0', hair: '#c8c0cc', style: 'bun' },
    lines: [
      ['I’ve got black bread, or the other black bread. The ghosts get theirs for free. The birds have started to notice.'],
    ],
  },
  {
    id: 'celeste',
    name: 'Celeste Wren',
    title: 'Star-painter',
    x: -100,
    y: 120,
    voice: 'woman',
    look: { coat: '#24306a', trim: '#ffe9a0', hair: '#ffe0a8', style: 'bun' },
    lines: [
      [
        'I make maps of the stars. There’s a new one over the March, out in the east. I first drew it on Monday, and it’s got bigger every night since. Stars don’t do that.',
      ],
    ],
  },
];
