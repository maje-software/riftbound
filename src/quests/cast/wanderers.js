// People outside the two faction cities: Hearthmere, the shrines, the March, and the ones nobody is supposed to find.
// Places are on the map. secret: they count for the list of secrets, and have no mark on any map.
import { far, MATRIARCH_DEN } from '../../core/constants.js';

const CX = far(1000),
  CY = far(5060);
export const WANDERERS = [
  {
    id: 'nels',
    name: 'Nels Reed',
    title: 'Keeper of the ferry',
    x: 3300,
    y: 3535,
    job: 'envoy',
    voice: 'man-old',
    look: { coat: '#225972', trim: '#eab879', hair: '#9b8565', beard: '#ceb298' },
    lines: [['When the tide comes in, the old church bell rings under the water. We used to set our watches by it.']],
  },
  // The first person everybody meets: she keeps the fire at Emberwatch (placed by world/emberwatch.js).
  {
    id: 'hale',
    name: 'Warden Hale',
    title: 'Keeps the fire at Emberwatch',
    x: 2915,
    y: 3330,
    job: 'envoy',
    voice: 'woman-low',
    look: { coat: '#7a4a2a', trim: '#f0c46a', hair: '#5a3a24' },
    after: {
      ember3: [
        ['Sorrel will have told you about the two cities by now. Whatever you pick, come back and sit by the fire sometimes.'],
      ],
    },
    lines: [
      ['People turn up in this clearing with no idea how they got here. You’re the third this month. Sit down and get warm.'],
    ],
  },

  {
    id: 'sorrel',
    name: 'Envoy Sorrel',
    title: 'Neither side, both tables',
    x: CX - 132,
    y: CY - 20,
    job: 'envoy',
    voice: 'man',
    look: { coat: '#5f7f5a', trim: '#f0e0b0', hair: '#7a4a2c', beard: '#7a4a2c' },
    after: {
      dawn8: [['They’re writing to each other directly now, so I’m out of work. I’ve never been so pleased about anything.']],
      veil8: [['They’re writing to each other directly now, so I’m out of work. I’ve never been so pleased about anything.']],
    },
    lines: [
      [
        'I carry messages between the two cities, since they won’t talk to each other. Last month I got them to agree on what day it was. It took nine days.',
      ],
    ],
  },
  {
    id: 'dunstan',
    name: 'Farrier Dunstan',
    title: 'Hearthmere Stables',
    x: CX - 95,
    y: CY + 440,
    vendor: 'stable',
    voice: 'man-low',
    look: { coat: '#6a4a30', trim: '#d8b070', hair: '#3a2a1c', beard: '#3a2a1c', skin: '#b98660' },
    after: { horse2: [['How’s she treating you? Check her shoes once in a while, and don’t give her the sweet apples.']] },
    lines: [['Looking for a horse? You’ll be glad of one. It’s a long walk to anywhere from here.']],
  },
  {
    id: 'osk',
    name: 'Pilgrim Osk',
    title: 'Has tried all of them',
    x: CX + 90,
    y: CY + 300,
    faith: 'any',
    voice: 'man-old',
    look: {
      coat: '#d9d0bd',
      trim: '#8a6a4a',
      hair: '#e8e4da',
      hat: 'wide',
      hatColor: '#a89a78',
      beard: '#e8e4da',
      longBeard: true,
    },
    lines: [
      [
        'I’ve spent forty years walking from shrine to shrine, and I never did settle on a god. If you’re looking for one, ask me. I’ve tried them all.',
      ],
    ],
  },
  {
    id: 'bracken',
    name: 'Bracken',
    title: 'Druid of the Old Root',
    x: far(5210) - 260,
    y: far(5010) + 70,
    faith: 'root',
    voice: 'woman-old',
    look: { coat: '#3d5a34', trim: '#c9e08a', hair: '#8a9a6a', style: 'wild', hat: 'flower', aura: '#9adf7a' },
    lines: [
      [
        'The Old Root was here long before the Rift, and I look after this bit of it. Sit down for a while if you like. The moss is dry.',
      ],
    ],
  },
  {
    id: 'halo',
    name: 'Brother Halo',
    title: 'Usher of the First Light',
    x: far(13640) - 170,
    y: far(3230) + 120,
    faith: 'light',
    voice: 'man',
    look: { coat: '#f0e8d0', trim: '#e0a83c', hair: '#fff6d8', hat: 'halo', eyes: '#e0a83c', aura: '#fff0b0' },
    lines: [
      [
        'Welcome, welcome! Whatever you’ve done, the First Light forgives you. People come to us so upset, and they’re so calm by the time they go in.',
      ],
    ],
  },
  {
    id: 'ivo',
    name: 'Ivo',
    title: 'Ferryman without a river',
    x: far(8800) + 40,
    y: far(6000) + 260,
    voice: 'man-low',
    look: { coat: '#4a5a60', trim: '#c0b090', hair: '#50545c', hat: 'wide', hatColor: '#3a444a', beard: '#8a8e94' },
    after: {
      dawn8: [['Nobody’s brought me anyone in weeks. I’ve planted some beans.']],
      veil8: [['Nobody’s brought me anyone in weeks. I’ve planted some beans.']],
    },
    lines: [
      ['I bury the ones who don’t go home, from both armies. Nobody pays me, but nobody stops me either. Mind where you step.'],
    ],
  },
  {
    id: 'anselm',
    name: 'Squire Anselm',
    title: 'Still waiting',
    x: far(18900) + 250,
    y: far(4350) - 130,
    ghost: true,
    voice: 'child',
    look: {
      coat: '#6a9a94',
      trim: '#d8fff4',
      hair: '#b8e8dc',
      skin: '#c8f0e4',
      aura: '#8fffe0',
      hat: 'helm',
      hatColor: '#9ac8c0',
    },
    after: {
      ride4: [
        [
          'We’re nearly ready to go. Sir Evander wants to say goodbye to everybody in the March first, and there are a lot of them.',
          'Is Solis being good?',
        ],
      ],
    },
    lines: [
      [
        'I’m waiting for Sir Evander. He told me to hold his lance, and he said he’d be back before supper.',
        'I don’t get hungry any more, but I’m saving him some.',
      ],
    ],
  },
  {
    id: 'widow',
    name: 'The Toll-Widow',
    title: 'Trades in dust',
    x: far(18900) + 330,
    y: far(4350) + 190,
    vendor: 'grave',
    voice: 'woman-low',
    look: { coat: '#26363a', trim: '#8fffe0', face: 'skull', hair: '#e8e4d8', hat: 'hood', hatColor: '#1c2a2e', aura: '#8fffe0' },
    lines: [
      [
        'My husband’s out there, marching in the fourth rank. I see him go past about twice a year. When you put any of them to rest, bring me the dust and I’ll trade you for it.',
      ],
    ],
  },
  {
    id: 'keeper',
    name: 'The Doorkeeper',
    title: 'Closed his eyes in time',
    x: far(16800) - 190,
    y: far(2260) + 150,
    vendor: 'maw',
    job: 'doorkeeper',
    voice: 'man-low',
    look: { coat: '#5a5348', trim: '#fff0b0', hair: '#3c352c', hat: 'hood', hatColor: '#4a4338', face: 'mask', aura: '#ffe9a0' },
    lines: [
      [
        'Don’t look straight at the door. I used to be an usher here. I led people in for years, and I believed every word of it. Then one day I was slow to close up, and I saw what happens to them.',
        'If you’re going in, look at what I’ve got first. It might help.',
      ],
      ['It’s called Seraphel. It says it loves everybody. I think it means it, and it eats them all the same.'],
    ],
  },
  // ---- Secrets ------------------------------------------------------------------------------------------------------
  {
    id: 'wren',
    name: 'The Cow Whisperer',
    title: 'Moo',
    x: far(330),
    y: far(2350),
    secret: true,
    voice: 'cow',
    vendor: 'cow',
    look: { face: 'cow', hat: 'wide', hatColor: '#c9a24e', trim: '#8a5a1c', coat: '#f0eadb', aura: '#fff0c0' },
    faith: 'moo',
    after: { cow1: [['The meeting was three hours long and it was all about grass. I’ve never been so happy.']] },
    lines: [
      [
        'Moo. Oh! Hello. Sorry, I’ve been undercover with this herd for eleven years, and sometimes I forget to switch back.',
        'They understand everything we say, you know. They just aren’t very interested.',
      ],
    ],
  },
  {
    id: 'dev',
    name: 'A Tired Architect',
    title: 'Out of scope',
    x: far(17700),
    y: far(8900),
    secret: true,
    voice: 'man',
    look: { coat: '#30343c', trim: '#7adfff', hair: '#50443c', face: 'glasses', style: 'wild' },
    lines: [
      [
        'Oh! You’re not supposed to be able to get here. I haven’t finished the paths yet. Well, have a look around, since you’ve come all this way.',
        'I placed every single tree in this world, you know. Then somebody asked for twenty percent fewer, so I did it all again.',
      ],
      ['If you find a bug, do tell me. If it’s the one where a moth sells you boots, that’s on purpose.'],
    ],
  },
  {
    id: 'drowned',
    name: 'Lady of the Reeds',
    title: 'Has your reflection',
    x: far(2950),
    y: far(5900),
    secret: true,
    ghost: true,
    voice: 'woman',
    look: { coat: '#2f6a72', trim: '#b8fff0', hair: '#1c3a3c', style: 'long', skin: '#b8d8d0', aura: '#7ae0d8' },
    lines: [
      [
        'Is this yours? I found it floating in the reeds. It’s your reflection.',
        'It looked a bit worried, so I kept it company. You can have it back now.',
      ],
    ],
  },
  {
    id: 'ninth',
    name: 'The Ninth Bell',
    title: 'Rings itself',
    x: far(9300),
    y: far(8300),
    secret: true,
    voice: 'man-low',
    look: { coat: '#8a5a2a', trim: '#ffd27a', hair: '#8a5a2a', face: 'skull', hat: 'horns', aura: '#ff9a3c' },
    lines: [
      [
        'There are eight bells in the city, one for each watch. I’m the ninth. They took me down because they said the day was long enough already.',
        'I still ring, but only people who are lost can hear me. You should probably get going.',
      ],
    ],
  },
  {
    id: 'thirdcub',
    name: 'Grandfather Frost',
    title: 'Counts cubs',
    x: MATRIARCH_DEN.x + 1500,
    y: MATRIARCH_DEN.y + 900,
    secret: true,
    voice: 'man-old',
    look: {
      coat: '#a9c4dc',
      trim: '#ffffff',
      hair: '#ffffff',
      beard: '#ffffff',
      longBeard: true,
      hat: 'hood',
      hatColor: '#88a8c8',
      aura: '#d0ecff',
    },
    after: { cub1: [['How’s the little one? Eating well? Keep it away from thin ice, will you?']] },
    lines: [
      [
        'They’ll tell you that the Matriarch has two cubs. Well, I’ve lived up here longer than anybody, and I’m telling you there were three.',
      ],
    ],
  },
  {
    id: 'mirror',
    name: 'You, But Polite',
    title: 'A reflection',
    x: far(15400) + 420,
    y: far(3500) - 520,
    secret: true,
    voice: 'woman-high',
    look: { coat: '#c8a878', trim: '#fff8e0', hair: '#e0c8a0', skin: '#f0dcc0', aura: '#ffe0b0', face: 'mask' },
    lines: [
      [
        'After you. No, please, after you. I insist.',
        'I’m what you’d be like if you’d always listened to your mother. It’s a nice life, very tidy. I’ve never been anywhere with a view like this, though.',
      ],
    ],
  },
  {
    id: 'lastking',
    name: 'The King Who Promised',
    title: 'Cannot take it back',
    x: 36300,
    y: 2100,
    secret: true,
    ghost: true,
    tall: true,
    voice: 'man-old',
    look: { coat: '#3c5a5a', trim: '#ffe9a0', face: 'skull', hat: 'crown', hair: '#d8d8c8', aura: '#8fffe0' },
    lines: [
      [
        'I was afraid of losing them. So I asked the light to make sure that none of my people would ever die. It was very kind about it. It only wanted to know where they all lived.',
        'They’re still out there, marching, and I can’t make it stop. If you can help any of them, please do.',
      ],
    ],
  },
  {
    id: 'chef',
    name: 'Pierre',
    title: 'A dogmonkey of taste',
    x: far(6200),
    y: far(1900),
    secret: true,
    voice: 'man-high',
    look: {
      coat: '#ffffff',
      trim: '#d8415a',
      skin: '#8a5a3c',
      hair: '#5a3a24',
      hat: 'wide',
      hatColor: '#ffffff',
      beard: '#5a3a24',
      style: 'wild',
    },
    lines: [
      [
        'Ah, hello! You’ve met my cousins? I’m so sorry. They eat people raw. They don’t even use salt. I’m ashamed to be related to them.',
        'And please don’t show me what’s in your bag. I think I recognise that fur.',
      ],
    ],
  },
];
