// The war between the two factions: five banners to take, reinforcements, orders, the siege of a stronghold.
// It goes on by itself. Whoever pledges to a side (player/service.js) makes the other side an enemy.
import { announce, burst, emit, gameSfx } from '../core/events.js';
import { clamp } from '../core/math.js';
import { alivePlayers, anyoneOutside } from '../core/party.js';
import { worldSeed } from '../core/seed.js';
import { asPlayer, curSlot, player, slotById, slots, state } from '../core/state.js';
import { fightOf } from './fights.js';
import { makeSoldier, nearestStep, road, updateSoldier, ROLES } from '../enemies/soldiers.js';
import { grantCurrency } from '../items/loot.js';
import { pleases } from '../player/faith.js';
import { airborne } from '../player/flight.js';
import { killXp } from '../player/progress.js';
import { currentOrder, didService, serviceJournal, serviceOf } from '../player/service.js';
import { didDeed } from '../quests/journey.js';
import { createRng, deriveSeed } from '../rng.js';
import { BANNERS, BANNER_R, FACTIONS, frontClear, otherSide } from '../world/front.js';
import { routes, routeSeconds, secureRoute } from '../world/prosperity.js';
import { onGround } from '../world/layers.js';
import { enemies } from '../world/map.js';
import { strongholds } from '../world/strongholds.js';
import { waypoints } from '../world/waypoints.js';

const SQUADS = 4,
  SQUAD = ['knight', 'archer', 'knight', 'knight'],
  REGROUP = { knight: 15, archer: 15, captain: 70 }, // seconds until a fallen soldier is replaced
  TAKES = 9, // seconds one man needs to take a banner
  SIEGE = 100; // the original siege allowance already includes a march from the nearest banner
export const war = {
  pledge: null, // the party's side
  banners: [], // { owner: 'sun' | 'moon' | null, hold: -1 (moon) to 1 (sun) }
  siege: null, // { by, left }
  wins: { sun: 0, moon: 0 },
};
export const plan = { fallen: [], orders: { sun: [], moon: [] }, next: 0 }; // only the host knows
let rng,
  bannerSteps = [];
// The soldiers of both armies, the fallen of this second too. They are asked for all the time, by every one of them, and there
// are some 40 among thousands of creatures: looked for again when somebody came or went, and once a second.
let men = [],
  known = -1,
  last = null,
  until = 0;
export function soldiers() {
  if (enemies.length !== known || enemies[known - 1] !== last || !(state.time < until && state.time > until - 1.01)) {
    men = enemies.filter((e) => e.kind === 'soldier');
    known = enemies.length;
    last = enemies[known - 1];
    until = state.time + 1;
  }
  return men;
}
const captainOf = (side) => soldiers().some((e) => e.hp > 0 && e.side === side && e.role === 'captain');
const bannersOf = (side) => war.banners.filter((b) => b.owner === side).length;
// Whoever has not sworn to the other side is a friend. What counts is the host's oath: war.pledge is its copy for the guests.
export const friendly = (side) => {
  const oath = slots[0].progress.war?.side;
  return !side || !oath || oath === side;
};

// Tell everybody who serves, or stands close enough to see it: one message for all of them.
function herald(text, at, sound = 'horn') {
  const to = slots
    .filter((s) => s.progress.war?.side || Math.hypot(s.avatar.x - at.x, s.avatar.y - at.y) < 1100)
    .map((s) => s.id);
  if (!to.length) return;
  emit({ type: 'toast', text, to });
  emit({ type: 'sfx', name: sound, to });
}
function enlist(side, role, squad, n, x, y) {
  const e = makeSoldier(side, role, squad, n, x, y);
  e.friend = friendly(side);
  enemies.push(e);
}
function resetBanners() {
  war.banners = BANNERS.map((b, i) => {
    const owner = i < 2 ? 'sun' : i > 2 ? 'moon' : null;
    return { owner, hold: owner === 'sun' ? 1 : owner ? -1 : 0 };
  });
  war.siege = null;
  plan.next = 0;
}

