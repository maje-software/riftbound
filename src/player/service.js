// A player in the war: pledging to a side, orders from its commander, ranks, the stores, the envoy in Hearthmere.
import { emit, gameSfx, toast, uiChanged } from '../core/events.js';
import { player, slots } from '../core/state.js';
import { callEscort, freeSoldiers } from '../encounters/war.js';
import { addRelic } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { gainXp, progress } from './progress.js';
import { FACTIONS, otherSide } from '../world/front.js';
import { windRings } from '../world/sky.js';

const RANKS = [
  { name: 'Recruit', from: 0 },
  { name: 'Veteran', from: 25, slot: 'hands', rarity: 'Rare', stats: { attack: 9, haste: 5 } },
  { name: 'Champion', from: 70, slot: 'head', rarity: 'Epic', stats: { vitality: 22, defense: 8 } },
  { name: 'Warlord', from: 150, slot: 'mainhand', rarity: 'Legendary', stats: { attack: 24, crit: 9 } },
];
const GEAR = {
  sun: { Veteran: 'Emberbound Grips', Champion: 'Staghelm of Highcrown', Warlord: 'Daybreaker' },
  moon: { Veteran: 'Moth-Silk Grips', Champion: 'Veil of Lumenfall', Warlord: 'Last Moon' },
};
// Orders follow each other; after the last they start again at LOOP, a little bigger each time.
const ORDERS = [
  {
    deed: 'kill',
    goal: 5,
    title: 'Soldiers slain',
    text: 'Their soldiers are getting too close. Go out on the front road and thin them out.',
  },
  {
    deed: 'banner',
    goal: 1,
    title: 'Banners raised',
    text: 'We need another banner. Find one that isn’t ours and stay next to it until our flag goes up.',
  },
  {
    deed: 'vein',
    goal: 3,
    title: 'Veins mined',
    text: 'Our smiths are running out of crystal. Find a cave entrance, go down into the Underroads and mine some for them.',
  },
  {
    deed: 'kill',
    goal: 12,
    title: 'Soldiers slain',
    text: 'They’ve sent reinforcements down the front road. Stop as many of them as you can.',
  },
  {
    deed: 'captain',
    goal: 1,
    title: 'Captain slain',
    text: 'Their captain is marching with the first squad. They won’t hold together without one, so find that captain and win the fight.',
  },
  {
    deed: 'ring',
    goal: 6,
    flying: true,
    title: 'New wind rings',
    text: 'I want to know what’s going on above the clouds. Fly up there and go through some wind rings that you haven’t used before.',
  },
  {
    deed: 'siege',
    goal: 1,
    title: 'Sieges won',
    text: 'We’re strong enough to finish this. Take all five banners, and then go for their stronghold.',
  },
];
const LOOP = 3;

