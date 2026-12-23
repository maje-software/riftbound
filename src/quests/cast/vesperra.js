// Survivors, craftspeople and traders of Vesperra.
import { villages } from '../../world/coast.js';
// i: whose village (world/coast.js); the place is relative to its middle.
const at = (i, dx, dy) => ({ x: villages[i].x + dx, y: villages[i].y + dy, shore: true });
export const ISLANDERS = [
  {
    id: 'yara',
    name: 'Yara Penn',
    title: 'Keeper of the cable road',
    ...at(0, -660, 140),
    voice: 'woman-low',
    look: { coat: '#285d72', trim: '#ffbb4c', hat: 'cap', hair: '#f6d6ac', skin: '#eec595' },
    after: {
      pilottoll: [
        [
          'The winch beside me can take you back to the last place you rode from. Finish the work at each station to open its line.',
        ],
      ],
      pilotgreyhook: [['I kept you the heel of the loaf. I always think it’s the best bit.']],
    },
    lines: [
      [
        'Blue pennants mark our cable winches. Bring a station back into service and you can ride the line straight to Bellhaven.',
      ],
    ],
  },
  {
    id: 'trell',
    name: 'Trell Ward',
    title: 'Harbourmaster',
    ...at(0, -288, -15),
    voice: 'woman-low',
    look: { coat: '#22577d', trim: '#e7c466', hat: 'cap', hair: '#7a4a30', skin: '#c98d64' },
    after: {
      landfall: [['The post boat sails tonight. There’s room in the bag for a letter if you’ve got someone at home.']],
      wrecker: [['For the first time in a year, my boatmen can sleep through the night.']],
    },
    lines: [['Careful of the third step. I fell through it this morning. You’re welcome to try the others.']],
  },
  {
    id: 'pippa',
    name: 'Pippa',
    title: 'Dockside apothecary',
    ...at(0, -52, 96),
    voice: 'woman',
    vendor: 'alchemist',
    look: { coat: '#ab4967', trim: '#fbb885', hat: 'hood', hair: '#b4532f', skin: '#f0cda6' },
    lines: [['Sip it slowly. If it tastes like raspberries you’ve got the wrong bottle.']],
  },
  {
    id: 'sen',
    name: 'Sen Nettles',
    title: 'Bellfounder',
    ...at(0, 194, -22),
    voice: 'woman-low',
    look: { coat: '#69498b', trim: '#8ce6dd', hat: 'hood', hair: '#2f2430', skin: '#8f5a3c' },
    after: { soundings: [['The chapel bell came all the way from Hearthmere in a basket. I carried it on my lap.']] },
    lines: [
      [
        'My little boy made up a tune for the three bells behind the quay. A gull rides a wave under the keel. He sings it all day.',
      ],
    ],
  },
  {
    id: 'milo',
    name: 'Milo Bright',
    title: 'Miller of Honeywell',
    ...at(1, 35, 53),
    voice: 'man',
    look: { coat: '#af522e', trim: '#f2ce67', hat: 'cap', hair: '#492d31', skin: '#b27352' },
    lines: [['If the flour smells sweet, the bees have found a way into the sacks again.']],
  },
  {
    id: 'marn',
    name: 'Marn',
    title: 'Shipwright',
    ...at(2, -37, 32),
    voice: 'woman-low',
    vendor: 'smith',
    look: { coat: '#2e655c', trim: '#eeb275', hat: 'cap', hair: '#f6d6ac', skin: '#b27352' },
    lines: [
      ['I can tell you who built a boat by the way they drive a nail. My sister always finishes with the side of the hammer.'],
    ],
  },
  {
    id: 'nix',
    name: 'Nix',
    title: 'Lookout at Gull Tower',
    ...at(3, 10, 52),
    voice: 'woman-low',
    look: { coat: '#376287', trim: '#fbf6e6', hat: 'hood', hair: '#492d31', skin: '#eec595' },
    lines: [['It’s my turn up the tower. I don’t mind the height. It’s the ladder I don’t care for.']],
  },
  {
    id: 'lua',
    name: 'Lua Soot',
    title: 'Glass cutter',
    ...at(4, 20, 25),
    voice: 'woman-high',
    vendor: 'gems',
    look: { coat: '#783447', trim: '#f49578', hat: 'cap', hair: '#f6d6ac', skin: '#b27352' },
    lines: [['Every window on this coast came out of my father’s kiln. His first few are a bit green.']],
  },
  {
    id: 'dal',
    name: 'Dal Winters',
    title: 'Keeper of the names',
    ...at(5, 0, 42),
    voice: 'woman-low',
    vendor: 'books',
    look: { coat: '#373461', trim: '#c5a0fa', hat: 'hood', hair: '#8d8794', skin: '#b27352' },
    lines: [['The families used to come here once a year. Now they come every week to look at the list.']],
  },
  {
    id: 'edaTide',
    name: 'Sailor Ellis',
    title: 'Passenger No. 7',
    ...at(5, 1040, 1320),
    voice: 'man-old',
    secret: true,
    look: { coat: '#366d77', trim: '#f6cf4a', hat: 'cap', hair: '#cfc8bd', skin: '#c98d64' },
    lines: [['I’ve been keeping the post dry. You’d think someone would ask whether I’m dry too.']],
  },
];