// ---- Orders ------------------------------------------------------------------------------------------------
// Where a soldier should stand: a step on the front road.
export function orderFor(e) {
  return plan.orders[e.side][e.squad] ?? holdStep(e.side);
}
const holdStep = (side) => (side === 'sun' ? 0 : road.length - 1);
function giveOrders(side) {
  const mine = side === 'sun' ? [0, 1, 2, 3, 4] : [4, 3, 2, 1, 0],
    front = mine.find((i) => war.banners[i].owner !== side),
    behind = mine.filter((i) => war.banners[i].owner === side).pop(),
    home = holdStep(side);
  let goals;
  if (war.siege) goals = Array(SQUADS).fill(war.siege.by === side ? holdStep(otherSide(side)) : home);
  else {
    // Mostly forward; one or two squads keep what is theirs.
    const guards = rng() < 0.55 ? 1 : 2,
      keep = behind === undefined ? home : bannerSteps[behind];
    goals = Array.from({ length: SQUADS }, (_, i) =>
      i >= SQUADS - guards ? keep : front === undefined ? keep : bannerSteps[front],
    );
  }
  plan.orders[side] = goals; // squad 4, the watch, is not in the list: it stays at home
}

// ---- Every tick, on the host ---------------------------------------------------------------------------------
function updateBanners(dt) {
  const all = soldiers(),
    afoot = war.pledge ? alivePlayers().filter((s) => !airborne(s.avatar)) : [];
  war.banners.forEach((b, i) => {
    const at = BANNERS[i],
      close = (o) => Math.hypot(o.x - at.x, o.y - at.y) < BANNER_R;
    let push = 0;
    for (const e of all) if (e.hp > 0 && close(e)) push += e.side === 'sun' ? 1 : -1;
    const helpers = afoot.filter((s) => close(s.avatar));
    push += helpers.length * 2 * (war.pledge === 'sun' ? 1 : -1);
    if (!push) return;
    b.hold = clamp(b.hold + (clamp(push, -4, 4) / TAKES) * dt, -1, 1);
    const owner = b.hold === 1 ? 'sun' : b.hold === -1 ? 'moon' : b.owner;
    if (b.owner && Math.sign(b.hold) === (b.owner === 'sun' ? -1 : 1) && Math.abs(b.hold) < 1) b.owner = null; // struck down
    if (owner === b.owner || Math.abs(b.hold) < 1) return;
    b.owner = owner;
    plan.next = 0;
    herald(`${FACTIONS[owner].short} BANNER OVER ${at.name}`, at);
    if (owner === war.pledge)
      for (const s of helpers)
        asPlayer(s, () => {
          didService('banner');
          didDeed('banner');
        });
  });
}
function updateSiege(dt) {
  if (!war.siege) {
    const by = ['sun', 'moon'].find((side) => bannersOf(side) === BANNERS.length);
    if (!by) return;
    // The longer roads double the march after the last capture. Let the attackers
    // spend the extra half of that journey on the road without losing time at the keep.
    const side = otherSide(by),
      { hold, captain } = FACTIONS[side],
      last = bannerSteps[side === 'sun' ? 0 : bannerSteps.length - 1],
      approach = Math.abs(holdStep(side) - last) * 30;
    war.siege = { by, left: SIEGE + Math.ceil(approach / (2 * ROLES.captain.speed * 0.9)) };
    plan.next = 0;
    // Their captain makes a last stand at home.
    const waiting = plan.fallen.findIndex((f) => f.side === side && f.role === 'captain');
    if (waiting >= 0) plan.fallen.splice(waiting, 1);
    if (!captainOf(side)) enlist(side, 'captain', 0, 0, hold.x, hold.y - 40);
    herald(`SIEGE OF ${hold.name} · ${captain.toUpperCase()} MAKES A LAST STAND`, hold);
    return;
  }
  war.siege.left -= dt;
  if (war.siege.left > 0) return;
  // The defenders break out.
  const side = otherSide(war.siege.by),
    i = side === 'sun' ? 0 : 4;
  war.siege = null;
  war.banners[i] = { owner: side, hold: side === 'sun' ? 1 : -1 };
  plan.next = 0;
  herald(`${FACTIONS[side].hold.name} HOLDS · THE SIEGE IS BROKEN`, FACTIONS[side].hold);
}
function winWar(by) {
  war.wins[by]++;
  const at = FACTIONS[otherSide(by)].hold;
  // A victory at the gates buys time for existing shipments. NPC-only sieges cannot renew them.
  let renewed = false;
  if (
    by === war.pledge &&
    alivePlayers().some(({ avatar: a }) => onGround(a) && !airborne(a) && Math.hypot(a.x - at.x, a.y - at.y) < 1100)
  ) {
    for (const id of Object.keys(routes)) {
      if (!routeSeconds(id, by)) continue;
      secureRoute(id, by);
      renewed = true;
    }
  }
  herald(`${FACTIONS[by].short} TOOK ${at.name}` + (renewed ? ' · SUPPLIES RENEWED' : ''), at, 'victory');
  if (by === war.pledge)
    for (const s of slots)
      if (!s.sim.dead)
        asPlayer(s, () => {
          didService('siege');
          didDeed('siege');
          pleases('siege');
        });
  resetBanners();
}
// Soldiers who walk with somebody, until their time is up or that somebody is gone.
const escorts = [];
function updateEscorts(dt) {
  for (let i = escorts.length - 1; i >= 0; i--) {
    const e = escorts[i],
      s = slotById(e.escort);
    e.escortFor -= dt;
    if (
      e.hp > 0 &&
      e.escortFor > 0 &&
      s &&
      !s.sim.dead &&
      onGround(s.avatar) &&
      Math.hypot(s.avatar.x - e.x, s.avatar.y - e.y) <= 1400
    )
      continue;
    delete e.escort;
    escorts.splice(i, 1);
  }
}
let sworn; // the pledge that every soldier and city guard was last told about. New ones are told when they are made.
export function updateWar(dt) {
  // The host's pledge counts for the whole party, and is saved with its progress.
  war.pledge = slots[0].progress.war?.side || null;
  for (const s of slots) if ((s.progress.war?.side || null) !== war.pledge) serviceOf(s.progress).side = war.pledge;
  if (war.pledge !== sworn) {
    sworn = war.pledge;
    for (const e of enemies) if (e.side && (e.kind === 'soldier' || e.kind === 'elite')) e.friend = friendly(e.side);
  }
  updateEscorts(dt);
  for (let i = plan.fallen.length - 1; i >= 0; i--) {
    const f = plan.fallen[i],
      { hold } = FACTIONS[f.side];
    if ((f.left -= dt) > 0) continue;
    plan.fallen.splice(i, 1);
    enlist(f.side, f.role, f.squad, f.n, hold.x + (f.n - 1.5) * 26, hold.y - 20);
  }
  // The armies stand still while nobody is outside: then the banners and a siege wait as well.
  if (anyoneOutside()) {
    updateBanners(dt);
    updateSiege(dt);
  }
  if ((plan.next -= dt) <= 0) {
    plan.next = 18 + rng() * 16;
    giveOrders('sun');
    giveOrders('moon');
  }
}
// A soldier died, by whoever's hand. (The dead are removed in core/update.js.)
export function soldierFell(e) {
  plan.fallen.push({ side: e.side, role: e.role, squad: e.squad, n: e.n, left: REGROUP[e.role] });
  if (e.role === 'captain' && war.siege && war.siege.by !== e.side) winWar(war.siege.by);
}
// Soldiers of the own side who could come along with the current player, the nearest first.
export function freeSoldiers() {
  const far = (e) => Math.hypot(e.x - player.x, e.y - player.y);
  return soldiers()
    .filter((e) => e.hp > 0 && e.side === war.pledge && e.role !== 'captain' && e.escort === undefined && far(e) < 1200)
    .sort((a, b) => far(a) - far(b));
}
// Three of them go with the player for a while.
export function callEscort(seconds) {
  const chosen = freeSoldiers().slice(0, 3);
  for (const e of chosen) Object.assign(e, { escort: curSlot.id, escortFor: seconds });
  escorts.push(...chosen);
}
function killedByPlayer(e) {
  killXp(e, e.role === 'captain' ? 30 : 5);
  grantCurrency('coin', e.role === 'captain' ? 8 : 1);
  burst(e.x, e.y, FACTIONS[e.side].color, 14);
  gameSfx('kill');
  didService(e.role === 'captain' ? 'captain' : 'kill');
  if (e.role === 'captain') announce(FACTIONS[e.side].captain.toUpperCase() + ' HAS FALLEN');
  soldierFell(e);
}