// A player's service record.
export const serviceOf = (p) => (p.war ??= { side: null, marks: 0, renown: 0, step: 0, have: 0, active: false, gear: [] });
const mine = () => serviceOf(progress());
export const rankOf = (renown) => RANKS.filter((r) => renown >= r.from).pop();
// A ware for those of a rank: why it can't be bought yet, or ''.
export const lacksRank = (name) => (mine().renown < RANKS.find((r) => r.name === name).from ? 'For the rank of ' + name : '');
function orderAt(step, credited = 0, banner = false) {
  const n = step < ORDERS.length ? step : LOOP + ((step - ORDERS.length) % (ORDERS.length - LOOP)),
    again = step < ORDERS.length ? 0 : 1 + Math.floor((step - ORDERS.length) / (ORDERS.length - LOOP)),
    o = ORDERS[n],
    goal = o.goal + (o.goal > 1 ? again * 3 : 0);
  // Only the outstanding rings need to fit. The goal grows on each tour of duty.
  if (o.flying && (banner || !progress().skyborne || (progress().rings || []).length + goal - credited > windRings.length))
    return ORDERS[1];
  return { ...o, goal };
}
export function currentOrder(newRing = false) {
  const w = progress().war;
  if (!w?.side || !w.active) return null;
  // Exploring records the new ring in the collection just before calling didService.
  return { ...orderAt(w.step, w.have + Number(newRing), w.bannerOrder), have: w.have };
}
function renown(n) {
  const w = mine();
  if (!w.side) return; // an old task, handed in after leaving the army
  const before = rankOf(w.renown);
  w.renown += n;
  const now = rankOf(w.renown);
  if (now !== before) {
    toast(`RANK · ${now.name.toUpperCase()} OF ${FACTIONS[w.side].name.toUpperCase()}`);
    gameSfx('victory');
  }
}
// The current player did something that counts: kill, captain, banner, siege, vein, ring.
export function didService(deed) {
  const w = progress().war;
  if (!w?.side) return;
  const worth = { kill: 1, captain: 8, banner: 4, siege: 25 }[deed];
  if (worth) {
    if (deed !== 'kill') grantCurrency('marks', Math.ceil(worth / 4));
    renown(worth);
  }
  const order = currentOrder(deed === 'ring');
  if (!order || order.deed !== deed || w.have >= order.goal) return;
  w.have++;
  if (w.have >= order.goal) toast(`ORDER FULFILLED · REPORT TO ${FACTIONS[w.side].hold.name}`);
}

