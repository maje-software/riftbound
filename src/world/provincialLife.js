// Provincial rolls: name, trade, voice (audio/voices.js) and line. Each local has a place in the day's work and a reason to know
// this road.
const rolls = {
  barley: [
    [
      'Kitt',
      'Miller',
      'man-high',
      'Leave the sacks by the steps. The wind’s due to turn and I want to get the last of this flour to Hearthmere by dark.',
    ],
    ['Meg', 'Baker', 'woman', 'The inn will let you sleep upstairs. Wake me if you smell anything burning. I’ve got a new oven.'],
  ],
  reed: [
    [
      'Aven',
      'Ferryman',
      'man-low',
      'There were boats tied to those steps when I was small. The water’s gone back half a mile since then.',
    ],
    [
      'Fen',
      'Ink seller',
      'woman-low',
      'I boil the reeds for ink. All those orders you see nailed up in Highcrown came out of my pot.',
    ],
    ['Col', 'Post rider', 'man', 'In a hurry? Ask at the post house. They keep a change of horses there.'],
  ],
  alder: [
    [
      'Tess',
      'Herbalist',
      'woman-high',
      'In a wet year the alder bark peels off in one piece. We dry it under the eaves for fever tea.',
    ],
    [
      'Brid',
      'Carpenter',
      'woman-low',
      'My boy’s out mending the roof again. He’s been up there for an hour with the wrong end of the hammer.',
    ],
  ],
  wick: [
    [
      'Hobb',
      'Lamp keeper',
      'man-old',
      'We fit a shutter on every lamp. I can signal the next watch from here without a rider getting wet.',
    ],
  ],
  toll: [
    [
      'Ness',
      'Quartermaster',
      'man-low',
      'The toll’s been lifted. The palace wants the wagons through before the light goes. Leave a name if you’ve lost anyone.',
    ],
  ],
  orchard: [
    [
      'Len',
      'Cooper',
      'man',
      'The first barrels of cider go to the kitchens in Highcrown. What’s left we sell by the mug at the inn.',
    ],
    [
      'Ina',
      'Orchard keeper',
      'woman',
      'My sister sent me a cutting from the plains. I grafted it onto an old pear tree and now we’ve got two kinds of pear.',
    ],
  ],
  ash: [
    [
      'Venn',
      'Armourer',
      'man-low',
      'I sew wet felt inside those helmets. Ask anyone who’s stood an afternoon watch near the lava.',
    ],
  ],
  copper: [
    [
      'Pella',
      'Bellfounder',
      'woman-low',
      'Each district of Highcrown has its own bell. If you hear them all at once, get inside the walls.',
    ],
    ['Odo', 'Carter', 'man', 'Mind the marks on the road. A loaded copper wagon takes the whole width on the turn.'],
    ['Merel', 'Clerk', 'woman', 'I had a letter for a man who died last winter. His old dog still comes to meet the post.'],
  ],
  sleet: [
    [
      'Irsa',
      'Trail warden',
      'man-high',
      'See that blue sign on the way in? We raised it twice last winter to get it clear of the snow.',
    ],
  ],
  rime: [
    [
      'Ruan',
      'Lens grinder',
      'man-old',
      'Those lenses start out as grey lumps of river sand. I do the last polish myself, with the soft side of a glove.',
    ],
    [
      'Alla',
      'Astronomer',
      'woman-old',
      'We used to set our clocks by the tower at Lumenfall. Now they send a rider to set theirs by ours.',
    ],
    [
      'Finnet',
      'Post rider',
      'man-high',
      'My mare knows every turn of the western road. She’ll take you straight to the oat bin.',
    ],
  ],
  silk: [
    ['Tali', 'Weaver', 'woman', 'Wait for the moths to come out before you boil the silk. My mother never had to tell me twice.'],
    ['Oriel', 'Dyer', 'man-high', 'The blue comes from a fungus that grows under the roots. It stains my hands for weeks.'],
  ],
  moss: [
    [
      'Anet',
      'Apothecary',
      'man-old',
      'We take the caps off at night. By morning they’re too dry to give much light. You can see the fresh ones in the inn windows.',
    ],
    ['Issa', 'Gatherer', 'man', 'Leave a few roots in the soil when you pull those up. We’ll need another crop in spring.'],
  ],
  opal: [
    [
      'Basil',
      'Glassblower',
      'man-old',
      'My grandfather blew the little glass panes in the post house. Look close and you’ll see his thumbprint in one.',
    ],
    [
      'Mari',
      'Letter writer',
      'woman-old',
      'I write for the people who can’t. The letters to the dead take longest. Nobody knows how to start.',
    ],
    [
      'Tev',
      'Lamp fitter',
      'man-high',
      'The brass goes green here in a fortnight. I tried polishing it once and half the town complained.',
    ],
  ],
  needle: [
    [
      'Perrin',
      'Surveyor',
      'man',
      'The stone splits lengthwise if you strike it right. We set the tall pieces upright so riders can see the pass.',
    ],
  ],
  shard: [
    [
      'Brin',
      'Mason',
      'man-low',
      'I put a bead of blue glass in the lintel of every house I build. My girl can point out all of them.',
    ],
    [
      'Dell',
      'Innkeeper',
      'woman-low',
      'I keep a bed free for folk coming back from the March. You’d be surprised how few can sleep the first night.',
    ],
  ],
  last: [
    [
      'Nim',
      'Field surgeon',
      'woman',
      'If you hear marching beyond the sentries, keep to the road. Some of the dead still step aside for a litter.',
    ],
  ],
};

