// Tasks outside the two storylines: the mounts, the hunters' contracts, the March, the secrets. See quests/journey.js.
import { MATRIARCH_DEN, far } from '../../core/constants.js';

// What Envoy Sorrel tells everybody who comes to Hearthmere (also in homelands.js), after a greeting of their own.
export const twoCities = (greeting) => [
  greeting,
  'Highcrown wants to close the Rift and burn it shut. Lumenfall wants it kept open, because their dead write back to them. Both are sure the other is mad.',
  'I can open both capital waystones for you. Pick a city on your map and hear its ruler out. Visiting costs you no oath.',
];
export const ROADS = [
  // ---- Emberwatch, the starting area: where to go first, and on to Hearthmere -------------------------------------------
  {
    id: 'ember1',
    title: 'A Fire Worth Keeping',
    giver: 'hale',
    prologue: true,
    level: 1,
    intro: [
      'I know that tune. Lark only sings it for people she’s brought back.',
      'The storm put out every watchfire but this one. Wolves got past the cottages. Bandits followed.',
      'Drive off six of them and come back to me. My fire will heal you once you’re clear.',
    ],
    steps: [{ type: 'kill', match: 'ember', count: 6, text: 'Defeat 6 wolves or bandits near the cottages' }],
    outro: [
      'Our last patrol went out to light the other fires. We lost sight of their cart in the rain.',
      'I’m keeping this one burning until they do.',
    ],
    reward: { firstWeapon: true, xp: 8, coin: 6, rep: ['wardens', 150] },
  },
  {
    id: 'ember2',
    title: 'Dry Wood',
    giver: 'hale',
    prologue: true,
    level: 2,
    needs: ['ember1'],
    intro: [
      'A scout found the patrol cart east of our fire. There’s a red feather tied to the wheel. My husband’s mark.',
      'The signal basket’s broken. Split some dry wood from the heart of a tree and mend it for me.',
      'Light the cart. If he’s still out there, the north wall will answer.',
    ],
    steps: [
      {
        type: 'timber',
        text: 'Use Build → Gather to fell one tree for kindling',
        journal:
          'Hold on the trunk until the tree falls. Everyone shares the timber. Each of you needs to cut your own kindling.',
      },
      {
        type: 'repair',
        text: 'Mend and light the cart with the red feather, east of the fire',
        journal: 'Look for a red feather tied to a broken wheel. Stand by the cart and interact to mend the signal basket.',
        notice: 'KINDLING READY · FIND THE CART WITH THE RED FEATHER',
      },
    ],
    report: 'The north wall answered. Take the news to Hale.',
    outro: ['Did you see that light on the palisade? He’s alive.', 'Take our little lantern. I know my way home.'],
    reward: { xp: 12, coin: 6, relic: ['trinket', 'Hale’s Old Lantern', 'Common'], rep: ['wardens', 150] },
  },
  {
    id: 'ember3',
    opens: true,
    title: 'The Road to Hearthmere',
    giver: 'hale',
    prologue: true,
    level: 3,
    needs: ['ember2'],
    intro: [
      'You can’t stay at a campfire forever. Hearthmere is south-west along the road, past the bridge. It’s the only town that isn’t at war.',
      'Two armies are fighting over the Rift, and sooner or later both will want you. Envoy Sorrel carries messages between them and can explain it better than me.',
      'The gate with the golden wings stands south of here. Go through it and follow the road to Hearthmere. Sorrel will be by the fountain.',
    ],
    steps: [
      {
        type: 'talk',
        who: 'sorrel',
        text: 'Find Envoy Sorrel at the fountain in Hearthmere',
        pages: twoCities(
          'You came through the Dawn Gate? Take a seat by the fountain. Both cities will be asking for your help soon.',
        ),
      },
    ],
    outro: ['Sorrel told you, then. I hope you choose well. Come back and tell me about it when you can.'],
    reward: { xp: 18, coin: 12, rep: ['wardens', 250] },
  },
  {
    id: 'strand',
    title: 'The Last Ferry',
    giver: 'nels',
    level: 1,
    intro: [
      'My daughter took the last boat across before the church went under. I know she made it. Her name was on the list.',
      'Take the Dawn Gate south and turn west to Saltwind Strand. Four pages washed up there. There are families still waiting to hear.',
      'Touch the waystone west of the papers. We’ll need to get back to the arch in a hurry.',
    ],
    steps: [
      {
        type: 'gather',
        at: [2900, 8160],
        spread: 250,
        count: 4,
        look: 'letter',
        pickup: 'passenger list',
        text: 'Recover the passenger lists on Saltwind Strand',
      },
    ],
    outro: [
      'Here they are. The Millers, all six of them. I’ll tell their grandmother myself.',
      'Take this for your trouble. Vesper can show you the forge.',
    ],
    reward: { xp: 9, coin: 12 },
  },
  {
    id: 'toll',
    title: 'Under the Bell',
    giver: 'nels',
    level: 5,
    needs: ['strand'],
    intro: [
      'The bell has been ringing since dawn. I saw a man walk into the water when he heard it. I had to drag him out.',
      'At the arch on Saltwind Strand, take the stairs down to the Drowned Belfry and stop the bell keeper. Bring friends if you can.',
    ],
    steps: [{ type: 'boss', boss: 'belfry', text: 'Silence the keeper in the Drowned Belfry' }],
    outro: ['I sat on the bank for an hour this morning and all I could hear was the gulls. I’d forgotten how loud they are.'],
    reward: { xp: 45, coin: 25, crystal: 2 },
  },
  {
    id: 'briar',
    title: 'Lanterns for the Crossing',
    giver: 'nels',
    level: 3,
    needs: ['strand'],
    intro: [
      'I’ve got a boat ready. A lantern would help. The lamps we use here go out in the spray.',
      'You’ll find amber lights in Briarfall, southeast of camp. Five will see us through the night.',
    ],
    steps: [
      {
        type: 'gather',
        at: [12340, 11640],
        spread: 580,
        count: 5,
        look: 'mote',
        pickup: 'amber light',
        text: 'Catch the amber lights in Briarfall',
      },
    ],
    outro: ['See how it burns even under water? My girl used to put them in jars and keep them under her pillow.'],
    reward: { xp: 23, coin: 11, relic: ['offhand', 'Reed’s Storm Lantern', 'Rare'] },
    carry: {
      equipSlot: 'trinket',
      stats: { vitality: 5, reduction: 2, haste: 2 },
      lore: 'Nels bent the hook to fit your belt. A single amber light still circles inside.',
    },
  },
  {
    id: 'warren',
    title: 'Who Steals the Lights',
    giver: 'nels',
    level: 6,
    needs: ['briar'],
    intro: [
      'Those amber lights you caught were fewer than last year, and fewer again the year before. Something in Briarfall is taking them.',
      'There’s a burrow in Briarfall with lanterns hung at its door. Go down, find whatever is hoarding the lights and stop it. They’re small, I hear, but don’t let that fool you.',
    ],
    steps: [{ type: 'boss', boss: 'warren', text: 'Clear the Lantern Warren under Briarfall' }],
    outro: [
      'A brass bird? Look at the three toes stamped into that gear. Dunstan’s sister signed her work like that. Her birds followed the lamps home. Nobody ever told them to stop.',
    ],
    reward: { xp: 60, coin: 30, crystal: 2 },
  },

  // ---- A horse of one's own -----------------------------------------------------------------------------------------
  {
    id: 'horse1',
    title: 'A Horse Is Not a Thing',
    giver: 'dunstan',
    level: 3,
    intro: [
      'You want a horse? I’ve got one here who does nothing but eat. Nobody can get near her, though. She’s bitten two of my lads.',
      'She spits the sweet apples straight back at me. The little bitter ones, though? She’d eat a whole barrel.',
      'Take the north gate and turn left towards the river. Bring me four bitter apples from this bank. We’ll see if she warms up to you.',
    ],
    steps: [
      {
        type: 'gather',
        at: [far(640), far(4420)], // Keep the northernmost fruit on this side of Hearthwater.
        spread: 420,
        count: 4,
        look: 'apple',
        pickup: 'bitter apple',
        text: 'Gather bitter apples north of Hearthmere',
      },
    ],
    outro: [
      'She ate the lot, and a bit of my sleeve. Now look at her ears. She’s listening for a bell that hasn’t rung in years.',
    ],
    reward: { xp: 25, coin: 15 },
  },
  {
    id: 'kestrel',
    title: 'Bring the Strays Home',
    giver: 'dunstan',
    needs: ['horse1'],
    level: 3,
    intro: [
      'My little sister rang the Kestrel Bell when the hill went under. Every loose horse in the valley found its way home that night. She never did.',
      'Go out the east gate, then north to the broken winch at Threshers’ Reach. Take three timber for the yoke, four stone and one iron for the forge below.',
      'Ring it once for her. The brass bird that answers carries the heart of the lift. Her anvil can make a fine weapon of it, too.',
    ],
    steps: [{ type: 'deed', deed: 'hollowChime', text: 'Mend the bell and forge, then defeat the Hollow Chime' }],
    outro: [
      'Did you hear the second bell? That was the little one on my door. The mare took the rope between her teeth and rang it back.',
      'Call it again if you need another heart. Nels Reed in Emberwatch knows the maker’s mark. He says he’s heard a bell under the sea.',
    ],
    reward: { xp: 80, coin: 29, rep: ['wardens', 160] },
  },
  {
    id: 'horse2',
    title: 'The Untamed',
    giver: 'dunstan',
    needs: ['horse1'],
    level: 8,
    intro: [
      'She still won’t leave the paddock, and I know why. There’s a wild stag out on the western plains, a huge thing with white eyes. It’s killed three of my horses, and she can smell it when the wind turns.',
      'It was a normal animal until it got too close to the Rift, and there’s no cure for that. Cross Hearthwater Bridge north of town. Turn northwest and put it down. Make it quick, if you can.',
    ],
    steps: [
      { type: 'slay', foe: 'thornstag', at: [far(520), far(3500)], text: 'Kill the Untamed, the stag on the western plains' },
    ],
    outro: [
      'Thanks. I don’t like asking for that kind of thing, but it had to be done.',
      'She walked straight out of the gate this morning, so I’d say she’s yours. I never gave her a name. You can do that.',
      '(Press Z to get on your horse, and Z again to get off.)',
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
      'You’ll have heard of the Matriarch. Big bear, iron plates, terrible temper. Everybody says she has two cubs. She had three. I was standing right here when the smallest one went through the ice.',
      'It never drowned. The cold got into it and it kept on growing, and now it’s nearly as big as she is. It’s still out there looking for its mother, and it goes for anything that isn’t her.',
      'Pick up four tufts of her fur from around the den. Then find the cub. You’ll have to fight it until it’s too tired to go on, and after that I think the smell will calm it down.',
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
      'Well, look at that. It’s followed you all the way back. I think it’s decided that you’ll do for a mother.',
      'It’ll carry you, if you like. Just don’t let it sit on you. It still thinks it’s small.',
    ],
    reward: { xp: 220, coin: 90, mount: 'bear' },
  },
  // ---- Undercover -----------------------------------------------------------------------------------------------------------
  {
    id: 'cow1',
    title: 'Operation Buttercup',
    giver: 'wren',
    intro: [
      'Moo. Oh, you’re a person! Get down, will you, they’ll see us. I’ve been living undercover with this herd for eleven years, and they still think I’m one of them.',
      'They’re planning something. I don’t know what it is, because my Cow isn’t good enough. But they keep going on about golden clover, and if I brought them some, I think they’d finally let me into the meetings.',
      'I need six bunches. It grows around here on the plains. And if anybody asks, we’ve never met.',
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
      'They loved it. I’m in! The first meeting’s on Thursday, behind the big tree.',
      'They’ve assigned you an officer as well. Her name is Commander Buttercup, and she outranks both of us. You’re allowed to ride her, but salute first.',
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
      'Halt! Who goes there? Oh, you’re alive! Sorry, I have to ask everyone that. I’m Anselm. I’m Sir Evander’s squire.',
      'This is the Deathless March. Our king wished that none of his people would ever die, so now they can’t. They just keep on walking, and it hurts them. It’s been four hundred years.',
      'Sir Evander rode ahead to stop them, and he told me to wait here. Could you clear some of them off the road? Fourteen would be loads. Then he can get back through to me.',
    ],
    steps: [{ type: 'kill', match: 'march', count: 14, text: 'Defeat the Deathless in the March' }],
    outro: [
      'I saw it! They lay down and they didn’t get up again. One of them said thank you to you, I heard it. They never talk when they’re marching.',
    ],
    reward: { xp: 320, coin: 120, dust: 8 },
  },
  {
    id: 'ride2',
    title: 'Four Silver Shoes',
    giver: 'anselm',
    needs: ['ride1'],
    level: 48,
    intro: [
      'Can you help me look for something? Sir Evander’s horse is called Solis, and she has silver shoes. I used to polish them every night. I’ve seen them shining out there in the March, and she wouldn’t lose all four of them unless something was wrong.',
      'There’s one up in the north, one out at the eastern edge, one where the old standards are, and one down in the south. If we had them all, maybe she’d come back for them.',
    ],
    steps: [
      { type: 'gather', at: [68400, 9200], count: 1, look: 'shoe', text: 'Find the shoe in the northern ranks' },
      { type: 'gather', at: [71200, 16600], count: 1, look: 'shoe', text: 'Find the shoe at the eastern edge of the world' },
      { type: 'gather', at: [66800, 21800], count: 1, look: 'shoe', text: 'Find the shoe among the fallen standards' },
      { type: 'gather', at: [69800, 27200], count: 1, look: 'shoe', text: 'Find the shoe in the silent south' },
    ],
    outro: [
      'You found all of them! Feel this, they’re still warm. They’d be cold if she’d lost them a long time ago, wouldn’t they?',
      'So she’s still out there somewhere, and then he must be as well. I knew it!',
    ],
    reward: { xp: 380, coin: 140, dust: 10, relic: ['legs', 'Greaves of the Long Road', 'Epic'] },
  },
  {
    id: 'ride3',
    title: 'The End of the Line',
    giver: 'anselm',
    needs: ['ride2'],
    level: 52,
    intro: [
      'I asked the Toll-Widow where he went. She didn’t want to tell me at first. She says he took the road to the far south, and there’s a bone dragon sitting on it now, so nobody’s been down there since.',
      'It’s Vhaldrûn. He used to be ours. He flew over the castle on feast days, and once he let me sit on his nose. I don’t think he’d remember me now. Could you make it quick, so that it doesn’t hurt him?',
    ],
    steps: [
      { type: 'slay', foe: 'bonewyrm', at: [69400, 30400], text: 'Defeat Vhaldrûn, the Wyrm Without Skin, in the far south' },
    ],
    outro: [
      'Did he put his head down at the end? He always used to do that, so that you could climb on.',
      'Then maybe he did remember a little bit. Thanks for telling me.',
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
      'I went down the south road, now that it’s open, and I saw him! He’s standing at the very end of the March. There’s a light there that wants to get at all the others, and he’s holding it back.',
      'He’s been doing that the whole time. I called him, but he didn’t know me. I don’t think he knows anybody any more. He’ll think that you’re an enemy, and he’s the best fighter there ever was.',
      'You’ll have to beat him, or he’ll never stop. And when he does, will you tell him that supper’s ready? That’s what I always used to shout when it was time to come in.',
    ],
    steps: [{ type: 'slay', foe: 'palerider', at: [71000, 23800], text: 'Defeat Sir Evander at the end of the March' }],
    outro: [
      'He came back! He just walked up the road and said, “Sorry I’m late, Anselm. Is there any left?” And there was, because I’d saved him some.',
      'We’re going now, both of us. Sir Evander says I did really well, and I don’t have to wait any more.',
      'Solis can’t come with us, so he wants you to have her. She looks a bit scary, but she’s really gentle, and she’s the fastest horse in the whole world. Please look after her.',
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
    intro: i
      ? [
          'You’re the one they’ve been talking about. I could use you. There are ten rare beasts in this world, and the guild pays for each one that’s brought down.',
          'Kill any three and you’re a member. A horn sounds when one is near. If you don’t know where to start, Old Velvet at the Sunken Moon will tell you where one was last seen, for three gold.',
        ]
      : [
          'Sit down, have something to eat. You look like you can handle yourself, so I’ll make you an offer. There are ten rare beasts out there, each one bigger and meaner than anything that lives around it, and the guild pays for proof that they’re dead.',
          'Bring down any three and you’re a member. You’ll hear a horn when one of them is close. If you can’t find any, ask Sabatine at the tavern. She usually knows where one’s been seen, and it only costs three gold.',
        ],
    steps: [{ type: 'deed', deed: 'rare', count: 3, text: 'Bring down three of the ten rare beasts' }],
    outro: i
      ? [
          'Three already. My first three took me two years.',
          'You’re a member now. You can buy gear here with the gold from your hunts. Save up for the expensive pieces.',
        ]
      : [
          'Three of them! And you’ve still got all your fingers. Come on, tell me everything, and start with the biggest one.',
          'You’re in. Spend your hunting gold on gear here. The good pieces cost a lot, but they’re worth it.',
        ],
    reward: { xp: 260, coin: 150, trophy: 4, marks: 10 },
  })),
  {
    id: 'lion',
    title: 'Ashmane',
    giver: 'osk',
    level: 16,
    intro: [
      'Could I ask you a favour? There’s a lion in the western Cinder Sea with its mane on fire. People call it Ashmane. You wouldn’t think it, but it used to be a god.',
      'Only a small one. It looked after a village of eleven people. I stopped there once, on my way south, and they were very good to me. Then the village burned, and it’s been roaming about looking for them ever since, killing whatever it runs into.',
      'It’s suffering, and it’s dangerous. I’m too old to do anything about it. Would you go and put an end to it?',
    ],
    steps: [{ type: 'slay', foe: 'emberlion', at: [far(2750), far(8350)], text: 'Find Ashmane in the western Cinder Sea' }],
    outro: [
      'Guard Tobin saw it from the south gate. He says eleven little lights went up over the Cinder Sea, and then a bigger one went after them. So it found them in the end. I’m very glad to hear that.',
      'This was on the altar in the village. I’ve carried it around for years. You should have it.',
    ],
    reward: { xp: 170, coin: 90, devotion: 40, relic: ['head', 'Crown of a Very Small God', 'Rare'] },
  },
  {
    id: 'town',
    title: 'Bread for the Broken Field',
    giver: 'sorrel',
    level: 4,
    intro: [
      'Are you heading east, by any chance? I’ve got an errand, and nobody in this town wants to go anywhere near the front.',
      'There’s a man called Ivo who lives on the Broken Field, right between the two armies. He buries the dead for both of them, and he forgets to eat. It’s only a loaf of bread. Would you take it to him?',
    ],
    steps: [
      {
        type: 'talk',
        who: 'ivo',
        text: 'Bring bread to Ivo on the Broken Field',
        pages: [
          'That’s from Sorrel? He sends one every week. Tell him thanks. I ought to write to him, but I’m no good at it.',
          'You want to hear something? After a bit of rain, the colours come off the uniforms, and I can’t tell which side they were on. I used to worry about getting it right. Now I just bury them next to each other.',
        ],
      },
    ],
    outro: [
      'So he’s all right? Good. I do worry about him out there. Here, for your trouble.',
      'If you’re thinking of joining one of the armies, go and talk to both of them first. That’s Queen Voss in Highcrown and Princess Ysolde in Lumenfall. I’ve known them for years, and I still couldn’t tell you which of them is right.',
    ],
    reward: { xp: 45, coin: 30 },
  },
];
