// Boarding a disabled pirate ship. Its crew are ordinary elites on a deck of their own, fought with the hero's usual kit.
import { awardTreasure } from '../items/gear.js';
import { gameSfx, toast } from '../core/events.js';
import { inRoom, roomOf } from '../core/party.js';
import { asPlayer, curSlot, player, slots, state } from '../core/state.js';
import { makeElite } from '../enemies/elites.js';
import { grantCurrency } from '../items/loot.js';
import { gainXp } from '../player/progress.js';
import { teleportTo } from '../player/teleport.js';
import { berths, CHEST, LANDING, PLANK, STATIONS } from '../world/corsairDeck.js';
import { setSupport } from '../world/elevation.js';
import { enemies } from '../world/map.js';
import { clearPilot } from '../world/pilot.js';
import { fleet } from '../world/privateers.js';
import { chartPoint, range } from '../world/soundings.js';
import { port } from '../world/tide.js';

const shipOf = (a) => fleet.ships.find((e) => e.id === a.boarding?.ship);
const aboard = (e) => slots.filter((s) => s.avatar.boarding?.ship === e.id);
const beside = (e, spot, reach) => {
  const b = berths[e.berth];
  return Math.hypot(player.x - b.x - spot.x, player.y - b.y - spot.y) < reach;
};
// Whoever is still standing of the crew takes up its station. The fallen stay down when a party comes back for the rest.
function manDeck(e) {
  const b = berths[e.berth],
    taken = {};
  for (const type of e.hands) {
    const [dx, dy] = STATIONS[type][(taken[type] = (taken[type] ?? -1) + 1)];
    enemies.push(
      setSupport(
        makeElite(type, b.x + dx, b.y + dy, {
          face: Math.PI,
          pack: 'corsairs' + e.id,
          survivesWipe: false,
          onDeath: () => handFell(e, type),
        }),
      ),
    );
  }
}
function handFell(e, type) {
  e.hands.splice(e.hands.indexOf(type), 1);
  if (e.hands.length) return;
  for (const s of aboard(e))
    asPlayer(s, () => {
      gameSfx('victory');
      toast('DECK CLEARED · OPEN THE CHEST AT THE BOW');
    });
}
function clearDeck(e) {
  for (let i = enemies.length - 1; i >= 0; i--)
    if (enemies[i].pack === 'corsairs' + e.id) {
      enemies[i].hp = 0;
      enemies.splice(i, 1);
    }
}
// The current player swings over from their ship. Allies share one deck.
function boardShip(e) {
  if (e.berth === null) {
    const free = berths.find((b) => !fleet.ships.some((o) => o.berth === b.index));
    if (!free) return;
    e.berth = free.index;
    manDeck(e);
  }
  const v = player.voyage,
    at = { x: player.x, y: player.y },
    b = berths[e.berth],
    place = slots.indexOf(curSlot);
  clearPilot(v);
  Object.assign(v, { volley: null, helm: false, fire: false, launch: false, vx: 0, vy: 0, boost: 0, cool: 0 });
  curSlot.helmKeys = 0;
  teleportTo(b.x + LANDING.x, b.y + LANDING.y + (place % 2 ? -1 : 1) * Math.ceil(place / 2) * 55);
  player.voyage = null;
  player.boarding = { ship: e.id, at, voyage: v };
  toast('ON DECK · CLASS ABILITIES RESTORED · DEFEAT THE CREW');
  gameSfx('sea-grapple');
}
// Back at the helm, where the ship was left.
function castOff() {
  const { at, voyage } = player.boarding;
  teleportTo(at.x, at.y);
  voyage.landed = state.time;
  player.voyage = voyage;
  setSupport(player);
  gameSfx('sea-rig');
}
// The gold is for the boarders and for every ally close by who hit that ship.
function plunder(e) {
  e.looted = state.time;
  const party = aboard(e),
    q = chartPoint(player.boarding.at);
  for (const s of slots) {
    const helped = !s.sim.dead && e.crew.includes(s.id) && s.avatar.voyage && range(chartPoint(s.avatar), q) < 1600;
    if (!party.includes(s) && !helped) continue;
    asPlayer(s, () => {
      const gold = grantCurrency('coin', 260 + (e.index % 3) * 80);
      gainXp(48);
      awardTreasure('privateer');
      gameSfx('sea-treasure');
      toast(e.name.toUpperCase() + ' · PLUNDERED · +' + gold + ' GOLD · 48 XP');
    });
  }
}
// pause: seconds after the plunder before the chest offers the way back. The host takes the key a little before a guest is
// shown it, because their clocks differ.
function action(pause) {
  const e = shipOf(player);
  if (!e || e.berth === null || roomOf(curSlot) !== 'corsair') return null;
  // Everybody stays aboard for what the crew has dropped. The pause keeps a second tap from ending the visit.
  if (!e.hands.length && beside(e, CHEST, 92)) {
    if (!e.looted) return { hint: 'E · PLUNDER THE STRONGBOX', run: () => plunder(e) };
    if (state.time > e.looted + pause) return { hint: 'E · RETURN TO THE SUNFIN', run: castOff };
    return null;
  }
  if (beside(e, PLANK, 85)) return { hint: 'E · RETURN TO THE SUNFIN', run: castOff };
  return null;
}
function update() {
  for (const s of slots) {
    const { grapple, voyage } = s.avatar;
    if (!grapple) continue;
    delete s.avatar.grapple;
    const e = fleet.ships.find((o) => o.id === grapple && !o.sunk);
    if (e && voyage && !voyage.swim && !s.sim.dead) asPlayer(s, () => boardShip(e));
  }
  for (const s of slots) {
    const { boarding } = s.avatar;
    if (s.sim.dead) continue;
    if (!boarding) {
      // Whatever brought them here, no ship is waiting: back to the harbour.
      if (roomOf(s) === 'corsair') asPlayer(s, () => teleportTo(port.x, port.y));
      continue;
    }
    // Travelled or woke up elsewhere, or came back after the ship had gone down.
    if (roomOf(s) !== 'corsair') s.avatar.boarding = null;
    else if ((shipOf(s.avatar)?.berth ?? null) === null) asPlayer(s, castOff);
  }
  for (const e of fleet.ships) {
    if (e.berth === null || aboard(e).length) continue;
    clearDeck(e);
    e.berth = null;
    if (e.looted) e.sunk = state.time;
    else e.disabled = state.time;
  }
}
export const boardingFight = {
  id: 'boarding',
  busy: () => false,
  joins: inRoom('corsair'),
  loud: () => fleet.ships.some((e) => e.berth !== null && e.hands.length),
  reset() {
    for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].pack?.startsWith('corsairs')) enemies.splice(i, 1);
  },
  update,
  hint: () => action(1.3)?.hint || '',
  start: () => action(0.9)?.run(),
  status() {
    const e = roomOf(curSlot) === 'corsair' && shipOf(player);
    if (!e) return '';
    if (e.hands.length) return e.name + ' · Crew left: ' + e.hands.length;
    return e.looted ? 'Collect your loot, then return to the Sunfin' : 'Open the chest at the bow';
  },
};