// Runs once at startup, called by main.js.
export function setupWar() {
  rng = createRng(deriveSeed(worldSeed, 'war'));
  bannerSteps = BANNERS.map(nearestStep);
  // Wild creatures keep away from both armies.
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (!e.guardId && !fightOf(e) && onGround(e) && !frontClear(e.homeX, e.homeY, 60)) enemies.splice(i, 1);
  }
  strongholds.forEach((s) => {
    const at = s.at(60, 150);
    waypoints.push({ id: 'hold-' + s.side, name: s.side === 'sun' ? 'Highcrown' : 'Lumenfall', x: at.x, y: at.y });
  });
  resetBanners();
  for (const side of ['sun', 'moon']) {
    const own = side === 'sun' ? [1, 1, 0, 0] : [3, 3, 4, 4],
      { hold } = FACTIONS[side];
    for (let squad = 0; squad < SQUADS; squad++)
      SQUAD.forEach((role, n) => {
        const b = BANNERS[own[squad]];
        enlist(side, role, squad, n, b.x + Math.cos(n * 1.6 + squad) * 60, b.y + Math.sin(n * 1.6 + squad) * 50);
      });
    enlist(side, 'captain', 0, 4, BANNERS[own[0]].x, BANNERS[own[0]].y);
    // The watch at home.
    SQUAD.forEach((role, n) => enlist(side, role, SQUADS, n, hold.x + (n - 1.5) * 60, hold.y + 40));
    giveOrders(side);
  }
}
const nearFront = () =>
  onGround(player) &&
  [...BANNERS, FACTIONS.sun.hold, FACTIONS.moon.hold].some((b) => Math.hypot(b.x - player.x, b.y - player.y) < 900);
