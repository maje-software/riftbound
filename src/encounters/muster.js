// Host-owned residents and town garrisons. Only a pledged enemy can sack a settlement.
import { provinceSignet } from '../items/prizes.js';
import { asPlayer, player, slots, state } from '../core/state.js';
import { alivePlayers, levelNear } from '../core/party.js';
import { burst, emit, toast } from '../core/events.js';
import { canReach, sees, spaceDistance } from '../combat/altitude.js';
import { ordinary } from '../enemies/kinds.js';
import { respawnOf } from '../enemies/mobs.js';
import { awake } from '../enemies/rest.js';
import { SWING, strikePlayer } from '../enemies/soldiers.js';
import { pleases } from '../player/faith.js';
import { unreachable, airborne } from '../player/flight.js';
import { grantCurrency } from '../items/loot.js';
import { awardTreasure, dropPattern } from '../items/gear.js';
import { progress } from '../player/progress.js';
import { passers, convoy } from '../world/passers.js';
import { enemies, npcs, traders } from '../world/map.js';
import { provinces, provinceAt } from '../world/provinces.js';
import { strongholds } from '../world/strongholds.js';
import { CITY } from '../world/city.js';
import { harbours } from '../world/harbours.js';
import { campfire, cottages, watchPack } from '../world/emberwatch.js';
import { camps } from '../world/homelands.js';
import { hour } from '../world/day.js';
import { collides, tryMove } from '../world/collision.js';
import { setSupport } from '../world/elevation.js';
import { spanAlong } from '../world/spans.js';
import { people } from '../quests/people.js';
import { friendly } from './war.js';
import { roadPatrol } from './watch.js';

export const GREEN = 88, // whoever stands so close to the middle of a beaten settlement takes it
  HOLD = 3; // in so many seconds
const AWAY = { raid: 600, defender: 75, resident: 60 }; // seconds until a fallen one is replaced
// missing: the ids of those who have fallen and are not back yet. Their places are empty for everybody, guests too.
export const muster = { campaigns: [], fallen: [], shots: [], missing: [] };
const active = new Map(), // id -> its body in the world
  due = new Map(), // id of a fallen one -> { until, post, defender }
  plans = new Map(); // id -> who it is and where it belongs
const length = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const within = (x, y, r) => slots.some((s) => Math.abs(s.avatar.x - x) < r && Math.abs(s.avatar.y - y) < r);
const nearby = (p, r) => within(p.x, p.y, r);
const hostile = (side) => !friendly(side);
const roster = (p) =>
  p.kind === 'town'
    ? ['captain', 'knight', 'archer', 'archer', 'knight']
    : p.kind === 'outpost'
      ? ['captain', 'archer', 'knight', 'archer']
      : ['captain', 'archer', 'knight'];
