// Conversations: who stands next to you, what they say, what you can answer. Shown by ui/dialogue.js; the choices come back
// here as the action { type: 'talk', npc, op, id } and are checked again, because online they come from another machine.
import { postTalk, postMark, answerPost } from '../encounters/cranePost.js';
import { answerMill, flourMark, millTalk } from '../encounters/flour.js';
import { patrolId } from './book/patrol.js';
import { CLASS_DEFS } from '../player/classes.js';
import { civicAnswer } from '../player/civic.js';
import { closeEnough, spaceDistance } from '../combat/altitude.js';
import { shoreHint, shoreAction, updateShore } from './shipwreck.js';
import { emit, gameSfx, toast } from '../core/events.js';
import { curSlot, player, state } from '../core/state.js';
import { rareNews } from '../enemies/rares.js';
import { grantCurrency } from '../items/loot.js';
import { openShop } from '../items/shop.js';
import { VENDORS } from '../items/vendors.js';
import { faithOp, faithTalk, pleases } from '../player/faith.js';
import { airborne } from '../player/flight.js';
import { missed } from '../player/firstFlight.js';
import { gainXp, progress } from '../player/progress.js';
import { envoyOp, joinText, ordersTalk, pledge, storesTalk, takeOrder } from '../player/service.js';
import { HOME_FACTIONS as clans } from '../player/standing.js';
import { FACTIONS } from '../world/front.js';
import { onGround } from '../world/layers.js';
import { npcs } from '../world/map.js';
import { curioHere, useCurio } from './curios.js';
import {
  ALLY_REP,
  BOOK,
  accept,
  available,
  finish,
  isActive,
  questById,
  questPlaces,
  ready,
  stepOf,
  story,
  talkStep,
  talked,
  updateJourneys,
} from './journey.js';
import { absent } from '../encounters/muster.js';
import { people, secrets, townPerson } from './people.js';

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
  const sign = flourMark(p);
  if (sign) return sign;
  const { gives, hears } = partOf(p.id);
  let mark = '';
  for (const q of gives) {
    if (ready(q)) return '?';
    if (available(q) && (p.shore || player.level >= (q.level || 1) - 6)) mark = '!';
    else if (isActive(q) && !mark) mark = '…';
  }
  for (const q of hears) if (isActive(q) && stepOf(q)?.who === p.id) return '?';
  // Announce one invitation in the clearing. Side conversations still work on approach,
  // and a turn-in or explicitly skipped lesson always takes precedence.
  if (mark === '!' && p.id !== 'hale') {
    const f = progress().firstFlight;
    if (
      f?.camp === 'ember' &&
      !f.hidden &&
      !f.left &&
      !missed(f, 'meet') &&
      !story().on.ember1 &&
      !story().done.ember1 &&
      Math.hypot(player.x - f.x, player.y - f.y) < 420 &&
      Math.hypot(p.x - f.x, p.y - f.y) < 520 &&
      !closeEnough(player, p, REACH)
    )
      return '';
  }
  return mark || postMark(p);
}

// ---- Building a conversation ------------------------------------------------------------------------------------------
// pages: what is said, one after the other. options: [{ op, id, label, tone }] after the last page.
const show = (p, pages, options = [], opening = false, weapon) =>
  emit({
    type: 'dialogue',
    opening,
    weapon,
    who: { id: p.id, name: p.name, title: p.title, look: p.look, color: p.color, guard: p.guard, ghost: p.ghost, voice: p.voice },
    pages,
    options: [...options, { op: 'bye', label: 'Goodbye' }],
  });