export const warFight = {
  id: 'war',
  busy: () => false,
  reset() {}, // a war doesn't stop because somebody died
  keepsMobs: true, // and neither army goes home
  update: updateWar,
  owns: (e) => e.kind === 'soldier',
  updateMob: updateSoldier,
  kill: killedByPlayer,
  state: war,
  status() {
    const order = currentOrder(),
      line = war.banners.map((b) => (b.owner ? FACTIONS[b.owner].sign : '·')).join(' ');
    if (!nearFront() && !order) return '';
    const siege = war.siege ? ` · SIEGE ${Math.ceil(war.siege.left)} s` : '';
    return `War: ${line}${siege}${order ? ` · ${order.title} ${order.have}/${order.goal}` : ''}`;
  },
  journal: serviceJournal,
  marks() {
    if (!onGround(player)) return [];
    return [
      ...['sun', 'moon'].map((s) => [FACTIONS[s].hold.x, FACTIONS[s].hold.y, FACTIONS[s].color, 4]),
      ...war.banners.map((b, i) => [BANNERS[i].x, BANNERS[i].y, b.owner ? FACTIONS[b.owner].color : '#d8d8d8', 2]),
    ];
  },
  names: () => ['sun', 'moon'].map((s) => [FACTIONS[s].hold.x, FACTIONS[s].hold.y, FACTIONS[s].hold.name, FACTIONS[s].color]),
};
