// The wreck of the mail ship Mercy and the families waiting on both shores.
import { PILOTS } from './pilots.js';
import { west } from '../../world/tide.js';
const shore = (x, y) => [west + 2*x, 2*y];
const talk = (who, text, ...pages) => ({ type: 'talk', who, text, pages });
const find = (look, x, y, count, spread, text) => ({ type: 'gather', look, at: shore(x, y), count, spread, text });
const hunt = (foe, x, y, text) => ({ type: 'slay', foe, at: shore(x, y), text });
export const LETTERS = [
  ...PILOTS,
  {
    id: 'byhand',
    giver: 'nels',
    needs: ['strand'],
    title: 'By Hand',
    level: 7,
    intro: [
      'That wet bundle you brought back had a letter tucked inside. I know my daughter’s writing. I taught her to do the loops on the B.',
      'Take the Saltwind ferry to Bellhaven and find Trell Ward. If she’s still there, I’d like to send her a pair of boots.',
    ],
    steps: [
      talk(
        'trell',
        'Ask Trell on Bellhaven Quay about the letter',
        'You mean Pippa? She’s across the road at the apothecary. Just look for the big green bottles.',
      ),
      talk(
        'pippa',
        'Ask Pippa what to send home',
        'Tell Dad I took his name off the rent book. We own the house now. He can stop fixing clocks and come here if he likes.',
        'And tell him I still take a size four.',
      ),
    ],
    outro: ['She bought the house? Good grief. I’ll have to sit down.', 'You won’t tell her I cried, will you?'],
    reward: { xp: 34, coin: 22, rep: ['wardens', 170] },
  },
  {
    id: 'landfall',
    giver: 'trell',
    title: 'Postmarked at Sea',
    level: 10,
    intro: [
      'We lost the Mercy in sight of the quay. The bags of post have floated in every morning since.',
      'Collect three letters from the reeds east of the quay. Take them to Sen before you come back. She knows which houses are still standing.',
    ],
    steps: [
      find('letter', 1930, 6630, 3, 236, 'Dry three letters from the Bellhaven reeds'),
      talk(
        'sen',
        'Ask Sen to read the addresses',
        'Every one of these is addressed to a sailor aboard the Mercy. Why would the crew send letters to themselves?',
      ),
    ],
    outro: ['That’s the captain’s seal in the corner. Have a word with Milo up at the mill. He used to sail with her.'],
    reward: { xp: 36, coin: 22, relic: ['hands', 'Postrunner’s Mitts', 'Common'] },
  },
  {
    id: 'yellowwax',
    giver: 'milo',
    needs: ['landfall'],
    title: 'The Last Pressing',
    level: 11,
    intro: [
      'Our bees make yellow wax. The black stuff on these letters comes from the bottom of my press. Someone’s been in the mill at night.',
      'There’s a big mud crab dragging my stamp around the west field. Get it back and make an impression on the press north of here.',
    ],
    steps: [
      hunt('millcrab', 1870, 5390, 'Take the guild stamp from Old Knuckles'),
      find('ore', 2600, 5270, 1, 0, 'Press the stamp into the mill’s black wax'),
    ],
    outro: ['Look at those little scratches on the back. They say “turn the bell”. Sen ought to see this.'],
    reward: { xp: 44, coin: 25, rep: ['tide', 180] },
  },
  {
    id: 'soundings',
    giver: 'sen',
    needs: ['yellowwax'],
    title: 'An Answer from Below',
    level: 12,
    intro: [
      'I made the Mercy’s bell. I can ring it from here if I can remember the tune my boy used to sing.',
      'Ring the three small bells behind the quay in order. “A gull rides a wave under the keel.” Listen for the answer.',
    ],
    steps: [{ type: 'boss', boss: 'threebells', text: 'Play the harbour tune on Sen’s three bells' }],
    outro: [
      'Did you hear that? The last note came from under the water. I’ll lend you my boat if you’re willing to go out there.',
    ],
    reward: { xp: 54, coin: 35, relic: ['ring', 'The Third Note', 'Rare'] },
  },
  {
    id: 'wick',
    giver: 'nix',
    title: 'A Light for the Living',
    level: 13,
    intro: [
      'The last time I lit the tower, a second light came up behind it. We nearly sent a fishing boat up a cliff.',
      'Catch the blue light west of Gull Tower. Take what’s left to Lua at Redglass Reach.',
    ],
    steps: [
      hunt('falsefire', 3910, 4170, 'Extinguish the False Lantern above Gullspire'),
      talk(
        'lua',
        'Have Lua examine the cut of the glass',
        'I know the cut. It’s a mirror lens from the Mercy. You can keep it if you like. I’ll grind the wrong side flat.',
      ),
    ],
    outro: ['Oh, I can see the little boats again. Look at them all coming in.'],
    reward: { xp: 56, coin: 30, relic: ['offhand', 'Tower Watchglass', 'Rare'] },
  },
  {
    id: 'drydock',
    giver: 'marn',
    title: 'Under Full Sail',
    level: 13,
    intro: [
      'I promised a little girl at the quay a boat by her birthday. I was thinking of something she could float in a bucket.',
      'Bring two sprigs of pitchwort from the vale below us and a length of cedar washed up on the eastern bank.',
    ],
    steps: [
      find('herb', 4060, 8340, 2, 176, 'Cut two sprigs of pitchwort'),
      find('kindling', 5370, 7740, 1, 0, 'Find a straight piece of cedar'),
    ],
    outro: ['It’ll go nicely in the bucket. Now I just have to get her father to stop calling me Admiral.'],
    reward: { xp: 46, coin: 28, rep: ['tide', 220] },
  },
  {
    id: 'postmaster',
    giver: 'dal',
    title: 'The Seventh Passenger',
    level: 14,
    intro: [
      'Six passengers got off at Bellhaven. When I held the list up to the light I found a seventh name under a smear of ink.',
      'Look for a sailor with a yellow scarf on the shelf south of the Pearl Vault, then bring word to Pippa on the quay.',
    ],
    steps: [
      talk(
        'edaTide',
        'Find the sailor south of the Pearl Vault',
        'My name’s Ellis. I was supposed to go back for the letters as soon as we made land. I can’t face the trip again.',
      ),
      talk(
        'pippa',
        'Tell Pippa that Ellis survived',
        'If that old fool thinks he has to bring us all the post before we’ll give him a bed, he’s got another think coming.',
      ),
    ],
    outro: ['I’ll put his name in the book. Let me get a clean pen.'],
    reward: { xp: 63, coin: 36, title: 'Keeper of the Names' },
  },
  {
    id: 'wrecker',
    giver: 'trell',
    needs: ['soundings'],
    title: 'The Stranded Mercy',
    level: 16,
    intro: [
      'The captain stayed aboard till every last oar was in the water. Now something’s using her voice to call our boats out to the reef.',
      'Take the skiff south of the quay. Clear the hold, cross the flooded chapel and free Captain Roan on the quarterdeck. Each cleared deck lowers a gangplank.',
    ],
    steps: [{ type: 'boss', boss: 'mercy', text: 'Defeat Captain Roan on the last deck of the Mercy' }],
    outro: ['You can keep her compass. I’ve got the first letter she wrote herself here. “You’re allowed to come ashore.”'],
    reward: { xp: 85, coin: 57, title: 'of the Last Watch' },
  },
  {
    id: 'homepost',
    giver: 'pippa',
    needs: ['byhand', 'wrecker'],
    title: 'A Seat by the Stove',
    level: 17,
    intro: [
      'The morning packet’s running again, and Dad’s supposed to be on it. He’s packed the whole workshop except the one thing he’ll want.',
      'Go to Emberwatch and ask Nels to bring the little brass clock that used to stand over our stove.',
    ],
    steps: [
      talk(
        'nels',
        'Return to Nels in Emberwatch',
        'I’ve got it. There’s a little house behind the dial. Every hour a boat comes out and a woman at the window waves a handkerchief.',
        'I made it when Pippa’s mum was still here. It was the first thing I packed.',
      ),
    ],
    outro: ['I’ve cleared a spot above the stove. We’ll set it five minutes fast like Mum used to do.'],
    reward: { xp: 76, coin: 45, relic: ['trinket', 'Homecoming Clock', 'Rare'] },
  },
];
