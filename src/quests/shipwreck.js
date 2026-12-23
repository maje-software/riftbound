// Vesperra's interactive landmarks and the shared skiff expedition. The host owns the deck gates.
import { closeEnough, spaceDistance } from '../combat/altitude.js';
import { pocketAt } from '../core/constants.js';
import { burst, gameSfx, toast, uiChanged } from '../core/events.js';
import { alivePlayers } from '../core/party.js';
import { asPlayer, player } from '../core/state.js';
import { clearShapes } from '../combat/shapes.js';
import { teleportTo } from '../player/teleport.js';
import { encounterActive, fightBusyToast } from '../encounters/rules.js';
import { makeElite } from '../enemies/elites.js';
import { addRelic } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { progress } from '../player/progress.js';
import { bells, harbourTune, secrets } from '../world/coast.js';
import { enemies } from '../world/map.js';
import { anchorage, decks, landing, ship, west, wreck } from '../world/tide.js';
import { didDeed } from './journey.js';
import { deployPatrols, pilotAction, pilotHint } from './pilots.js';

const near = (o, range) => closeEnough(player, o, range);
const log = () => progress().bosses;
const note = (id) => {
  if (log().includes(id)) return false;
  log().push(id);
  didDeed(id);
  uiChanged('frontRefresh');
  return true;
};
const bellsHeard = () => log().includes('threebells');
export function shoreHint() {
  if (pocketAt(player.x, player.y) !== 'tide') return '';
  const line = pilotHint();
  if (line) return line;
  if (near(anchorage, 105)) return 'E · THE STRANDED MERCY · DUNGEON';
  if (near(landing, 92) || (ship.crossing === 'clear' && near(decks[2], 110))) return 'E · RETURN TO BELLHAVEN';
  const bell = bells.find((o) => near(o, 76));
  if (bell) return 'E · RING THE ' + bell.name.toUpperCase() + ' BELL';
  const stash = secrets.findIndex((o) => near(o, 82));
  if (stash >= 0 && !log().includes('drift' + stash)) return 'E · SEARCH THE ' + secrets[stash].name.toUpperCase();
  return '';
}
function disembark() {
  teleportTo(anchorage.x + 74, anchorage.y + 24);
  toast('BELLHAVEN QUAY');
}
export function shoreAction() {
  if (pilotHint()) return pilotAction();
  if (near(anchorage, 105)) {
    if (encounterActive('mercy')) return fightBusyToast();
    if (ship.crossing === 'clear') return toast('WAIT FOR YOUR PARTY TO DISEMBARK');
    teleportTo(landing.x + 70, landing.y);
    toast('THE STRANDED MERCY · CLEAR THE HOLD');
    return;
  }
  if (wreck(player)) return disembark();
  const n = bells.findIndex((o) => near(o, 76));
  if (n >= 0) {
    const b = bells[n];
    const p = progress();
    burst(b.x, b.y - 53, '#ffca62', 24);
    gameSfx(['loot', 'ui', 'iceSpike'][n]);
    if (bellsHeard()) return toast(b.name.toUpperCase() + ' · THE CHAPEL BELL ANSWERS');
    if (n !== harbourTune[p.chime || 0]) p.chime = 0; // from the beginning, for which this may be the right one
    if (n !== harbourTune[p.chime || 0]) return toast('TRY SEN’S SONG · GULL, WAVE, KEEL');
    p.chime = (p.chime || 0) + 1;
    if (p.chime < harbourTune.length) return toast(b.name.toUpperCase() + ' · ' + p.chime + '/' + harbourTune.length);
    p.chime = 0;
    note('threebells');
    gameSfx('horn');
    return toast('AN ANSWER FROM BELOW · FIND SEN');
  }
  const i = secrets.findIndex((o) => near(o, 82));
  if (i < 0 || !note('drift' + i)) return;
  grantCurrency('coin', 9);
  gameSfx('loot');
  const k = secrets.filter((o, j) => log().includes('drift' + j)).length;
  if (k === secrets.length) {
    addRelic(
      {
        name: 'A Letter in a Bottle',
        equipSlot: 'ring',
        icon: '◌',
        lore: 'Every page smells of oranges.',
        stats: { healing: 6, leech: 2, haste: 4 },
      },
      'Rare',
    );
    gameSfx('victory');
    return toast('ALL THE LOVE LETTERS · A RING INSIDE THE LAST');
  }
  toast(`LOVE LETTER ${k}/${secrets.length} · +9 GOLD · ${secrets[i].next}`);
}
const afloat = () => alivePlayers().filter((s) => wreck(s.avatar));
const boarder = (e) => e.mercy && e.hp > 0;
const cheer = (message) => {
  for (const slot of afloat()) asPlayer(slot, () => toast(message));
};
function resetWreck() {
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].mercy) enemies.splice(i, 1);
  clearShapes((s) => wreck(s));
  ship.deck = 0;
  ship.crossing = 'idle';
}
function wave(h, types) {
  for (const [i, type] of types.entries()) {
    const e = makeElite(type, h.x + 112 + (i % 2) * 166, h.y + 153 * (i - (types.length - 1) / 2), {
      quest: 'wrecker',
      mercy: true,
    });
    enemies.push(e);
  }
  ship.crossing = 'battle';
}
const packs = [
  ['scuttler', 'scuttler', 'wakeflame', 'scuttler'],
  ['wakeflame', 'scuttler', 'wakeflame', 'scuttler', 'wakeflame'],
  ['captainRoan'],
];
const wilds = [
  ['scuttler', 2300, 6820],
  ['scuttler', 2220, 5610],
  ['wakeflame', 3790, 5000],
  ['scuttler', 4870, 8230],
  ['scuttler', 4910, 8000],
  ['wakeflame', 5610, 6610],
  ['wakeflame', 5810, 6390],
  ['wakeflame', 7150, 5400],
  // Strays on the outer beaches, away from the waystations and landing.
  ['scuttler', 1454, 7500],
  ['skate', 954, 5535],
  ['scuttler', 504, 6875],
  ['swarm', 4269, 5675],
  ['scuttler', 3114, 7215],
  ['swarm', 2134, 5030],
  ['scuttler', 3169, 4810],
  ['skate', 5499, 8350],
  ['scuttler', 5999, 7365],
  ['swarm', 4709, 6325],
  ['skate', 4669, 8870],
  ['scuttler', 3374, 7915],
  ['skate', 3984, 3775],
  ['squall', 4459, 5100],
  ['urchin', 7614, 6615],
  ['wakeflame', 5269, 5755],
  ['urchin', 5849, 5025],
  ['wakeflame', 6769, 5010],
  ['squall', 8684, 4835],
  ['skate', 8139, 6220],
  ['wakeflame', 8929, 5450],
];
// The coast's own creatures live there only while somebody of the party does.
let ashore = false;
export function updateShore() {
  const coast = alivePlayers().some((s) => pocketAt(s.avatar.x, s.avatar.y) === 'tide');
  if (coast && !ashore) {
    for (const [kind, x, y] of wilds) enemies.push(makeElite(kind, west + x * 2, y * 2, { coaster: true, quest: 'coast' }));
    deployPatrols();
    ashore = true;
  }
  if (!coast && ashore) {
    for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].coaster) enemies.splice(i, 1);
    ashore = false;
  }
}
function updateWreck() {
  const group = afloat();
  if (!group.length) {
    if (ship.crossing !== 'idle') resetWreck();
    return;
  }
  const h = decks[ship.deck];
  if (ship.crossing === 'clear') return;
  if (ship.crossing === 'idle' || ship.crossing === 'cross') {
    if (group.some((s) => spaceDistance(h, s.avatar) < h.rx - 106)) wave(h, packs[ship.deck]);
    return;
  }
  if (enemies.some(boarder)) return;
  clearShapes((o) => wreck(o));
  gameSfx('victory');
  if (ship.deck < 2) {
    ship.deck++;
    ship.crossing = 'cross';
    return cheer('GANGPLANK LOWERED · ' + decks[ship.deck].name.toUpperCase());
  }
  ship.crossing = 'clear';
  for (const s of group)
    asPlayer(s, () => {
      if (note('mercy')) {
        addRelic(
          {
            equipSlot: 'trinket',
            name: 'Roan’s Compass',
            icon: '◆',
            lore: 'The needle always points back to Bellhaven.',
            stats: { damage: 4, healing: 8, crit: 2 },
          },
          'Rare',
        );
      } else grantCurrency('coin', 24);
      toast('THE MERCY IS FREE · EXIT AT THE QUARTERDECK');
    });
}
function mercyBar() {
  if (!wreck(player)) return null;
  const captain = enemies.find((e) => e.type === 'captainRoan' && boarder(e));
  return captain
    ? {
        title: 'Captain Roan',
        share: captain.hp / captain.max,
        status: 'Avoid the lanterns and diving harpoons',
        angry: captain.hp < captain.max * 0.35,
      }
    : null;
}
// The Stranded Mercy as a fight (an entry of encounters/fights.js): three decks, each held by a part of the crew.
export const mercyFight = {
  id: 'mercy',
  state: ship,
  busy: () => ship.crossing !== 'idle',
  loud: () => ship.crossing === 'battle',
  joins: (slot) => wreck(slot.avatar),
  exit: () => wreck(player) && { ...landing, leave: disembark },
  reset: resetWreck,
  update: updateWreck,
  bar: mercyBar,
};
