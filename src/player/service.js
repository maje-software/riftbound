// A player in the war: pledging to a side, orders from its commander, ranks, the stores, the envoy in Hearthmere.
import { gameSfx, toast, uiChanged } from '../core/events.js';
import { player, slots } from '../core/state.js';
import { callEscort } from '../encounters/war.js';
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
  sun: { Veteran: 'Emberbound Grips', Champion: 'Lionhelm of Dawnhold', Warlord: 'Daybreaker' },
  moon: { Veteran: 'Moth-Silk Grips', Champion: 'Veil of Veilspire', Warlord: 'Last Moon' },
};
// Orders follow each other; after the last they start again at LOOP, a little bigger each time.
const ORDERS = [
  { deed: 'kill', goal: 5, title: 'Soldiers slain', text: 'CUT DOWN FIVE OF THEIR SOLDIERS ON THE FRONT ROAD.' },
  { deed: 'banner', goal: 1, title: 'Banners raised', text: 'STAND AT A BANNER THAT ISN’T OURS UNTIL IT IS.' },
  {
    deed: 'vein',
    goal: 3,
    title: 'Veins mined',
    text: 'THE FORGES NEED CRYSTAL. FIND A CAVE MOUTH AND MINE THREE VEINS IN THE UNDERROADS.',
  },
  { deed: 'kill', goal: 12, title: 'Soldiers slain', text: 'THEY HAVE SENT MORE. TWELVE THIS TIME.' },
  {
    deed: 'captain',
    goal: 1,
    title: 'Captain slain',
    text: 'CUT OFF THE HEAD: FIND THEIR CAPTAIN IN THE FIRST SQUAD AND END THIS.',
  },
  {
    deed: 'ring',
    goal: 6,
    flying: true,
    title: 'New wind rings',
    text: 'WE NEED EYES ABOVE THE CLOUDS. FLY THROUGH SIX NEW WIND RINGS.',
  },
  { deed: 'siege', goal: 1, title: 'Sieges won', text: 'TAKE ALL FIVE BANNERS, THEN THEIR STRONGHOLD. NOW.' },
];
const LOOP = 3;

// A player's service record. ask: what the next E confirms.
export const serviceOf = (p) =>
  (p.war ??= { side: null, marks: 0, renown: 0, step: 0, have: 0, active: false, ask: null, gear: [] });
const mine = () => serviceOf(progress());
export const rankOf = (renown) => RANKS.filter((r) => renown >= r.from).pop();
function orderAt(step) {
  const n = step < ORDERS.length ? step : LOOP + ((step - ORDERS.length) % (ORDERS.length - LOOP)),
    again = step < ORDERS.length ? 0 : 1 + Math.floor((step - ORDERS.length) / (ORDERS.length - LOOP)),
    o = ORDERS[n];
  // Who can't fly, or has no new rings left, gets a banner to take instead.
  const usable =
    !o.flying || (progress().skyborne && (progress().rings || []).length + o.goal <= windRings.length) ? o : ORDERS[1];
  return { ...usable, goal: usable.goal + (usable.goal > 1 ? again * 3 : 0) };
}
export function currentOrder() {
  const w = progress().war;
  if (!w?.side || !w.active) return null;
  return { ...orderAt(w.step), have: w.have };
}
function renown(n) {
  const w = mine(),
    before = rankOf(w.renown);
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
    w.marks += deed === 'kill' ? 0 : Math.ceil(worth / 4);
    renown(worth);
  }
  const order = currentOrder();
  if (!order || order.deed !== deed || w.have >= order.goal) return;
  w.have++;
  if (w.have >= order.goal) toast(`ORDER FULFILLED · REPORT TO ${FACTIONS[w.side].hold.name}`);
}

