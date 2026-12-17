// Religion: four gods and one that moos. Who you follow, devotion, prayers, offerings, and what they give in return.
import { burst, gameSfx, toast } from '../core/events.js';
import { player, slots, state } from '../core/state.js';
import { canPay, lootItems, pay } from '../items/loot.js';
import { progress } from './progress.js';

// gives: per rank (1 to 4), always. prayer: for ten minutes after praying. likes: deeds that please it.
export const FAITHS = {
  ember: {
    name: 'The Ember Choir',
    sign: '✦',
    color: '#ff9a4c',
    of: 'the Ember',
    creed: 'The Ember kept us alive when the Rift opened. We look after the fire, and we sing to it.',
    secret:
      'Listen closely on the highest note. There’s a second voice underneath ours. It’s been there for nine years, and it isn’t one of us.',
    gives: { attack: 3 },
    prayer: { attack: 8 },
    gift: 'more damage',
    likes: { elite: 3, siege: 12 },
    loves: 'bone',
  },
  mother: {
    name: 'The Pale Mother',
    sign: '☽',
    color: '#cbbdff',
    of: 'the Pale Mother',
    creed: 'The Pale Mother keeps a place at her table for everyone who dies. Nobody is turned away.',
    secret:
      'They say she was an ordinary cook once, who always laid one place too many in case somebody turned up. It’s my favourite story about her.',
    gives: { crit: 2, leech: 0.5 },
    prayer: { crit: 5 },
    gift: 'critical hits, and wounds that close as you strike',
    likes: { kill: 0.25, secret: 10 },
    loves: 'hide',
  },
  root: {
    name: 'The Old Root',
    sign: '❧',
    color: '#9adf7a',
    of: 'the Old Root',
    creed: 'The Old Root is the oldest of them all. Be patient, and take care of what grows.',
    secret:
      'Every tree in the world grows from the same root. It feels it when one is cut down, and lately it has lost a fifth of them.',
    gives: { regen: 0.12, defense: 1 },
    prayer: { regen: 0.4 },
    gift: 'wounds that heal by themselves',
    likes: { discovery: 5, boss: 8 },
    loves: 'hide',
  },
  light: {
    name: 'The First Light',
    sign: '☼',
    color: '#fff0b0',
    of: 'the First Light',
    creed: 'The First Light forgives you, whatever you’ve done. All you have to do is come closer.',
    secret: 'Seraphel hears every prayer that is said here. That’s how it learns your name.',
    gives: { haste: 3, defense: 1 },
    prayer: { haste: 10 },
    gift: 'quicker spells and a hide of light',
    likes: { quest: 8 },
    loves: 'frostCrystal',
  },
  moo: {
    name: 'The Order of the Moo',
    sign: '🐄',
    color: '#f0eadb',
    of: 'the Herd',
    hidden: true,
    creed: 'Moo.',
    secret: 'Moo. (It means: “We were here first. Please close the gate behind you.”)',
    gives: { ride: 4, defense: 1 },
    prayer: { ride: 8 },
    gift: 'faster mounts, and an inner calm',
    likes: { cow: 5 },
    loves: 'coin',
  },
};
export const FAITH_RANKS = [
  ['Listener', 0],
  ['Faithful', 60],
  ['Devoted', 180],
  ['Chosen', 400],
];
const PRAYER_FOR = 600,
  PRAYER_EVERY = 240;
export const faithOf = (p = progress()) => (p.faith ??= { god: null, devotion: 0, prayed: -9999, ends: 0 });
export const faithRank = (f = faithOf()) => FAITH_RANKS.filter(([, from]) => f.devotion >= from).length;
// What the current player's god gives, for one thing: attack, crit, haste, defense, regen, leech, ride.
export function faithGives(what) {
  const f = progress().faith;
  if (!f?.god) return 0;
  const g = FAITHS[f.god];
  return (g.gives[what] || 0) * faithRank(f) + (f.ends > state.time ? g.prayer[what] || 0 : 0);
}
export function addDevotion(n) {
  const f = faithOf();
  if (!f.god) return;
  const before = faithRank(f);
  f.devotion += n;
  if (faithRank(f) > before) {
    toast(`${FAITHS[f.god].name.toUpperCase()} · YOU ARE NOW ${FAITH_RANKS[faithRank(f) - 1][0].toUpperCase()}`);
    gameSfx('victory');
  }
}
// Deeds please gods: elite, siege, kill, secret, discovery, boss, quest, cow.
export const pleases = (deed) => {
  const f = progress().faith,
    n = f?.god && FAITHS[f.god].likes[deed];
  if (n) addDevotion(n);
};

