// The road atlas belongs to one hero. The active quest step is the only state that survives the encounter.
import { closeEnough, groundPoint, spaceDistance } from '../combat/altitude.js';
import { burst, gameSfx, toast } from '../core/events.js';
import { NET } from '../core/session.js';
import { curSlot, minions, mouseWorld, player, state } from '../core/state.js';
import { collides, freeSpot } from '../world/collision.js';
import { countCalling } from './journey.js';
import { inkSite } from './inkRoad.js';
import { callings } from './book/callings.js';

const journeys = new Map();
for (const q of callings) {
  if (!journeys.has(q.calling)) journeys.set(q.calling, []);
  journeys.get(q.calling).push(q);
}
const task = (q) => curSlot?.progress?.story?.on?.[q.id];
function current() {
  const on = curSlot?.progress?.story?.on;
  if (!on) return;
  const chapters = journeys.get(player.classId);
  if (!chapters) return;
  for (const q of chapters) {
    const at = on[q.id];
    if (at && q.steps[at.step]) return q;
  }
}
const names = {
  open: 'The folded atlas',
  collect: 'The impression',
  send: 'The last sheet',
  ram: 'Paper ram',
  sweep: 'Twin hooks',
  quake: 'Lock',
  banner: 'Cart axles',
  parry: 'Gate',
  arrows: 'Wheel tracks',
  barb: 'Snare',
  wolf: 'Wolf tracks',
  chase: 'The runner',
  blink: 'Spill ring',
  ward: 'Glass key',
  meteor: 'Heat mark',
  freeze: 'Ice mark',
  ambush: 'Silk mark',
  recall: 'Red cords',
  fan: 'Silk knots',
  steal: 'Spool',
  mark: 'Painted mask',
  graves: 'Bone notes',
  pact: 'Loose note',
  bones: 'Empty benches',
  harvest: 'Refrain',
  shell: 'Pulse cord',
  release: 'Pulse',
  stream: 'Beat',
  orb: 'Heartbeat',
  overflow: 'Twin pulse',
};
const labels = {
  open: 'UNFOLD THE ATLAS',
  collect: 'TAKE THE IMPRESSION',
  parry: 'CATCH THE GATE',
  wolf: 'READ THE TRACKS',
  chase: 'CATCH THE RUNNER',
  ward: 'LIFT THE KEY',
  steal: 'STEAL THE SPOOL',
  bones: 'READ THE BENCHES',
  shell: 'READ THE CORD',
};
const activeFeet = () =>
  !player.alt && !player.flying && !player.fallT && !player.voyage && !state.dead && !state.downed && player.hp > 0;
