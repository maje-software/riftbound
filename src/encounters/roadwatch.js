// Shared, optional roadside encounters. Only the host picks stops, advances waves and pays nearby heroes.
import { bellkeeperKnot } from '../items/prizes.js';
import { isNight } from '../world/day.js';
import { closeEnough, canReach } from '../combat/altitude.js';
import { clearShapes } from '../combat/shapes.js';
import { pocketAt } from '../core/constants.js';
import { announce, burst, fightSfx, toast } from '../core/events.js';
import { eidOf } from '../core/ids.js';
import { alivePlayers, around, forEachParticipant } from '../core/party.js';
import { player, slots, state } from '../core/state.js';
import { makeElite, updateElite } from '../enemies/elites.js';
import { ROSTER } from '../enemies/roster.js';
import { awardTreasure, dropPattern } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { openShop } from '../items/shop.js';
import { killXp, progress } from '../player/progress.js';
import { collides } from '../world/collision.js';
import { setSupport } from '../world/elevation.js';
import { onGround } from '../world/layers.js';
import { enemies, traders } from '../world/map.js';
import { chests } from '../world/chests.js';
import { people } from '../quests/people.js';
import { waypoints } from '../world/waypoints.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { beyondCamp, inStartingZone } from '../world/dawnGate.js';