// ---- Talking to a priest -----------------------------------------------------------------------------------------------
const offered = (p) => (p.faith === 'any' ? ['ember', 'mother', 'root', 'light'] : [p.faith]);
export function faithTalk(p) {
  const f = faithOf(),
    gods = offered(p),
    mine = gods.includes(f.god),
    options = [];
  if (mine) {
    options.push({
      op: 'pray',
      label: 'Pray',
      tone: 'quest',
      note: `For ten minutes: ${FAITHS[f.god].gift}. Once every four minutes.`,
    });
    const item = FAITHS[f.god].loves;
    options.push({ op: 'offer', id: item, label: `Offer 5 × ${lootItems[item].name}`, note: '+15 devotion' });
  }
  for (const id of gods)
    if (id !== f.god)
      options.push({
        op: 'convert',
        id,
        label: `Follow ${FAITHS[id].name}`,
        note: `Gives ${FAITHS[id].gift}.${f.god ? ' Your devotion to your present god is lost.' : ''}`,
      });
  const pages = mine
    ? [
        `${FAITHS[f.god].creed}`,
        `(${FAITHS[f.god].name}: you are ${FAITH_RANKS[faithRank(f) - 1][0]}, with ${Math.floor(f.devotion)} devotion.)`,
      ]
    : gods.length > 1
      ? [
          'I carry the books of four of them, so take your pick. The Ember makes you hit harder. The Pale Mother gives you critical hits, and heals you while you fight. The Old Root closes your wounds by itself.',
          'The First Light makes you faster. I’d be careful with that one, though. The people who join it all end up with the same smile.',
        ]
      : [FAITHS[gods[0]].creed];
  if (mine && faithRank(f) >= 4) pages.push(FAITHS[f.god].secret);
  return [pages, options];
}
export function faithOp(op, id, p) {
  const f = faithOf();
  if (op === 'convert') {
    if (!offered(p).includes(id) || f.god === id) return null;
    Object.assign(f, { god: id, devotion: 0, prayed: -9999, ends: 0 });
    toast(`YOU FOLLOW ${FAITHS[id].name.toUpperCase()}`);
    gameSfx('heal');
    burst(player.x, player.y - 20, FAITHS[id].color, 30);
    return [
      FAITHS[id].creed,
      id === 'light' ? 'Wonderful! It knows your name now.' : 'It’s good to have you with us. Come and pray whenever you like.',
    ];
  }
  if (!offered(p).includes(f.god)) return null;
  const g = FAITHS[f.god];
  if (op === 'pray') {
    const wait = Math.ceil(f.prayed + PRAYER_EVERY - state.time);
    if (wait > 0 && f.prayed <= state.time)
      return [`You’ve only just prayed. Give it a little while. (You can pray again in ${wait} seconds.)`];
    f.prayed = state.time;
    f.ends = state.time + PRAYER_FOR;
    addDevotion(6);
    player.hp = player.max;
    burst(player.x, player.y - 20, g.color, 40);
    gameSfx('heal');
    // Those who stand with you are blessed as well.
    for (const s of slots)
      if (s.avatar !== player && Math.hypot(s.avatar.x - player.x, s.avatar.y - player.y) < 400) s.avatar.hp = s.avatar.max;
    return ['(Your wounds close. The blessing lasts for ten minutes.)'];
  }
  if (!canPay({ [g.loves]: 5 })) return ['You’d need five of them for an offering. Come back when you have enough.'];
  pay({ [g.loves]: 5 });
  addDevotion(15);
  burst(player.x, player.y - 20, g.color, 20);
  gameSfx('loot');
  return ['Thank you, that’s very generous.'];
}
