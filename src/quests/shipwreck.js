// Vesperra's interactive landmarks and the shared skiff expedition. The host owns the deck gates.
import { closeEnough, spaceDistance } from '../combat/altitude.js';
import { pocketAt } from '../core/constants.js';
import { burst, gameSfx, toast, uiChanged } from '../core/events.js';
import { alivePlayers } from '../core/party.js';
import { asPlayer, player, state } from '../core/state.js';
import { clearShapes } from '../combat/shapes.js';
import { dungeonTeleport } from '../encounters/dungeon.js';
import { encounterActive, fightBusyToast } from '../encounters/rules.js';
import { makeElite } from '../enemies/elites.js';
import { addRelic } from '../items/gear.js';
import { grantCurrency } from '../items/loot.js';
import { progress } from '../player/progress.js';
import { bells, secrets } from '../world/coast.js';
import { enemies } from '../world/map.js';
import { anchorage, decks, landing, sea, west, wreck } from '../world/tide.js';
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
export const tune = [2, 0, 1];
const bellsHeard = () => log().includes('threebells');
export function shoreHint() {
  if (pocketAt(player.x, player.y) !== 'tide') return '';
  const line = pilotHint();
  if (line) return line;
  if (near(anchorage, 105)) return 'E · THE STRANDED MERCY · DUNGEON';
  if (near(landing, 92) || (sea.crossing === 'clear' && near(decks[2], 110))) return 'E · RETURN TO BELLHAVEN';
  const bell = bells.find((o) => near(o, 76));
  if (bell) return 'E · RING THE ' + bell.name.toUpperCase() + ' BELL';
  const stash = secrets.findIndex((o) => near(o, 82));
  if (stash >= 0 && !log().includes('drift' + stash)) return 'E · SEARCH THE ' + secrets[stash].name.toUpperCase();
  return '';
}
export function shoreAction() {
  if (pilotHint()) return pilotAction();
  if (near(anchorage, 105)) {
    if (encounterActive('talk')) return fightBusyToast();
    if (sea.crossing === 'clear') return toast('WAIT FOR YOUR PARTY TO DISEMBARK');
    dungeonTeleport(landing.x + 70, landing.y);
    toast('THE STRANDED MERCY · CLEAR THE HOLD');
    return;
  }
  if (wreck(player)) {
    dungeonTeleport(anchorage.x + 74, anchorage.y + 24);
    toast('BELLHAVEN QUAY');
    return;
  }
  const n = bells.findIndex((o) => near(o, 76));
  if (n >= 0) {
    const b = bells[n];
    const p = progress();
    burst(b.x, b.y - 53, '#ffca62', 24);
    gameSfx(['loot', 'ui', 'iceSpike'][n]);
    if (bellsHeard()) return toast(b.name.toUpperCase() + ' · THE CHAPEL BELL ANSWERS');
    const ok = n === tune[p.chime || 0];
    p.chime = ok ? (p.chime || 0) + 1 : n === tune[0] ? 1 : 0;
    if (p.chime === 3) {
      p.chime = 0;
      note('threebells');
      gameSfx('horn');
      return toast('AN ANSWER FROM BELOW · FIND SEN');
    }
    return toast(ok ? b.name.toUpperCase() + ' · ' + p.chime + '/3' : 'TRY SEN’S SONG · GULL, WAVE, KEEL');
  }
  const i = secrets.findIndex((o) => near(o, 82));
  if (i < 0 || !note('drift' + i)) return;
  grantCurrency('coin', 9);
  gameSfx('loot');
  const k = secrets.filter((o, j) => log().includes('drift' + j)).length;
  if (k === 4) {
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
    return toast('ALL FOUR LOVE LETTERS · A RING INSIDE THE LAST');
  }
  toast(
    'LOVE LETTER ' +
      k +
      '/4 · +9 GOLD · ' +
      ['LOOK BELOW SALTPINE', 'LOOK WEST OF GULLSPIRE', 'LOOK EAST OF REDGLASS', 'LOOK ABOVE HONEYWELL'][i],
  );
}
const afloat = () => alivePlayers().filter((s) => wreck(s.avatar));
const boarders = () => enemies.filter((e) => e.mercy && e.hp > 0);
const cheer = (message) => {
  for (const slot of afloat()) asPlayer(slot, () => toast(message));
};
export function resetWreck() {
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].mercy) enemies.splice(i, 1);
  clearShapes((s) => wreck(s));
  sea.deck = 0;
  sea.crossing = 'idle';
}
function wave(h, types) {
  for (const [i, type] of types.entries()) {
    const e = makeElite(type, h.x + 112 + (i % 2) * 166, h.y + 153 * (i - (types.length - 1) / 2), {
      quest: 'wrecker',
      mercy: true,
    });
    enemies.push(e);
  }
  sea.crossing = 'battle';
}
const packs = [
  ['scuttler','scuttler','wakeflame','scuttler'],
  ['wakeflame','scuttler','wakeflame','scuttler','wakeflame'],
  ['captainRoan']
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
let ashore = false;
export function updateWreck() {
  const alive = alivePlayers();
  const coast = alive.some((s) => pocketAt(s.avatar.x, s.avatar.y) === 'tide');
  if (coast && !ashore) {
    for (const [kind, x, y] of wilds) enemies.push(makeElite(kind, west + x * 2, y * 2, { coaster: true, quest: 'coast' }));
    deployPatrols();
    ashore = true;
  }
  if (!coast && ashore) {
    for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].coaster) enemies.splice(i, 1);
    ashore = false;
  }
  if (!coast && sea.crossing === 'idle') return;
  const group = afloat();
  if (!group.length) {
    if (sea.crossing !== 'idle') resetWreck();
    return;
  }
  const h = decks[sea.deck];
  if (sea.crossing === 'clear') return;
  if (sea.crossing === 'idle' || sea.crossing === 'cross') {
    if (group.some((s) => spaceDistance(h, s.avatar) < h.rx - 106)) wave(h, packs[sea.deck]);
    return;
  }
  if (boarders().length) return;
  clearShapes((o) => wreck(o));
  gameSfx('victory');
  if (sea.deck < 2) {
    sea.deck++;
    sea.crossing = 'cross';
    return cheer('GANGPLANK LOWERED · ' + decks[sea.deck].name.toUpperCase());
  }
  sea.crossing = 'clear';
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
export function mercyBar() {
  if (!wreck(player)) return null;
  const captain = boarders().find((e) => e.type === 'captainRoan');
  return captain
    ? {
        title: 'Captain Roan',
        share: captain.hp / captain.max,
        status: 'Avoid the lanterns and diving harpoons',
        angry: captain.hp < captain.max * 0.35,
      }
    : null;
}
