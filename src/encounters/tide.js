// Vesperra and the Sunken Crown. Only the host spawns packs and advances shared causeways.
import { fleet, clearFleet, board, boardable, useBoard, leave, runFleet, fitShip } from '../world/privateers.js';
import { hurtPlayer } from '../player/damage.js';
import { abyss, sovereign, king, liveSea, clearDeep, strikes, joinDeep } from '../world/hadal.js';
import {
  oceanHint,
  oceanUse,
  depart,
  steer,
  pilotKeys,
  plunge,
  reboard,
  mooring,
  home,
  haven,
  pirate,
} from '../world/navigation.js';
import { dismount } from '../player/mounts.js';
import { backOnFeet } from '../player/flight.js';
import { setSupport } from '../world/elevation.js';
import {
  eyeOfNight,
  tidePearl,
  diverOath,
  namelessLoop,
  exileBeacon,
  keelguard,
  gyreSignet,
  coralOath,
  hollowPearl,
} from '../items/prizes.js';
import { clearOath, tickOath } from './oaths.js';
import { arch, throne, ruins, watch } from '../world/umbrage.js';
import { wet, acrossBank, chartPoint } from '../world/soundings.js';
import { collides, tryMove } from '../world/collision.js';
import { chasmRoute } from '../world/chasms.js';
import { passRoute } from '../world/scarps.js';
import { didDeed } from '../quests/journey.js';
import { player, slots, curSlot, asPlayer, state } from '../core/state.js';
import { forEachHittable, forEachInside, forEachParticipant, inRoom, nearestAlive } from '../core/party.js';
import { pocketAt } from '../core/constants.js';
import { announce, burst, emit, fightSfx, gameSfx, toast, uiChanged } from '../core/events.js';
import { enemies } from '../world/map.js';
import {
  port,
  dock,
  gate,
  land,
  shrines,
  rooms,
  vaults,
  stairs,
  sea as s,
  crownSealed,
  gyreGates,
  gyrePair,
} from '../world/tide.js';
import { teleportTo } from '../player/teleport.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { statTotals, gainXp, killXp, progress } from '../player/progress.js';
import { grantPattern, addRelic, bossFell, dropRelic } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { shape, clearShapes } from '../combat/shapes.js';
import { watchPlayers, ahead } from './predict.js';
const titles = ['Varric the Breakwater', 'Sister of the Gyre', 'The Coral Regent', 'Nhal, the Sea Below'];
const zone = (p = player) => pocketAt(p.x, p.y);
const distance = (a, b = player) => Math.hypot(a.x - b.x, a.y - b.y);
const team = (z) => slots.filter((o) => zone(o.avatar) === z && !o.sim.dead);
const each = (z, fn) => {
  for (const a of team(z)) asPlayer(a, fn);
};
const owns = (e) => e.kind === 'brine';
const living = () => enemies.filter((e) => owns(e) && e.hp > 0);
const last = rooms[2];
function clean(z) {
  clearShapes((h) => h.tide === z);
  for (let i = enemies.length - 1; i >= 0; i--) if (owns(enemies[i]) && zone(enemies[i]) === z) enemies.splice(i, 1);
  if (z === 'rift') {
    clearOath();
    clearGyre();
    Object.assign(s, { stage: 0, mode: 'idle', text: '', breakTime: 0, broken: false, crownWaveAt: null });
  }
}
function travel(h, msg) {
  teleportTo(h.x, h.y);
  toast(msg);
}
const ascend = () => travel(throne, 'SHADOW WASTES');
const beacon = () => (zone() === 'tide' ? shrines.findIndex((h) => distance(h) < 108) : -1);
const ruin = () => ruins.findIndex((h) => distance(h) < 95);
const reliquary = () =>
  zone() === 'rift' &&
  vaults.find((v) => v.stage <= s.stage && distance(v) < 110 && !progress().bosses.includes('votive' + v.stage));
