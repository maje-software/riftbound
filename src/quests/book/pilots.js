// A family of cable operators on Vesperra. Unlock both repair crews after the first run.
import { station } from '../../world/pilots.js';
const site = (i, dx = 0, dy = 0) => {
  const h = station(i, dx, dy);
  return [h.x, h.y];
};
const work = (i, boss, text) => ({ type: 'boss', boss, at: site(i), text });
const fight = (i, foe, text) => ({ type: 'slay', foe, at: site(i, 71, -10), text });
const ask = (who, text, ...pages) => ({ type: 'talk', who, text, pages });
export const PILOTS = [
  {
    id: 'pilottoll',
    giver: 'yara',
    level: 10,
    title: 'Flour for the Watch',
    intro: [
      'The cable out of Bellhaven used to carry flour in and the empty sacks back. Then the hornets found the sacks. Half the watch has had nothing but fish for a week.',
      'Go to the Honey Exchange north of Honeywell Mill. Kill the queen and lower the sacks. The little blue winch southwest of the haul will bring you back here.',
    ],
    steps: [
      fight(0, 'matronHornet', 'Drive Chalkstripe out of the Honey Exchange'),
      work(0, 'flour', 'Lower the flour at the Exchange hoist'),
    ],
    outro: [
      'Put it by the stove. I can get two hundred loaves out of this.',
      'Nix at Gull Tower needs someone good with knots. Marn in Saltpine has a diver missing. Go to either of them first.',
    ],
    reward: { xp: 44, coin: 21, rep: ['tide', 140] },
  },
  {
    id: 'pilotkite',
    giver: 'nix',
    needs: ['pilottoll'],
    level: 12,
    title: 'Three Tails in a Gale',
    intro: [
      'Those kites on the headland pull a line over the surf. If we can get the end to the men on the rocks, they can pull a boat across.',
      'Head northwest to Kite Hill. Release the west line, then the east, then the one on the north ridge. Get them out of order and the tails tangle.',
    ],
    steps: [work(1, 'wind', 'Release the west, east and north kites in order')],
    outro: [
      'I can see them tying the line to a spar. Look how many of them there are.',
      'Lua at Glassblower’s Row can help them see the way in. Tell her when we’ve found the diver, too.',
    ],
    reward: { xp: 49, coin: 27, relic: ['neck', 'Brass Kite Whistle', 'Rare'] },
  },
  {
    id: 'pilotdiver',
    giver: 'marn',
    needs: ['pilottoll'],
    level: 13,
    title: 'Three Knocks for Air',
    intro: [
      'I sent my sister down in a diving bell to find the anchor. She’s been tapping on the hull for an hour. There’s something wrapped round the chain.',
      'At the Old Ropewalk northwest of the kiln, break the iron shell. Release the brake on the left, then haul the bell up on the right.',
    ],
    steps: [
      fight(2, 'ironLimpet', 'Break the iron shell at the Old Ropewalk'),
      work(2, 'dive', 'Loosen the west brake, then raise the bell to the east'),
    ],
    outro: [
      'My sister’s first words were “You tied that knot backwards.” I’ve never been so happy to hear a complaint.',
      'The bell brought up a brass fitting. Lua can use it to mend her glass shutters if the kites are flying, too.',
    ],
    reward: { xp: 55, coin: 31, rep: ['tide', 200] },
  },
  {
    id: 'pilotshutters',
    giver: 'lua',
    needs: ['pilotkite', 'pilotdiver'],
    level: 15,
    title: 'Firing a Way Through',
    intro: [
      'My brother is one of the men out on the rocks. He can see the lantern at Greyhook but his boat’s too heavy to lift over the reef.',
      'Clear Glassworks No. 4 in northern Redglass. Open the shutters in the order the glass cools. Gold first, then red, then blue. Take the lens to Dal at Widows’ Watch.',
    ],
    steps: [
      fight(3, 'glassRam', 'Shatter the Furnace Ram at Glassworks No. 4'),
      work(3, 'lens', 'Open the gold, red and blue shutters in that order'),
      ask(
        'dal',
        'Fit the cooling lens at Widows’ Watch',
        'Look through it. See that gap between the rocks? It’s wide enough for our lifeboat. Tell Lua we can get there.',
      ),
    ],
    outro: ['I’ll have a crew ready. Please go back to Dal. The boat will need somebody on shore to work the launch.'],
    reward: { xp: 63, coin: 38, relic: ['hands', 'Kilnkeeper’s Gauntlets', 'Rare'] },
  },
  {
    id: 'pilotgreyhook',
    giver: 'dal',
    needs: ['pilotshutters'],
    level: 18,
    title: 'Bring Them All In',
    intro: [
      'Years ago the harbour pilot sent a boat out in weather like this. She never made it back. Now her suit walks along the water with nobody inside.',
      'Head southeast to Greyhook Point. Defeat the empty suit and launch the lifeboat from the slipway. Come back when you see the sails.',
    ],
    steps: [
      fight(4, 'emptySuit', 'Defeat the Hollow Pilot at Greyhook Point'),
      work(4, 'releaseBoat', 'Cut the painter and launch the lifeboat'),
    ],
    outro: [
      'That’s Lua’s brother at the tiller. I’d know those red boots anywhere.',
      'I’ve started a new book for the people coming home. Would you like to put your name on the first page?',
    ],
    reward: { xp: 84, coin: 57, title: 'Pilot of the Strait', relic: ['trinket', 'Greyhook Stormglass', 'Rare'] },
  },
];
