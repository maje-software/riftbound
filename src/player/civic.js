// Civic services are ordinary conversations. Re-resolve every answer at the host's current player position.
import { clearControls } from '../core/actions.js';
import { followPlayer } from '../core/camera.js';
import { pocketAt } from '../core/constants.js';
import { burst, emit, gameSfx, toast } from '../core/events.js';
import { curSlot, localSlot, player } from '../core/state.js';
import { setSupport } from '../world/elevation.js';
import { ESCORT, disputes, disputeState } from '../world/disputes.js';
import {
  marketDiscount,
  needsShipment,
  prosperityLevel,
  prosperityNames,
  routeClock,
  routeSeconds,
  routes,
  supplyDuration,
} from '../world/prosperity.js';
import { FACTIONS } from '../world/front.js';
import { palaces } from '../world/palaces.js';
import { provinceAt } from '../world/provinces.js';
import { absent } from '../encounters/muster.js';
import { fightBusyToast } from '../encounters/rules.js';
import { offices, palaceDoor, courtSide, courtName, crossings } from '../world/states.js';
import { safeTravel, waypoints } from '../world/waypoints.js';
import { airborne } from './flight.js';
import { dismount } from './mounts.js';
import { progress } from './progress.js';

const range = (a) => Math.hypot(player.x - a.x, player.y - a.y);
// Whoever in the list stands closer than `best` (or than 68, when there is nobody yet).
function closer(list, best) {
  for (const a of list) if (range(a) < (best ? range(best) : 68)) best = a;
  return best;
}
const courtExit = (side) => ({ ...palaces[side].exit, id: 'out-' + side, kind: 'exit', name: FACTIONS[side].hold.name, side });
// The whole width of the steps down to the street, for player/doorways.js.
export function courtDoor() {
  const side = courtSide(pocketAt(player.x, player.y));
  return side && { ...palaces[side].exit, r: 34, half: 76, leave: () => leaveCourt(side) };
}
export function civicHere() {
  if (airborne()) return;
  const realm = pocketAt(player.x, player.y),
    side = courtSide(realm);
  if (side) {
    if (range(palaces[side].exit) < 84) return courtExit(side);
    const f = palaces[side].features.find((a) => range(a) < 84);
    return f && { ...f, side, kind: 'exhibit' };
  }
  if (disputes[realm]) {
    for (const key of ['sun', 'moon'])
      if (range(disputes[realm].exits[key]) < 86)
        return {
          id: realm + '-' + key,
          kind: 'return',
          side: key,
          name: 'Return to ' + FACTIONS[progress().arrival || progress().war?.side || key].hold.name,
          zone: realm,
        };
  }
  if (realm) return;
  const door = offices.find((a) => range(a) < (a.kind === 'palace' ? 94 : 72));
  if (door) return door;
  const p = provinceAt(player.x, player.y, 60);
  if (!p) return;
  // Nobody answers for the fallen.
  const here = (list) => list.filter((n) => !absent(n.id));
  return closer(here(p.guards), closer(here(p.citizens), range(p.service) < 68 ? p.service : undefined));
}
export function civicHint(o = civicHere()) {
  if (!o) return '';
  if (o.role === 'citizen') return 'E · TALK TO ' + o.name.toUpperCase();
  const verbs = { palace: 'Enter ', exit: 'Leave for ', barracks: 'Muster for ', armoury: 'Muster for ', exhibit: 'Inspect ' };
  return 'E · ' + ((verbs[o.kind] || '') + o.name).toUpperCase();
}
function travel(o, name, sound) {
  dismount();
  Object.assign(player, {
    x: o.x,
    y: o.y,
    tp: (player.tp || 0) + 1,
    dash: 0,
    inv: Math.max(player.inv || 0, 1.5),
    jumpT: 0,
    alt: 0,
  });
  setSupport(player);
  clearControls();
  if (curSlot === localSlot) followPlayer();
  gameSfx(sound);
  toast(name);
}
function leaveCourt(side) {
  const d = palaceDoor(side);
  travel({ ...d, y: d.y + 38 }, FACTIONS[side].hold.name, 'palaceDoor');
}
function report(id) {
  const front = disputeState[id];
  return (
    disputes[id].name + ' · ' + (front.owner ? FACTIONS[front.owner].short + ' holds the centre.' : 'The centre is contested.')
  );
}
function dispatches(side) {
  const level = prosperityLevel(side);
  const lines = Object.keys(routes).map(
    (id) =>
      report(id) + ' ' + (routeSeconds(id, side) ? routes[id].cargo + ' for ' + routeClock(id, side) + '.' : 'No shipment.'),
  );
  const prices = level
    ? marketDiscount(side) +
      '% off at the capital. ' +
      (level === 1 ? 'One road archer per settlement.' : 'Two road archers per settlement. Inns serve a hot meal.')
    : 'Help take either post or guard a convoy at a friendly one to supply our markets.';
  return lines.join(' ') + ' ' + prosperityNames[level] + ' · ' + prices;
}
const reply = (label, action) => ({ op: 'civic', id: action, label, tone: 'quest' });
function show(o, text, options = []) {
  const side = o.side,
    faction = FACTIONS[side],
    keeper = side === 'sun';
  emit({
    type: 'dialogue',
    who: {
      inscription: o.kind === 'exhibit' || o.kind === 'library' ? side : null,
      id: 'civic-' + o.id,
      name: o.name,
      title: o.title || provinceAt(o.x, o.y)?.name || faction.name,
      look: o.look || {
        hair: keeper ? '#682d19' : '#19374e',
        coat: faction.cloth,
        trim: faction.color,
        skin: keeper ? '#c98965' : '#c6a497',
        style: keeper ? 'braids' : 'long',
        hat: 'cap',
        hatColor: faction.dark,
      },
    },
    pages: [text],
    options: [...options, { op: 'bye', label: 'Leave' }],
  });
}
const unwelcome = (o) => progress().war?.side && progress().war.side !== o.side;
export function civicInteract() {
  const o = civicHere();
  if (!o || o.role === 'citizen') return false;
  const { kind, side } = o,
    sun = side === 'sun',
    resident = FACTIONS[side];
  if (kind === 'exit') leaveCourt(side);
  else if (kind === 'return') {
    const back = progress().arrival || progress().war?.side || side;
    travel(
      crossings.find((c) => c.zone === o.zone && c.side === back),
      FACTIONS[back].hold.name,
      'horn',
    );
    delete progress().arrival;
  } else if (kind === 'exhibit') {
    gameSfx(sun ? 'courtHarp' : 'courtGlass');
    show({ ...o, title: courtName[side] }, o.text);
  } else if (unwelcome(o) && kind !== 'inn') {
    toast('CLOSED TO SOLDIERS OF ' + FACTIONS[progress().war.side].name.toUpperCase());
  } else if (kind === 'palace') {
    if (!safeTravel()) toast('LOSE YOUR PURSUERS BEFORE ENTERING THE PALACE');
    else travel(palaces[side].spawn, o.name.toUpperCase() + ' · FOLLOW THE CENTRAL AISLE NORTH', 'palaceDoor');
  } else if (o.zone) {
    const order =
      o.zone === 'isle'
        ? 'Our boats run the blockade at every tide. Hold the Storm Bell and turn the batteries on their crews.'
        : 'The old dam feeds both valleys. The bridges flood in turn. Watch the water and fight for the regulator.';
    show(
      { ...o, title: o.zone === 'isle' ? 'Fleet muster · Barracks' : 'River company · Armoury' },
      order +
        ' ' +
        report(o.zone) +
        ' ' +
        (progress().war?.side
          ? !needsShipment(o.zone, side)
            ? routes[o.zone].cargo + ' in stock for ' + routeClock(o.zone, side) + '.'
            : `Take the post or rally at our flag and guard it for ${ESCORT} seconds. The shipment cuts city prices by ` +
              `${routes[o.zone].discount}% for ${supplyDuration / 60} minutes.`
          : 'You may scout as a neutral. Swear an oath in the palace to fight.'),
      [reply(o.zone === 'isle' ? 'Sail with the fleet' : 'Ride to the weir', 'deploy')],
    );
  } else if (kind === 'temple' || kind === 'inn') {
    const supper = kind === 'inn' && prosperityLevel(side) === 2;
    show(
      o,
      kind === 'inn'
        ? supper
          ? 'Grain from the weir, salt fish from Bellwake. First time in weeks I’ve had both. Sit down while it’s hot.'
          : 'Come in off the road. There’s hot bread for anyone who hangs up their sword.'
        : sun
          ? 'The last lamp belongs to the next traveller. Leave it burning.'
          : 'Cup your hands below the spout. The spring still runs clear this far above the weir.',
      [
        reply(
          supper ? 'Rest and eat · Full health and 20% faster Ember recovery for 60s' : 'Rest and recover all health',
          'rest',
        ),
      ],
    );
  } else if (kind === 'post') {
    show(o, 'The post carries a passenger in the spare saddle. We ride straight through to ' + resident.hold.name + '.', [
      reply('Ride to the capital', 'ride'),
      reply('Read the dispatches', 'reports'),
    ]);
  } else if (kind === 'library') {
    show(
      o,
      (sun
        ? 'The first queen sold her crown to buy seed for seven villages. Every gold piece bears a sprig of barley in her honour.'
        : 'Every letter from beyond the Rift is kept in the eastern vault. Half this city comes here to read to the other half.') +
        ' The sovereign receives visitors in ' +
        courtName[side] +
        ', north of the main square.',
      [reply('Read the dispatches', 'reports')],
    );
  } else if (kind === 'watch') {
    show(
      o,
      'The barracks dispatch ships to Bellwake. At the armoury you can join the river company bound for the Glass Weir. Both are west of the square in Highcrown and east in Lumenfall.',
      [reply('Read the dispatches', 'reports')],
    );
  } else show(o, o.line);
  return true;
}
export function civicAnswer(a) {
  const o = civicHere();
  if (!o || 'civic-' + o.id !== a.npc || (unwelcome(o) && o.kind !== 'inn')) return;
  if (a.id === 'reports' && ['library', 'watch', 'post'].includes(o.kind)) return show(o, dispatches(o.side));
  if (!safeTravel()) return fightBusyToast();
  if (o.zone && a.id === 'deploy' && crossings.includes(o)) {
    progress().arrival = o.side;
    travel(disputes[o.zone].landings[o.side], o.name.toUpperCase() + ' · ' + FACTIONS[o.side].short, 'horn');
  } else if (o.kind === 'post' && a.id === 'ride') {
    const to = waypoints.find((w) => w.id === 'hold-' + o.side);
    if (to) travel(to, FACTIONS[o.side].hold.name, 'wind');
  } else if (['temple', 'inn'].includes(o.kind) && a.id === 'rest') {
    player.hp = player.max;
    burst(player.x, player.y, '#fbe999', 12);
    gameSfx('courtHarp');
    if (o.kind === 'inn' && prosperityLevel(o.side) === 2) {
      player.energy = 100;
      player.emberRegenBuff = Math.max(player.emberRegenBuff, 60);
      toast('HOT SUPPER · FULL HEALTH · EMBER RECOVERY +20% FOR 60s');
    } else toast('RESTED · HEALTH RESTORED');
  }
}