function menu(p) {
  const options = [];
  // Keep active work ahead of far-future offers. Preserve authored order within each group.
  const priority = (q) => (ready(q) ? 0 : q.calling ? 0.5 : q.level > player.level + 3 && !isActive(q) ? 2 : 1);
  const offers = partOf(p.id).gives;
  for (const q of offers.slice().sort((a, b) => priority(a) - priority(b))) {
    if (ready(q)) {
      if (q.job === 'necromancer') {
        options.push({ op: 'finish', id: q.id, label: 'Take their letter to their father', tone: 'quest' });
        options.push({ op: 'roll', id: q.id, label: 'Read their names at the watch fire', tone: 'quest' });
      } else
        options.push({ op: 'finish', id: q.id, label: q.job ? 'Report back · ' + q.title : `${q.title}: done!`, tone: 'quest' });
    } else if (available(q))
      options.push({
        op: 'hear',
        id: q.id,
        label:
          q.job || q.calling
            ? CLASS_DEFS[q.job || q.calling].name + ' · ' + q.title
            : `${q.chapter ? `Chapter ${q.chapter}: ` : ''}${q.title}`,
        tone: 'quest',
      });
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
  if (p.vendor) {
    const firstVisit = p.id === 'hale' && progress().firstFlight?.camp === 'ember';
    options.push({ op: 'shop', label: firstVisit ? 'Browse wares' : VENDORS[p.vendor].ask || 'Show me what you sell' });
  }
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
  if (p.id === 'hale') {
    const job = questById(patrolId(player.classId));
    if (job && story().done[job.id]) {
      if (job.job === 'necromancer' && story().letter === 'roll')
        return ['Our youngest knows the first two lines by heart now. Bess and Orra, daughters of the mill.'];
      return [job.callback];
    }
    if (job && available(job))
      return [
        'Thanks to you, the road is lit again. You can head on to Hearthmere, or stay a moment. The cart lantern remembers the retreat.',
      ];
    if (job && isActive(job)) return [stepOf(job)?.journal || job.discovery];
  }
  // Who has lived through a part of the story speaks of that.
  const lines =
    Object.entries(p.after || {})
      .filter(([id]) => story().done[id])
      .pop()?.[1] || p.lines;
  return lines[n % lines.length];
}
function speakTo(p) {
  const open = (pages, options) => show(p, pages, options, true);
  gameSfx('ui');
  if (hostile(p))
    return open([
      p.job === 'commander'
        ? p.side === 'sun'
          ? 'You’ve got some nerve, walking in here in Caelune colours. Guards!'
          : 'A soldier of Valedorn, in my own hall? How very bold of you. Guards!'
        : `I don’t deal with the ${p.side === 'sun' ? 'Caelunian court' : 'Valedorn crown'}. You’d better leave before the guards see you.`,
    ]);
  const q = talkStep(p.id);
  if (q && stepOf(q).routes) {
    const s = stepOf(q);
    return open(
      s.pages,
      s.routes.map(([label, id], i) => ({
        op: i ? 'alternate' : 'heard',
        id: q.id,
        label,
        tone: 'quest',
        note: `On return · +${ALLY_REP} standing with ${clans[id].name}`,
      })),
    );
  }
  if (q?.opens && p.id === 'sorrel') {
    const pages = [...stepOf(q).pages];
    if (available(questById('horse1')))
      pages.push(
        'Staying here? Dunstan keeps horses just south of the fountain. One of his mares has taken a liking to his sleeve.',
      );
    return open(pages, [{ op: 'heard', id: q.id, label: 'Open both waystones', tone: 'quest' }]);
  }
  if (q) return open(stepOf(q).pages, [{ op: 'heard', id: q.id, label: 'All right', tone: 'quest' }]);
  const post = postTalk(p);
  if (post) return open(post.pages, [...menu(p), ...post.options]);
  const mill = millTalk(p);
  if (mill) return open(mill.pages, mill.options);
  const pages = greet(p);
  const options = menu(p);
  if (p.id === 'hale') {
    const job = questById(patrolId(player.classId));
    if (job && ready(job)) {
      const report =
        job.job === 'necromancer'
          ? 'Their father lives upriver. Shall I send him the letter, or read it to the watch tonight?'
          : 'What did you find in the lantern light?';
      return open(
        [job.discovery, report],
        options.filter((o) => o.id === job.id),
      );
    }
  }
  // Show Hale's first terms immediately. Accepting and claiming still go through
  // the normal, independently checked dialogue actions. Keep her shop available.
  if (p.id === 'hale' && progress().firstFlight?.camp === 'ember') {
    const job = options.find((o) => o.id === 'ember1' || o.id === 'ember2');
    if (job?.op === 'hear') {
      job.op = 'accept';
      return open(questById(job.id).intro, options);
    }
    if (job?.id === 'ember2') {
      if (job.op === 'finish') return open(['A light on the north wall. I saw it too.'], options);
      const work = story().on.ember2;
      return open(
        [
          work.step === 0
            ? 'Use Gather in the Build menu. Hold on a tree trunk until it falls. One tree will do.'
            : 'The cart is east of this fire. Look for the red feather on the wheel.',
        ],
        options,
      );
    }
    if (job?.op === 'finish') return open(['I heard Lark singing all the way back. You’ve given us a quiet night.'], options);
    if (job?.op === 'remind') {
      const count = story().on.ember1.have || 0;
      return open(
        [`That’s ${count} of six. Look for wolves past the cottages on either side of the fire. Come back here if you get hurt.`],
        options,
      );
    }
  }
  open(pages, options);
}
// What the player chose. Returns nothing; every answer opens the next page.
const OPS = {
  post(p, q, id) {
    const reply = answerPost(p, id);
    if (reply) show(p, reply.pages, [...menu(p), ...reply.options]);
  },
  flour(p, q, id) {
    const reply = answerMill(p, id);
    if (reply) show(p, reply.pages, reply.options);
  },
  hear(p, q) {
    if (!q || q.giver !== p.id || !available(q)) return;
    show(p, [...q.intro], [{ op: 'accept', id: q.id, tone: 'quest' }]); // ui/dialogue.js makes a contract of it
  },
  accept: (p, q) => q && q.giver === p.id && accept(q),
  remind(p, q) {
    const step = q?.giver === p.id && stepOf(q);
    if (step)
      show(
        p,
        q.job || q.calling ? [step.journal] : [q.intro.at(-1), `(${step.text}.)`],
        menu(p).filter((o) => o.id !== q.id),
      );
  },
  finish(p, q) {
    const receipt = {};
    if (!q || q.giver !== p.id || !finish(q, receipt)) return;
    const pages = [...q.outro];
    if (q.id === 'blankLetter') {
      const circle = story().choices?.blankLetter === 'circle';
      const reply = questById(circle ? 'reedbed' : 'rite');
      if (available(reply))
        pages.push(
          circle
            ? 'The Circle sent a mushroom back with the mail. There’s a letter growing inside it. Take it to Mira on the west side of Hearthmere.'
            : 'The Wardens heard something knocking under the road. Captain Elira is collecting reports on the east side of Hearthmere.',
        );
    }
    if (receipt.post) pages.push('Mail road open to ' + receipt.post + '. Use the atlas to travel when safe.');
    if (receipt.seal)
      pages.push(
        receipt.seal === 'held'
          ? 'Your seal is waiting for bag space. Make room to collect it.'
          : q.rank === 1
            ? 'Equip your seal as a trinket. Your talent signature will wake the engraving.'
            : 'Open Talents to change your engraving. You can switch again when you’re safe.',
      );
    if (q.id === 'ember2' && available(questById(patrolId(player.classId))))
      pages.push('There’s a memory caught in the light. Will you look, before you leave for Hearthmere?');
    if (q.job === 'necromancer') {
      story().letter = 'father';
      pages.push('I’ll take the letter upriver myself. He ought to hear it from someone who knew them both.');
    }
    const options = menu(p);
    const next = options.find((o) => o.op === 'hear' && o.id === 'ember2');
    if (receipt.weapon && next) next.label = 'Next quest · ' + next.label;
    show(p, pages, options, false, receipt.weapon);
  },
  roll(p, q) {
    if (q?.job !== 'necromancer' || q.giver !== p.id || !finish(q)) return;
    story().letter = 'roll';
    show(
      p,
      [...q.outro, 'We’ll read their letter by the fire at change of watch. Their father can stand here beside me.'],
      menu(p),
    );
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
        'You’d lose half of the renown you’ve earned, and you can’t go on with their story until you join them again. The same goes for everybody who travels with you. Are you sure?',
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
  if (a.op === 'civic') return civicAnswer(a);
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
  busy: () => false,
  reset() {},
  update(dt) {
    updateJourneys(dt);
    updateShore();
  },
  // What a task wants from the ground comes before all fights (player/interact.js, ui/hud.js).
  hint() {
    const shore = shoreHint();
    if (shore) return shore;
    const { p, c } = nearest();
    if (p) return `E · TALK TO ${p.name.toUpperCase()}`;
    return c ? 'E · ' + c.hint : '';
  },
  start() {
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
