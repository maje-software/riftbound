// Tasks outside the two storylines: the mounts, the hunters' contracts, the March, the secrets. See quests/journey.js.
import { MATRIARCH_DEN, far } from '../../core/constants.js';

const CX = far(1000),
  CY = far(5060);
export const ROADS = [
  // ---- A horse of one's own -----------------------------------------------------------------------------------------
  {
    id: 'horse1',
    title: 'A Horse Is Not a Thing',
    giver: 'dunstan',
    level: 3,
    intro: [
      'So you want a horse. No. You want to be somewhere else, quickly. That is different, and the horse can tell.',
      'There is one that I would give away, if she would let anybody near her. Start with apples. Plains apples, the bitter ones. Four.',
    ],
    steps: [
      {
        type: 'gather',
        at: [far(640), far(4300)],
        spread: 420,
        count: 4,
        look: 'apple',
        text: 'Gather bitter apples north of Hearthmere',
      },
    ],
    outro: ['She ate the apples. She also ate the sack, and a bit of my sleeve. That is a yes. Nearly.'],
    reward: { xp: 25, coin: 15 },
  },
  {
    id: 'horse2',
    title: 'The Untamed',
    giver: 'dunstan',
    needs: ['horse1'],
    level: 8,
    intro: [
      'She will not leave the paddock, and I know why. There is a stag out on the western plains, white about the eyes, that has run down three of mine.',
      'It is not a bad beast. It was near the Rift when it opened, and it has been running ever since. Let it rest.',
    ],
    steps: [
      { type: 'slay', foe: 'thornstag', at: [far(520), far(3500)], text: 'Give the Untamed its rest on the western plains' },
    ],
    outro: [
      'It lay down? Just like that? Aye. I thought that it might be tired.',
      'Come and meet her properly. She has no name. She has been waiting to see what you shout when you are frightened; that is how a horse gets a name.',
    ],
    reward: { xp: 60, coin: 30, mount: 'courser' },
  },
  // ---- The third cub ----------------------------------------------------------------------------------------------------
  {
    id: 'cub1',
    title: 'Three, Not Two',
    giver: 'thirdcub',
    level: 22,
    intro: [
      'Before the iron plate, before the rage, there was a mother with three cubs. One went out on the ice, and the ice was thin.',
      'It never sank. It is still walking about down there in the white, grown huge with the cold, looking for her. It attacks whatever is not her. Nobody is her.',
      'Bring me four tufts from the old den, so that it will know the smell. Then go and tell it, in the only language it has left, that it may stop.',
    ],
    steps: [
      {
        type: 'gather',
        at: [MATRIARCH_DEN.x - 1150, MATRIARCH_DEN.y + 700],
        spread: 330,
        count: 4,
        look: 'fur',
        text: 'Gather tufts of fur around the old den',
      },
      {
        type: 'slay',
        foe: 'rimebear',
        at: [MATRIARCH_DEN.x + 1900, MATRIARCH_DEN.y + 1500],
        text: 'Find the Third Cub in the snow',
      },
    ],
    outro: [
      'It followed you home. Look at it. It has decided that YOU are her. I am so sorry. Congratulations.',
      'Do not mind the size. It is only a baby.',
    ],
    reward: { xp: 220, coin: 90, mount: 'bear' },
  },
  // ---- Undercover -----------------------------------------------------------------------------------------------------------
  {
    id: 'cow1',
    title: 'Operation Buttercup',
    giver: 'wren',
    intro: [
      'You found me. Nobody finds me. Then it is time. Keep your voice down; the brown one is a gossip.',
      'The Herd has a plan. It has always had a plan. Why do you think there is a secret level in every… never mind. Forget that I spoke.',
      'We need clover. Golden clover. Six. Bring it, and you shall be given a vehicle.',
    ],
    steps: [
      {
        type: 'gather',
        at: [far(760), far(2700)],
        spread: 480,
        count: 6,
        look: 'clover',
        text: 'Gather golden clover. Act natural',
      },
    ],
    outro: [
      'Moo.',
      'That means: "The eagle has landed, the grass is tall, the fence is down." It is a very efficient language.',
      'She answers to Commander Buttercup. Salute before you get on.',
    ],
    reward: { xp: 40, coin: 25, mount: 'cow' },
  },
  // ---- The Deathless March ----------------------------------------------------------------------------------------------------
  {
    id: 'ride1',
    title: 'The Squire Who Waited',
    giver: 'anselm',
    level: 45,
    intro: [
      'Halt! Who goes… oh. You are warm. Nobody who comes here is ever warm.',
      'This is the Deathless March. The king asked that none of his people should ever die, and something very bright said: of course.',
      'They have been marching for four hundred years. My master rode out in order to find the end of the line and turn them round. Sir Evander. He has a horse made of sunlight. He is very good. He is very late.',
      'Can you clear the road a little? Then he will see me better, when he comes.',
    ],
    steps: [{ type: 'kill', match: 'march', count: 14, text: 'Release the Deathless along the March' }],
    outro: ['You made them stop. They said THANK YOU. Did you hear? Nobody says thank you when they are marching.'],
    reward: { xp: 320, coin: 120, dust: 8 },
  },
  {
    id: 'ride2',
    title: 'Four Silver Shoes',
    giver: 'anselm',
    needs: ['ride1'],
    level: 48,
    intro: [
      'I polished her shoes every night. Solis: that is the horse. She must have thrown them, for I have seen them shining out there.',
      'Four of them. If we have all four, then we can call her. A horse always comes back for its shoes. I made that up, but I am sure that it is true.',
    ],
    steps: [
      { type: 'gather', at: [34200, 4600], count: 1, look: 'shoe', text: 'Find the shoe in the northern ranks' },
      { type: 'gather', at: [35600, 8300], count: 1, look: 'shoe', text: 'Find the shoe at the eastern edge of the world' },
      { type: 'gather', at: [33400, 10900], count: 1, look: 'shoe', text: 'Find the shoe among the fallen standards' },
      { type: 'gather', at: [34900, 13600], count: 1, look: 'shoe', text: 'Find the shoe in the silent south' },
    ],
    outro: [
      'They are still warm. Why are they still warm?',
      'If she were lost, then they would be cold. She is not lost. She is STANDING somewhere. With him.',
    ],
    reward: { xp: 380, coin: 140, dust: 10, relic: ['legs', 'Greaves of the Long Road', 'Legendary'] },
  },
  {
    id: 'ride3',
    title: 'The End of the Line',
    giver: 'anselm',
    needs: ['ride2'],
    level: 52,
    intro: [
      'I asked the Toll-Widow. She does not lie, for she has no reason left to.',
      'She says that the bone-wyrm ate the road where he went, and that beyond it there is nothing but light. Vhaldrûn, they called it. It was his banner-beast. It used to let me ride on its nose.',
      'I do not think that it remembers me. Please be quick with it.',
    ],
    steps: [
      { type: 'slay', foe: 'bonewyrm', at: [34700, 15200], text: 'Defeat Vhaldrûn, the Wyrm Without Skin, in the far south' },
    ],
    outro: [
      'Did it… did it put its head down first? For somebody to climb up?',
      '…It always did that. Thank you for telling me.',
    ],
    reward: { xp: 450, coin: 180, dust: 14 },
  },
  {
    id: 'ride4',
    title: 'The Rider Who Stayed',
    giver: 'anselm',
    needs: ['ride3'],
    level: 60,
    intro: [
      'I know where he is. I think that I have known for a while.',
      'He found the end of the line. He could not turn them round, so he stood there and held the light back, so that it should not eat the ones who were already asleep. He is holding it still. It has burned everything off him but the holding.',
      'He will not know you. He will think that you are it. He is the best knight who ever lived, and he will try to kill you with all his heart.',
      'Will you tell him that supper is ready? He will know what it means.',
    ],
    steps: [{ type: 'slay', foe: 'palerider', at: [35500, 11900], text: 'Relieve Sir Evander of his watch' }],
    outro: [
      'He came. He came walking up the road, without any armour on, and he said: "I am sorry that I am late, Anselm. Is there any left?"',
      'There was. I had kept it warm. I do not know how. I think that is simply what waiting is.',
      'We are going to go now, both of us. But she cannot come where we are going. She has run for one person for four hundred years, and she has plenty of running left.',
      'Her name is Solis. She has no skin, and she shines, and she will never, ever leave you. Good luck. You are still warm. Stay like that.',
    ],
    reward: { xp: 1200, coin: 500, dust: 30, mount: 'deathcharger', title: 'the Deathless' },
  },
  // ---- Contracts ---------------------------------------------------------------------------------------------------------------
  ...['gerda', 'vae'].map((giver, i) => ({
    id: 'hunt' + i,
    side: i ? 'moon' : 'sun',
    title: 'A Beast Worth a Song',
    giver,
    level: 12,
    intro: [
      'Ten beasts walk this world that were already old when the Rift was young. The guild pays for proof.',
      'Bring down three. Any three. You will know them when you see them: they have names, and they do not run away.',
    ],
    steps: [{ type: 'deed', deed: 'rare', count: 3, text: 'Bring down three of the ten rare beasts' }],
    outro: [
      'Three! Sit. Eat. Tell it badly. The good versions come later, with the drink.',
      'The guild is open to you. Trophies for gear; the older the beast, the better the gear.',
    ],
    reward: { xp: 260, coin: 150, trophy: 4, marks: 10 },
  })),
  {
    id: 'lion',
    title: 'Ashmane',
    giver: 'osk',
    level: 16,
    intro: [
      'In the Cinder Sea there is a lion whose mane is on fire. It was somebody’s god once. A very small one. It had a village of eleven people.',
      'The village burned, and it has been searching for the eleven ever since. Nobody should have to be a god with nobody to mind. Be gentle, but be thorough.',
    ],
    steps: [{ type: 'slay', foe: 'emberlion', at: [far(2100), far(8300)], text: 'Find Ashmane in the western Cinder Sea' }],
    outro: [
      'Eleven little lights went up, you say, and then a twelfth? Well, then. Well. That is one shrine that I shall not need to visit.',
    ],
    reward: { xp: 170, coin: 90, devotion: 40, relic: ['head', 'Crown of a Very Small God', 'Epic'] },
  },
  {
    id: 'town',
    title: 'Bread for the Broken Field',
    giver: 'sorrel',
    level: 4,
    intro: [
      'You have the look of somebody who could carry something without starting a war over it.',
      'There is a man called Ivo on the Broken Field, between the armies. He digs for both of them, and he forgets to eat. Would you? It is only bread. It is the only thing that still crosses that road for free.',
    ],
    steps: [
      {
        type: 'talk',
        who: 'ivo',
        text: 'Bring bread to Ivo on the Broken Field',
        pages: [
          'From Sorrel? Still warm. Ha. He runs the first mile, the old fool, so that it will be.',
          'I will tell you something in return. When they lie here, and the colours have come off in the rain, I cannot tell which is which. I have stopped trying. I bury them in pairs, so that nobody has to lie alone.',
        ],
      },
    ],
    outro: [
      'In pairs. Yes. That sounds like him.',
      'If ever you must choose a side, go and speak to both of them first. They are each half right. It is the most dangerous thing in the world, to be half right.',
    ],
    reward: { xp: 45, coin: 30 },
  },
];
export const HOME = { x: CX, y: CY };
