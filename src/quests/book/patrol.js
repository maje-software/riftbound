// Six accounts of the same retreat. A hero can follow their own lead or take the road to Sorrel at any point.
const reports = {
  warrior: {
    title: 'Room for One More',
    opening: [
      'My husband counted eight of them coming back. Only seven names on the roll. He says a stranger held the lane while they limped past.',
      'The lantern on the cart caught the whole fight. Take the stranger’s place. Let the hammer come down, then give the others somewhere to rally.',
    ],
    field: [
      [
        'Parry the hammer and land a Riposte',
        'Stay inside the ring. Use Second Wind just before the blow, then face the raider and use Cleave.',
      ],
      [
        'Plant War Banner for the retreat',
        'Cover the rally mark with your banner. Stand there until the last soldier reaches you.',
      ],
    ],
    item: 'the stranger’s buckle',
    find: 'A child’s name scratched into the brass. Kit.',
    outro: [
      'Kit! He’s the baker’s boy. I sent him out with a basket of rolls.',
      'I owe him a place on that roll. And I owe the baker a proper account of her son.',
    ],
    callback: 'Kit’s mother stitched eight names into our banner. She made me promise to count the cooks next time.',
    ring: 'The Eighth Place',
    epithet: 'Keeper of the Line',
    stats: { defense: 3, vitality: 6 },
    lore: 'A buckle hammered round. One side still bears a dusting of flour.',
  },
  ranger: {
    title: 'A Wolf Knows the Way',
    opening: [
      'Someone took the list of safe paths from our wagon. My husband followed the thief to the brook, where the prints ended.',
      'Your wolf can pick up the scent in the lantern light. Follow the tracks at the cart. Put a shot into the courier so your wolf knows who to chase.',
    ],
    field: [
      ['Read the prints beside the brook', 'Follow the pawprints. Inspect the last print to pick up the courier’s scent.'],
      [
        'Send your wolf after the courier',
        'Call Wolf, then land your basic shot on the moving courier. Give the wolf time to catch up before the tracks wash away.',
      ],
    ],
    item: 'the oilskin map',
    find: 'Every safe crossing has a red cross. One is still dry.',
    outro: [
      'He’d marked the fords for an ambush. There’s one they missed, up past the mill.',
      'I’ll send a runner. The families on that bank can come home tonight.',
    ],
    callback: 'Three families came in by the mill ford. Your wolf’s got a standing invitation to supper.',
    ring: 'Millford Whistle',
    epithet: 'Reader of Tracks',
    stats: { crit: 3, haste: 3 },
    lore: 'A tiny whistle. Even in the rain a wolf can hear it from the opposite bank.',
  },
  mage: {
    title: 'The Kiln on Wheels',
    opening: [
      'Our smith kept a little kiln on the cart to mend wheels. Its heart cracked in the rain. The last spark ran off down the lane.',
      'Touch the cart lantern. Let the spark come home before you freeze it. A little fire in the right spot should show us what the smith was making.',
    ],
    field: [
      [
        'Freeze the spark inside the kiln ring',
        'Wait beside the kiln. Use Deep Freeze as the moving spark enters the marked circle. If it escapes, it comes around again.',
      ],
      ['Reignite the frozen kiln with Meteor', 'Aim Meteor at the kiln and wait for the impact. Look for the flash of steam.'],
    ],
    item: 'a little iron key',
    find: 'The teeth match the lock on the floodgate.',
    outro: [
      'He stayed to finish a floodgate key. All this time I thought he was trying to save the wagon.',
      'Now we can drain the low field before the barley rots.',
    ],
    callback: 'The low field’s dry. The smith’s already arguing with the miller over whose turn it is to grease the gate.',
    ring: 'Kilnheart Coil',
    epithet: 'Keeper of the Spark',
    stats: { damage: 3, haste: 3 },
    lore: 'The smith wound the last inch of warm key wire round his thumb.',
  },
  shadowstalker: {
    title: 'Before the Bell',
    opening: [
      'The raiders knew every time we moved a stretcher. Someone hung an alarm bell under the cart.',
      'Find it in the cart lantern’s memory. Slip between the lights under cover of smoke. Take the clapper and cut the cord. If they spot you, catch their runner instead.',
    ],
    field: [
      [
        'Steal the clapper under cover of Smoke Bomb',
        'Use Smoke Bomb before the lanterns cross. Reach the clapper and interact while hidden. Getting spotted sends a runner.',
      ],
      [
        'Sever the alarm with Fan of Knives',
        'Stand close to the bell post and cast Fan of Knives. If a runner escaped with the cord, catch them with the same move.',
      ],
    ],
    item: 'a strip of red silk',
    find: 'The alarm cord runs through a hollow axle.',
    outro: [
      'A thread from the wagon to the trees. And here I was blaming one of my own.',
      'I’d better go find her. She deserves to hear me say I was wrong.',
    ],
    callback: 'I offered our wheelwright her job back. She asked for double pay. Fair enough.',
    ring: 'Silent Spindle',
    epithet: 'Silencer of Bells',
    stats: { haste: 4, crit: 2 },
    lore: 'A silk lining keeps the metal from clicking against a knife hilt.',
  },
  necromancer: {
    title: 'Names Under Iron',
    opening: [
      'Two of the watch died by that wagon. The raiders chained their helmets together. We couldn’t get the lock off.',
      'At the cart, wake the memory of the watch. Raise your dead by the helmets and point them at the iron with Soulbolt. I’d like to know their names.',
    ],
    field: [
      ['Raise two skeletons beside the helmets', 'Stand at the helmets and use Raise Dead. Bring both skeletons to the mark.'],
      [
        'Direct the dead against the shackle',
        'Land Soulbolt on the shackle with a skeleton nearby. Let your dead break the iron. Raise them again if needed.',
      ],
    ],
    item: 'a folded letter',
    find: '“Bess and Orra. Sisters. Please tell our father we stayed together.”',
    outro: ['Bess and Orra. I taught those girls to hold a spear.'],
    callback: 'Their father came by the fire this morning. He knew every word of the watch song.',
    ring: 'Twice Bound',
    epithet: 'Speaker for the Watch',
    stats: { damage: 3, vitality: 5 },
    lore: 'Two thin bands of iron turn independently around a single letter.',
  },
  hemomancer: {
    title: 'The Pulse in the Rain',
    opening: [
      'My scout Fen came back walking. Then her heart started missing a beat every time the lantern flared.',
      'Go back through the light on the cart. Protect Fen before the pulse, then steady her breathing. Show me how to help her when it happens again.',
    ],
    field: [
      [
        'Shield Fen before the pulse',
        'Choose Smart targeting. Stand beside Fen and aim Crimson Shell at her before the ring closes.',
      ],
      [
        'Restore Fen’s health with Crimson Stream',
        'Stay beside Fen and channel Crimson Stream into her. Keep the stream going until she can stand.',
      ],
    ],
    item: 'Fen’s pulse cord',
    find: 'Two tight knots, then a space for a breath.',
    outro: [
      'There. I can feel her pulse all the way through the flare.',
      'She says to keep the cord. She’s asking for breakfast, which is a very good sign.',
    ],
    callback: 'Fen’s up and about. I found her teaching the new scouts to tie pulse cords.',
    ring: 'Fen’s Counting Band',
    epithet: 'A Steady Hand',
    stats: { healing: 5, haste: 2 },
    lore: 'Two ridges and a smooth place to rest a thumb between heartbeats.',
  },
};
export const patrolId = (job) => 'watch_' + job;
export const PATROL = Object.entries(reports).map(([job, r]) => ({
  id: patrolId(job),
  job,
  giver: 'hale',
  needs: ['ember2'],
  level: 2,
  title: r.title,
  intro: r.opening,
  steps: [
    {
      type: 'watch',
      text: 'Inspect the lantern on the red-feather cart',
      journal: r.opening[1] + ' A companion can tend the light by standing at the cart. You can also do this alone.',
    },
    ...r.field.map(([text, journal]) => ({ type: 'watch', text, journal })),
    { type: 'watch', text: 'Recover ' + r.item, journal: r.find },
  ],
  report: r.find + ' Return to Warden Hale.',
  outro: r.outro,
  callback: r.callback,
  discovery: r.find,
  token: r.item,
  stats: r.stats,
  lore: r.lore,
  reward: { xp: 24, coin: 9, title: r.epithet, relic: ['ring', r.ring, 'Rare'], rep: ['wardens', 180] },
}));