// Every place where E does something: the words at the key, and the deed.
const USES = [
  { at: reliquary, hint: 'E · RECOVER A DIVER’S VOW', use: recoverVow },
  {
    at: () => zone() === 'rift' && (distance(stairs) < 105 || (s.mode === 'clear' && distance(last) < 160)),
    hint: () => (crownSealed() ? 'STAIRS SEALED · BOSS ACTIVE' : 'E · RETURN TO THE WASTES'),
    use: () => (crownSealed() ? toast('THE SEA HOLDS THE STAIRS SHUT') : ascend()),
  },
  { at: () => distance(throne) < 135, hint: 'E · RAID · THE SUNKEN CROWN', use: descend },
  { at: () => ruin() >= 0, hint: 'E · LISTEN TO THE STONE', use: listen },
  { at: () => distance(gate) < 140, hint: 'E · OPEN THE PEARL VAULT', use: openVault },
  { at: () => beacon() >= 0, hint: 'E · LIGHT THE BEACON', use: lightBeacon },
];
const useHere = () => USES.find((u) => u.at());
function recoverVow() {
  const v = reliquary(),
    log = progress().bosses;
  log.push('votive' + v.stage);
  burst(v.x, v.y, '#ffd892', 28);
  gameSfx('loot');
  const n = vaults.filter((site) => log.includes('votive' + site.stage)).length;
  if (n === 3) {
    addRelic(diverOath, 'Epic');
    uiChanged('bag');
    return toast('THREE VOWS · OATH OF THE LAST DIVER');
  }
  grantCurrency('coin', 24);
  toast('DIVER’S VOW ' + n + '/3 · ' + ['THE BELL STILL TOLLS', 'IT CALLS FROM BELOW', 'THE FOURTH ONE ANSWERS'][v.stage]);
}
function listen() {
  const i = ruin(),
    log = progress().bosses;
  if (!log.includes('echo' + i)) log.push('echo' + i);
  const heard = ruins.filter((_, j) => log.includes('echo' + j)).length;
  if (heard === 3 && !log.includes('echoReward')) {
    log.push('echoReward');
    addRelic(namelessLoop, 'Rare');
    gameSfx('victory');
    return toast('A RING FALLS FROM THE STONE');
  }
  const says = ['WEST · SOMEONE IS KNOCKING FROM BELOW', 'EAST · THE CROWN WAS A LID', 'SOUTH · THERE WERE FOUR OF US'][i];
  toast(says + ' · ' + heard + '/3');
}
function openVault() {
  const log = progress().bosses;
  if (!log.includes('signal')) return toast('LIGHT ALL THREE BEACONS FIRST');
  if (log.includes('pearlVault')) return toast('THE VAULT IS EMPTY');
  log.push('pearlVault');
  didDeed('pearlVault');
  addRelic(exileBeacon, 'Rare');
  toast('BEACON OF THE EXILES · RARE TRINKET');
}
function descend() {
  if (encounterActive('tide')) return fightBusyToast();
  if (s.mode === 'clear') return toast('WAIT FOR THE RAID TO LEAVE');
  travel(stairs, 'THE SUNKEN CROWN · CROSS THE THREE SEALS');
  if (s.mode !== 'idle') return;
  s.stage = 0;
  s.mode = 'approach';
  s.text = 'East · Break the shield line';
}
function lightBeacon() {
  const n = beacon(),
    log = progress().bosses;
  if (living().some((e) => distance(e, shrines[n]) < 720)) return toast('DEFEAT THE BEACON GUARD');
  if (!log.includes('beacon' + n)) {
    log.push('beacon' + n);
    grantCurrency('frostCrystal', 2);
    gainXp(16);
    gameSfx('victory');
  }
  const lit = shrines.filter((_, j) => log.includes('beacon' + j)).length;
  if (lit === 3 && !log.includes('signal')) log.push('signal');
  toast(lit === 3 ? 'THE PEARL VAULT OPENS · NORTHEAST' : lit + ' / 3 BEACONS LIT');
}
function spawn(h, index, dx, dy, role, region) {
  // In the open country only whoever comes to the Nightgate counts, not friends on the other side of the world.
  const party = region ? team(region) : team('').filter((o) => distance(o.avatar, h) < 1500),
    level = Math.max(region === 'tide' ? 1 : 60, ...party.map((a) => a.avatar.level)),
    boss = index >= 0;
  const hp = Math.round(
    (boss ? [1050, 1350, 1680, 2150][index] : role ? 102 : 152) *
      (1 + 0.112 * (level - 1)) *
      (1 + 0.62 * Math.max(0, party.length - 1)),
  );
  enemies.push({
    x: h.x + dx,
    y: h.y + dy,
    hx: h.x + dx,
    hy: h.y + dy,
    r: boss ? 39 : 19,
    index,
    role,
    level,
    kind: 'brine',
    ai: { state: 'combat' },
    hp,
    max: hp,
    dungeonBoss: boss,
    face: Math.PI,
    hit: 0,
    slow: 0,
    clock: 1 + Math.abs(dy) / 260,
    turn: 0,
    wind: 0, // until its blow lands: the arms go up
    hold: 0, // until it walks again
    anim: 0,
  });
  return enemies.at(-1);
}

