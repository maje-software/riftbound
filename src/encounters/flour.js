// The Flour Trail. The mill belongs to the whole party, the baker and the finches remember each visitor.
import { spaceDistance } from '../combat/altitude.js';
import { emit, gameSfx, toast } from '../core/events.js';
import { progress } from '../core/record.js';
import { curSlot, player, slots, state } from '../core/state.js';
import { engage } from '../enemies/hunts.js';
import { updatePursuer } from '../enemies/mobs.js';
import { grantCurrency } from '../items/loot.js';
import { airborne } from '../player/flight.js';
import { receiveHealing } from '../player/healing.js';
import { collides, tryMove } from '../world/collision.js';
import { cranePost } from '../world/cranePost.js';
import { beyondCamp } from '../world/dawnGate.js';
import { setSupport } from '../world/elevation.js';
import { flour as f, mill, nest, restoreFlour, supper } from '../world/flour.js';
import { enemies, mobAt } from '../world/map.js';
import { inWater } from '../world/rivers.js';
import { personallyEngaged } from './rules.js';

const miller = 'barley-local-0',
  baker = 'barley-local-1';
const gift = 'barley-fig',
  find = 'barley-nest';
const claimed = (id) => progress().claimed.includes(id);
const nearby = (a) => a.x > 5480 && a.x < 7320 && Math.abs(a.y - mill.y) < 540;
const here = () => nearby(player) && !state.dead && beyondCamp(curSlot);
const ready = () => here() && !airborne() && player.hp > 0;
const done = () => f.stage === 'seed' || f.stage === 'bread';
function sound(name, at = f) {
  const to = slots.filter((s) => Math.hypot(s.avatar.x - at.x, s.avatar.y - at.y) < 740 && beyondCamp(s)).map((s) => s.id);
  if (to.length) emit({ type: 'sfx', name, to });
}
const offsets = [
  [52, -49],
  [63, 54],
];
// Use actual movement rules for the return trip. A changed woodline or a new wall can close a lane.
const clear = (x, y) => !collides(x, y, 18) && !inWater(x, y, 18);
function lane(x, y) {
  if (!clear(x, y) || !offsets.every(([u, v]) => clear(x + u, y + v))) return false;
  return !tryMove(setSupport({ x, y, r: 18 }), mill.x, mill.y);
}
function tracks() {
  for (const dx of [0, -82, -162, -238])
    for (const dy of [0, 68, -64, 132, -128]) {
      const x = nest.x + dx,
        y = nest.y + dy;
      if (!lane(x, y)) continue;
      Object.assign(f, { stage: 'trail', x, y, dx: -1, dy: 0, bell: false, retryAt: 0 });
      return true;
    }
  return false;
}