// The first sentry stands on the road in. For a visitor coming off the highway, directions matter more than history.
const greetings = {
  barley: 'Dust yourself off before you go in. Last night a fellow shook half a sack of flour out of his coat on the inn floor.',
  reed: 'You can catch the post to Highcrown here. Just follow the road to the post house on the square.',
  alder: 'Tess has the innkeeper brewing willow tea for anyone with a fever. Go on in if you need to rest.',
  wick: 'We’ve seen movement along the northern road. Read the dispatches at the watch house while we keep an eye on it.',
  toll: 'Take the middle lane. We’ve cleared out the old toll booth so you can get a cart through to the watch house.',
  orchard: 'The inn’s open. Mind the bottom step. Len took a chunk out of it rolling a barrel down.',
  ash: 'We get smoke from the forges and smoke from the hills. I can smell the difference now. The reports are in the watch house.',
  copper: 'The courier for Highcrown can take a passenger. Ask at the post house before the next load of bells ties up the road.',
  sleet: 'Come inside the walls before you stop to read the dispatches. We’ve seen shapes moving in the snow.',
  rime: 'The post rides to Lumenfall in any weather. The riders know there’s a hot meal waiting at the other end.',
  silk: 'If you’re looking for a bed, try the inn. I sent the last silk caravan on to town this morning.',
  moss: 'We keep that path to the inn clear at night. The caps out here can make you think you’re walking towards a window.',
  opal: 'The post house has a white dome. They’ll carry you all the way to Lumenfall.',
  needle: 'Have you come down from the pass? Tell the watch if you saw any tracks on the road.',
  shard: 'You can rest at the inn before you take the road east. Some days we hear the marching from here.',
  last: 'Behind me, please. The road from the March is within crossbow range of the gate, and we use it.',
};

// Costume variants are stable across clients and reuse the same portrait details in conversation.
const clothes = [
  { skin: '#9f6447', hair: '#261820', style: 'bun', coat: '#496450', trim: '#ffd291' },
  { skin: '#e4b184', hair: '#924638', style: 'braids', hat: 'cap', hatColor: '#efe2c0', coat: '#873d38', trim: '#ffda98' },
  { skin: '#dfaa7a', hair: '#bcb9ac', beard: '#b9aca1', hat: 'wide', coat: '#7d522d', trim: '#e4bc79' },
  { skin: '#c38763', hair: '#312620', style: 'long', face: 'glasses', coat: '#305776', trim: '#b2ebed' },
  { skin: '#8e563c', hair: '#221721', hat: 'hood', coat: '#535470', trim: '#e8c681' },
  { skin: '#e7ba91', hair: '#542f29', style: 'wild', beard: '#754736', coat: '#246367', trim: '#a7e4ed' },
  { skin: '#ecbd97', hair: '#623423', style: 'bun', hat: 'flower', coat: '#834361', trim: '#f6bb8c' },
  { skin: '#b27453', hair: '#392522', hat: 'cap', hatColor: '#d88342', face: 'patch', coat: '#763531', trim: '#f3c56c' },
];
export function provincialLife(p, plots, patrols) {
  const identity = { provinceId: p.id, side: p.side };
  const point = ([x, y]) => ({ x: p.x + x, y: p.y + y });
  const index = Math.abs(p.x - p.y + rolls[p.id][0][0].charCodeAt(0));
  const citizens = rolls[p.id].map(([name, title, voice, line], i) => ({
    ...identity,
    ...point(plots[i]),
    id: p.id + '-local-' + i,
    role: 'citizen',
    name,
    title,
    voice,
    line,
    look: clothes[(index + i * 3) % clothes.length],
  }));
  const sun = p.side === 'sun';
  const lines = [
    greetings[p.id],
    p.kind === 'town'
      ? 'Please keep the gate clear. We’ve had two carts lock wheels here this week.'
      : 'Stay close to the walls if you’re hurt. We can cover you from the towers.',
    'I’m on the back gate today. Follow the paved road through the square to get back to the highway.',
  ];
  const guards = patrols.map((post, i) => ({
    ...identity,
    ...point(post),
    id: p.id + '-guard-' + i,
    role: 'guard',
    name: sun ? 'Hartguard' : 'Nightwarden',
    title: p.name + ' watch',
    line: lines[i],
    look: {
      ...clothes[(index + i + 3) % clothes.length],
      hat: 'helm',
      hatColor: sun ? '#dcb061' : '#80abbc',
      coat: sun ? '#151622' : '#12516e',
      trim: sun ? '#ffc665' : '#96f0e9',
    },
  }));
  return { guards, citizens };
}
