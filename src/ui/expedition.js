// Optional early journeys. Only suggest contracts the hero can already see and waystones they already know.
import { clearXP, passageXP, stoneXP } from '../encounters/firstJourney.js';
import { belfry } from '../world/belfry.js';
import { warren } from '../world/warren.js';
import { works } from '../world/works.js';
import { activated, rooms, wings } from '../world/annexes.js';
import { fieldLoot } from '../items/field.js';
import { prettyKey } from './bindings.js';
import { player } from '../core/state.js';
import { progress } from '../core/record.js';
import { available, isActive, questById, story } from '../quests/journey.js';
import { waypoints } from '../world/waypoints.js';
import { layerOf } from '../world/layers.js';
import { pocketAt } from '../core/constants.js';

const trail = [
  'horse1',
  'kestrel',
  'strand',
  'toll',
  'briar',
  'warren',
  'horse2',
  'shutters',
  'glassroad',
  'foundry',
  'secondmoon',
];
export function expeditionLead() {
  const done = story().done;
  if (!done.ember3 && !done.horse1 && !done.strand && !progress().war?.side) return;
  for (const id of trail) {
    if (done[id]) continue;
    const q = questById(id);
    if (isActive(q) || (q.level <= player.level + 3 && available(q))) return q;
  }
}
export function courtLead() {
  const side = progress().war?.side;
  if (!side) return;
  const q = questById(side === 'sun' ? 'shortMeasure' : 'watchGlass');
  if (q.level <= player.level + 2 && available(q)) return q;
}
// Never offer a destination in a separate instance, or move a hand-placed marker.
export function trailStone(at) {
  if (pocketAt(player.x, player.y) || layerOf(player.y) !== 'ground') return;
  if (!at || !(at.task || at.giver) || layerOf(at.y) !== 'ground' || pocketAt(at.x, at.y)) return;
  let best,
    d = Math.min(
      at.giver === 'tavi' || at.task === 'secondmoon' ? 2900 : 2000,
      Math.hypot(at.x - player.x, at.y - player.y) - 1500,
    );
  if (d <= 0) return;
  const known = progress().waypoints;
  for (const w of waypoints) {
    const away = Math.hypot(at.x - w.x, at.y - w.y);
    if (away < d && known.includes(w.id)) {
      best = w;
      d = away;
    }
  }
  if (!best && at.giver === 'tavi' && known.includes('fen') && dist(at) > 8400) return waypoints.find((w) => w.id === 'fen');
  return best;
}

const districts = { strand: 'salt', briar: 'fen', shutters: 'reach' };
const dungeons = { toll: 'belfry', warren: 'warren', foundry: 'mine' };
const dist = (p) => Math.hypot(player.x - p.x, player.y - p.y);
export function nearbyStone(at) {
  const id = districts[at.task];
  if (!id || progress().waypoints.includes(id) || !story().on[at.task]?.step) return;
  const stone = waypoints.find((w) => w.id === id);
  if (!stone || dist(stone) > 1600) return;
  return {
    aim: stone,
    points: [stone],
    start: 0,
    name: stone.name + ' waystone',
    metres: Math.round(dist(stone) / 10),
    clue: 'Optional · Attune the waystone for +' + stoneXP[id] + ' XP before you return.',
  };
}
export function passageHint(quest) {
  const key = dungeons[quest.id];
  if (key !== pocketAt(player.x, player.y)) return;
  const run = key === 'mine' ? works : key === 'warren' ? warren : belfry;
  if (run.mode === 'idle') return;
  const exit = run.mode === 'cleared';
  const floor = rooms[key][exit ? rooms[key].length - 1 : key === 'mine' ? Number(run.power === 3) : run.stage];
  const way = (target, text) => ({ target, text });
  if (run.mode === 'battle') return way(floor, floor.name + ' · Defeat the guardians.');
  const loot = fieldLoot().find((o) => o.item && !o.expires && dist(o) < 850 && pocketAt(o.x, o.y) === key);
  if (loot)
    return way(loot, 'Collect ' + loot.item.name + ' with ' + prettyKey('e') + ' · ' + Math.round(dist(loot) / 10) + ' m.');
  if (exit) return way(floor, 'Use ' + prettyKey('e') + ' at the centre of ' + floor.name + ' to leave.');
  if (run.mode === 'levers') {
    const lever = wings.mine.find((b) => b.use === 'switch' && !activated(b, run));
    if (lever) return way(lever, 'Power the ' + lever.name + ' from the central dial. Both dynamos open the bridge.');
  }
  const wing = wings[key].find((b) => b.i === floor.i && b.use !== 'switch' && b.use !== 'rest' && !activated(b, run));
  const tip =
    wing && !progress().claimed.includes('passage-' + key + '-' + wing.k)
      ? ' · ' + wing.name + ' +' + passageXP[wing.use] + ' XP'
      : '';
  return way(floor, 'East to ' + floor.name + tip + '.');
}
export function dungeonReward(q) {
  const key = dungeons[q.id];
  return !key || progress().bosses.includes(key) ? '' : ' · First clear +' + clearXP[key] + ' XP';
}
