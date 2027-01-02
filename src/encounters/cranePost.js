// The Unmarked Post. Two independent field problems, one decision across the mountains and a physical delivery to collect.
import { canReach, closeEnough } from '../combat/altitude.js';
import { burst, emit, gameSfx, toast } from '../core/events.js';
import { progress } from '../core/record.js';
import { asPlayer, curSlot, player, slots, state } from '../core/state.js';
import { leavePack } from '../enemies/hunts.js';
import { updatePursuer } from '../enemies/mobs.js';
import { grantCurrency } from '../items/loot.js';
import { assistsFor } from '../player/assists.js';
import { airborne } from '../player/flight.js';
import { killXp } from '../player/progress.js';
import { collides, tryMove } from '../world/collision.js';
import { answer, ashPost, chimes, cranePost as post, paperCrane, roost, shears, snare, snowPost } from '../world/cranePost.js';
import { beyondCamp } from '../world/dawnGate.js';
import { deposit, stores } from '../world/earthworks.js';
import { setSupport } from '../world/elevation.js';
import { flour } from '../world/flour.js';
import { enemies, mobAt } from '../world/map.js';
import { provinceCitizens } from '../world/provinces.js';
import { inWater } from '../world/rivers.js';

const name = 'The Unmarked Post';
const snowOpen = () => post.snow === answer.length;
const linked = () => post.ash && snowOpen();
const due = (id) => !progress().claimed.includes(id);
const dispatch = 'post-dispatch',
  ashPay = 'post-ash',
  snowPay = 'post-sleet',
  letter = 'post-fold';