export const road = {
  turn: 0,
  moon: false,
  phase: 'waiting',
  next: 16,
  started: 0,
  deadline: 0,
  wave: 0,
  waveAt: 0,
  place: '',
  mode: '',
  vendor: '',
  x: 0,
  y: 0,
  cartX: 0,
  cartY: 0,
  left: 0,
  lostAt: 0,
  targetX: 0,
  targetY: 0,
};
// Ada’s mending cart is switched off: by day the bell comes without a merchant. Set this to true to bring her back.
const ADA_COMES = false;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const surface = (a) => onGround(a) && !pocketAt(a.x, a.y);
const present = () => road.phase !== 'waiting';
const cart = () => ({ x: road.cartX, y: road.cartY });
const target = () => (road.mode === 'hunt' && road.phase === 'live' ? { x: road.targetX, y: road.targetY } : road);
const vendorName = () => (road.vendor === 'tinker' ? 'Ada’s mending cart' : 'Bram’s night market');
const title = () => (road.mode === 'hunt' ? 'Hunt · ' + ROSTER[road.moon ? 'nightglass' : 'tollkeeper'].name : 'The bell at ' + road.place);
const seconds = () => Math.max(0, Math.ceil(road.deadline - state.time));
// Nobody in a starting zone hears of it.
const exposed = (a) => surface(a) && !inStartingZone(a.x, a.y);
const local = (r = 2200) => present() && exposed(player) && distance(player, road) < r;
const directions = (point) => {
  const i = Math.round((Math.atan2(point.y - player.y, point.x - player.x) * 4) / Math.PI);
  return ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'][(i + 8) % 8] + ' · ' + Math.round(distance(point, player) / 10) + ' m';
};
// Search connected ground outward from a known safe centre. Do not put a stall on a chest or a travel stone.
function spot(root, angle, radius, r) {
  for (let n = 0; n < 72; n++) {
    const a = angle + n * 2.4,
      d = radius * (1 - 0.095 * Math.floor(n / 12));
    const at = { x: Math.round(root.x + Math.cos(a) * d), y: Math.round(root.y + Math.sin(a) * d) };
    if (!surface(at) || inStartingZone(at.x, at.y, 600) || collides(at.x, at.y, r) || !canReach(root, at, 'area')) continue;
    if (waypoints.some((w) => distance(w, at) < 115)) continue;
    if (
      r >= 39 &&
      (people.some((p) => distance(at, p) < 185) ||
        traders.some((p) => distance(at, p) < 175) ||
        chests.some((p) => distance(at, p) < 152))
    )
      continue;
    let clear = true;
    const steps = Math.ceil(d / 22);
    for (let j = 1; j < steps; j++)
      if (collides(root.x + ((at.x - root.x) * j) / steps, root.y + ((at.y - root.y) * j) / steps, 17)) {
        clear = false;
        break;
      }
    if (clear) return at;
  }
}
function visit() {
  road.next = state.time + 8;
  const party = alivePlayers().filter((s) => beyondCamp(s) && surface(s.avatar) && !s.avatar.flying);
  if (!party.length || encounterActive()) return;
  const a = party[road.turn % party.length].avatar;
  const settlement = waypoints
    .filter((w) => surface(w) && !inStartingZone(w.x, w.y, 600) && distance(a, w) < 2400)
    .sort((u, v) => distance(a, u) - distance(a, v))[0];
  const centre = settlement || a;
  const angle = road.turn * 1.617 + 0.8 + (road.retries || 0) * 2.4;
  road.retries = ((road.retries || 0) + 1) % 12;
  const bell = spot(centre, angle, settlement ? 356 : 430, 39);
  if (!bell) return;
  const wagon = spot(centre, angle + Math.PI, 307, 50);
  if (!wagon || distance(wagon, bell) < 178) return;
  const hunt = road.turn % 2 === 1;
  // Lock the roster until departure. Dawn never removes a fight or closes a shop on a player.
  const moon = isNight();
  Object.assign(road, {
    x: bell.x,
    y: bell.y,
    cartX: wagon.x,
    cartY: wagon.y,
    targetX: bell.x,
    targetY: bell.y,
    place: settlement?.name || 'the crossroads',
    mode: hunt ? 'hunt' : 'defence',
    moon,
    vendor: moon || hunt ? 'nightcart' : ADA_COMES ? 'tinker' : '',
    wave: 0,
    left: 0,
    retries: 0,
    started: state.time,
    deadline: state.time + (moon ? 150 : 180),
    lostAt: 0,
    phase: hunt ? 'live' : 'offer',
    turn: road.turn + 1,
  });
  if (hunt) {
    const route = [];
    for (let i = 0; i < 4; i++) {
      const p = spot(bell, angle + (Math.PI * i) / 2, 220, 36);
      if (p && distance(p, centre) > 250) route.push([p.x, p.y], [bell.x, bell.y]);
    }
    if (!route.length) {
      reset();
      return;
    }
    spawn(moon ? 'nightglass' : 'tollkeeper', bell, { route, boss: true, rare: moon });
  }
  announce((hunt ? moon ? 'NIGHTGLASS HUNTS' : 'THE TOLLKEEPER RIDES' : 'RING THE BELL TO DEFEND') + ' · ' + road.place.toUpperCase());
}
function spawn(type, p, extra = {}) {
  const mob = makeElite(type, p.x, p.y, { roadwatch: true, survivesWipe: false, name: ROSTER[type].name, ...extra });
  setSupport(mob);
  enemies.push(mob);
  road.left++;
}
const waves = [
  ['cinderHound', 'cinderHound'],
  ['bellThief', 'cinderHound', 'bellThief'],
  ['hushKnight', 'cinderHound'],
];
function nextWave() {
  road.waveAt = 0;
  const pack = waves[road.wave++].map(type => road.moon && type === 'bellThief' ? 'glim' : type);
  pack.forEach((type, i) => {
    const p = spot(road, road.wave * 1.2 + i * 2.1, 240, 30);
    if (p) spawn(type, p, { route: [[road.x, road.y]] });
  });
  if (!road.left) {
    reset();
    return;
  }
  announce('DEFEND ' + road.place.toUpperCase() + ' · WAVE ' + road.wave + '/3');
  fightSfx('iceSpike');
  burst(road.x, road.y, '#ffc56f', 20);
}
function reward(e) {
  const p = progress();
  const first = !p.roadWins;
  if (!first) awardTreasure('nightWatch', e);
  p.roadWins = (p.roadWins || 0) + 1;
  const gold = (road.mode === 'hunt' ? 18 : 12) + (road.moon ? 5 : 0);
  grantCurrency('coin', gold);
  killXp(e, road.mode === 'hunt' ? 16 : 12);
  if (first)
    dropPattern(e, bellkeeperKnot, 'Common');
  toast('ROAD SECURED · +' + gold + ' GOLD' + (first ? ' · BELLKEEPER’S KNOT DROPPED' : ''));
}
function clear(e) {
  clearShapes((s) => s.owner === eidOf(e));
}
function kill(e) {
  clear(e);
  burst(e.x, e.y, '#f4a672', 22);
  if (road.phase !== 'live' || --road.left > 0) return;
  if (road.mode === 'defence' && road.wave < 3) {
    road.waveAt = state.time + 4;
    announce('REGROUP · NEXT WAVE IN 4s');
    return;
  }
  road.phase = 'won';
  road.deadline = state.time + 50;
  fightSfx('victory');
  forEachParticipant(e, () => reward(e));
}
function reset() {
  for (let i = enemies.length - 1; i >= 0; i--)
    if (enemies[i].roadwatch) {
      clear(enemies[i]);
      enemies.splice(i, 1);
    }
  // How long the road stays empty once a stop has left. A stop that nobody answers stays 180 s by day and 150 s at night:
  // with a wait of 35 and 18 s, as it was, Ada's cart and the bell were back almost at once. Now they come half as often.
  Object.assign(road, { phase: 'waiting', waveAt: 0, left: 0, next: state.time + (isNight() ? 186 : 250) });
}
function update() {
  if (!present()) {
    if (state.time >= road.next) visit();
    return;
  }
  if (road.phase === 'live') {
    if (road.mode === 'hunt') {
      const e = enemies.find((o) => o.roadwatch && o.hp > 0);
      if (e) {
        road.targetX = Math.round(e.x);
        road.targetY = Math.round(e.y);
        if (e.ai.state === 'combat') road.deadline = Math.max(road.deadline, state.time + 15);
      }
    } else {
      if (alivePlayers().some((s) => distance(s.avatar, road) < 900)) road.lostAt = 0;
      else road.lostAt ||= state.time + 12;
      if (road.lostAt && state.time >= road.lostAt) {
        reset();
        return;
      }
      if (road.waveAt && state.time >= road.waveAt) nextWave();
    }
  }
  if (state.time >= road.deadline && !slots.some((s) => s.sim.shopOpen === road.vendor)) {
    if (road.phase === 'live' && road.mode === 'defence') announce('THE BELL FELL SILENT · DEFENCE ENDED');
    reset();
  }
}
function hint() {
  if (!local() || player.flying) return '';
  if (road.vendor && closeEnough(player, cart(), 98)) return 'E · TRADE · ' + vendorName().toUpperCase();
  if (road.phase === 'offer' && closeEnough(player, road, 86)) return 'E · RING THE BELL · DEFEND AGAINST 3 WAVES';
  return '';
}
function start() {
  if (!hint()) return;
  if (road.vendor && closeEnough(player, cart(), 98)) return openShop(road.vendor);
  if (encounterActive()) return fightBusyToast();
  road.phase = 'live';
  road.deadline = state.time + 150;
  nextWave();
}
function roadStatus() {
  if (!local()) return '';
  if (road.phase === 'won') return road.vendor ? vendorName() + ' · ' + directions(cart()) : '';
  if (road.mode === 'hunt') return (road.moon ? 'Nightglass · ' : 'Tollkeeper · ') + directions(target()) + ' · ' + seconds() + 's';
  if (road.phase === 'offer') return 'Ring the bell · ' + directions(road) + ' · ' + seconds() + 's';
  return 'Defence ' + road.wave + '/3 · ' + (road.left ? road.left + ' left' : 'Regroup') + ' · ' + seconds() + 's';
}
export const roadFight = {
  id: 'roadwatch',
  state: road,
  busy: () => false,
  joins: (s) => exposed(s.avatar) && around(() => present() && road, 2400)(s),
  reset,
  update,
  hint,
  start,
  owns: (e) => !!e.roadwatch,
  updateMob: updateElite,
  kill,
  status: roadStatus,
  marks: () =>
    !present() || !exposed(player)
      ? []
      : [
          ...(road.vendor ? [[road.cartX, road.cartY, '#ffda75', 5, '¤']] : []),
          ...(road.phase === 'won' ? [] : [[target().x, target().y, '#ff9e79', 6, road.mode === 'hunt' ? '☠' : '!']]),
        ],
  names: () =>
    !present() || !exposed(player)
      ? []
      : [
          ...(road.vendor ? [[road.cartX, road.cartY, vendorName(), '#ffe6ad']] : []),
          ...(road.phase === 'won' ? [] : [[target().x, target().y, title(), '#ffa988']]),
        ],
  journal: () =>
    !present() || !exposed(player)
      ? null
      : {
          title: title() + ' · ' + seconds() + 's',
          text:
            (road.phase === 'won'
              ? 'The road is safe.'
              : road.mode === 'hunt'
                ? road.moon ? 'Follow the skull. Dodge the moth’s moon pools and ring of light.' : 'Follow the skull on your map. Beware the rider’s charge.'
                : 'Press E at the bell to start three waves. Stay within 90 m and finish in 150 seconds.') +
            ' ' +
            (road.vendor ? vendorName() + ' is trading near ' + road.place + '. ' : '') +
            (progress().roadWins ? 'Victories earn gold and XP.' : 'Your first victory earns a Bellkeeper’s Knot ring.'),
        },
};
