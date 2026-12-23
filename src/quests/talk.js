// Conversations: who stands next to you, what they say, what you can answer. Shown by ui/dialogue.js; the choices come back
// here as the action { type: 'talk', npc, op, id } and are checked again, because online they come from another machine.
import { civicAnswer } from '../player/civic.js';
import { closeEnough, spaceDistance } from '../combat/altitude.js';
import { shoreHint, shoreAction, resetWreck, updateWreck, mercyBar } from './shipwreck.js';
import { sea } from '../world/tide.js';
import { emit, gameSfx, toast } from '../core/events.js';
import { curSlot, player, state } from '../core/state.js';
import { rareNews } from '../enemies/rares.js';
import { grantCurrency } from '../items/loot.js';
import { openShop } from '../items/shop.js';
import { VENDORS } from '../items/vendors.js';
import { faithOp, faithTalk, pleases } from '../player/faith.js';
import { airborne } from '../player/flight.js';
import { gainXp, progress } from '../player/progress.js';
import { envoyOp, joinText, ordersTalk, pledge, storesTalk, takeOrder } from '../player/service.js';
import { HOME_FACTIONS as clans } from '../player/standing.js';
import { FACTIONS } from '../world/front.js';
import { onGround } from '../world/layers.js';
import { npcs } from '../world/map.js';
import { curioHere, useCurio } from './curios.js';
import {
  BOOK,
  accept,
  available,
  finish,
  gatherSpots,
  isActive,
  nearThing,
  pickThing,
  questById,
  questPlaces,
  ready,
  rewardText,
  stepOf,
  story,
  talkStep,
  talked,
  updateJourneys,
} from './journey.js';
import { absent } from '../encounters/muster.js';
import { people, personById, secrets, townPerson } from './people.js';

const REACH = 76;
export function personHere() {
  if (!onGround(player) || airborne()) return null;
  let best = null,
    far = REACH;
  for (const p of people) {
    if (!absent(p.id) && closeEnough(player, p, far)) {
      far = spaceDistance(player, p);
      best = p;
    }
  }
  if (best) return best;
  const n = npcs.find((n) => closeEnough(player, n, 66));
  return n ? townPerson(n) : null;
}
const hostile = (p) => p.side && progress().war?.side && progress().war.side !== p.side;
// What the book has for one person: the tasks they give, and those with a step at their place. Most people have none.
let parts;
const NONE = { gives: [], hears: [] };
function partOf(id) {
  if (!parts) {
    parts = new Map();
    const add = (who, key, q) => {
      if (!parts.has(who)) parts.set(who, { gives: [], hears: [] });
      parts.get(who)[key].push(q);
    };
    for (const q of BOOK) {
      add(q.giver, 'gives', q);
      for (const s of q.steps) if (s.who) add(s.who, 'hears', q);
    }
  }
  return parts.get(id) || NONE;
}
// The sign over somebody's head for the current player. anyone: also when they belong to the other side.
export function markOf(p, anyone = false) {
  if (!anyone && hostile(p)) return '';
  const { gives, hears } = partOf(p.id);
  let mark = '';
  for (const q of gives) {
    if (ready(q)) return '?';
    if (available(q) && (p.shore || player.level >= (q.level || 1) - 6)) mark = '!';
    else if (isActive(q) && !mark) mark = '…';
  }
  for (const q of hears) if (isActive(q) && stepOf(q)?.who === p.id) return '?';
  return mark;
}

// ---- Building a conversation ------------------------------------------------------------------------------------------
// pages: what is said, one after the other. options: [{ op, id, label, tone }] after the last page.
const show = (p, pages, options = []) =>
  emit({
    type: 'dialogue',
    who: { id: p.id, name: p.name, title: p.title, look: p.look, color: p.color, guard: p.guard, ghost: p.ghost, voice: p.voice },
    pages,
    options: [...options, { op: 'bye', label: 'Goodbye' }],
  });
