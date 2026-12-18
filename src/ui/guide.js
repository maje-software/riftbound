// The guide (H): what the currencies are for, the factions, the gods, mounts, shops, rare beasts, the raid, the keys.
import { blessings } from '../encounters/boons.js';
import { lootState, state } from '../core/state.js';
import { rares, rareTypes } from '../enemies/rares.js';
import { ROSTER } from '../enemies/roster.js';
import { VENDORS } from '../items/vendors.js';
import { FAITHS, FAITH_RANKS, faithOf, faithRank } from '../player/faith.js';
import { MOUNTS, stable } from '../player/mounts.js';
import { progress } from '../player/progress.js';
import { rankOf, serviceOf } from '../player/service.js';
import { BOOK, story } from '../quests/journey.js';
import { people, secrets } from '../quests/people.js';
import { FACTIONS } from '../world/front.js';

const n = (k) => lootState.counts[k] || 0;
const CURRENCIES = [
  [
    '◈',
    '#f5ce70',
    'Ashen Coins',
    () => lootState.coins,
    'Everything that you fight, every task and every chest.',
    'Every shop. Gems, elixirs, the gambler, the Forge (F).',
  ],
  [
    '♢',
    '#e3d8c6',
    'Demon Bones',
    () => n('bone'),
    'Skeletons, brutes and demons.',
    'Smiths, the Forge, gifts to the Ember, new horseshoes.',
  ],
  [
    '◇',
    '#c89b68',
    'Beast Hides',
    () => n('hide'),
    'Beasts and stalkers.',
    'Smiths, old histories, gifts to the Pale Mother and the Old Root.',
  ],
  [
    '❄',
    '#79dfff',
    'Frostbound Crystals',
    () => n('frostCrystal'),
    'Frost demons, crystal veins in the caves (E), tasks.',
    'Gems, enchanting, the best of the smiths’ work, gifts to the First Light.',
  ],
  [
    '⚑',
    '#ff8a5c',
    'War Marks',
    () => serviceOf(progress()).marks,
    'Orders from your commander, banners, sieges, enemy captains, chapters of your story.',
    'The war stores of your own city: escorts, tonics, and the Warlord’s gear.',
  ],
  [
    '♛',
    '#ffb45c',
    'Hunter’s Trophies',
    () => n('trophy'),
    'Rare beasts (1 to 3) and the elite guards of the enemy’s city.',
    'The Guild of Trophies in either city: Wyrmtooth, Hide of Ten Beasts…',
  ],
  [
    '☠',
    '#9fe8d8',
    'Grave Dust',
    () => n('graveDust'),
    'The Deathless, in the March at the eastern end of the world.',
    'The Trades in Dust at the gate of the March.',
  ],
  [
    '✺',
    '#fff3b0',
    'Motes of Cleansed Light',
    () => n('lightMote'),
    'The raid alone: the two choirmasters and Seraphel.',
    'The Vestments of the Unburnt, the best gear there is.',
  ],
];
const article = (title, text, extra = '') => `<article><div><b>${title}</b><p>${text}</p></div>${extra}</article>`;
const PAGES = {
  frostfall: [
    'Frostfall',
    () =>
      article(
        'The western road',
        'Find Nels Reed just east of the starting stone. Follow his leads to Saltwind Strand and Briarfall. Use Q to track a step and G to see its numbered markers. Select Find giver to mark the start of a quest.',
      ) +
      article(
        'Weapon arts · X',
        'Spend 14 Ember to use your main hand. The forge at each attuned waypoint offers four weapon recipes. Equip one from your bag to learn its attack.',
      ) +
      article(
        'Talents · T',
        'Every level from 2 gives one talent point. Your class has three trees, one for each spec. A tree opens a new row for every 5 points you put in it, and its last talent needs 30. Talents improve your abilities, give each ability one of two final branches, or make you tougher, faster and deadlier. The tree with the most points is your spec. Reset out of combat for free.',
      ) +
      article(
        'The Drowned Belfry',
        'Enter the brass arch on Saltwind Strand with E. Walk east to wake each room. When Orren rings twice, leave the inner circle, then run back in. Claim your hammer on the first clear and crystals on later runs.',
      ) +
      article(
        'Armored Matriarch',
        'While both cubs live, their gifts grow stronger. Frost protects her and Fury echoes attacks behind her. Keep a fighter close or she will slumber and heal. Losing a cub increases her damage taken to 120%, then 135%, before surviving armour.',
      ) +
      article(
        'The Ancient One',
        'Keep out of melee range. Alternate directions through numbered gaps and run away from a chain to break it. Stand in a patch of light before Frozen Time lands.',
      ),
  ],

  currencies: [
    'Currencies',
    () =>
      `<table class="guideTable"><tr><th></th><th>Currency</th><th>You have</th><th>Where it comes from</th><th>What it is for</th></tr>${CURRENCIES.map(([i, c, name, have, from, use]) => `<tr><td style="color:${c};font-size:20px">${i}</td><td><b style="color:${c}">${name}</b></td><td class="num">${have().toLocaleString('en')}</td><td>${from}</td><td>${use}</td></tr>`).join('')}</table><p>The counting houses in Dawnhold and Veilspire change one for another.</p>`,
  ],
  factions: [
    'Factions',
    () => {
      const w = serviceOf(progress()),
        s = story();
      return (
        ['sun', 'moon']
          .map((side) => {
            const f = FACTIONS[side],
              book = BOOK.filter((q) => q.side === side && q.chapter),
              done = book.filter((q) => s.done[q.id]).length;
            return article(
              `<span style="color:${f.color}">${f.sign} ${f.name}${w.side === side ? ' · YOURS' : ''}</span>`,
              `${side === 'sun' ? 'They carry the Ember and mean to burn the Rift shut. City: Dawnhold, south of the Hollow.' : 'Their dead answer them from the far side of the Rift, and they will not let it be closed. City: Veilspire, where the Wastes turn white.'}<br>Story: ${done} of ${book.length} chapters.${w.side === side ? ` Rank: ${rankOf(w.renown).name}, ${w.renown} renown, ${w.marks} war marks.` : ''}`,
            );
          })
          .join('') +
        '<p>Join at the commander before the keep. The whole party then serves the same side, and the other side’s soldiers and elite guards attack you on sight. The guards are far above ordinary soldiers: learn their marked attacks, and do not come alone below level 25. Leaving: Envoy Sorrel in Hearthmere, for half of your renown.</p><p><b>What to do:</b> follow the chapters of the story (the gold signs), take orders, stand at banners until they are yours. When all five are yours, the enemy’s city is under siege.</p>'
      );
    },
  ],
  faith: [
    'Gods',
    () => {
      const f = faithOf();
      return (
        Object.entries(FAITHS)
          .filter(([id, g]) => !g.hidden || f.god === id)
          .map(([id, g]) =>
            article(
              `<span style="color:${g.color}">${g.sign} ${g.name}${f.god === id ? ` · ${FAITH_RANKS[faithRank(f) - 1][0]}` : ''}</span>`,
              `“${g.creed}”<br>Gives ${g.gift}.${f.god === id ? ` Devotion: ${Math.floor(f.devotion)}.` : ''}`,
            ),
          )
          .join('') +
        `<p>Speak with a priest to follow a god: in the temples of both cities, with the wandering preacher, or at the shrines. Ranks: ${FAITH_RANKS.map(([r, from]) => `${r} (${from})`).join(', ')}. Pray for a blessing of ten minutes, bring gifts, and do what your god likes. Changing gods costs all of your devotion. There is also one hidden god.</p>`
      );
    },
  ],
  mounts: [
    'Mounts',
    () => {
      const s = stable();
      return (
        '<p><b>Z</b> to get on, <b>Z</b> to get off. Not during a fight, not in the air, not in dungeons. A hit throws you off; casting dismounts you.</p>' +
        Object.entries(MOUNTS)
          .map(([id, m]) => {
            const have = s.have.includes(id);
            return article(
              `<span style="color:${have ? '#ffe08a' : '#8798a8'}">${m.name} · +${m.speed}% speed</span>`,
              have ? (s.use === id ? 'You ride this one.' : 'In your stable.') : `From ${m.from}.`,
              `<button data-mount="${id}" ${have && s.use !== id ? '' : 'disabled'}>${have ? (s.use === id ? 'RIDING' : 'RIDE') : 'NOT YET'}</button>`,
            );
          })
          .join('') +
        `<p>New horseshoes (stables, 40 coins) make all of them 4% faster, up to five times. You have ${s.shoes || 0}.</p>`
      );
    },
  ],
  shops: [
    'Shops',
    () => {
      const where = (v) => {
        const at = people
          .filter((p) => p.vendor === v && !p.secret)
          .map((p) => `${p.name}${p.side ? ` (${p.side === 'sun' ? 'Dawnhold' : 'Veilspire'})` : ''}`);
        return at.length ? at.join(', ') : '???';
      };
      return (
        Object.entries(VENDORS)
          .filter(([v]) => v !== 'cow')
          .map(([v, d]) => article(`◈ ${d.title}`, `${d.line}<br><small>${where(v)}</small>`))
          .join('') + '<p>Vesper and Marlo sell old relics. The other side’s shops are closed to you once you have sworn.</p>'
      );
    },
  ],
  rares: [
    'Rare beasts',
    () => {
      const seen = progress().rares || {};
      return (
        '<p>They wander, they are much stronger than their neighbours, and they drop Trophies and at least an Epic. A horn sounds when one appears near you. Tavern keepers know where one is, for three coins.</p>' +
        rareTypes
          .map((t) => {
            const r = ROSTER[t],
              k = seen[t];
            return article(
              `<span style="color:${k ? '#ffb45c' : '#8798a8'}">${k ? r.name : '???'} · level ${r.level}</span>`,
              `${k ? `Slain ${k} time${k > 1 ? 's' : ''}.` : 'Not met yet.'} ${rares[t] && rares[t].left ? 'Not in the world right now.' : 'Somewhere out there, now.'}`,
            );
          })
          .join('')
      );
    },
  ],
  raid: [
    'The raid',
    () =>
      `<p style="color:#fff0b0">THE CLEANSING MAW · one to four players · level 40 at least, made for 60 to 75</p><p>Far in the north of the Shattered Meridian stands a door that breathes. Behind it is Seraphel. Its strength follows the level of the party, up to level 75.</p>` +
      article(
        'Two choirmasters',
        'They must fall within a few seconds of each other, or the one who is left sings the other back.',
      ) +
      article('I · The Welcome', 'Every attack is drawn on the floor before it lands. Learn the shapes.') +
      article(
        'II · The Kept Ones',
        'When it draws breath, stand behind a pillar that is still whole. Whoever is chosen carries the mark away from the others.',
      ) +
      article('III · The Mouth Opens', 'The safe part of the floor gets smaller and smaller.') +
      article('IV · The Sentence', 'It speaks one sentence, word by word. Kill it before it gets to the end.') +
      `<p>Reward: Motes of Cleansed Light, for the Vestments of the Unburnt. 2 pieces: +14 defense. 4 pieces: +15 haste, +8% critical hits. 6 pieces: +15% damage. Victories: ${progress().mawWins || 0}.</p>`,
  ],
  trial: [
    'Arena',
    () =>
      article(
        'The Black Death',
        'Cross the Shadow Wastes to the arena altar. Press E to start. The waves get stronger and a colossus joins every fifth wave. Leave the ring to retreat.',
      ) +
      article(
        'Choose a boon',
        'Each living hero in the ring receives three choices after a wave. Pick one before the next wave ends. Bonuses stack for this run only. No vote or pause is needed.',
      ) +
      Object.values(blessings)
        .map((b) => article(b.name, b.text + (b.limit ? ' · ' + b.limit + ' ranks' : '')))
        .join(''),
  ],
  keys: [
    'Keys',
    () =>
      `<table class="guideTable">${[
        ['Right click, W A S D', 'Walk'],
        ['Left click (hold)', 'Basic attack'],
        ['1 to 5', 'Abilities'],
        ['X', 'Use the attack granted by your equipped weapon'],
        ['SPACE', 'Dash. Hold it to fly, once you may. In a conversation: the next part'],
        ['E', 'Talk, take, open, enter'],
        ['Z', 'Mount'],
        ['R', 'Use a healing potion. Restores up to 30 vitality.'],
        ['Mouse wheel', 'Zoom the world. The wheel over a map zooms that map instead.'],
        ['Campaign', 'Click a destination to mark it. Follow the arrow and click × to clear it.'],
        ['B · C · T', 'Bag · character · talents'],
        ['M or G · Q · F · H · O', 'Map · journal · forge · this guide · settings'],
        [
          'Small map',
          'Left click marks a place, right click walks there, the wheel zooms, its upper left corner changes its size',
        ],
        ['N', 'Sound on / off'],
      ]
        .map(([k, v]) => `<tr><td><kbd>${k}</kbd></td><td>${v}</td></tr>`)
        .join('')}</table>`,
  ],
  secrets: [
    'Secrets',
    () => {
      const said = progress().said || {},
        found = secrets.filter((s) => said[s.id]);
      return (
        `<p>${found.length} of ${secrets.length} hidden people found.</p>` +
        secrets
          .map((s) =>
            said[s.id]
              ? article(`<span style="color:#ffe08a">${s.name}</span>`, s.title || '')
              : article('<span style="color:#8798a8">???</span>', '…'),
          )
          .join('') +
        (progress().titles?.length ? `<h3>Your titles</h3><p>${progress().titles.join(' · ')}</p>` : '') +
        `<p>Fountains, wells, graves, statues and ducks: press E and see what happens.</p>`
      );
    },
  ],
};
let page = 'frostfall';
export const setGuidePage = (p) => PAGES[p] && (page = p);
export const guideHtml = () =>
  state.started || page
    ? `<nav class="guideTabs">${Object.entries(PAGES)
        .map(([id, [title]]) => `<button data-guide="${id}" class="${id === page ? 'on' : ''}">${title}</button>`)
        .join('')}</nav><div class="guidePage">${PAGES[page][1]()}</div>`
    : '';