export function flourMark(p) {
  if ((p.id !== miller && p.id !== baker) || !here()) return '';
  if (p.id === miller) return f.stage === 'quiet' ? '!' : '';
  return f.stage === 'home' || (done() && !claimed(gift)) ? '?' : '';
}
const option = (id, label, note) => ({ op: 'flour', id, label, note, tone: 'quest' });
const line = (text, ...options) => ({ pages: [text], options });
export function millTalk(p) {
  if ((p.id !== miller && p.id !== baker) || !ready()) return;
  if (p.id === miller) {
    if (f.stage === 'quiet')
      return line(
        'Fig never misses supper. Found this bit of her halter in a drift of flour by the mill. See that red thread? Two men in red sashes came through this morning.',
        option('search', 'Bring Fig home', 'Optional · Follow the flour east of the mill · 20 gold each'),
      );
    if (done())
      return line(
        f.stage === 'bread'
          ? 'She sticks her head in the inn window at dawn. Half the village saves her a crust.'
          : 'Fig used to be the first one up. Now those finches beat her to it.',
      );
    if (f.stage === 'home') return line('She stepped right on my foot. I could’ve kissed her. Meg’s by the mill with your pay.');
  } else {
    if (f.stage === 'quiet') return;
    if (f.stage === 'home')
      return line(
        'Look what Fig brought back. A whole sack of barley, dry as bone. I could keep bread out for travellers, or sow the mill yard and bring the goldfinches back.',
        option('bread', 'Bake for the road', 'World choice · Heal at the inn table out of combat · 20 gold'),
        option('seed', 'Sow the mill yard', 'World choice · Follow the goldfinches to their hoard · 20 gold'),
      );
    if (done()) {
      const page = line(
        f.stage === 'bread'
          ? 'Fresh loaves on the table just west of the inn. Break one open when you need your strength back.'
          : 'The goldfinches are back! Watch where they fly from the mill. Last spring I found a silver buckle in their nest.',
      );
      if (!claimed(gift)) page.options.push(option('thanks', 'Take my share', '20 gold · Once per traveller'));
      return page;
    }
  }
  if (f.stage === 'return') return line('Walk beside her on the way back. If you run ahead, she’ll wait for you.');
  return line('Follow the flour east past the windmill. Listen for a little brass bell. Fig’s a donkey, about so high.');
}
// personHere() and chooseInTalk() recheck the speaker. Recheck the live page too, in case a partner answered first.
export function answerMill(p, id) {
  const page = millTalk(p);
  if (!page?.options.some((o) => o.id === id)) return page;
  if (id === 'search') {
    if (!tracks()) return line('The lane east from the mill is blocked. Make room for Fig and come back.');
    gameSfx('figTrail');
    return millTalk(p);
  }
  if (f.stage === 'home') {
    f.stage = id;
    sound(id === 'bread' ? 'figBread' : 'figSeed', mill);
  }
  if (!claimed(gift)) {
    progress().claimed.push(gift);
    grantCurrency('coin', 20);
    toast('FIG IS HOME · +20 GOLD');
  }
  const reply = millTalk(p);
  if (!cranePost.cargo)
    reply.pages.push(
      'My brother keeps watch in Sleetwatch. Nine winters without a letter. I marked the two old crane posts in your journal, in case you ever go that way.',
    );
  else if (cranePost.cargo === 'home')
    reply.pages.push(
      'A letter from Irsa! I’ve folded it into a little bird. Look for it north of the fork if you want to read it.',
    );
  return reply;
}