function menu(p) {
  const options = [];
  for (const q of partOf(p.id).gives) {
    if (ready(q)) options.push({ op: 'finish', id: q.id, label: `${q.title}: done!`, tone: 'quest' });
    else if (available(q))
      options.push({ op: 'hear', id: q.id, label: `${q.chapter ? `Chapter ${q.chapter}: ` : ''}${q.title}`, tone: 'quest' });
    else if (isActive(q)) options.push({ op: 'remind', id: q.id, label: `About “${q.title}”…`, tone: 'dim' });
  }
  if (p.job === 'commander') {
    if (!progress().war?.side)
      options.push({
        op: 'cause',
        label: `What is ${p.side === 'sun' ? 'the Crown' : 'the Court'} fighting for?`,
        tone: 'quest',
      });
    else options.push({ op: 'orders', label: 'Do you have orders for me?' });
  }
  if (p.job === 'stores') options.push({ op: 'stores', label: 'What have I earned?' });
  if (p.job === 'envoy' && progress().war?.side) options.push({ op: 'leaveAsk', label: 'I want to leave the war' });
  if (p.job === 'tavern') options.push({ op: 'news', label: 'Heard anything? (3 gold)' });
  if (p.faith) options.push({ op: 'faith', label: 'Tell me about the gods' });
  if (p.vendor) options.push({ op: 'shop', label: VENDORS[p.vendor].ask || 'Show me what you sell' });
  return options;
}
function greet(p) {
  const said = (progress().said ??= {}),
    n = said[p.id] || 0;
  said[p.id] = n + 1;
  if (p.secret && n === 0) {
    const found = secrets.filter((s) => said[s.id]).length;
    gainXp(40);
    pleases('secret');
    grantCurrency('coin', 25);
    toast(`SECRET FOUND · ${p.name.toUpperCase()} · ${found}/${secrets.length}`);
    gameSfx('victory');
  }
  // Who has lived through a part of the story speaks of that.
  const lines =
    Object.entries(p.after || {})
      .filter(([id]) => story().done[id])
      .pop()?.[1] || p.lines;
  return lines[n % lines.length];
}
function speakTo(p) {
  gameSfx('ui');
  if (hostile(p))
    return show(p, [
      p.job === 'commander'
        ? p.side === 'sun'
          ? 'You’ve got some nerve, walking in here in Caelune colours. Guards!'
          : 'A soldier of Valedorn, in my own hall? How very bold of you. Guards!'
        : `I don’t deal with the ${p.side === 'sun' ? 'Caelunian court' : 'Valedorn crown'}. You’d better leave before the guards see you.`,
    ]);
  const q = talkStep(p.id);
  if (q && stepOf(q).routes) {
    const s = stepOf(q);
    return show(
      p,
      s.pages,
      s.routes.map(([label, id], i) => ({
        op: i ? 'alternate' : 'heard',
        id: q.id,
        label,
        tone: 'quest',
        note: 'On return · +175 standing with ' + clans[id].name,
      })),
    );
  }
  if (q) return show(p, stepOf(q).pages, [{ op: 'heard', id: q.id, label: 'All right', tone: 'quest' }]);
  show(p, greet(p), menu(p));
}
// What the player chose. Returns nothing; every answer opens the next page.
const OPS = {
  hear(p, q) {
    if (!q || q.giver !== p.id || !available(q)) return;
    const low = player.level < (q.level || 1);
    show(
      p,
      [...q.intro],
      [
        {
          op: 'accept',
          id: q.id,
          label: 'I’ll do it',
          tone: 'quest',
          note: `${q.steps.map((s) => s.text).join(' · then: ')}\nReward: ${rewardText(q.reward)}${low ? `\nRecommended level ${q.level}: this will be hard` : ''}`,
        },
      ],
    );
  },
  accept: (p, q) => q && q.giver === p.id && accept(q),
  remind(p, q) {
    const step = q?.giver === p.id && stepOf(q);
    if (step)
      show(
        p,
        [q.intro.at(-1), `(${step.text}.)`],
        menu(p).filter((o) => o.id !== q.id),
      );
  },
  finish(p, q) {
    if (!q || q.giver !== p.id || !ready(q)) return;
    const pages = [...q.outro];
    finish(q);
    show(p, pages, menu(p));
  },
  alternate(p, q) {
    if (!q || talkStep(p.id) !== q || !stepOf(q)?.routes?.[1]) return;
    const reply = stepOf(q).routes[1][2];
    talked(q, 1);
    show(p, [reply]);
  },
  heard(p, q) {
    if (q && talkStep(p.id) === q) {
      const reply = stepOf(q).routes?.[0]?.[2];
      talked(q);
      if (reply) show(p, [reply]);
    }
  },
  cause(p) {
    if (p.job === 'commander' && !progress().war?.side)
      show(p, joinText(p.side), [
        {
          op: 'pledge',
          label: `Swear fealty to ${FACTIONS[p.side].name.replace('The ', 'the ')}`,
          tone: 'quest',
          note: 'The other side becomes your enemy: its soldiers and the elite guards of its city will attack on sight. In a party, everybody joins.',
        },
      ]);
  },
  pledge(p) {
    if (p.job !== 'commander' || progress().war?.side) return;
    pledge(p.side);
    show(
      p,
      p.side === 'sun'
        ? [
            'Good. You’re one of us now. Brannic runs the stores, and he’ll have proper gear for you once you’ve earned a rank.',
            'I’ve got your first job ready, whenever you are.',
          ]
        : [
            'Then welcome to the Court. I’m glad to have you. Moth runs the stores, and will have something for you once you’ve earned a rank.',
            'There’s something you could do for me right away, when you’re ready.',
          ],
      menu(p),
    );
  },
  orders: (p) => p.job === 'commander' && show(p, ordersTalk(), [{ op: 'takeOrder', label: 'Understood', tone: 'quest' }]),
  takeOrder: (p) => p.job === 'commander' && takeOrder(),
  stores: (p) =>
    p.job === 'stores' &&
    show(
      p,
      storesTalk(),
      menu(p).filter((o) => o.op !== 'stores'),
    ),
  leaveAsk: (p) =>
    p.job === 'envoy' &&
    show(
      p,
      [
        'You want out? I can arrange that. I’ll have your name taken off their lists, and after that both armies will leave you alone.',
        'You’d lose half of the renown you’ve earned, and you can’t go on with their story until you join them again. Are you sure?',
      ],
      [{ op: 'leave', label: 'Do it', tone: 'danger' }],
    ),
  leave: (p) => p.job === 'envoy' && envoyOp(),
  news: (p) => p.job === 'tavern' && show(p, rareNews(), menu(p)),
  faith: (p) => p.faith && show(p, ...faithTalk(p)),
  shop: (p) => p.vendor && openShop(p.vendor, p.side),
};
for (const op of ['convert', 'pray', 'offer'])
  OPS[op] = (p, q, id) => {
    if (!p.faith) return;
    const pages = faithOp(op, id, p);
    if (pages) show(p, pages, faithTalk(p)[1]);
  };
