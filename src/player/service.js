// A player in the war: pledging to a side, orders from its commander, ranks, the stores, the envoy in Hearthmere.
import { gameSfx, toast, uiChanged } from '../core/events.js';
import { player, slots } from '../core/state.js';
import { callEscort } from '../encounters/war.js';
import { addRelic } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { gainXp, progress } from './progress.js';
import { FACTIONS, envoy, officers, otherSide } from '../world/front.js';
import { onGround } from '../world/layers.js';
import { windRings } from '../world/sky.js';

const RANKS = [
  { name: 'Recruit', from: 0 },
  { name: 'Veteran', from: 25, slot: 'hands', rarity: 'Rare', stats: { attack: 5, haste: 4 } },
  { name: 'Champion', from: 70, slot: 'head', rarity: 'Epic', stats: { vitality: 16, defense: 7 } },
  { name: 'Warlord', from: 150, slot: 'mainhand', rarity: 'Legendary', stats: { attack: 17, crit: 9 } },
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
const LOOP = 3,
  ESCORT = { marks: 4, seconds: 180 };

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

// ---- Talking -------------------------------------------------------------------------------------------------
const person = () => onGround(player) && [...officers, envoy].find((o) => Math.hypot(o.x - player.x, o.y - player.y) < 70);
export function serviceHint() {
  const o = person();
  if (!o) return '';
  const w = progress().war,
    side = w?.side;
  if (o.job === 'envoy') return w?.ask === 'leave' ? 'E AGAIN · LEAVE THE WAR' : 'E · SPEAK WITH ' + o.name;
  if (!side) return w?.ask === o.side ? `E AGAIN · PLEDGE TO ${FACTIONS[o.side].name.toUpperCase()}` : 'E · SPEAK WITH ' + o.name;
  if (side !== o.side) return o.name + ' TURNS AWAY';
  if (o.job === 'commander') {
    const order = currentOrder();
    return !order ? 'E · ASK FOR ORDERS' : order.have >= order.goal ? 'E · REPORT TO ' + o.name : 'E · SPEAK WITH ' + o.name;
  }
  return 'E · THE STORES · ' + w.marks + ' WAR MARKS';
}
export function serviceTalk() {
  const o = person();
  if (!o) return;
  const w = mine();
  gameSfx('ui');
  if (o.job === 'envoy') return talkToEnvoy(w);
  if (!w.side) {
    if (w.ask !== o.side) {
      w.ask = o.side;
      return toast(`${o.name} · "${FACTIONS[o.side].cause}"`);
    }
    // The whole party serves the same side.
    for (const s of slots) Object.assign(serviceOf(s.progress), { side: o.side, ask: null, step: 0, have: 0, active: false });
    toast(
      `PLEDGED TO ${FACTIONS[o.side].name.toUpperCase()} · ${FACTIONS[otherSide(o.side)].short} SOLDIERS ARE NOW YOUR ENEMIES`,
    );
    return gameSfx('horn');
  }
  if (w.side !== o.side) return toast(`${o.name} · "${FACTIONS[w.side].short} COLOURS. LEAVE, WHILE I STILL CALL YOU A GUEST."`);
  if (o.job === 'commander') talkToCommander(o, w);
  else visitStores(o, w);
}
function talkToEnvoy(w) {
  if (!w.side)
    return toast(
      'ENVOY SORREL · "DAWNHOLD TO THE EAST WANTS THE RIFT SEALED, VEILSPIRE BEYOND IT WANTS IT OPEN. HEAR BOTH BEFORE YOU CHOOSE."',
    );
  if (w.ask !== 'leave') {
    w.ask = 'leave';
    return toast('ENVOY SORREL · "I CAN TAKE YOUR NAME OFF THEIR ROLLS. HALF YOUR RENOWN GOES WITH IT."');
  }
  for (const s of slots) {
    const q = serviceOf(s.progress);
    Object.assign(q, { side: null, ask: null, active: false, have: 0, step: 0, renown: Math.floor(q.renown / 2) });
  }
  toast('YOU SERVE NOBODY NOW · BOTH ARMIES WILL LET YOU PASS');
}
function talkToCommander(o, w) {
  const order = currentOrder();
  if (!order) {
    w.active = true;
    w.have = 0;
    return toast(`${o.name} · "${orderAt(w.step).text}"`);
  }
  if (w.have < order.goal) return toast(`${o.name} · "${order.text}" (${w.have}/${order.goal})`);
  const pay = 4 + Math.min(6, w.step);
  w.active = false;
  w.step++;
  w.have = 0;
  w.marks += pay;
  grantCurrency('coin', 6 + pay);
  gainXp(10 + pay * 2);
  renown(10);
  toast(`ORDER COMPLETE · +${pay} WAR MARKS · E FOR THE NEXT`);
  gameSfx('victory');
}
// One key, so the stores decide what you need most: the gear of your rank, bandages, then an escort.
function visitStores(o, w) {
  const due = RANKS.find((r) => r.slot && w.renown >= r.from && !w.gear.includes(w.side + r.name));
  if (due) {
    w.gear.push(w.side + due.name);
    const name = GEAR[w.side][due.name],
      it = addRelic({ equipSlot: due.slot, name, icon: FACTIONS[w.side].sign, stats: { ...due.stats } }, due.rarity);
    it.name = name;
    it.set = FACTIONS[w.side].name;
    it.lore = `Given to a ${due.name} of ${FACTIONS[w.side].name}.`;
    uiChanged('bag');
    return toast(`${name.toUpperCase()} · EARNED AS ${due.name.toUpperCase()}`);
  }
  if (player.hp < player.max * 0.9) {
    player.hp = player.max;
    gameSfx('heal');
    return toast(o.name + ' · "HOLD STILL. THERE. GOOD AS NEW."');
  }
  if (w.marks < ESCORT.marks) return toast(`AN ESCORT COSTS ${ESCORT.marks} WAR MARKS · YOU HAVE ${w.marks}`);
  const men = callEscort(ESCORT.seconds);
  if (!men) return toast('EVERYONE IS AT THE FRONT · COME BACK LATER');
  w.marks -= ESCORT.marks;
  toast(`${men} SOLDIERS ESCORT YOU FOR THREE MINUTES`);
  gameSfx('horn');
}
export function serviceJournal() {
  const w = progress().war;
  if (!w?.side)
    return {
      title: 'The war for the Rift',
      text: 'Two armies fight over the road between Dawnhold and Veilspire. Their commanders are looking for people like you; Envoy Sorrel in Hearthmere knows more.',
    };
  const order = currentOrder(),
    next = RANKS.find((r) => r.from > w.renown);
  return {
    title: `${FACTIONS[w.side].name} · ${rankOf(w.renown).name}`,
    text: `${order ? `${order.title}: ${order.have}/${order.goal}. ` : 'No orders: speak with your commander. '}${w.marks} war marks, ${w.renown} renown${next ? ` (${next.name} at ${next.from})` : ''}.`,
  };
}