// One drowned herald per gate. Do not leave farmable enemies or pending attacks after the Sister dies.
function clearGyre() {
  s.gyreAt = s.gyreWave = s.gyreMask = 0;
  for (const e of enemies)
    if (e.gyreGate !== undefined) {
      e.rewarded = true;
      e.hp = 0;
    }
}

function gates() {
  if (s.oath) {
    // The three-bell puzzle has priority. After it ends there is always a fresh warning.
    s.gyreAt = Math.max(s.gyreAt, state.time + 1.5);
    return;
  }
  if (state.time < s.gyreAt) return;
  const opening = gyrePair() & ~s.gyreMask;
  s.gyreWave++;
  s.gyreAt = state.time + 3.25;
  if (!opening) return;
  for (const gate of gyreGates) {
    if (!(opening & (1 << gate.i))) continue;
    s.gyreMask |= 1 << gate.i;
    const e = spawn(gate, -1, 0, 0, 0, 'rift');
    e.gyreGate = gate.i;
    e.born = state.time;
    e.name = 'Drowned Herald';
    e.hp = e.max = Math.round(e.max * 0.19);
    e.r = 16;
    burst(e.x, e.y, '#64dfee', 14);
  }
  fightSfx('wave');
}

// A timed hop clears the low crests. Flank one player's predicted position, taking turns around the party.
function undertow(b) {
  const room = rooms[1];
  const alive = team('rift').filter(({ avatar: a }) => !a.fallT && distance(room, a) < room.r + 60);
  if (!alive.length || state.time < b.pulseAt) return;
  const low = b.hp < b.max * 0.4;
  b.pulseAt = state.time + (low ? 2.15 : 2.64);
  const points = alive.map(({ avatar }) => ahead(avatar, 0.46, room));
  const focus = points[b.pulseTurn++ % points.length];
  const axis = Math.atan2(focus.y - room.y, focus.x - room.x) + Math.PI / 2 + (b.pulseTurn % 2 ? 0.32 : -0.32);
  const pulse = (p, delay, r) => {
    shape({
      kind: 'circle',
      x: p.x,
      y: p.y,
      tide: 'rift',
      lowPulse: true,
      warns: true,
      school: 'abyss',
      label: 'UNDERTOW · JUMP',
      color: '#ff867c',
      damage: 12 * (1 + 0.052 * (b.level - 1)),
      share: 0.068,
      r,
      delay,
      shake: 5,
    });
  };
  const placed = [];
  for (const t of points) {
    if (placed.some((q) => distance(q, t) < 100)) continue;
    pulse(t, 1.14, 102);
    placed.push(t);
  }
  for (const side of [-1, 1]) {
    const x = focus.x + side * Math.cos(axis) * 193;
    const y = focus.y + side * Math.sin(axis) * 193;
    const pull = Math.min(1, (room.r - 54) / Math.max(1, distance(room, { x, y })));
    const t = { x: room.x + (x - room.x) * pull, y: room.y + (y - room.y) * pull };
    if (!placed.some((q) => distance(q, t) < 100)) pulse(t, 1.36, 85);
  }
}
function summon(i) {
  s.mode = 'battle';
  s.broken = i === 3;
  s.text = titles[i];
  s.crownWaveAt = state.time;
  const boss = spawn(rooms[Math.min(2, i)], i, 110, 0, 0, 'rift');
  if (i === 1) {
    s.gyreAt = state.time + 1.9;
    s.gyreWave = s.gyreMask = 0;
    boss.pulseAt = state.time + 1.7;
    boss.pulseTurn = 0;
    s.text = 'Jump the undertow · Watch the twelve gates';
  }
  announce(titles[i].toUpperCase());
  fightSfx('horn');
}
let populated = false;
export function swimFromBank(q) {
  if (!q) return;
  const shore = { x: player.x, y: player.y };
  dismount();
  backOnFeet();
  state.moveTarget = null;
  player.dash = 0;
  curSlot.helmKeys = 0;
  depart(player, q, chartPoint(shore).x > 0, progress().sunfin);
  plunge(player);
  Object.assign(player.voyage, { anchor: null, shore, heading: player.face || 0 });
  setSupport(player);
  gameSfx('sea-entry');
}
function leaveDeck() {
  plunge(player);
  gameSfx('sea-entry');
  toast('HOLD X TO DESCEND · Z TO RISE · SPACE FOR A FULL DIVE');
}
export function useOcean() {
  const p = progress(),
    action = oceanUse(player, p);
  if (!action) return;
  const v = player.voyage;
  if (action === 'occupied' || (!v?.board && v?.plundered + 0.75 > state.time)) return;
  if (action === 'returnShip') {
    if (player.jumpT || player.alt || player.fallT) return toast('LAND BEFORE BOARDING');
    const m = player.moored;
    dismount();
    backOnFeet();
    state.moveTarget = null;
    player.dash = 0;
    depart(player, m.at, m.westbound, p.sunfin);
    Object.assign(player.voyage, { shore: { x: m.x, y: m.y }, heading: m.heading, hull: m.hull, capacity: m.capacity });
    curSlot.helmKeys = 0;
    setSupport(player);
    gameSfx('sea-rig');
    return;
  }
  if (action === 'grapple') {
    board(player, curSlot.id, boardable(player), state.time);
    gameSfx('sea-grapple');
    return;
  }
  if (action === 'deck') {
    useBoard(v, curSlot.id, state.time, (e) => {
      for (const s of slots) {
        if (
          s.sim.dead ||
          (s !== curSlot && (!e.crew.includes(s.id) || !s.avatar.voyage || distance(chartPoint(s.avatar), e) > 1600))
        )
          continue;
        asPlayer(s, () => {
          const gold = grantCurrency('coin', 260 + (e.index % 3) * 80);
          gainXp(48);
          gameSfx('sea-treasure');
          toast(e.name.toUpperCase() + ' · PLUNDERED · +' + gold + ' GOLD · 48 XP');
        });
      }
    });
    return;
  }
  if (['home', 'haven', 'pirate'].includes(action)) {
    if (player.jumpT || player.alt || player.fallT) return toast('LAND ON THE PIER FIRST');
    const from = action === 'home' ? home : action === 'haven' ? haven : pirate;
    dismount();
    backOnFeet();
    state.moveTarget = null;
    player.dash = player.walkBlend = 0;
    curSlot.helmKeys = 0;
    depart(player, from, from === home || (from === pirate && p.cayWest !== false), p.sunfin);
    setSupport(player);
    gameSfx('sea-rig');
    emit({ type: 'passage' });
    return toast('SUNFIN · STEER WITH WASD OR PRESS SPACE TO FOLLOW THE BUOYS');
  }
  if (action === 'dock') {
    const m = mooring(player);
    if (m === pirate) p.cayWest = player.voyage.westbound;
    teleportTo(m.land.x, m.land.y);
    return toast(
      m === pirate
        ? 'CUTLASS CAY · FIND THE CORSAIR’S CHART'
        : m === home
          ? 'SALTWIND CITY'
          : 'BELLHAVEN · THREE BEACONS GUARD THE CROWN',
    );
  }
  if (action === 'ashore') {
    const q = player.voyage.land;
    if (!v.swim)
      player.moored = {
        style: v.style,
        x: q.x,
        y: q.y,
        at: { x: player.x, y: player.y },
        westbound: v.westbound,
        heading: v.heading,
        hull: v.hull,
        capacity: v.capacity,
      };
    teleportTo(q.x, q.y);
    gameSfx('sea-emerge');
    return;
  }
  if (action === 'salvage' && !p.aurelia) {
    p.aurelia = true;
    grantCurrency('coin', 420);
    gainXp(60);
    gameSfx('sea-treasure');
    return toast('AURELIA · STRONGBOX SALVAGED · 420 GOLD');
  }
  if (action === 'swim') return leaveDeck();
  if (action === 'board') {
    reboard(player);
    gameSfx('sea-rig');
    setSupport(player);
    return;
  }
  if (action === 'log') {
    p.corsairMap = true;
    return toast('CAPTAIN’S LOG · EAST OF THE CAMP, DIG BENEATH THE CROOKED PALM');
  }
  if (action === 'dig' && !p.corsairGold) {
    p.corsairGold = true;
    const gold = grantCurrency('coin', 650);
    gainXp(85);
    gameSfx('heal');
    burst(player.x, player.y, '#ffdf75', 36);
    return toast('THE CORSAIR’S HOARD · +' + gold + ' GOLD');
  }
  if (typeof action === 'number' && !(p.nacreLights & action)) {
    p.nacreLights |= action;
    gameSfx('sea-conch');
    return toast(
      p.nacreLights === 7 ? 'NACRE AWAKENS · RETURN TO THE CENTRAL TEMPLE' : 'A CONCH ANSWERS · FOLLOW THE NEXT LIGHT',
    );
  }
  if (action === 'temple' && p.nacreLights === 7 && !p.nacrePearl) {
    p.nacrePearl = true;
    grantPattern(tidePearl, 'Epic');
    gainXp(140);
    gameSfx('sea-pearl');
    toast('THE SUNKEN CITY · HEART OF NACRE · EPIC TRINKET');
  }
}
function update(dt) {
  for (const s of slots)
    if (s.avatar.voyage && !s.sim.dead)
      asPlayer(s, () => {
        if (state.shopOpen || state.talentsPaused) return;
        const v = player.voyage;
        const keys = curSlot.remote ? curSlot.helmKeys || 0 : pilotKeys(state.input.keys);
        if (v.board) {
          if (v.returning) {
            leave(v);
            v.returning = false;
          }
          return;
        }
        if (v.launch) {
          v.launch = false;
          if (!v.swim) leaveDeck();
          else {
            const q = chartPoint(player);
            if (v.repairAt > state.time) toast('SUNFIN UNDER REPAIR');
            else if (v.metres > 0.6) toast('SURFACE TO CALL THE SUNFIN');
            else if (!wet(q.x, q.y, true)) toast('MOVE INTO DEEPER WATER TO CALL THE SUNFIN');
            else {
              v.anchor = { ...q, heading: v.heading };
              reboard(player);
              gameSfx('sea-rig');
            }
          }
        }
        if (!v.swim) fitShip(v, progress());
        const prev = v.metres;
        const bump = !v.swim && !v.runAground && Math.hypot(v.vx, v.vy) > 310;
        const event = steer(player, keys, dt);
        if (bump && v.runAground) gameSfx('sea-keel');
        if (v.swim) {
          if (prev < 2 && v.metres >= 2) gameSfx('sea-dive');
          if (prev >= 2 && v.metres < 2) gameSfx('sea-emerge');
          if (prev < 104 && v.metres >= 104) gameSfx('sea-deep');
          v.land = v.metres < 0.6 ? acrossBank(player, (q) => !collides(q.x, q.y, player.r)) || null : null;
        } else v.land = acrossBank(player, (q) => !collides(q.x, q.y, player.r), true) || null;
        setSupport(player);
        if (event === 'blocked') toast('NO SAFE COURSE · STEER INTO OPEN WATER');
        if (event === 'arrived') toast('MOORING REACHED · PRESS E TO GO ASHORE');
      });

  if (!watch.open && slots[0]?.progress?.bosses?.includes('gateWatch')) s.unsealed = true;
  const atGate = watch.open ? Infinity : Math.min(...team('').map((u) => distance(u.avatar, arch)));
  if (atGate < 1200 && !living().some((e) => zone(e) === '')) {
    for (const [dx, dy, r] of [
      [-130, -215, 0],
      [130, -215, 0],
      [0, -335, 1],
      [-290, -370, 2],
      [290, -370, 2],
    ])
      spawn(arch, -1, dx, dy, r, '');
  }
  const crew = team('tide'),
    party = team('rift');
  if (crew.length && !populated) {
    populated = true;
    for (const h of [...shrines, land[4]])
      for (let j = -1; j <= 1; j++) spawn(h, -1, j * 130, j === 0 ? -90 : 60, j === 0 ? 1 : 0, 'tide');
  }
  if (!crew.length && !party.length && populated) {
    clean('tide');
    populated = false;
  }
  // The packs of the isle and the guards of the Nightgate aim ahead too, not only the captains.
  if (crew.length || party.length || atGate < 1500) watchPlayers(dt);
  if (!party.length) {
    if (s.mode !== 'idle') clean('rift');
    return;
  }
  const h = rooms[s.stage];
  if (s.mode === 'approach' && party.some((a) => distance(h, a.avatar) < h.r - 106)) {
    s.mode = 'guard';
    s.text = 'Kill the harpooners and reef guards';
    for (let i = 0; i < 4 + s.stage; i++) spawn(h, -1, i % 2 ? 211 : -195, (Math.floor(i / 2) - 1) * 273 + 44, i % 2, 'rift');
  }
  if (s.mode === 'battle' && s.stage === 1) gates();
  if (s.mode === 'break' && (s.breakTime -= dt) <= 0) summon(3);
}
// Walks towards the player, or back to its own ground when they have left it. True: nothing is between the two.
function approach(e, target, near, h, dt) {
  const next = zone(e) === 'tide' ? passRoute(e, chasmRoute(e, target)) : target,
    angle = Math.atan2(next.y - e.y, next.x - e.x),
    direct = next === target;
  e.face = angle;
  if (e.hold > 0 || (direct && distance(target, e) <= near)) return direct;
  const step = dt * (e.index >= 0 ? 119 : e.gyreGate !== undefined ? 171 : 139) * (e.slow ? 0.55 : 1),
    x = e.x + step * Math.cos(angle),
    y = e.y + step * Math.sin(angle);
  if (distance({ x, y }, h) < h.r - 40) tryMove(e, x, y);
  return direct;
}
// What they do. `cast` lays a warning on the floor; a: towards where the player will be; odd: every other time.
// Each answers with what differs from { wind: until the blow, hold: stands still, rest: until the next one }.
function herald(e, cast, a) {
  cast('cone', {
    ...{ a, r: 171, w: 0.8, delay: 0.84, gyreGate: e.gyreGate, label: 'Herald’s hook', color: '#cc91ff' },
    ...{ damage: 0.26 * e.level + 5, share: 0.019 },
  });
  return { wind: 0.84 };
}
function raider(e, cast, a, d) {
  if (e.role) cast('line', { a, len: 700, half: 29 });
  else if (d < 196) cast('cone', { a, r: 204, w: 0.89 });
  else return { wind: 0, hold: 0, rest: 0 };
}
const captains = [
  function varric(cast, a) {
    s.text = 'Broadside · sidestep the spears';
    for (const j of [-1, 0, 1]) cast('line', { a: a + j * 0.54, len: 2070, half: 44, delay: 1.18 + Math.abs(j) * 0.35 });
    return { wind: 1.18 };
  },
  function sister(cast, a, odd) {
    s.text = 'Follow the lanterns · Jump the red pools';
    for (const j of [0, Math.PI]) cast('beam', { a: a + j, spin: odd ? 1.27 : -1.27, half: 29, len: 2050, lasts: 1.7 });
    return { hold: 2.8, rest: 3.45 };
  },
  function regent(cast, a, odd) {
    s.text = odd ? 'Leave the throne' : 'Shelter inside the crown';
    if (odd) cast('circle', { r: 252, delay: 1.63 });
    else cast('donut', { r0: 304, r: 2160, delay: 3.35 });
    return odd ? { wind: 1.63, hold: 2.5, rest: 3.4 } : { wind: 3.35, hold: 3.4, rest: 4.2 };
  },
  function nhal(cast, a, odd, low) {
    s.text = 'Slip through the breaks in the tide';
    for (let j = 0; j < (low ? 3 : 2); j++) {
      const turn = 0.34 - (j % 2) * 0.65;
      cast('wave', { speed: 244, width: 36, until: 1960, delay: 1 + j * 1.18, gaps: [a + turn, a + 2.8 + turn], gap: 0.42 });
    }
    return { wind: 1, rest: 3.65 };
  },
];
function act(e, dt) {
  const z = zone(e),
    p = nearestAlive(e).avatar,
    d = distance(p, e),
    boss = e.index >= 0;
  if (zone(p) !== z) return;
  e.wind = Math.max(0, e.wind - dt);
  e.hold = Math.max(0, (e.hold || 0) - dt);
  if (boss && z === 'rift' && tickOath(e, team('rift'), dt)) {
    if (e.index === 1) e.pulseAt = state.time + 1.4;
    return;
  }
  const risen = e.gyreGate !== undefined;
  if (risen && (state.time - e.born < 0.52 || s.oath === 'bells')) return;
  if (e.index === 1) undertow(e);
  const h = z === 'rift' ? rooms[s.stage] : { x: e.hx, y: e.hy, r: 475 },
    left = distance(p, h) > h.r + 180;
  const direct = approach(e, left ? h : p, left ? 20 : e.role ? 246 : 78, h, dt);
  if (left || d > 950 || (e.clock -= dt) > 0 || !direct || (risen && d >= 153)) return;
  const q = ahead(p, 0.37, h),
    a = Math.atan2(q.y - e.y, q.x - e.x),
    odd = e.turn++ % 2 === 1,
    low = e.hp < e.max * 0.35;
  const cast = (kind, data) =>
    shape({
      ...{ kind, x: e.x, y: e.y, delay: 1.13, tide: z, warns: z === 'rift', school: z === 'rift' ? 'abyss' : 'tide' },
      damage: (boss ? 17 : 6) * (1 + 0.052 * (e.level - 1)),
      share: boss ? 0.09 : 0.024,
      label: (boss ? titles[e.index] : 'Saltwind raider') + ' · ' + kind,
      color: boss ? '#ff9664' : '#ffdc90',
      ...data,
    });
  if (boss) {
    fightSfx('undertow');
    if (odd && e.index !== 1) for (const u of team(z)) cast('circle', { ...ahead(u.avatar, 0.46, h), r: 109, label: 'UNDERTOW' });
    if (odd && low && e.index !== 3) {
      const gaps = [a - 0.42, a + Math.PI * 0.6, a - Math.PI * 0.6];
      for (let n = 0; n < (e.index === 1 ? 2 : 1); n++)
        cast('wave', { speed: 190, width: 27, until: 1050, delay: 1.68 + n * 1.27, gaps, gap: 0.58 });
    }
  }
  const own = boss ? captains[e.index](cast, a, odd, low) : risen ? herald(e, cast, a) : raider(e, cast, a, d);
  e.wind = own?.wind ?? 1.13;
  e.hold = own?.hold ?? 0.84;
  e.clock = own?.rest ?? (boss ? (e.hp < e.max * 0.4 ? 2.05 : 2.6) : 2.9);
}
function kill(e) {
  const z = zone(e);
  burst(e.x, e.y, '#58f5d5', 22);
  if (e.gyreGate !== undefined) {
    s.gyreMask &= ~(1 << e.gyreGate);
    clearShapes((h) => h.gyreGate === e.gyreGate);
    return;
  }
  if (e.index === 1) clearGyre();
  const pay = () => {
    killXp(e, e.index < 0 ? 3 : 28);
    grantCurrency('coin', e.index < 0 ? 1 : 14);
  };
  // Out in the open only whoever is near took part. A raid pays everybody inside.
  if (z === 'rift') forEachInside(z, pay);
  else forEachParticipant(e, pay);
  if (!z) {
    if (!living().some((u) => !zone(u))) {
      s.unsealed = true;
      const log = slots[0]?.progress?.bosses;
      if (log && !log.includes('gateWatch')) log.push('gateWatch');
      each('', () => toast('THE NIGHTGATE OPENS'));
    }
    return;
  }
  if (z === 'tide' || living().some((u) => zone(u) === 'rift')) return;
  clearShapes((q) => q.tide === 'rift');
  if (e.index < 0) return summon(s.stage);
  clearOath();
  if (e.index < 3)
    forEachInside('rift', () => {
      const id = 'crown' + e.index,
        b = progress().bosses;
      if (b.includes(id)) return;
      b.push(id);
      dropRelic(e, [keelguard, gyreSignet, coralOath][e.index], 'Rare');
    });
  if (e.index < 2) {
    s.stage++;
    s.crownWaveAt = null;
    s.mode = 'approach';
    s.text = 'Bridge open · head east';
  } else if (e.index === 2) {
    s.mode = 'break';
    s.breakTime = 3.8;
    s.text = 'The seabed is splitting';
    burst(last.x, last.y, '#ffad72', 84);
  } else {
    s.mode = 'clear';
    s.text = 'E · Return at the shattered throne';
  }
  fightSfx('victory');
  announce(s.text.toUpperCase());
  if (e.index < 3) return;
  forEachInside('rift', () => {
    if (!bossFell('nhal')) return grantCurrency('frostCrystal', 5);
    const pearl = dropRelic(e, hollowPearl, 'Epic');
    pearl.name = 'The Hollow Pearl';
    toast('EPIC · THE HOLLOW PEARL');
    uiChanged('bag');
  });
}
export const tideFight = {
  id: 'tide',
  state: s,
  owns,
  reset() {
    clean('');
    s.unsealed = false;
    clean('tide');
    clean('rift');
    populated = false;
  },
  busy: () => s.mode !== 'idle',
  loud: () => ['guard', 'battle', 'break'].includes(s.mode),
  joins: inRoom('rift'),
  everywhere: (e) => e.index >= 0, // the halls are wider than what a guest is sent
  update,
  updateMob: act,
  kill,
  hint() {
    const ocean = oceanHint(player, progress());
    if (ocean) return ocean;
    const text = useHere()?.hint;
    return typeof text === 'function' ? text() : text || '';
  },
  start: () => (oceanUse(player, progress()) ? useOcean() : useHere()?.use()),
  exit: () => zone() === 'rift' && !crownSealed() && { ...stairs, leave: ascend },
  bar() {
    if (zone() !== 'rift') return null;
    const b = living().find((e) => e.index >= 0);
    return b ? { title: titles[b.index], share: b.hp / b.max, status: s.text, angry: b.hp < b.max * 0.4 } : null;
  },
  marks: () => [
    [arch.x, arch.y, '#c298ff', 6, '♜'],
    [throne.x, throne.y, '#fa8aba', 5],
    [port.x, port.y, '#6afae7', 6, '⚓'],
  ],
  names: () => [
    [arch.x, arch.y, 'NIGHTGATE', '#e8c7ff'],
    [throne.x, throne.y, 'THE SUNKEN CROWN', '#ffafcb'],
    [port.x + 1300, port.y + 670, 'SUNFIN · SALTWIND', '#90ffe5'],
  ],
  journal: () => ({
    title: 'Across the Saltwind',
    text: 'Sail the Sunfin west from Saltwind. Search Cutlass Cay and dive at Glasswater Lagoon before rounding the cape. Clear the three beacon guards in Vesperra and light each fire for the northern Pearl Vault. Follow the watch road south into the Shadow Wastes to reach the Sunken Crown. The Underroads also have a new path east from Hollowroot Descent through Inkheart Reservoir.',
  }),
};