export function chooseInTalk(a) {
  if (!state.started || state.dead) return;
  if(a.op==="civic")return civicAnswer(a);
  const p = personHere();
  if (!p || p.id !== a.npc || hostile(p)) return;
  if (Object.hasOwn(OPS, a.op)) OPS[a.op](p, questById(a.id), a.id);
}

// When a person and something curious are both in reach, the nearer one answers.
function nearest() {
  const from = (o) => spaceDistance(player, o),
    p = personHere(),
    c = curioHere();
  return p && c ? (from(c) < from(p) ? { c } : { p }) : { p, c };
}

// The E key, the marks on the maps, the journal (an entry of encounters/fights.js).
export const talkFight = {
  id: 'talk',
  busy: () => sea.crossing !== 'idle',
  reset: resetWreck,
  bar: mercyBar,
  update(dt) {
    updateJourneys(dt);
    updateWreck();
  },
  hint() {
    if (nearThing()) return 'E · TAKE IT';
    const shore = shoreHint();
    if (shore) return shore;
    const { p, c } = nearest();
    if (p) return `E · TALK TO ${p.name.toUpperCase()}`;
    return c ? 'E · ' + c.hint : '';
  },
  start() {
    const thing = nearThing();
    if (thing) return pickThing(thing);
    if (shoreHint()) return shoreAction();
    const { p, c } = nearest();
    if (p) return speakTo(p);
    if (c) useCurio(c);
  },
  marks: () =>
    onGround(player) && curSlot
      ? questPlaces().map(([x, y, , person]) => [x, y, person ? '#ffd23c' : '#ffef9a', 4, person ? '?' : '!'])
      : [],
};
export { gatherSpots, personById };