const mapPoint = (x, y) => {
  const free = freeSpot(x, y, 28);
  return groundPoint(free.x, free.y);
};
// The ink follows usable ground. Player buildings can change the safe spot on a later visit.
// Use the same terrain and clock on both peers without putting another moving actor on the wire.
export function callingScene(q = current(), visible) {
  if (!q || q.calling !== player.classId) return;
  const step = q.steps[task(q)?.step];
  if (!step) return;
  const { motion, art } = step;
  const base = inkSite(q, step);
  // Leave moving figures and terrain checks to visible pages. The objective tracker still needs the exact aim.
  if (visible && !visible(base.x, base.y - base.z, 220)) return;
  const wide = motion === 'wide',
    split = motion === 'pair' || wide,
    choice = art === 'send';
  const moving = motion === 'sway';
  let aim = base;
  if (moving) {
    const phase = state.time * (q.rank === 3 ? 1.57 : 1.14);
    const x = base.x + Math.sin(phase) * 88,
      y = base.y + Math.sin(phase * 2) * 24;
    if (!collides(x, y, 20)) aim = groundPoint(x, y);
  }
  let marks = [aim];
  if (split || choice) {
    const reach = choice ? 97 : wide ? 87 : 55;
    marks = [-1, 1].map((d, i) => {
      if (choice) return { ...mapPoint(base.x + d * reach, base.y), label: step.routes[i][0], side: step.routes[i][1] };
      // A wide stroke can bridge the marks, but never a solid wall.
      const tip = groundPoint(base.x + d * reach, base.y);
      return closeEnough(base, tip, reach + 5, 'area') ? tip : groundPoint(base.x + (d * reach) / 2, base.y);
    });
  }
  return { q, step, base, aim, marks };
}
export function callingTarget(q) {
  const scene = callingScene(q);
  if (scene) return { ...scene.aim, name: names[scene.step.art] };
}
const sheltered = (amount, end) => amount > 0 && end > state.time;
function needs(art, aim) {
  switch (art) {
    case 'steal':
      return player.stealthUntil > state.time ? '' : 'Hide with Smoke Bomb';
    case 'parry':
      return player.parryUntil > state.time ? '' : 'Use Second Wind beside the gate';
    case 'ward':
      return sheltered(player.barrier, player.barrierUntil) ? '' : 'Raise Arcane Ward';
    case 'shell':
      return sheltered(player.shell, player.shellEnd) ? '' : 'Cast Crimson Shell on yourself';
    case 'chase':
      return player.instinctUntil > state.time ? '' : 'Use Survival Instinct';
    case 'wolf':
    case 'bones': {
      const wolf = art === 'wolf';
      let n = wolf ? 1 : 2;
      for (const m of minions)
        if (
          (NET.role === 'guest' || m.life > 0) &&
          m.pid === curSlot.id &&
          m.kind === (wolf ? 'wolf' : 'skeleton') &&
          closeEnough(aim, m, 235, 'area') &&
          --n === 0
        )
          return '';
      return wolf ? 'Call Wolf close to the tracks' : 'Raise two skeletons by the benches';
    }
  }
  return '';
}
export function callingHint(q) {
  const scene = callingScene(q);
  if (!scene) return;
  const { step, aim, marks } = scene;
  if ((player.flying || player.alt) && Math.hypot(player.x - aim.x, player.y - aim.y) < 300)
    return 'Land by the ink. The atlas only responds on the ground.';
  if (step.art === 'send') return 'West · Wardens or east · ' + marks[1].label + '. Choose one for +175 standing.';
  if (step.art === 'overflow' && curSlot.crimson?.bank) {
    return curSlot.crimson.bank.stored > 0
      ? 'Cast Blood Reservoir again to release over both knots.'
      : 'Heal past full in the pool. Use Sanguine Orb on yourself.';
  }
  const help = needs(step.art, aim);
  return help && spaceDistance(player, aim) < 200 ? help + '. Then interact.' : step.text;
}
function hand() {
  if (!activeFeet() || player.jumpT) return;
  const q = current();
  if (!q) return;
  const step = q.steps[task(q).step];
  if (!labels[step.art] && step.art !== 'send') return;
  if (Math.abs(player.x - step.at[0]) > 773 || Math.abs(player.y - step.at[1]) > 773) return;
  const scene = callingScene(q);
  if (step.art === 'send') {
    const mark = scene.marks.find((m) => closeEnough(player, m, 63));
    if (mark) return { scene, mark, text: 'SEND TO ' + mark.label.toUpperCase() + ' · +175 STANDING' };
  } else if (closeEnough(player, scene.aim, 75)) {
    const help = needs(step.art, scene.aim);
    return { scene, mark: scene.aim, help, text: help ? help.toUpperCase() : labels[step.art] };
  }
}
export function callingPrompt() {
  const near = hand();
  // A locked page must not steal the interact key from ordinary pickups or another quest.
  if (!near?.help) return near?.text;
}
function imprint(scene, mark = scene.aim) {
  const { q, step } = scene;
  if (NET.role === 'guest' || !activeFeet() || q.steps[task(q)?.step] !== step) return;
  if (mark.side) (curSlot.progress.story.choices ??= {})[q.id] = mark.side;
  const end = step.art === 'collect' || step.art === 'send';
  burst(mark.x, mark.y - 25, end ? '#ffe19c' : '#a8ffe8', end ? 26 : 13);
  gameSfx(end ? 'callingStar' : 'callingStep');
  countCalling(q);
  curSlot.privDirty = true;
}
export function useCalling() {
  const use = hand();
  if (use && !use.help) imprint(use.scene, use.mark);
}
// Only resolved actions arrive here. Matching a key press never counts. Stale or foreign fields can't finish a page.
function match(art) {
  const q = current();
  if (!q || !activeFeet()) return;
  const step = q.steps[task(q).step];
  if (step.art !== art || Math.abs(player.x - step.at[0]) > 1120 || Math.abs(player.y - step.at[1]) > 1120) return;
  return callingScene(q);
}
function miss(scene, text) {
  if (spaceDistance(player, scene.base) > 445) return;
  toast(text);
  gameSfx('callingMiss');
}
export function brush(art, origin, radius, quiet = false) {
  if (NET.role === 'guest') return;
  const scene = match(art);
  if (!scene) return;
  if (scene.marks.every((m) => closeEnough(origin, m, radius, 'area'))) imprint(scene);
  else if (!quiet) miss(scene, scene.marks.length === 2 ? 'COVER BOTH MARKS AT ONCE' : 'AIM AT THE INK ON THE GROUND');
}
export function crossRing(from, to) {
  const scene = match('blink');
  if (!scene) return;
  if (closeEnough(scene.aim, from, 66, 'area') && spaceDistance(scene.aim, to) > 92) imprint(scene);
  else miss(scene, 'START INSIDE THE RING · BLINK OUT ONTO OPEN ROAD');
}
export function releaseInk(bank) {
  const scene = match('overflow');
  if (scene && !bank.stored) return miss(scene, 'HEAL PAST FULL INSIDE THE POOL FIRST');
  brush(scene ? 'overflow' : 'release', bank, bank.r);
}
// Bind the zone to this exact quest record and stage at cast time. Symbols are ignored by save and replication.
const impression = Symbol('ink');
export function tagInk(zone) {
  if (zone.seal) return;
  const scene = match(zone.style);
  if (scene) zone[impression] = { at: task(scene.q), step: scene.step };
}
export function touchInk(zone, centre = zone) {
  const stamp = zone[impression];
  if (!stamp || zone.pid !== curSlot.id) return;
  const scene = match(zone.style);
  if (!scene || stamp.at !== task(scene.q) || stamp.step !== scene.step) return;
  if (scene.marks.every((m) => closeEnough(centre, m, zone.radius, 'area'))) {
    delete zone[impression];
    imprint(scene);
  } else if (zone.style === 'meteor') miss(scene, 'THE FIRST IMPACT MUST LAND ON THE INK');
}
// Painted targets have no AI, attacks, loot or HP bar. Only consider the little figure while the hero
// is doing this particular step. Charge still scouts and travels along its normal collision-checked route.
export function paperTarget(art, range) {
  const scene = match(art);
  if (!scene || !closeEnough(player, scene.aim, range, 'spell')) return;
  const { x, y } = scene.aim;
  const nearCursor = mouseWorld.known && Math.hypot(mouseWorld.x - x, mouseWorld.y - y) < 80;
  if (
    !nearCursor &&
    Math.cos(Math.atan2(y - player.y, x - player.x) - player.face) < 0.74 &&
    spaceDistance(player, scene.aim) > 60
  )
    return;
  return { ...scene.aim, r: 19, hp: 1, max: 1, paper: art, aimed: nearCursor };
}
export function strikePaper(target) {
  if (!target?.paper) return false;
  const scene = match(target.paper);
  if (scene && closeEnough(target, scene.aim, 55, 'area')) imprint(scene);
  return true;
}