const posts = [
  [0, -82],
  [0, 109],
  [-90, 0],
  [87, 0],
  [0, 245],
];
const roles = {
  captain: ['Watch captain', 295, 16, 72],
  knight: ['Shieldbearer', 156, 11, 59],
  archer: ['Longbow', 103, 9, 314],
  guard: ['Lamplighter', 150, 10, 65],
  sentry: ['Gate sentry', 149, 10, 273],
};
const streets = [];
function census() {
  if (streets.length) return;
  const centres = {
    home: CITY,
    sun: strongholds[0],
    moon: strongholds[1],
    west: harbours[0],
    east: harbours[1],
    watch: campfire,
  };
  for (const [place, ax, ay, bx, by, coat] of routes) {
    const c = centres[place];
    streets.push({
      id: 'lantern' + streets.length,
      x: c.x + ax,
      y: c.y + ay,
      ex: c.x + bx,
      ey: c.y + by,
      role: 'guard',
      coat,
      side: place === 'sun' || place === 'moon' ? place : '',
    });
  }
  for (const city of strongholds) {
    for (const [i, [dx, dy, name, coat]] of [
      [-828, 58, 'Mason', '#755841'],
      [650, 84, 'Weaver', '#62629c'],
      [-235, -68, 'Porter', '#486e61'],
      [883, -57, 'Carpenter', '#9f5339'],
    ].entries()) {
      streets.push({
        id: city.side + '-worker-' + i,
        x: city.x + dx,
        y: city.y + dy,
        name,
        coat,
        side: city.side,
        role: 'porter',
        mobile: true,
      });
    }
  }
  for (const c of [campfire, ...camps.map((o) => o.fire)])
    streets.push({
      id: 'song' + streets.length,
      x: c.x - 54,
      y: c.y - 14,
      role: 'lute',
      name: 'Travelling bard',
      coat: '#515da2',
    });
  for (let i = 0; i < cottages.length; i += 4) {
    const c = cottages[i];
    streets.push({
      id: 'wood' + i,
      x: c.x + (i % 8 ? 1 : -1) * 0.26 * c.w,
      y: c.y + 45,
      role: 'wood',
      name: 'Woodsman',
      coat: i % 8 ? '#417156' : '#984949',
    });
  }
}
const campaign = (id) => muster.campaigns.find((c) => c.id === id);
function soldiers(p) {
  const list = [];
  for (const e of active.values()) if (e.post === p.id && e.defender && e.hp > 0) list.push(e);
  return list;
}
const known = new Map();
function provinceOf(id) {
  if (!known.has(id))
    known.set(
      id,
      provinces.find((p) => p.id === id),
    );
  return known.get(id);
}
// Whoever walks by the clock stands where the timetable says: on a bridge up on the deck, where it is drawn (render/spans.js).
function follow(e, n) {
  plans.set(e.civic, n);
  e.x = n.x;
  e.y = n.y;
  e.face = n.face || 0;
  setSupport(e, spanAlong(n.x, n.y, n.dx || 0)?.id);
}
function put(n, role, post = '') {
  const key = n.id,
    ally = !hostile(n.side) || !!n.protected,
    walks = n.patrol || role === 'traveller',
    there = active.get(key);
  if (there) {
    there.friend = ally;
    if (walks) follow(there, n);
    return;
  }
  if (due.get(key)?.until > state.time || (post && roles[role] && campaign(post)?.cool)) return;
  const [name, hp, damage, reach] = roles[role] || ['Resident', 54, 0, 0];
  const factor = 1 + Math.max(0, levelNear(n, 2700) - 1) * 0.071;
  const max = Math.round(hp * factor);
  let x = n.x,
    y = n.y;
  if (n.mobile) {
    for (let r = 0; r < 145 && collides(x, y, 16); r += 11) {
      x = n.x + Math.cos(r * 1.36) * r;
      y = n.y + Math.sin(r * 1.36) * r;
    }
  }
  const e = {
    kind: 'resident',
    civic: key,
    fixed: !n.mobile && n.ex === undefined,
    post,
    side: n.side || '',
    role,
    coat: n.coat,
    face: n.face || 0,
    name: n.name || name,
    friend: ally,
    defender: !!roles[role],
    x,
    y,
    homeX: x,
    homeY: y,
    r: role === 'captain' ? 21 : 15,
    hp: max,
    max,
    damage: Math.round(damage * Math.sqrt(factor)),
    reach,
    hit: 0,
    slow: 0,
    swing: 0,
    cool: 0,
    ai: { state: 'idle' },
  };
  setSupport(e);
  plans.set(key, n);
  if (walks) follow(e, n);
  active.set(key, e);
  enemies.push(e);
}
// Travellers, caravans and the relief archers go by the clock. On every tick: in steps of an eighth of a second they would hop.
function timetables() {
  const seen = new Set();
  for (const route of [passers(state.time, (x, y) => within(x, y, 1960)), convoy(state.time)]) {
    for (const n of route)
      if (nearby(n, 1960)) {
        seen.add(n.id);
        put(n, 'traveller');
      }
  }
  for (const [id, e] of active) if (e.role === 'traveller' && !seen.has(id)) remove(id, e);
  for (const p of provinces) if (nearby(p, 2050)) for (const n of roadPatrol(p)) put(n, 'sentry', p.id);
}
const SHIFTS = { lute: [17, 23], wood: [6, 18] }; // the hours of the bards and the woodsmen; everybody else is always there
function offDuty(n, h) {
  const shift = SHIFTS[n.role];
  return !!shift && (h < shift[0] || h > shift[1]);
}
function patrols(h) {
  census();
  for (const n of streets) if (!offDuty(n, h) && nearby(n, 2350)) put(n, n.role);
  for (const n of people) {
    if (n.provinceId || !nearby(n, 1910) || n.job === 'commander') continue;
    put({ id: n.id, x: n.x, y: n.y, name: n.name, side: n.side, protected: true }, 'official');
  }
  for (const [i, n] of traders.entries()) {
    if (nearby(n, 1910)) put({ id: 'trader-' + i, x: n.x, y: n.y, name: n.name, protected: true }, 'official');
  }
  for (const [i, n] of npcs.entries()) {
    if (nearby(n, 1910)) put({ id: 'hearthmere-' + i, x: n.x, y: n.y, name: n.name, protected: true }, 'official');
  }
}
function mobilise(p) {
  for (const n of p.citizens) put(n, 'citizen', p.id);
  for (const n of p.guards) put(n, 'sentry', p.id);
  roster(p).forEach((role, i) => {
    const [x, y] = posts[i];
    put({ id: p.id + '-line-' + i, x: p.x + x, y: p.y + y, side: p.side, mobile: true }, role, p.id);
  });
}
function remove(key, e) {
  active.delete(key);
  const i = enemies.indexOf(e);
  if (i >= 0) enemies.splice(i, 1);
}
function refresh() {
  const h = hour();
  for (const [key, e] of active) {
    const n = plans.get(key);
    if (!nearby(n, 2700) || offDuty(n, h) || (n.patrol && !roadPatrol(provinceOf(e.post)).includes(n))) remove(key, e);
    else e.friend = !hostile(e.side) || !!n.protected;
  }
  patrols(h);
  for (const p of provinces) if (nearby(p, 2050)) mobilise(p);
  for (const [id, d] of due) if (!(d.until > state.time)) due.delete(id);
  const missing = [...due.keys()].filter((id) => !active.has(id));
  if (missing.join() !== muster.missing.join()) muster.missing = missing;
}
// Who takes part in the raid on a settlement.
function raiders(p) {
  return alivePlayers().filter((s) => length(p, s.avatar) < p.r + 92 && !airborne(s.avatar));
}
function defeat(p, c) {
  c.cool = state.time + 300;
  const winners = raiders(p);
  emit({ type: 'sfx', name: 'victory', to: winners.map((s) => s.id) });
  for (const s of winners)
    asPlayer(s, () => {
      const amount = { village: 48, town: 95, outpost: 72 }[p.kind];
      grantCurrency('coin', amount);
      awardTreasure('conquest');
      const first = 'liberated-' + p.id;
      const fresh = !progress().claimed.includes(first);
      if (fresh) {
        progress().claimed.push(first);
        dropPattern(player, provinceSignet(p), 'Rare');
      }
      toast(p.name.toUpperCase() + ' TAKEN · +' + amount + ' GOLD' + (fresh ? ' · SIGNET DROPPED' : ''));
    });
}
function tick(p, dt) {
  const members = raiders(p);
  let c = campaign(p.id);
  if (!c && hostile(p.side) && members.length) {
    c = { id: p.id, left: 0, total: 0, hold: 0, cool: 0, last: state.time };
    mobilise(p); // never a raid on an empty green
    muster.campaigns.push(c);
    // Whoever was shot from the road before it began stays away as long as those who fall in it.
    for (const d of due.values())
      if (d.post === p.id && d.defender && d.until > state.time) d.until = Math.max(d.until, state.time + AWAY.raid);
  }
  if (!c) return;
  if (c.cool || !hostile(p.side) || (!members.length && state.time - c.last > 25)) {
    if (c.cool > state.time) return;
    for (const [key, d] of due) if (d.post === p.id) due.delete(key);
    for (const e of soldiers(p)) e.hp = e.max;
    muster.campaigns.splice(muster.campaigns.indexOf(c), 1);
    mobilise(p);
    return;
  }
  c.left = soldiers(p).length;
  c.total = Math.max(c.total, c.left);
  if (members.length) c.last = state.time;
  if (!c.left && c.total > 0 && members.some((s) => length(s.avatar, p) < GREEN)) c.hold += dt;
  else c.hold = 0;
  if (c.hold >= HOLD) defeat(p, c);
}
let next = 0;
// Intercept ordinary invaders before the sanctuary boundary sends them home.
const intercept = new WeakMap();
function sentinel(e) {
  return e.hp > 0 && ((e.kind === 'elite' && e.side) || (e.kind === 'resident' && e.role === 'guard'));
}
export function answerBreach(o, guards = awake()) {
  if (o.postHunter || !ordinary(o)) return;
  // The lamplighter's patrol overlooks the western den. While Hale needs six
  // kills, leave the resting pack alone. A charging wolf is still intercepted.
  if (watchPack.has(o) && o.ai.state === 'idle' && slots.some((s) => s.progress.story?.on?.ember1?.step === 0)) return;
  for (const e of guards) {
    if (
      !sentinel(e) ||
      Math.abs(e.x - o.x) > 395 ||
      Math.abs(e.y - o.y) > 395 ||
      length(e, o) > 395 ||
      e.stun > 0 ||
      intercept.get(e) > state.time
    )
      continue;
    if (!canReach(e, o, 'shot')) continue;
    intercept.set(e, state.time + 0.68);
    e.face = Math.atan2(o.y - e.y, o.x - e.x);
    e.tx = o.x;
    e.ty = o.y;
    e.swing = SWING;
    muster.shots.push({ x: e.x, y: e.y, tx: o.x, ty: o.y, side: e.side, at: state.time });
    o.hit = 0.18;
    o.hp = Math.max(0, o.hp - Math.max(28, Math.ceil(o.max * 0.44)));
    burst(o.x, o.y - 10, '#ffcb66', 5);
    if (!o.hp) {
      o.rewarded = true;
      o.respawn = respawnOf(o);
      break;
    }
  }
}
function relief() {
  const guards = awake().filter((e) => sentinel(e) && nearby(e, 1320));
  if (!guards.length) return;
  for (const o of awake()) if (nearby(o, 1730)) answerBreach(o, guards);
}
function update(dt) {
  const look = state.time >= next || state.time < next - 0.3;
  if (look) refresh();
  timetables();
  if (look) {
    relief();
    next = state.time + 0.125;
  }
  if (muster.shots.length && state.time - muster.shots[0].at > 0.35)
    muster.shots = muster.shots.filter((t) => state.time - t.at < 0.35);
  for (const p of provinces) {
    if (!campaign(p.id) && (!nearby(p, p.r + 95) || !hostile(p.side))) continue;
    tick(p, dt);
  }
  while (muster.fallen.length && state.time - muster.fallen[0].at > 2.15) muster.fallen.shift();
}
function kill(e) {
  const away = !e.defender ? AWAY.resident : campaign(e.post) ? AWAY.raid : AWAY.defender;
  due.set(e.civic, { until: state.time + away, post: e.post, defender: e.defender });
  active.delete(e.civic);
  muster.missing = [...muster.missing, e.civic];
  pleases('kill');
  const fire = e.emberUntil > state.time || e.scorched > state.time;
  muster.fallen.push({
    x: e.x,
    y: e.y,
    at: state.time,
    coat: e.coat || (e.side === 'sun' ? '#242431' : '#215675'),
    fire,
    face: Math.cos(e.face) < 0 ? -1 : 1,
    head: !fire && ((e.x + e.y) | 0) % 2 === 0,
  });
  if (muster.fallen.length > 18) muster.fallen.shift();
  burst(e.x, e.y - 18, fire ? '#ff9221' : '#e3b262', 9);
}
// Has this resident fallen, and nobody has taken their place yet?
export const absent = (id) => muster.missing.includes(id);
export function presentGuard(id) {
  return !absent(id) && !muster.campaigns.some((c) => id.startsWith(c.id + '-') && c.cool > state.time);
}
export function safeStride(e, x, y) {
  const avoid = (n, r) =>
    Math.abs(n.x - x) < r &&
    Math.abs(n.y - y) < r &&
    (n.x - x) ** 2 + (n.y - y) ** 2 < r * r &&
    Math.hypot(n.x - e.x, n.y - e.y) > Math.hypot(n.x - x, n.y - y);
  for (const n of people) if (avoid(n, 42) && !absent(n.id)) return false;
  for (const n of npcs) if (avoid(n, 40)) return false;
  for (const other of active.values()) if (other !== e && other.hp > 0 && avoid(other, 39)) return false;
  return true;
}
function walk(e, target, dt, speed) {
  const d = length(e, target);
  if (d < 2) return;
  const a = Math.atan2(target.y - e.y, target.x - e.x),
    step = Math.min(d, speed * dt * (e.slow > 0 ? 0.48 : 1));
  for (const turn of [0, 0.58, -0.58, 1.07, -1.07, 1.57, -1.57]) {
    const x = e.x + Math.cos(a + turn) * step,
      y = e.y + Math.sin(a + turn) * step;
    if (!safeStride(e, x, y) || tryMove(e, x, y)) continue;
    e.walkCycle = (e.walkCycle || 0) + step * 0.115;
    e.face = a + turn;
    e.walkBlend = 1;
    return;
  }
}
function move(e, dt) {
  e.swing = Math.max(0, e.swing - dt);
  e.cool = Math.max(0, e.cool - dt);
  const n = plans.get(e.civic);
  if (!n || !e.defender) return;
  e.walkBlend = 0;
  const p = e.post && provinceOf(e.post);
  const mobile = n.mobile || n.ex !== undefined;
  let target = null,
    range = p && campaign(p.id) ? p.r * 2 + 180 : 335;
  if (!e.friend)
    for (const s of alivePlayers()) {
      if (s.avatar.stealthUntil > state.time || asPlayer(s, unreachable) || (p && length(p, s.avatar) > p.r + 140)) continue;
      const d = spaceDistance(e, s.avatar);
      if (d < range) {
        target = s;
        range = d;
      }
    }
  e.ai.state = target ? 'combat' : 'idle';
  if (target) {
    const t = target.avatar,
      close = range < 56;
    const shoot = !close && e.reach > 100;
    if (range > e.reach || !sees(e, t, shoot ? 'shot' : 'melee')) {
      if (mobile) walk(e, t, dt, 114);
      return;
    }
    e.face = Math.atan2(t.y - e.y, t.x - e.x);
    if (e.cool > 0) return;
    e.tx = t.x;
    e.ty = t.y;
    e.swing = SWING;
    e.cool = shoot ? 1.63 : e.role === 'captain' ? 0.91 : 1.21;
    const arrow = shoot && { speed: 320, life: 1.28, glow: e.side === 'sun' ? '#ffb548' : '#7afaff' };
    return strikePlayer(e, target, arrow, { stagger: 0.38, push: 4 });
  }
  if (n.ex !== undefined) {
    const goal = e.ai.back ? n : { x: n.ex, y: n.ey };
    if (length(e, goal) < 12 || (e.ai.wait || 0) > 17) {
      e.ai.back = !e.ai.back;
      e.ai.wait = 0;
    }
    walk(e, goal, dt, 51);
    e.ai.wait = (e.ai.wait || 0) + dt;
  } else if (mobile) walk(e, { x: e.homeX, y: e.homeY }, dt, 94);
  if (!p || !campaign(e.post)) e.hp = Math.min(e.max, e.hp + e.max * dt * 0.05);
}
export const musterFight = {
  id: 'muster',
  state: muster,
  owns: (e) => e.kind === 'resident',
  busy: () => false,
  update,
  updateMob: move,
  kill,
  reset() {
    for (const [key, e] of active) remove(key, e);
    due.clear();
    plans.clear();
    // A wipe abandons an unfinished raid, but does not refresh a captured settlement.
    for (let i = muster.campaigns.length - 1; i >= 0; i--)
      if (!(muster.campaigns[i].cool > state.time)) muster.campaigns.splice(i, 1);
    muster.fallen.length = muster.shots.length = 0;
    muster.missing = [];
    next = 0;
  },
  marks() {
    const p = provinceAt(player.x, player.y, 92),
      c = p && campaign(p.id);
    if (!c || c.cool) return [];
    if (!c.left) return [[p.x, p.y, '#ffda64', 6, '⚑', 'Hold the green']];
    return enemies.filter((e) => e.post === p.id && e.defender && e.hp > 0).map((e) => [e.x, e.y, '#ff6749', 4, '', e.name]);
  },
  bar() {
    const p = provinceAt(player.x, player.y, 92),
      c = p && campaign(p.id);
    if (!c || c.cool) return;
    return {
      title: p.name.toUpperCase() + ' · TOWN RAID',
      status: c.left
        ? 'Defeat the watch · ' + c.left + ' standing'
        : 'Hold the green · ' + Math.max(0, HOLD - c.hold).toFixed(1) + ' s',
      share: c.left ? c.left / Math.max(1, c.total) : c.hold / HOLD,
    };
  },
};

const routes = [
  // Path through the streets. Start and end share a short rest before the guard turns.
  ['home', -415, -8, -94, -8, '#357188'],
  ['home', 80, 16, 586, 16, '#40547a'],
  ['home', -20, 235, -20, 780, '#476a92'],
  ['home', 19, -720, 19, -220, '#45658f'],
  ['sun', -760, 5, -344, 5, '#171821'],
  ['sun', 293, 7, 770, 7, '#222533'],
  ['moon', -671, -12, -325, -12, '#16788f'],
  ['moon', 280, 15, 654, 15, '#12596e'],
  ['west', 205, 39, 1227, 39, '#377574'],
  ['east', -418, -31, 427, -31, '#266680'],
  ['watch', -77, 157, -77, 316, '#5e7d55'],
];