// Dive weapons are resolved on the host. Each machine judges cast impacts for its own swimmers.
const inTrench = (s) => joinDeep(chartPoint(s.avatar), s.avatar.voyage);
function impact() {
  forEachHittable(() => {
    if (player.voyage?.swim)
      strikes(player, chartPoint(player), state.time, (d, inv, shake, label) =>
        hurtPlayer(d, inv, shake, label, true, 'set', false, true),
      );
  });
}
function deepKill(e, d) {
  const boss = e.kind === 'king';
  for (const s of slots) {
    if (s.sim.dead || (boss ? !inTrench(s) : s !== d.slot)) continue;
    asPlayer(s, () => {
      killXp({ x: player.x, y: player.y, level: e.level }, boss ? 620 : 16, boss ? 0.8 : 0.2);
      if (!boss) {
        grantCurrency('coin', 18);
        gameSfx('sea-fall');
        return;
      }
      const p = progress();
      gameSfx('sea-defeat');
      if (p.drownedStar) {
        grantCurrency('coin', 120);
        toast('VHORUUN FALLS · 120 GOLD');
        return;
      }
      p.drownedStar = true;
      grantPattern(eyeOfNight, 'Legendary');
      grantCurrency('coin', 1100);
      toast('VHORUUN’S BLACK SUN · LEGENDARY TRINKET · 1100 GOLD');
    });
  }
}
function diveTick(dt) {
  const divers = [];
  for (const s of slots) {
    if (!s.avatar.voyage?.swim || s.sim.dead) continue;
    const v = s.avatar.voyage;
    const idle = s.sim.shopOpen || s.sim.talentsPaused;
    if (idle) v.pulse = v.fire = false;
    divers.push({
      p: chartPoint(s.avatar),
      v,
      level: s.avatar.level,
      slot: s,
      shooting: !idle && (s.live.holdAttack || (s.remote ? s.helmKeys & 64 : s.live.keys.j)),
      power: () => asPlayer(s, () => Math.round(20 + statTotals().attack * 0.63)),
      blessed:
        v.pulse &&
        (s.gear.trinket?.name === eyeOfNight.name ||
          s.gear.trinket2?.name === eyeOfNight.name ||
          s.bag.some((i) => i?.name === eyeOfNight.name)),
    });
  }
  if (!divers.length && !abyss.pack.length) return;
  liveSea(
    divers,
    state.time,
    dt,
    () => !encounterActive('starless'),
    (d, cue, all) => {
      if (all) fightSfx(cue);
      else asPlayer(d.slot, () => gameSfx(cue));
    },
    deepKill,
  );
  impact();
}
export const starlessFight = {
  id: 'starless',
  state: abyss,
  joins: inTrench,
  reset: clearDeep,
  busy: () => !!sovereign(),
  update: diveTick,
  guestTick: impact,
  bar() {
    const e = sovereign();
    if (!e || !inTrench(curSlot)) return null;
    return {
      title: king,
      status: e.strike?.name || ['', 'The vigil', 'Broken crown', 'Starfall'][e.phase],
      share: e.hp / e.max,
      angry: e.phase > 1,
    };
  },
};

