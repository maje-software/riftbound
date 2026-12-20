// Work for the two courts, plus local stories available on either side of the war.
export const CIVIL_TASKS = [
  {
    id: 'shortMeasure',
    side: 'sun',
    level: 5,
    title: 'The Missing Ninth',
    giver: 'corvin',
    intro: [
      'Nine flour carts left Reedhaven. Eight reached Highcrown. The tax clerk wants a thief by sunset. I would settle for the ninth cart.',
    ],
    steps: [
      {
        type: 'talk',
        who: 'toll-local-0',
        text: 'Ask Ness for the Old Toll Fort register',
        pages: [
          'Nine axles? He’s counting the one we took off the cart. The miller needed a ferry after the river shifted. Try Aven in Reedhaven.',
        ],
      },
      {
        type: 'talk',
        who: 'reed-local-0',
        text: 'Find Aven beside the post in Reedhaven',
        pages: [
          'There it is, upside down in the shallows. I pitched the seams and poled forty children across in it. Tell your clerk he can tax me a wheel.',
        ],
      },
    ],
    outro: ['I’ve entered it as a naval requisition. Congratulations. You’ve doubled the size of the western fleet.'],
    reward: { xp: 30, coin: 24 },
  },
  {
    id: 'watchGlass',
    side: 'moon',
    level: 8,
    title: 'The Lamp That Answers',
    giver: 'noname',
    intro: [
      'A lamp beyond Sleetwatch repeats our signals a heartbeat before we send them. Take the tower’s discarded lens to Ruan. I want an answer before someone starts a war over a reflection.',
    ],
    steps: [
      {
        type: 'talk',
        who: 'sleet-local-0',
        text: 'Recover the cracked lens from Irsa in Sleetwatch',
        pages: [
          'I turned the whole housing away from the valley. Last night it blinked my daughter’s name. Here. Wrap it in your cloak.',
        ],
      },
      {
        type: 'talk',
        who: 'rime-local-0',
        text: 'Have Ruan inspect the lens in Rimeglass',
        pages: [
          'Two pieces of glass. A thin sheet of Rift ice between them. See the child in the corner? She’s looking at us through the other lamp.',
        ],
      },
    ],
    outro: [
      'The guard wanted me to order that light put out. I’ll send Irsa a second shutter instead. She ought to be able to answer.',
    ],
    reward: { xp: 36, coin: 26 },
  },
  {
    id: 'lostChime',
    level: 4,
    title: 'A Bell for the Living',
    giver: 'copper-local-0',
    intro: [
      'Our bells used to call people home. Now everyone runs for cover. Help me cast a small one for the cider wagons. I need a pear-wood handle, and a sound no one could mistake for a raid.',
    ],
    steps: [
      {
        type: 'talk',
        who: 'orchard-local-0',
        text: 'Ask Len in Pear Hollow for seasoned wood',
        pages: [
          'Here’s a handle from my first barrel. Use the bung as the clapper. The whole thing will sound like a drunk knocking to get back in.',
        ],
      },
      {
        type: 'gather',
        look: 'apple',
        spread: 96,
        count: 3,
        at: [10829, 21610],
        text: 'Collect three windfalls southeast of the Pear Hollow inn',
      },
    ],
    outro: ['Hear that little clunk? Every dog in Bellfoundry has just run to the door. Give them an apple each.'],
    reward: { xp: 24, coin: 18 },
  },
  {
    id: 'nightpost',
    level: 12,
    title: 'Postage Due',
    giver: 'opal-local-1',
    intro: [
      'I charge a copper a word. The dead always send back the same number of words, down to the last one. This morning they sent three extra.',
    ],
    steps: [
      {
        type: 'gather',
        at: [53335, 16680],
        spread: 74,
        count: 3,
        look: 'letter',
        text: 'Retrieve the scraps caught outside Opal Court’s south gate',
      },
      {
        type: 'talk',
        who: 'moss-local-0',
        text: 'Ask Anet in Mosslight to bring out the faded ink',
        pages: ['A little mushroom sap, a minute in the light… “Wear your scarf.” Someone has a mother on the other side.'],
      },
    ],
    outro: [
      'That would be me. I thought I recognised the handwriting. Here, take your fee. She’d hate to think I was in arrears.',
    ],
    reward: { xp: 34, coin: 21 },
  },
];
