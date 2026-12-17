// Conversations: who stands next to you, what they say, what you can answer. Shown by ui/dialogue.js; the choices come back
// here as the action { type: 'talk', npc, op, id } and are checked again, because online they come from another machine.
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
  talkStep,
  talked,
  updateJourneys,
} from './journey.js';
import { people, personById, secrets, townPerson } from './people.js';

const REACH = 76;
export function personHere() {
  if (!onGround(player) || airborne()) return null;
  let best = null,
    far = REACH;
  for (const p of people) {
    const d = Math.hypot(p.x - player.x, p.y - player.y);
    if (d < far) {
      far = d;
      best = p;
    }
  }
  if (best) return best;
  const n = npcs.find((n) => Math.hypot(n.x - player.x, n.y - player.y) < 66);
  return n ? townPerson(n) : null;
}
const hostile = (p) => p.side && progress().war?.side && progress().war.side !== p.side;
// The sign over somebody's head for the current player.
export function markOf(p) {
  if (hostile(p)) return '';
  let mark = '';
  for (const q of BOOK) {
    if (q.giver === p.id) {
      if (ready(q)) return '?';
      if (available(q) && player.level >= (q.level || 1) - 6) mark = '!';
      else if (isActive(q) && !mark) mark = '…';
    }
    if (isActive(q) && stepOf(q)?.who === p.id) return '?';
  }
  return mark;
}

// ---- Building a conversation ------------------------------------------------------------------------------------------
// pages: what is said, one after the other. options: [{ op, id, label, tone }] after the last page.
const show = (p, pages, options = []) =>
  emit({
    type: 'dialogue',
    who: { id: p.id, name: p.name, title: p.title, look: p.look, color: p.color, guard: p.guard, ghost: p.ghost, voice: p.voice },
    pages,
    options: [...options, { op: 'bye', label: 'Farewell' }],
  });
function menu(p) {
  const options = [];
  for (const q of BOOK) {
    if (q.giver !== p.id) continue;
    if (ready(q)) options.push({ op: 'finish', id: q.id, label: `${q.title} — it is done`, tone: 'quest' });
    else if (available(q))
      options.push({ op: 'hear', id: q.id, label: `${q.chapter ? `Chapter ${q.chapter}: ` : ''}${q.title}`, tone: 'quest' });
    else if (isActive(q)) options.push({ op: 'remind', id: q.id, label: `About “${q.title}”…`, tone: 'dim' });
  }
  if (p.job === 'commander') {
    if (!progress().war?.side)
      options.push({
        op: 'cause',
        label: `What does ${FACTIONS[p.side].short === 'DAWNWARD' ? 'the Legion' : 'the Court'} fight for?`,
        tone: 'quest',
      });
    else options.push({ op: 'orders', label: 'Orders from the front' });
  }
  if (p.job === 'stores') options.push({ op: 'stores', label: 'What have I earned?' });
  if (p.job === 'envoy' && progress().war?.side) options.push({ op: 'leaveAsk', label: 'I want to leave the war' });
  if (p.job === 'tavern') options.push({ op: 'news', label: 'Heard anything? (3 coins)' });
  if (p.faith) options.push({ op: 'faith', label: 'Speak of the gods' });
  if (p.vendor) options.push({ op: 'shop', label: VENDORS[p.vendor].ask || 'Show me your wares' });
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
  return p.lines[n % p.lines.length];
}
function speakTo(p) {
  gameSfx('ui');
  if (hostile(p))
    return show(p, [
      p.job === 'commander'
        ? `${FACTIONS[p.side === 'sun' ? 'moon' : 'sun'].short} colours, in my hall. I admire it. GUARDS!`
        : 'I do not serve your kind here. Run. I shall count to ten, because I was raised well.',
    ]);
  const q = talkStep(p.id);
  if (q) return show(p, stepOf(q).pages, [{ op: 'heard', id: q.id, label: 'I understand', tone: 'quest' }]);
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
          label: 'I will do it',
          tone: 'quest',
          note: `${q.steps.map((s) => s.text).join(' · then: ')}\nReward: ${rewardText(q.reward)}${low ? `\nRecommended level ${q.level}: this will be hard` : ''}`,
        },
      ],
    );
  },
  accept: (p, q) => q && q.giver === p.id && accept(q),
  remind(p, q) {
    const step = q && stepOf(q);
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
  heard(p, q) {
    if (q && talkStep(p.id) === q) talked(q);
  },
  cause(p) {
    if (p.job === 'commander' && !progress().war?.side)
      show(p, joinText(p.side), [
        {
          op: 'pledge',
          label: `Swear yourself to ${FACTIONS[p.side].name}`,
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
      [
        'Then it is done. Stand up. There is no kneeling here; the floor is cold.',
        'You have work now, and people who will notice if you do not come home. Those are the only two things that I have to offer.',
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
        'I can take your name off their rolls. I have an excellent rubber.',
        'But half of your renown goes with it, and the story that you began there will stand still until you return.',
      ],
      [{ op: 'leave', label: 'Do it', tone: 'danger' }],
    ),
  leave: (p) => p.job === 'envoy' && envoyOp(),
  news: (p) => p.job === 'tavern' && show(p, rareNews(), menu(p)),
  faith: (p) => p.faith && show(p, ...faithTalk(p)),
  shop: (p) => p.vendor && openShop(p.vendor),
};
for (const op of ['convert', 'pray', 'offer'])
  OPS[op] = (p, q, id) => {
    if (!p.faith) return;
    const pages = faithOp(op, id, p);
    if (pages) show(p, pages, faithTalk(p)[1]);
  };
export function chooseInTalk(a) {
  if (!state.started || state.dead) return;
  const p = personHere();
  if (!p || p.id !== a.npc || hostile(p)) return;
  if (Object.hasOwn(OPS, a.op)) OPS[a.op](p, questById(a.id), a.id);
}

// When a person and something curious are both in reach, the nearer one answers.
function nearest() {
  const from = (o) => Math.hypot(o.x - player.x, o.y - player.y),
    p = personHere(),
    c = curioHere();
  return p && c ? (from(c) < from(p) ? { c } : { p }) : { p, c };
}

// The E key, the marks on the maps, the journal (an entry of encounters/fights.js).
export const talkFight = {
  id: 'talk',
  busy: () => false,
  reset() {},
  update: updateJourneys,
  hint() {
    const thing = nearThing();
    if (thing) return 'E · TAKE IT';
    const { p, c } = nearest();
    if (p) return `E · TALK TO ${p.name.toUpperCase()}`;
    return c ? 'E · ' + c.hint : '';
  },
  start() {
    const thing = nearThing();
    if (thing) return pickThing(thing);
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