function hint() {
  if (f.stage === 'quiet' || !ready()) return '';
  if (f.stage === 'trail' && f.x && spaceDistance(player, f) <= 92) return 'E · UNTIE FIG · TWO THIEVES NEARBY';
  if (f.stage === 'return' && !f.carrier && spaceDistance(player, f) <= 100) return 'E · LEAD FIG TO THE MILL';
  if (f.stage === 'bread' && spaceDistance(player, supper) <= 72 && player.hp < player.max && !personallyEngaged())
    return 'E · BREAK BREAD · RESTORE HEALTH';
  if (f.stage === 'seed' && !claimed(find) && spaceDistance(player, nest) <= 65) return 'E · SEARCH THE FINCH NEST';
  return '';
}
function start() {
  if (!hint()) return;
  if (f.stage === 'trail') {
    if (!lane(f.x, f.y)) {
      if (tracks()) toast('The thieves moved Fig. Pick up the trail again.');
      else toast('Clear the lane back to the mill.');
      return;
    }
    f.stage = 'cornered';
    f.step = offsets.length;
    offsets.forEach(([dx, dy], i) => {
      const e = mobAt(
        'bandit',
        f.x + dx,
        f.y + dy,
        i ? 42 : 34,
        {
          name: i ? 'Red Sash Cutpurse' : 'Red Sash Bowhand',
          figThief: true,
          quest: true,
          cutthroat: !!i,
          r: 15,
          speed: i ? 104 : 86,
          damage: i ? 10 : 8,
          ...(i ? {} : { range: 238, shotCd: 1.3 }),
        },
        { leashDistance: 460, aggroRadius: 310, nextBlow: state.time + 0.72 },
      );
      enemies.push(setSupport(e));
      engage(e);
    });
    sound('figSnare');
  } else if (f.stage === 'return') {
    f.carrier = curSlot.id;
    f.blocked = false;
    sound('figBell');
  } else if (f.stage === 'bread') {
    if (receiveHealing(player.max) > 0) {
      gameSfx('figBread');
      toast('WARM BARLEY BREAD · HEALTH RESTORED');
    }
  } else if (f.stage === 'seed') {
    progress().claimed.push(find);
    (progress().titles ??= []).push('Friend of Finches');
    grantCurrency('coin', 38);
    gameSfx('figSeed');
    toast('FRIEND OF FINCHES · NEW TITLE · +38 GOLD');
  }
}
function reset() {
  // resetWorldAfterWipe removes encounter-owned enemies and their projectiles.
  if (f.stage !== 'cornered' && f.stage !== 'return') return;
  restoreFlour('trail');
}
function kill() {
  if (f.stage === 'cornered' && --f.step === 0) {
    f.stage = 'return';
    sound('figBray');
  }
}
function update(dt) {
  if (f.stage === 'trail') {
    if (!f.x) {
      if (state.time >= f.retryAt && slots.some((s) => nearby(s.avatar)) && !tracks()) f.retryAt = state.time + 2;
    } else if (
      !f.bell &&
      slots.some((s) => !s.sim.dead && Math.abs(s.avatar.x - f.x) < 325 && spaceDistance(s.avatar, f) < 325)
    ) {
      sound('figBell');
      f.bell = true;
    }
    return;
  }
  if (f.stage !== 'return' || !f.carrier) return;
  const guide = slots.find((s) => s.id === f.carrier);
  const gap = guide && spaceDistance(guide.avatar, f);
  if (!guide || guide.sim.dead || guide.avatar.flying || gap > 230) {
    f.walking = false;
    f.carrier = 0;
    sound('figBell');
    return;
  }
  const dx = mill.x - f.x,
    dy = mill.y - f.y,
    d = Math.hypot(dx, dy);
  if (d < 3) {
    restoreFlour('home');
    sound('figBray', mill);
    return;
  }
  // Catch up when a walker pulls ahead, but wait for a rider who leaves the lane.
  const ahead = ((guide.avatar.x - f.x) * dx + (guide.avatar.y - f.y) * dy) / d;
  const trot = Math.max(0, Math.min(125, (ahead - 55) * 1.5));
  const step = Math.min(dt * (142 + trot), d),
    body = setSupport({ x: f.x, y: f.y, r: 18 });
  if (tryMove(body, f.x + (dx * step) / d, f.y + (dy * step) / d)) {
    f.carrier = 0;
    f.walking = false;
    f.blocked = true;
    return;
  }
  Object.assign(f, { x: body.x, y: body.y, dx: dx / d, dy: dy / d, walking: true });
}
export function flourGoal() {
  if (f.stage === 'quiet' || !here()) return;
  let text;
  switch (f.stage) {
    case 'trail':
      text = f.x
        ? 'Follow the white tracks east past the mill. Untie Fig when you’re ready.'
        : 'Clear a path east from the mill for Fig.';
      break;
    case 'cornered':
      text = 'Drive off the red sashes · ' + f.step + ' left';
      break;
    case 'return':
      text = f.blocked
        ? 'Clear the path west and take Fig’s lead again.'
        : f.carrier
          ? 'Stay close to Fig on the walk west to the mill.'
          : 'Take Fig’s lead. She waits if you get too far ahead.';
      break;
    case 'home':
      text = 'Find Meg in front of the windmill. Decide what to do with the barley.';
      break;
    default:
      if (!claimed(gift)) text = 'Speak to Meg at the mill for your share.';
  }
  if (text) return ['The Flour Trail', text];
}
export const flourFight = {
  id: 'flour',
  state: f,
  busy: () => false,
  reset,
  update,
  hint,
  start,
  kill,
  owns: (e) => !!e.figThief,
  updateMob: updatePursuer,
  marks() {
    return f.x && here() ? [[f.x, f.y, '#ffe6a2', 5, '•', 'Fig']] : [];
  },
  journal() {
    const goal = flourGoal();
    if (goal) return { title: goal[0], text: goal[1] };
  },
};
