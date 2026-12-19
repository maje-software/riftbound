// Letters sent by the capital surveyors, camp elders and the field gravedigger.
// The reader chooses who receives an additional standing award.
const choice = (who, text, pages, routes) => ({ type: 'talk', who, text, pages, routes });
const ask = (who, text, ...pages) => ({ type: 'talk', who, text, pages });
export const CROSSROADS = [
  ...['sun', 'moon'].map((side, i) => ({
    id: 'roadbook' + i,
    side,
    giver: i ? 'hush' : 'quill',
    title: i ? 'In the Margins' : 'A Map in Two Hands',
    level: 8,
    intro: [
      i
        ? 'Last week the road to the field appeared on my map twice. The ink on the second line is a different colour. I recognise the hand.'
        : 'I’ve got three days to lay out a supply road to the field. There’s a dashed line on the old map and a warning underneath in a hand I can barely read.',
      'Ask Ivo which way the road used to run, then tell the patrol in Hearthmere where to take the wagons.',
    ],
    steps: [
      ask(
        'ivo',
        'Walk the old road to Ivo on the Broken Field',
        'Look down. The little white stones mark a grave. The dashed line is made of them. I used to walk it every evening with a pail and a brush.',
      ),
      choice(
        'elira',
        'Choose a detour with Captain Elira',
        [
          'We’ll keep the wagons clear of the graves. If we go north we can carry kindling up to Hale. If we go south we’ll bring food back to Hearthmere. Which road shall I mark?',
        ],
        [
          ['Take kindling to Emberwatch', 'wardens', 'The north road it is. I’ll put the light wagons first.'],
          ['Bring food back to Hearthmere', 'hearth', 'South, then. I’ll tell Sorrel how many mouths we can feed.'],
        ],
      ),
    ],
    outro: [
      i
        ? 'My father laid out that first road. I’d forgotten how he wrote his sevens.'
        : 'I’ll have the white stones put on every copy. Some of my clerks have family under them.',
    ],
    reward: { xp: 36, coin: 20 },
  })),
  {
    id: 'cairnpost',
    giver: 'brannoc',
    title: 'Room for One More',
    level: 5,
    needs: ['cairn2'],
    intro: [
      'Counted forty-two stones this morning. We’ve had forty-one winters. There’s a little bit of red glass under the extra one.',
      'Ask Veshka in Smokehollow about the glass. Take her answer to Maren at Gullrest Landing.',
    ],
    steps: [
      ask(
        'veshka',
        'Find the glassmaker at Smokehollow',
        'We set red glass over the lamps on the stern of a boat. I made a dozen of those lenses for Maren.',
      ),
      choice(
        'maren',
        'Decide where the next memorial will stand',
        [
          'We lost a stonecutter on her way home. She’d just finished the lamp tower. Her brother left the extra stone. Where shall we put her name?',
        ],
        [
          ['Carve it into the tower', 'tide', 'She used to sit on the second step to eat her lunch. I’ll put her name there.'],
          ['Add it to the cairn', 'cairn', 'There’s still room on the east face, where the sun comes up.'],
        ],
      ),
    ],
    outro: ['It’ll have to be forty-two this year, then. I can keep count of that.'],
    reward: { xp: 25, coin: 16 },
  },
  {
    id: 'remedy',
    giver: 'thessaly',
    title: 'The Root Stays Here',
    level: 5,
    needs: ['glade2'],
    intro: [
      'A fox pup came up the road carrying a scrap of cloth steeped in wildheart. Whoever sent it is using the wrong end of the plant.',
      'Speak to Old Russet at Foxholt. Find out who’s ill and tell our healer in Hearthmere.',
    ],
    steps: [
      ask(
        'russet',
        'Follow the pup’s trail to Old Russet',
        'It’s the trappers. We all got the same rash after clearing a patch of wildheart. I thought it was fleas until the dog got better.',
      ),
      choice(
        'mira',
        'Ask Mira to prepare a remedy',
        [
          'The root burns skin. The leaves calm it. I’ve got enough for a whole pot. Do we send it straight away, or take a day to teach the Circle how to brew it?',
        ],
        [
          ['Send the pot to Foxholt', 'foxfire', 'I’ll seal the lid. One good shake and it comes off.'],
          ['Teach the Circle the recipe', 'circle', 'Right. I’ll start writing it out while the water boils.'],
        ],
      ),
    ],
    outro: ['I’m glad the pup stayed with me. He’s made himself a bed in the good linen.'],
    reward: { xp: 25, coin: 16 },
  },
  {
    id: 'quietfield',
    giver: 'ivo',
    needs: ['town'],
    level: 10,
    title: 'Letters Never Posted',
    intro: [
      'I usually find a name on a belt or a boot. These two had nothing but the same little drawing on their sleeves.',
      'Take the drawing to Nels at Emberwatch. Then ask Sorrel who should receive the news.',
    ],
    steps: [
      ask(
        'nels',
        'Ask Nels about the embroidered sleeve',
        'It’s a little clock with wings. My apprentices used to sew those on their shirts. Those lads took jobs in different cities, but they shared a room here for seven years.',
      ),
      choice(
        'sorrel',
        'Choose how to remember the apprentices',
        [
          'Their families are on opposite sides of the field. We can send them copies of the drawing, or hang it here in the workshop and invite both families.',
        ],
        [
          ['Send both families a copy', 'hearth', 'I’ll make the copies myself. I’ve got a good hand when I take my time.'],
          ['Hold a gathering in the workshop', 'wardens', 'I’ll ask Hale to lend me the long table.'],
        ],
      ),
    ],
    outro: ['I’ll put the same mark on both stones. Folk who come looking will find them.'],
    reward: { xp: 52, coin: 24, relic: ['neck', 'The Winged Hour', 'Rare'] },
  },
];