// Host-owned ship health is separate from each hero's HP. Only crew on deck can claim the hold.
export const navalFight = {
  id: 'privateers',
  state: fleet,
  busy: () => false,
  reset: clearFleet,
  update(dt) {
    const party = [];
    for (const s of slots) {
      const a = s.avatar,
        v = a.voyage;
      if (s.sim.dead || !v || v.swim) continue;
      const idle = s.sim.shopOpen || s.sim.talentsPaused;
      const keys = idle ? 0 : s.remote ? s.helmKeys || 0 : pilotKeys(s.live.keys);
      const fx = (key, line) =>
        asPlayer(s, () => {
          gameSfx(key);
          if (line) toast(line);
        });
      party.push({
        id: s.id,
        v,
        p: chartPoint(a),
        keys,
        fire: !idle && (v.fire || s.live.holdAttack || !!(keys & 64)),
        fx,
        sink() {
          if (v.swim) return;
          plunge(a);
          v.anchor = null;
          v.repairAt = state.time + 10;
          v.hull = v.capacity * 0.5;
          fx('sea-entry', 'SUNFIN WRECKED · CALL WITH 2 AFTER 10 SECONDS');
        },
      });
      v.fire = false;
    }
    if (party.length || fleet.ships.length) runFleet(party, state.time, dt);
  },
};