const near = (a, b, r) => Math.abs(a.x - b.x) < r && Math.abs(a.y - b.y) < r && Math.hypot(a.x - b.x, a.y - b.y) < r;
const ready = () => !state.dead && player.hp > 0 && !player.voyage && !airborne() && beyondCamp(curSlot);
const towards = (p) => Math.round(Math.hypot(p.x - player.x, p.y - player.y) / 10) + ' m';
function sound(name, p) {
  const to = slots.filter((s) => near(s.avatar, p, 690) && beyondCamp(s)).map((s) => s.id);
  if (to.length) emit({ type: 'sfx', name, to });
}
const keeper = (p) => p.id === 'ash-local-0' || p.id === 'sleet-local-0';
export function postMark(p) {
  return keeper(p) && linked() && !post.cargo && beyondCamp(curSlot) ? '?' : '';
}
const option = (id, label, note) => ({ op: 'post', id, label, note, tone: 'quest' });
export function postTalk(p) {
  if (!keeper(p) || !ready()) return;
  // A finished route leaves the keepers free to tell their town stories again.
  if (
    (post.cargo === 'home' && !due(letter)) ||
    (post.cargo === 'watch' && post.forge && post.tower && !due(ashPay) && !due(snowPay))
  )
    return;
  const ash = p.id === 'ash-local-0';
  let line;
  if (!linked()) {
    if (ash)
      line = post.ash
        ? 'She came back with an empty pouch. The other crane winters at Sleetwatch, across the Gloamspine. If you see Irsa, tell him I still need an answer.'
        : 'My last batch of wire went missing. Now there’s a trail of copper feathers north of the causeway. If you find a snare, look for my shears in the ash to the west.';
    else
      line = snowOpen()
        ? 'My bird keeps beating her wings towards Ashguard in the Cinder Sea. Something’s holding her mate down over there.'
        : 'The little one hatched in a storm. Now it takes three chimes to call her mother home. Follow the blue feathers east of the gate. The order’s carved into the nest.';
  } else if (!post.cargo) {
    return {
      pages: [
        ash
          ? 'The road’s open. Two bags are waiting. Orders for the watch, and letters from families on both sides of the range. The captain wants his seal on the post. Which bag goes first?'
          : 'Venn’s asking who gets to use the birds. The watch can send us supplies. But my sister’s been waiting nine winters for a letter from home. I’ll stand by your word.',
      ],
      options: [
        option('watch', 'Give the watch the route', 'World choice · Shared building supplies at both roadside posts'),
        option('home', 'Carry family letters', 'World choice · A secret delivery at Barleycross for each traveller'),
      ],
    };
  } else if (post.cargo === 'watch') {
    line = ash
      ? 'They sent the right nails for once. The crates at both roadside posts are yours. Take them before the quartermaster counts again.'
      : 'Six warm coats for the north wall. And this morning I saw them measuring the windows for glass. Look for sealed crates at both posts.';
  } else
    line = ash
      ? 'A letter for Barleycross arrived folded into a bird. Look just north of the fork west of the inn. Lift the wing with a spot of red wax on it.'
      : 'My sister wrote back on the same scrap. It’s worn so thin I can see her thumbprint. Another letter went just north of the fork west of the Barleycross inn.';
  return { pages: [line], options: [] };
}
// A player can be talking to each keeper at once. Only the first valid answer changes the road.
export function answerPost(p, id) {
  const page = postTalk(p);
  if (!page?.options.some((o) => o.id === id)) return page;
  post.cargo = id;
  sound('postSeal', p);
  return postTalk(p);
}
const pads = [
  ['ashStalker', 21961, 25558],
  ['ashStalker', 21881, 25418],
  ['archer', 21661, 25598],
];
// Check live terrain, including player construction. Never start a partial encounter.
function hunt() {
  const hunters = [];
  for (const [kind, cx, cy] of pads) {
    const bow = kind === 'archer';
    if (bow && post.cut) continue;
    let place;
    for (const [dx, dy] of [
      [0, 0],
      [-50, 34],
      [50, -34],
      [-88, -36],
      [88, 36],
      [0, 82],
      [0, -82],
    ]) {
      const x = cx + dx,
        y = cy + dy;
      if (collides(x, y, 19) || inWater(x, y, 19) || hunters.some((h) => near(h, { x, y }, 75))) continue;
      const body = setSupport({ x, y, r: 17 });
      if (!canReach(body, snare, 'shot') || tryMove(body, snare.x, snare.y)) continue;
      place = { x, y };
      break;
    }
    if (!place) return toast('A wall blocks the hunting ground. Clear the snare and its approaches.');
    const e = mobAt(
      kind,
      place.x,
      place.y,
      bow ? 54 : 46,
      {
        postHunter: true,
        wild: true,
        name: bow ? 'Wire poacher' : 'Kiln hound',
        speed: bow ? 87 : 106,
        damage: bow ? 11 : 10,
        r: 17,
        ...(bow ? { range: 280, shotCd: 1.05 } : {}),
      },
      { nextBlow: state.time + 0.95, aggroRadius: 390, leashDistance: 510 },
    );
    hunters.push(setSupport(e));
  }
  post.left = hunters.length;
  enemies.push(...hunters);
  sound('postWire', snare);
}
function kill(e) {
  leavePack(e);
  if (!post.left) return;
  killXp(e);
  for (const ally of assistsFor(e)) asPlayer(ally, () => killXp(e));
  burst(e.x, e.y, '#ffbd73', 11);
  if (--post.left) return;
  post.ash = true;
  post.freed = state.time;
  sound('postFlight', snare);
}
function ring(i) {
  // Co-op partners can play alternating notes. A second copy of the same strike is harmless.
  if (i === post.struck && state.time - post.echo < 0.55) return;
  post.struck = i;
  post.echo = state.time;
  post.miss = i !== answer[post.snow];
  const c = chimes[i];
  if (post.miss) {
    post.snow = 0;
    sound('postSlip', c);
    toast('Try again from the first mark.');
    return;
  }
  post.snow++;
  toast(snowOpen() ? 'The mother answers!' : c.sign + ' · ' + post.snow + ' / 3');
  burst(c.x, c.y, '#95faff', 8);
  sound(['postSun', 'postMoon', 'postWing'][i], c);
  if (snowOpen()) {
    post.called = state.time;
    sound('postFlight', roost);
  }
}
const freight = {
  forge: { cost: { iron: 8, stone: 16 }, label: '8 iron · 16 stone' },
  tower: { cost: { wood: 22, crystal: 4 }, label: '22 timber · 4 crystal' },
};
function claim(id, amount) {
  progress().claimed.push(id);
  grantCurrency('coin', amount);
  gameSfx('postSeal');
}
function unfold() {
  const first = due(letter);
  if (first) {
    claim(letter, 68);
    (progress().titles ??= []).push('Keeper of Letters');
  }
  const news =
    flour.stage === 'seed'
      ? 'I found a gold feather in the fold. Are the finches back?'
      : flour.stage === 'bread'
        ? 'The little loaf made it here in one piece. I warmed it over the lamp.'
        : 'There’s flour in the folds of your letter. The whole watch house smells of home.';
  emit({
    type: 'dialogue',
    who: {
      id: 'post-fold',
      name: 'A letter for Meg',
      title: first ? 'Keeper of Letters · New title · +68 gold' : 'From Sleetwatch',
      inscription: 'crane',
    },
    pages: [
      'Meg,',
      news +
        ' My girl taps the old tune on three spoons now. She wants to know if her aunt still plays the last note with her nose.',
      'Save us two places by the oven. I’ve put in for leave.',
      'Your brother, Irsa',
    ],
    options: [{ op: 'bye', label: 'Fold the wings back' }],
  });
}
function action() {
  const ash = near(ashPost, player, 750),
    snow = near(snowPost, player, 820);
  if (!ash && !snow && !(post.cargo === 'home' && near(paperCrane, player, 80))) return;
  if (!ready()) return;
  const at = (p, d = 70) => closeEnough(player, p, d);
  if (!ash && !snow) {
    if (at(paperCrane)) return [due(letter) ? 'UNFOLD THE PAPER CRANE' : 'READ MEG’S LETTER', unfold];
    return;
  }
  if (ash && !post.ash && !post.left) {
    if (!post.cut && at(shears))
      return [
        'TAKE VENN’S SHEARS',
        () => {
          post.cut = true;
          sound('postClip', shears);
          toast('Cut the wire quietly. The poacher won’t hear.');
        },
      ];
    if (at(snare)) return [post.cut ? 'CUT THE WIRE · TWO HOUNDS' : 'BREAK THE SNARE · ALERT THE HUNT', hunt];
  }
  if (snow && !snowOpen()) {
    if (at(roost, 58))
      return [
        'READ THE NEST MARKS',
        () => {
          post.read = state.time;
          sound('postCall', roost);
          toast('Moon, Sun, Wing. Ring the chimes in that order.');
        },
      ];
    const i = chimes.findIndex((c) => at(c, 60));
    if (i !== -1) return ['RING THE ' + chimes[i].sign.toUpperCase() + ' CHIME', () => ring(i)];
  }
  if (!at(ash ? ashPost : snowPost, 78)) return;
  const key = ash ? 'forge' : 'tower',
    id = ash ? ashPay : snowPay;
  if (ash ? !post.ash : !snowOpen())
    return [
      'READ THE TORN DISPATCH',
      () => {
        if (due(dispatch)) progress().claimed.push(dispatch);
        gameSfx('postSeal');
        toast(
          ash
            ? 'The copper crane went north. Find the shears west of the feathers.'
            : 'Follow the blue feathers north. Look for a chick in a nest.',
        );
      },
    ];
  if (due(id))
    return [
      'TAKE POSTAGE · 34 GOLD',
      () => {
        claim(id, 34);
        toast('POSTAGE · +34 GOLD');
      },
    ];
  if (post.cargo === 'watch' && !post[key]) {
    const { cost, label } = freight[key];
    return [
      'UNLOAD WATCH SUPPLIES · SHARED',
      () => {
        if (Object.entries(cost).some(([k, n]) => stores[k] > 1e9 - n)) return toast('Make room in the shared stores first.');
        deposit(cost);
        post[key] = true;
        sound('postSeal', ash ? ashPost : snowPost);
        toast('Shared stores · ' + label);
      },
    ];
  }
}
function next(ash) {
  if (due(ash ? ashPay : snowPay)) return 'Collect 34 gold at the roadside post · ' + towards(ash ? ashPost : snowPost);
  if (!linked())
    return ash
      ? 'Find the other bird east of the Sleetwatch gate in the Pale Exile.'
      : 'Find the other bird north of Ashguard in the Cinder Sea.';
  if (!post.cargo) return 'Choose the first mail with ' + (ash ? 'Venn at the forge.' : 'Irsa by the tower.');
  if (post.cargo === 'watch' && !post[ash ? 'forge' : 'tower'])
    return 'Unload the sealed crate at the roadside post for your party.';
  if (post.cargo === 'home' && due(letter)) return 'Look north of the fork west of the Barleycross inn for a paper bird.';
}
export function postGoal() {
  const ash = near(player, ashPost, 770),
    snow = near(player, snowPost, 855);
  if ((!ash && !snow) || !ready()) return;
  let text;
  if (ash && !post.ash) {
    text = post.left
      ? 'Drive the hunt from the crane · ' + post.left + ' left'
      : post.cut
        ? 'Follow the copper feathers north. Cut the snare quietly.'
        : 'Follow the copper feathers north. A trail of wire splits west.';
  } else if (snow && !snowOpen()) {
    text = near(player, roost, 245)
      ? state.time - post.read < 16
        ? 'Moon → Sun → Wing · ' + post.snow + '/3'
        : 'Read the marks at the nest. Ring the three chimes in order · ' + post.snow + '/3'
      : 'Find the blue feathers east of Sleetwatch. Follow them north to the nest.';
  } else text = next(ash);
  if (text) return [name, text];
}
// Seeing the first post or getting Fig home opens a rumour in the journal. Only the
// public fork is marked for a folded letter. The final few steps belong to the player.
export function postLeads() {
  if (!beyondCamp(curSlot)) return;
  const heard =
    progress().story?.done?.secondmoon ||
    !due(dispatch) ||
    post.cut ||
    post.left ||
    post.ash ||
    post.snow ||
    post.read >= 0 ||
    post.echo >= 0 ||
    flour.stage === 'bread' ||
    flour.stage === 'seed' ||
    near(player, ashPost, 780) ||
    near(player, snowPost, 860);
  if (!heard) return;
  const pins = [];
  const loading = post.cargo === 'watch';
  function destination(key, box, name, postage, delivered) {
    if (linked() && !post.cargo && !due(postage)) {
      const keeper = provinceCitizens.find((p) => p.id === key + '-local-0');
      pins.push({ x: keeper.x, y: keeper.y, post: key, name: keeper.name + ' · ' + name });
    } else if (!post.cargo || due(postage) || (loading && !delivered)) {
      pins.push({ ...box, post: key, name });
    }
  }
  destination('ash', ashPost, 'Ashguard', ashPay, post.forge);
  destination('sleet', snowPost, 'Sleetwatch', snowPay, post.tower);
  if (post.cargo === 'home' && due(letter)) pins.push({ x: 5312, y: 10227, post: 'fold', name: 'Barleycross fork' });
  if (!pins.length) return;
  return { pins, text: journalText(), title: name };
}
function journalText() {
  if (post.cargo === 'home' && due(letter)) return 'Look north of the fork west of the Barleycross inn for a paper bird.';
  if (post.cargo === 'watch' && (!post.forge || !post.tower))
    return 'Unload the sealed watch crates. Everyone shares the building supplies.';
  if (post.cargo) return 'Pick up your postage at each roadside box.';
  if (linked()) return 'Speak with Venn in Ashguard or Irsa in Sleetwatch to choose who gets the route.';
  if (post.ash) return 'Follow blue feathers east of Sleetwatch. Cross the range by Rookfall Pass and Lumenfall Cut.';
  if (snowOpen()) return 'Follow copper feathers north of Ashguard. Cross the range by Lumenfall Cut and Rookfall Pass.';
  return 'Cranes used to carry letters over the Gloamspine. Find copper feathers in the Cinder Sea or blue ones in the Pale Exile.';
}
export const postFight = {
  id: 'cranePost',
  state: post,
  busy: () => false,
  owns: (e) => !!e.postHunter,
  updateMob: updatePursuer,
  reset() {
    post.left = 0;
  },
  kill,
  hint() {
    const a = action();
    return a ? 'E · ' + a[0] : '';
  },
  start() {
    action()?.[1]();
  },
  marks() {
    if (!beyondCamp(curSlot)) return [];
    const marks = [];
    if (near(player, ashPost, 950) || snowOpen()) marks.push([ashPost.x, ashPost.y, '#ffca74', 5, '•', 'Ashguard · Crane post']);
    if (near(player, snowPost, 950) || post.ash)
      marks.push([snowPost.x, snowPost.y, '#80efff', 5, '•', 'Sleetwatch · Crane post']);
    return marks;
  },
};
