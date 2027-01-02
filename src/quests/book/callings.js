// Three chapters of the road atlas. Each class follows a different thread from Emberwatch to Mosslight.
const roads = [
  [
    [18860, 14820],
    [19020, 14820],
    [19200, 14820],
    [19360, 14820],
    [19460, 14820],
  ],
  [
    [36950, 11280],
    [37110, 11280],
    [37290, 11280],
    [37450, 11280],
    [37550, 11280],
  ],
  [
    [51445, 11623],
    [51285, 11600],
    [51105, 11570],
    [50945, 11550],
    [50845, 11524],
  ],
];
const towns = ['Tavi Reed', 'Irsa', 'Anet'];
const starts = [
  [
    'Unfold the sheet east of Tavi',
    'Take the east track out of Tavi’s camp. Open the folded map. The figures in the ink can feel your skills.',
  ],
  [
    'Read the sheet north of Sleetwatch',
    'Walk straight out of Sleetwatch’s north gate to the highway. Unfold the next sheet. Follow the ink east.',
  ],
  [
    'Light the map north of Mosslight',
    'Take the northern path from the inn. Unfold the map on the highway and follow the lit figures west.',
  ],
];
const end = [
  ['Take the first impression', 'Collect the stamp from the end of the paper trail. Tavi can cut a seal from it.'],
  ['Turn over the plate', 'Pick up the print at the eastern edge of the trail. Irsa has a second engraving for your seal.'],
  [
    'Choose who gets the last sheet',
    'Walk to one of the two posts and send your page. Earn standing with that community when you return to Anet.',
  ],
];
const next = [
  'Irsa at Sleetwatch has the next sheet. Find her when you reach level 20.',
  'This print needs a good lamp. Anet grows them in Mosslight. Find him at level 27.',
  'You’ve earned the last temper on your seal.',
];
// Index along the trail, resolved ability or interaction, short instruction, journal, optional moving or split mark.
const warrior = [
  [
    'Flour on the Harness',
    'Kit’s mother wrote from Emberwatch. Her boy held a lane open for seven wounded soldiers. Now someone’s found his flour cart here, with a dent in the axle the size of a man.',
    'I traced the dents on this sheet. Charge the painted ram, then turn your Cleave full circle to throw off the hooks.',
    [
      [
        1,
        'ram',
        'Charge the brass ram',
        'Face the paper ram and use Charge from the clear ground to its west. The impact readies a sweeping Cleave.',
      ],
      [
        1,
        'sweep',
        'Sweep both hooks with Cleave',
        'Cleave beside the ram after Charge. If the opening slips, every third Cleave sweeps the whole circle.',
        'pair',
      ],
    ],
    'The hooks pulled outwards. Kit was towing something heavy up the bank. There’s a second set of wheel tracks.',
  ],
  [
    'A Weight on the Rope',
    'The second cart belongs to our laundry. We put old sheets over the wounded so the lookouts would think we were hauling linen.',
    'The rope got caught under the snow gate. Break the latch with Earthshatter. Raise your banner between the carts and catch the gate with Second Wind.',
    [
      [
        1,
        'quake',
        'Break the latch with Earthshatter',
        'Face the brass latch from a few paces west. The second wave of Earthshatter reaches farther than the first.',
      ],
      [
        2,
        'banner',
        'Cover both carts with War Banner',
        'Plant War Banner between the two painted axles. Both must be in the same circle.',
        'wide',
      ],
      [
        3,
        'parry',
        'Catch the gate during Second Wind',
        'Stand by the gate. Use Second Wind and interact before the two-second parry ends.',
      ],
    ],
    'That explains the white flag they saw. Somebody had hung out a sheet to dry. I still owe the laundry a rope.',
  ],
  [
    'The Eighth Bowl',
    'We’ve seven cots in the back room. A boy stayed up all night passing us hot broth. I’d like to put his name on the pay sheet, if you can help me spell it.',
    'Charge through the cart brake. Sweep the hooks, then clear the lock on the payroll box with Earthshatter. Send the account to the watch or the town kitchens.',
    [
      [1, 'ram', 'Charge the rolling brake', 'A wedge holds the wheel. Approach from the east and Charge the brass head.'],
      [
        1,
        'sweep',
        'Cut both ropes with a full Cleave',
        'Spend the ready Cleave between the ropes, or build up to a third swing.',
        'wide',
      ],
      [
        3,
        'quake',
        'Aim Earthshatter at the payroll lock',
        'Stand a few paces east of the box and aim Earthshatter at the moving latch.',
        'sway',
      ],
    ],
    'Kit. Good. I can stop writing “kitchen boy” on the accounts. He’s asked for his wages in flour.',
    'Keeper of the Eighth Bowl',
  ],
];
const ranger = [
  [
    'The Dry Ford',
    'Three families came up from the mill ford. They brought a map of the crossing. A wolf had put a muddy paw right on the safest spot.',
    'Rain on the two wheel marks to show where the bank gave way. Pin the little bird that flies out with Barbed Volley. I want to see what’s tied to its foot.',
    [
      [
        1,
        'arrows',
        'Rain of Arrows over both wheel marks',
        'Centre Rain of Arrows between the wheels. Water must touch both tracks in the same shower.',
        'pair',
      ],
      [
        2,
        'barb',
        'Snare the bird with Barbed Volley',
        'Lead the little bird or wait for its turn. Land Barbed Volley over its shadow.',
        'sway',
      ],
    ],
    'A tiny brass sleeve. Somebody’s been flying messages across the ford. I’ll send the bird home with a scrap of my own.',
  ],
  [
    'A Smell of River Mint',
    'Your bird came in yesterday. We found river mint in its sleeve. It grows around the sluice where we lose a sheep every thaw.',
    'Have your wolf smell the mint. Use Survival Instinct to catch the runaway, then pin the two gate ropes in one Barbed Volley.',
    [
      [
        1,
        'wolf',
        'Read the tracks with your wolf',
        'Call Wolf near the tracks and inspect them while your wolf is close. A spirit wolf can help too.',
      ],
      [
        2,
        'chase',
        'Catch the runner during Survival Instinct',
        'Get close to the running bird, use Survival Instinct and interact before the speed fades.',
        'sway',
      ],
      [
        3,
        'barb',
        'Pin both ropes with Barbed Volley',
        'Aim Barbed Volley between the ropes. You need to catch both knots at once.',
        'pair',
      ],
    ],
    'There’s a second bird under the sluice. A youngster. Somebody’s been using the sleeve to bring it food.',
  ],
  [
    'The First Long Flight',
    'A hunter brought me a nest with two hungry mouths and a bent brass sleeve. They’re big enough to try the return flight today.',
    'Soak the snares on the map, pin the sprung one, then bring a wolf to flush the pair. Send the flight path to the watch or the trappers.',
    [
      [
        1,
        'arrows',
        'Soak both snares with Rain of Arrows',
        'Place the rain between the two painted snares. Their springs are further apart this time.',
        'wide',
      ],
      [
        2,
        'barb',
        'Pin the loose spring with Barbed Volley',
        'Aim the volley over the red spring as it skids across the path.',
        'sway',
      ],
      [
        3,
        'wolf',
        'Flush the pair with your wolf',
        'Call Wolf between the two traps. Inspect the nest while a wolf of your own is near.',
        'pair',
      ],
    ],
    'Both birds made it over the ridge. There’s a dog at the door that’s been watching them for an hour. I’d better find him some supper.',
    'Keeper of the Dry Ford',
  ],
];
const mage = [
  [
    'The Key in the Glass',
    'A smith sent me a key from a travelling kiln. The teeth fit the floodgate, but the water’s left a second set of teeth inside the glass.',
    'Stand in the first reflection and Blink out of it. Put up Arcane Ward before you lift the hot key. Mind your fingers.',
    [
      [
        1,
        'blink',
        'Blink out of the glass ring',
        'Stand inside the painted circle. Aim along the open track and Blink clear of the ring.',
      ],
      [
        2,
        'ward',
        'Lift the key under Arcane Ward',
        'Put up Arcane Ward, then interact with the key while the barrier still holds.',
      ],
    ],
    'That second row belongs to an ice gate. They built a matching lock up in Sleetwatch.',
  ],
  [
    'A Sluice in Winter',
    'We can open the intake in less than a minute. Closing it takes three strong people and a kettle of boiling water.',
    'Freeze both vanes, then drop Meteor on the running counterweight. With the gate loose, Blink out of the spillway.',
    [
      [
        1,
        'freeze',
        'Deep Freeze both vanes',
        'Stand halfway between the turning vanes. Both must be inside Deep Freeze.',
        'wide',
      ],
      [
        2,
        'meteor',
        'Land Meteor on the counterweight',
        'Meteor takes a moment to fall. Aim ahead of the sliding weight or catch it at the end of a swing.',
        'sway',
      ],
      [
        3,
        'blink',
        'Blink clear of the spillway',
        'Stand in the ring. Face the open road and Blink far enough to leave it behind.',
      ],
    ],
    'Look at that. I can close it with two fingers. There’s a little canal leading from here all the way to the lamp beds.',
  ],
  [
    'Water for the Night Crop',
    'These caps need one night under running water before they’ll glow. We’ve got a bed of them sitting in ice and people trying to read by candle stubs.',
    'Heat both channels with Meteor. Blink out of the steam and freeze the escaping water. Pick a community for the first plans.',
    [
      [
        1,
        'meteor',
        'Heat both channels with Meteor',
        'Aim at the gap. The first blast of Meteor must reach both frozen pipes.',
        'wide',
      ],
      [
        2,
        'blink',
        'Blink out of the steam vent',
        'Stand inside the painted vent and Blink down the road. The burst must start inside and end outside.',
      ],
      [
        3,
        'freeze',
        'Deep Freeze the loose valve',
        'Catch the valve as it swings past. Stand close when you cast Deep Freeze.',
        'sway',
      ],
    ],
    'My apprentice just read the small print on a bottle from the far end of the room. We can start sending lamps out tomorrow.',
    'Lamplighter of Mosslight',
  ],
];
const shadowstalker = [
  [
    'A Thread in the Spoke',
    'Emberwatch sent me the red cord from a bell that gave away their stretcher crews. Under the lens I found the wheelwright’s mark on a bead of wax.',
    'Hide in Smoke Bomb. Open with Nightblades at the bead, then use Crimson Recall to draw the loose thread back through the axle.',
    [
      [
        1,
        'ambush',
        'Open on the bead with Nightblades',
        'Stand beside the painted bead and use Smoke Bomb. Make your first attack with Nightblades while hidden.',
      ],
      [
        2,
        'recall',
        'Pull both ends with Crimson Recall',
        'Stand between the two red ends. Draw them back together in one Crimson Recall.',
        'wide',
      ],
    ],
    'The mark’s backwards. Whoever made this took an impression from the real stamp and never checked it.',
  ],
  [
    'Copies on Silk',
    'A merchant sold us seals in lots of twelve. The first one I used came off in my hand. There was a ribbon of silk underneath it.',
    'Cut the knot between the lamps with Fan of Knives. Slip the spool off the moving spindle in smoke and mark the forger’s stamp.',
    [
      [
        1,
        'fan',
        'Cut both knots with Fan of Knives',
        'Step into the gap between the two knots and use Fan of Knives. The close blades must cut both.',
        'pair',
      ],
      [
        2,
        'steal',
        'Steal the spool while hidden',
        'Stay close to the moving spindle. Use Smoke Bomb and interact with the spool before stealth ends.',
        'sway',
      ],
      [
        3,
        'mark',
        'Strike the forgery with Death Mark',
        'Aim Death Mark straight at the painted mask. Paper takes the mark even without Edges.',
      ],
    ],
    'That mask came from the Mosslight puppet show. We used to hire the players when the road opened in spring.',
  ],
  [
    'Behind the Screen',
    'Our puppeteer’s hands shake. He sold his moulds and made his way here to ask for a tonic. Now his face is turning up on wanted sheets.',
    'Open on the mask from smoke. Pull the cords with Crimson Recall, then silence the other mask with Death Mark. Decide who should examine the evidence.',
    [
      [
        1,
        'ambush',
        'Nightblades from smoke on the moving mask',
        'Step close, use Smoke Bomb and strike the moving paper mask with Nightblades before stealth breaks.',
        'sway',
      ],
      [
        2,
        'recall',
        'Use Crimson Recall between the cords',
        'Pull both knots into the light. Stand where your reach covers both and use Crimson Recall.',
        'wide',
      ],
      [
        3,
        'mark',
        'Death Mark the second mask',
        'Aim Death Mark at the moving mask. Bring Edges from a fight if you have them. The paper will yield either way.',
        'sway',
      ],
    ],
    'The forger’s real stamp melted right through the screen. Our puppeteer’s back at work. He’s making me a rather unflattering hat.',
    'Friend of the Back Row',
  ],
];
const necromancer = [
  [
    'Two Voices in the Culvert',
    'A man came to me with his daughters’ helmets. Bess and Orra served together at Emberwatch. He says they used to sing different parts of the same song.',
    'Lay Bone Graves under both notes to hold them still. Call a wraith into the missing bar with Grave Pact. Let’s hear how the tune ends.',
    [
      [
        1,
        'graves',
        'Hold both notes with Bone Graves',
        'Centre Bone Graves exactly between the two notes. Catch both in the same patch of earth.',
        'pair',
      ],
      [
        2,
        'pact',
        'Call a wraith with Grave Pact',
        'Place Grave Pact over the broken note. Aim at its shadow as it drifts past.',
        'sway',
      ],
    ],
    'I used to hear that tune on the road north. A woman at Sleetwatch knows the words.',
  ],
  [
    'The Third Verse',
    'I taught them that song one winter when the roof came off the watch house. They kept adding verses about what I’d done with the roof money.',
    'Bring two skeletons to the empty benches. Gather the lost voices with Soul Harvest and keep the final note in Bone Graves.',
    [
      [
        1,
        'bones',
        'Bring two skeletons to the benches',
        'Raise Dead beside the seats. Inspect the benches while two of your skeletons are nearby.',
        'pair',
      ],
      [
        2,
        'harvest',
        'Gather the voices with Soul Harvest',
        'Stand between the two notes and use Soul Harvest. Both echoes must be in reach.',
        'wide',
      ],
      [
        3,
        'graves',
        'Catch the last note in Bone Graves',
        'Place Bone Graves on the moving note’s path and wait for it to pass over.',
        'sway',
      ],
    ],
    'It was a very good verse. Mind you, I did buy that roof. The receipt’s still in my coat.',
  ],
  [
    'A Song for the Supper Table',
    'Their father used to cut reeds for my lamp wicks. He’s been here all week making a little box with two rows of brass teeth inside it.',
    'Give his box a voice. Hold the first chord with Bone Graves, call a wraith to the next, then gather the refrain. Send a copy to the watch or the cairn singers.',
    [
      [1, 'graves', 'Set the chord with Bone Graves', 'Place Bone Graves between the two notes. Let both teeth catch.', 'pair'],
      [
        2,
        'pact',
        'Send Grave Pact after the harmony',
        'Aim at the drifting note. Grave Pact’s cold burst must reach the tune.',
        'sway',
      ],
      [
        3,
        'harvest',
        'Finish the verse with Soul Harvest',
        'Stand in the gap and gather the two voices with Soul Harvest.',
        'wide',
      ],
    ],
    'He finished the box at dawn. We played it over breakfast. I’d forgotten how long the part about the roof went on.',
    'Keeper of the Third Verse',
  ],
];
const hemomancer = [
  [
    'A Breath to Spare',
    'Fen sent me a cord with knots for each beat of her heart. There’s a long gap in the middle. It bothers her when she’s out on a long march.',
    'Read the cord under Crimson Shell. Place Blood Reservoir over the empty beat and cast it again to give the breath back.',
    [
      [
        1,
        'shell',
        'Read the cord under Crimson Shell',
        'Select Self, use Crimson Shell and inspect the cord while the shell still holds.',
      ],
      [
        2,
        'release',
        'Release Blood Reservoir over the gap',
        'Aim Blood Reservoir at the pale knot. Cast it a second time while the knot is inside the pool.',
      ],
    ],
    'There. I can see where Fen stops breathing to listen for danger. She’s been on watch for far too long.',
  ],
  [
    'The Watch Changes Hands',
    'Fen insists she can take the midnight watch. I’ve put another scout up there with her. I’d rather pay two people than carry one down those stairs.',
    'Draw a steady pulse with Crimson Stream, send an Orb along the cord, then feed both beats with Blood Reservoir.',
    [
      [
        1,
        'stream',
        'Channel Crimson Stream on the first beat',
        'Select Self or a nearby ally inside the painted ring. Hold position for a pulse of Crimson Stream.',
      ],
      [
        2,
        'orb',
        'Land Sanguine Orb in the moving ring',
        'Stand in the moving ring with Self selected and use Sanguine Orb. A nearby ally can catch it too.',
        'sway',
      ],
      [
        3,
        'release',
        'Release Blood Reservoir over both beats',
        'Place the reservoir between both ends of the cord. Cast again to release the stored breath.',
        'wide',
      ],
    ],
    'The two of them have worked out a code with the lantern shutters. One flash for all clear. Three for hot tea.',
  ],
  [
    'The Longest Breath',
    'Fen asked me to make counting cords for the new scouts. If I can feel the rhythm you’re after, I can teach them to find it in the dark.',
    'Catch an Orb inside the ring. Follow it with Crimson Stream. Store a little spare healing in Blood Reservoir and release it between the two beats. Pick who gets the pattern.',
    [
      [
        1,
        'orb',
        'Receive Sanguine Orb in the ring',
        'Stand on the ring. Select Self and cast Sanguine Orb. Wait until the orb reaches you.',
      ],
      [
        2,
        'stream',
        'Channel Crimson Stream inside the pulse',
        'Stand in the moving pulse with Self selected and let a tick of Crimson Stream land.',
        'sway',
      ],
      [
        3,
        'overflow',
        'Overheal into Blood Reservoir and release',
        'Set Blood Reservoir between the knots. Stand inside it and heal yourself past full with Sanguine Orb. Cast Reservoir again to release.',
        'wide',
      ],
    ],
    'I tied the last knot this morning. Fen’s agreed to teach the first class herself. I’ve never seen anybody so nervous about a roomful of chairs.',
    'Keeper of the Long Breath',
  ],
];
const recipients = {
  warrior: ['hearth', 'Town kitchens'],
  ranger: ['foxfire', 'Foxholt trappers'],
  mage: ['kindred', 'Ashfall glassworkers'],
  shadowstalker: ['hearth', 'Hearthmere court'],
  necromancer: ['cairn', 'Cairn singers'],
  hemomancer: ['tide', 'Tidewardens'],
};
const stories = { warrior, ranger, mage, shadowstalker, necromancer, hemomancer };
export const callingId = (job, rank) => 'calling_' + job + '_' + rank;
function chapter(job, [title, story, instruction, fields, answer, epithet], i) {
  const rank = i + 1;
  const steps = [[0, 'open', ...starts[i]], ...fields, [4, i === 2 ? 'send' : 'collect', ...end[i]]].map(
    ([index, art, text, journal, motion]) => ({
      type: 'calling',
      art,
      text,
      journal,
      at: roads[i][index],
      motion,
    }),
  );
  if (i === 2) {
    const [id, label] = recipients[job];
    steps.at(-1).routes = [
      ['Emberwatch Wardens', 'wardens'],
      [label, id],
    ];
    steps.at(-1).journal += ' Send it to the Emberwatch Wardens or to ' + label + '.';
  }
  return {
    id: callingId(job, rank),
    calling: job,
    rank,
    level: [13, 20, 27][i],
    giver: ['tavi', 'sleet-local-0', 'moss-local-0'][i],
    needs: i ? [callingId(job, i)] : [],
    title,
    intro: [story, instruction],
    steps,
    report: 'Return to ' + towns[i] + ' with the impression.',
    outro: [answer, next[i]],
    callback: next[i],
    reward: { xp: [170, 300, 450][i], coin: [32, 60, 95][i], ...(epithet ? { title: epithet } : {}) },
  };
}
export const callings = Object.entries(stories).flatMap(([job, list]) => list.map((fields, i) => chapter(job, fields, i)));