// ---- Talking (the conversations themselves: quests/talk.js) ------------------------------------------------------
export const addMarks = (n) => {
  mine().marks += n;
  renown(n);
};
export function joinText(side) {
  return side === 'sun'
    ? [
        'The Rift took our homes. It took them in one afternoon, and it did not even slow down.',
        'We are the Dawnward Legion. We carry the Ember against it, and we mean to burn the hole shut, from the edges inward.',
        'On the other side of the river there are people who wish to keep it OPEN. They are not evil. That is what makes it so difficult to hit them.',
        'Eat with us, and you fight with us. It is the only oath that we have left.',
      ]
    : [
        'Do sit down. Not there. That chair is taken. No, you cannot see him.',
        'We are the Veilborn Court. Everybody whom we ever loved is on the far side of the Rift, and they ANSWER us. Do you understand? They write back.',
        'The Legion would seal it. They call it peace. I call it burying forty thousand people twice.',
        'Stand with us, and nobody whom you lose will ever be quite gone. I do not offer that lightly. I do not offer it to everybody.',
      ];
}
// The whole party serves the same side.
export function pledge(side) {
  for (const s of slots) Object.assign(serviceOf(s.progress), { side, ask: null, step: 0, have: 0, active: false });
  toast(`PLEDGED TO ${FACTIONS[side].name.toUpperCase()} · ${FACTIONS[otherSide(side)].short} SOLDIERS ARE NOW YOUR ENEMIES`);
  gameSfx('horn');
}
export function envoyOp() {
  for (const s of slots) {
    const q = serviceOf(s.progress);
    Object.assign(q, { side: null, ask: null, active: false, have: 0, step: 0, renown: Math.floor(q.renown / 2) });
  }
  toast('YOU SERVE NOBODY NOW · BOTH ARMIES WILL LET YOU PASS');
}
// Reports the order that is done, if there is one, and reads out the next.
export function ordersTalk() {
  const w = mine(),
    order = currentOrder(),
    pages = [];
  if (order && w.have < order.goal) return [sentence(order.text), `(${order.title}: ${w.have} of ${order.goal}.)`];
  if (order) {
    const pay = 8 + Math.min(12, w.step * 2),
      xp = 30 + w.step * 8 + player.level * 2;
    w.active = false;
    w.step++;
    w.have = 0;
    w.marks += pay;
    grantCurrency('coin', 20 + pay);
    gainXp(xp);
    renown(10);
    toast(`ORDER COMPLETE · +${pay} WAR MARKS · +${20 + pay} COINS · +${xp} XP`);
    gameSfx('victory');
    pages.push('It is done, then. I had it written down as done already. I was right to.');
  }
  pages.push(sentence(orderAt(w.step).text));
  return pages;
}
export function takeOrder() {
  const w = mine();
  if (!w.side || w.active) return;
  w.active = true;
  w.have = 0;
  toast('NEW ORDER · ' + orderAt(w.step).title.toUpperCase());
}
const sentence = (text) => text.toLowerCase().replace(/(^|[.!?] )([a-zà-ÿ])/g, (m) => m.toUpperCase());
// The gear of your rank is yours for free.
export function storesTalk() {
  const w = mine(),
    due = RANKS.find((r) => r.slot && w.renown >= r.from && !w.gear.includes(w.side + r.name)),
    next = RANKS.find((r) => r.from > w.renown);
  if (!w.side) return ['Stores are for those who have sworn. Speak to the one with the big chair.'];
  if (!due)
    return [
      `(${rankOf(w.renown).name} · ${w.renown} renown · ${w.marks} war marks.)`,
      next
        ? `Nothing with your name on it today. At ${next.from} renown you will be a ${next.name}, and then we shall see.`
        : 'You have had everything that I own. People salute you in the latrine.',
    ];
  w.gear.push(w.side + due.name);
  const name = GEAR[w.side][due.name],
    it = addRelic({ equipSlot: due.slot, name, icon: FACTIONS[w.side].sign, stats: { ...due.stats } }, due.rarity);
  it.name = name;
  it.set = FACTIONS[w.side].name;
  it.lore = `Given to a ${due.name} of ${FACTIONS[w.side].name}.`;
  uiChanged('bag');
  gameSfx('loot');
  toast(`${name.toUpperCase()} · EARNED AS ${due.name.toUpperCase()}`);
  return [`For a ${due.name}. Sign here. And here. And there, where it says that I warned you.`];
}
export function callHelp() {
  const men = callEscort(180);
  toast(men ? `${men} SOLDIERS ESCORT YOU FOR THREE MINUTES` : 'EVERYONE IS AT THE FRONT · COME BACK LATER');
  if (men) gameSfx('horn');
  else mine().marks += 4;
}
export function serviceJournal() {
  const w = progress().war;
  if (!w?.side)
    return {
      title: 'The war for the Rift',
      text: 'Two armies fight over the road between Dawnhold and Veilspire. Walk into either city and speak with its commander before the keep; Envoy Sorrel in Hearthmere knows both.',
    };
  const order = currentOrder(),
    next = RANKS.find((r) => r.from > w.renown);
  return {
    title: `${FACTIONS[w.side].name} · ${rankOf(w.renown).name}`,
    text: `${order ? `${order.title}: ${order.have}/${order.goal}. ` : 'No orders: speak with your commander. '}${w.marks} war marks, ${w.renown} renown${next ? ` (${next.name} at ${next.from})` : ''}.`,
  };
}