// ---- Talking (the conversations themselves: quests/talk.js) ------------------------------------------------------
export const addMarks = (n) => {
  grantCurrency('marks', n);
  renown(n);
};
export function joinText(side) {
  return side === 'sun'
    ? [
        'You want to know what we’re doing here? Fair enough. Nine years ago the Rift opened and swallowed everything between here and the river. Most people in this city lost somebody that day. I lost both my sons.',
        'The Ember is the only thing that pushes it back. So we keep the fires burning, we hold the front, and we close the Rift a little at a time.',
        'The Principality of Caelune wants it kept open. They get letters from the other side, and they believe their dead are writing them. I don’t hate them for it, but I can’t let them win.',
        'If you join us, their soldiers will attack you on sight and you won’t be welcome in Lumenfall. So think it over first.',
      ]
    : [
        'Do sit down. I suppose you’ve heard that we’re all mad here, and that we talk to the dead? Well, we do talk to them, and they answer.',
        'Everybody in this city lost somebody when the Rift opened. Then the letters started coming. I have a whole drawer full of them from my husband. Our people are on the other side, and they can hear us.',
        'Queen Voss wants to burn the Rift shut with that Ember of hers. I’m sure she means well. But she’d be cutting thousands of families off from each other, and I won’t let her.',
        'If you join us, the Crown will treat you as an enemy and Highcrown will be closed to you. So please don’t say yes just to be polite.',
      ];
}
// The whole party serves the same side, so wherever they are, everybody hears of it.
const tellAll = (text) => emit({ type: 'toast', text, pid: 0 });
export function pledge(side) {
  for (const s of slots) Object.assign(serviceOf(s.progress), { side, step: 0, have: 0, active: false });
  tellAll(`PLEDGED TO ${FACTIONS[side].name.toUpperCase()} · ${FACTIONS[otherSide(side)].short} SOLDIERS ARE NOW YOUR ENEMIES`);
  gameSfx(side === 'sun' ? 'oathSun' : 'oathMoon');
}
export function envoyOp() {
  // Another party member may already have confirmed departure while this dialogue was open.
  if (!progress().war?.side) return;
  for (const s of slots) {
    const q = serviceOf(s.progress);
    Object.assign(q, { side: null, active: false, have: 0, step: 0, renown: Math.floor(q.renown / 2) });
  }
  tellAll('YOU SERVE NOBODY NOW · BOTH ARMIES WILL LET YOU PASS');
}
// Reports the order that is done, if there is one, and reads out the next.
export function ordersTalk() {
  const w = mine(),
    order = currentOrder(),
    pages = [];
  if (order && w.have < order.goal) return [order.text, `(${order.title}: ${w.have} of ${order.goal}.)`];
  if (order) {
    const pay = 8 + Math.min(12, w.step * 2),
      xp = 30 + w.step * 8 + player.level * 2;
    w.active = false;
    w.step++;
    w.have = 0;
    const gold = grantCurrency('marks', pay) + grantCurrency('coin', 20 + pay);
    gainXp(xp);
    renown(10);
    toast(`ORDER COMPLETE · +${gold} GOLD · +${xp} XP`);
    gameSfx('victory');
    pages.push('I heard. Good work. Here’s your pay.');
  }
  const next = orderAt(w.step);
  pages.push(next.text, `(${next.title}: 0 of ${next.goal}.)`);
  return pages;
}
export function takeOrder() {
  const w = mine();
  if (!w.side || w.active) return;
  const order = orderAt(w.step);
  // Learning to fly should not rewrite a banner order the commander already issued.
  w.bannerOrder = order.deed === 'banner';
  w.active = true;
  w.have = 0;
  toast('NEW ORDER · ' + order.title.toUpperCase());
}
// The gear of your rank is yours for free.
export function serviceRewards() {
  return Object.keys(GEAR).flatMap((side) => RANKS.filter((r) => r.slot).map((r) => rankPrize(side, r)));
}
function rankPrize(side, due) {
  const name = GEAR[side][due.name];
  const { sign, name: set } = FACTIONS[side];
  return {
    equipSlot: due.slot,
    name,
    icon: sign,
    stats: { ...due.stats },
    rarity: due.rarity,
    set,
    lore: `Given to a ${due.name} of ${set}.`,
  };
}
export function storesTalk() {
  const w = mine(),
    due = RANKS.find((r) => r.slot && w.renown >= r.from && !w.gear.includes(w.side + r.name)),
    next = RANKS.find((r) => r.from > w.renown);
  if (!w.side)
    return ['I can only hand things out to people who’ve joined us. Talk to our ruler first, on the throne inside the palace.'];
  if (!due)
    return [
      `(${rankOf(w.renown).name} · ${w.renown} renown.)`,
      next
        ? `Nothing new for you today. Once you’re a ${next.name}, at ${next.from} renown, I’ve got something put aside for you.`
        : 'You’ve had everything I can give you. There’s no higher rank than yours.',
    ];
  w.gear.push(w.side + due.name);
  const base = rankPrize(w.side, due);
  const { name } = base;
  addRelic(base, due.rarity).name = name;
  uiChanged('bag');
  gameSfx('loot');
  toast(`${name.toUpperCase()} · EARNED AS ${due.name.toUpperCase()}`);
  return [`Congratulations, you’re a ${due.name} now. This comes with the rank. Try it on, it should fit.`];
}
// The escort in the stores: three soldiers, who must be free and close by before anything is paid.
export const lacksHelp = () =>
  !mine().side ? 'Only for those who have joined us' : freeSoldiers().length < 3 ? 'Everyone is at the front' : '';
export function callHelp() {
  callEscort(180);
  toast('THREE SOLDIERS ESCORT YOU FOR THREE MINUTES');
  gameSfx('horn');
}
export function serviceJournal() {
  const w = progress().war;
  if (!w?.side)
    return {
      title: 'The war for the Rift',
      text: 'Two armies fight over the road between Highcrown and Lumenfall. Walk into either city and speak with its ruler inside the palace; Envoy Sorrel in Hearthmere knows both.',
    };
  const order = currentOrder(),
    next = RANKS.find((r) => r.from > w.renown);
  return {
    title: `${FACTIONS[w.side].name} · ${rankOf(w.renown).name}`,
    text: `${order ? `${order.title}: ${order.have}/${order.goal}. ` : 'No orders: speak with your commander. '}${w.renown} renown${next ? ` (${next.name} at ${next.from})` : ''}.`,
  };
}
