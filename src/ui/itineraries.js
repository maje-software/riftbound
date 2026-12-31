// Atlas signposts point to entrances and local trails. Picking one never explores a cell or attunes a waypoint.
import { prettyKey } from './bindings.js';
import { survey, chartAt } from '../core/scout.js';
import { visitedOn, visitedMainland } from '../render/survey.js';
import { entranceAt, expeditions } from '../world/expeditions.js';
import { MATRIARCH_DEN } from '../core/constants.js';
import { offices } from '../world/states.js';
import { provinces } from '../world/provinces.js';
import { FACTIONS } from '../world/front.js';
import { player } from '../core/state.js';
import { progress } from '../player/progress.js';
import { citadel, wards } from '../world/citadel.js';
import { descents } from '../world/crossings.js';
import { reaches } from '../world/shafts.js';
import { camps, ropes } from '../world/underlands.js';
import { halls, mouths } from '../world/caves.js';
import { launchPad, islands } from '../world/sky.js';
import { villages } from '../world/coast.js';
import { trench, hulk } from '../world/soundings.js';
import { pirate, lagoon, address } from '../world/navigation.js';
import { port, dock, anchorage, landing, wreck, shrines } from '../world/tide.js';
import { arch } from '../world/umbrage.js';
import { passes } from '../world/gloam.js';
import { westLanding } from '../render/skybreakChart.js';
import { waypoints } from '../world/waypoints.js';

function trails(chart) {
  const gates = expeditions().map((o) => [o.name, o.at, o.hint()]); // mountTrails() keeps those on this chart
  if (chart === 'sky')
    return [
      ['Sky Relay', launchPad, 'Land on the east terrace and press E to start the timer.'],
      ...islands
        .filter((o) => o.kind === 'meadow')
        .map((h, n) => [
          'Meadow ' + (n + 1),
          h,
          progress().nectar?.includes(islands.indexOf(h)) ? 'Star lily collected.' : 'Gather a star lily with E.',
        ]),
    ];
  if (chart === 'deep')
    return halls
      .filter((h) => h.kind !== 'vault')
      .map((h) => [
        h.name,
        h,
        h.kind === 'entrance'
          ? 'Press ' + prettyKey('e') + ' by the lanterns and hold ' + prettyKey('w') + ' to climb out.'
          : h.kind === 'lake'
            ? 'Look for a passage along the shore.'
            : 'Follow the lit tunnels.',
      ])
      .concat([
        ...ropes.map((o) => [
          o.name + ' ↑',
          o,
          'Press ' + prettyKey('e') + ' to grab the rope and hold ' + prettyKey('w') + ' to climb.',
        ]),
        ...camps.map((o) => [
          o.name,
          o,
          reaches.has(o.name)
            ? 'Press ' + prettyKey('e') + ' at the fire and hold ' + prettyKey('w') + ' to reach the high ledges.'
            : 'Look for a cluster of tents and a fire in the cavern.',
        ]),
        ...gates,
        [
          citadel.name,
          citadel,
          progress().blackwake ? 'The shroud is yours.' : 'South of the Copper Steps. Bring the three brands to the gate.',
        ],
        ...wards.map((q) => [
          q.name,
          q,
          progress().brands & q.bit ? 'Brand collected.' : 'Clear the guards, then press E at the brazier.',
        ]),
      ]);
  if (chart === 'tide')
    return wreck(player)
      ? [['Return skiff', landing, 'Head back to Bellhaven.']]
      : [
          ['Sunfin to Saltwind', dock, 'Steer east after rounding the headland.'],
          [pirate.name, pirate.land, 'Moor at the southern jetty and search for the captain’s chart.'],
          [hulk.name, address(hulk), 'Dive to 65 m and recover the captain’s strongbox.'],
          [trench.name, address(trench), 'Vhoruun wakes below 155 m. Follow the western buoys past Glasswater.'],
          [lagoon.name, address(lagoon), 'Press E inside the gold buoys to swim. Dive to light the three conches.'],
          ['The Stranded Mercy', anchorage, 'Board the Bellhaven skiff with E.'],
          ...villages.map((h) => [h.name, h, 'Visit the settlement and look for work.']),
          ...shrines.map((h, i) => [
            h.name + ' beacon',
            h,
            progress().bosses.includes('beacon' + i) ? 'Already lit.' : 'Clear its guards, then light the beacon with E.',
          ]),
          ...gates,
        ];
  if (chart !== 'ground') return [];
  return [
    ['Sunfin to Vesperra', port, 'Board at the western pier with E. Steer or press Space to follow the buoys.'],
    ...mouths
      .filter((m) => !m.tint)
      .map((m) => [
        m.name,
        m,
        'Press ' +
          prettyKey('e') +
          ' at the sinkhole to jump in. ' +
          (m.name === 'Hollowroot Descent'
            ? 'Follow the tunnels east to Widow’s Well, then southeast to the Bone Market.'
            : 'Steer onto a ledge or fall down the middle.'),
      ]),
    ...descents.map((m) => [m.name + ' ↓', m, 'Press ' + prettyKey(' ') + ' by the turquoise sigil to grab the magic rope.']),
    ...mouths
      .filter((m) => m.tint)
      .map((m) => [
        m.name + ' lift',
        m,
        'Jump into the lit shaft or press E at the lift. The old haul road leads to ' + m.destination + '.',
      ]),
    ['Nightgate', arch, 'Break the five guards to open the pass. Recommended level 60.'],
    ...passes.map((p, i) => [
      p.name,
      p,
      i === 0
        ? 'Follow the western road through the Gloamspine into the Twilight Marches.'
        : 'Approach from Lumenfall and follow the road south between the peaks.',
    ]),
    ...gates,
    ['Armored Matriarch', MATRIARCH_DEN, 'Clear the den, then defeat the Ancient One to earn flight.'],
    [
      'Skybreak Isle',
      westLanding,
      'From Foxholt, follow the Claw northeast, then cross the causeway. The turquoise ramp leads onto the high bridge.',
    ],
    ...offices
      .filter(visitedMainland)
      .map((o) => [
        FACTIONS[o.side].hold.name + ' · ' + o.name,
        o,
        o.zone
          ? 'Enter the ' + o.kind + ' to reach the contested front.'
          : o.kind === 'palace'
            ? 'Follow the carpet to the ruler.'
            : 'Visit the ' + o.kind + '.',
      ]),
    ...provinces
      .filter(visitedMainland)
      .map((p) => [p.name + ' · ' + p.service.name, p.service, FACTIONS[p.side].short + ' · ' + p.kind]),
    ...waypoints
      .filter((w) => progress().waypoints.includes(w.id))
      .map((w) => [w.name, w, 'Attuned. Click the diamond to travel when safe.']),
  ];
}
export function mountTrails(el, chart, choose) {
  const data = trails(chart).filter(
    ([, h]) =>
      h &&
      Number.isFinite(h.x) &&
      Number.isFinite(h.y) &&
      chartAt(h.x, h.y) === chart &&
      (!entranceAt(h.x, h.y) || survey.debug || visitedOn(h, chart)),
  );
  if (!data.length) return;
  const bar = document.createElement('div'),
    dropdown = document.createElement('select'),
    hint = document.createElement('span');
  bar.className = 'atlasTrails';
  dropdown.setAttribute('aria-label', 'Locate a landmark on this map');
  dropdown.add(new Option('Find a landmark…', ''));
  data.forEach(([label], i) => dropdown.add(new Option(label, i)));
  const guide =
    'Pin a destination. Gold gates mark dungeons, red skulls mark raids and violet crowns mark mythic fights. Shift + left click jumps to a safe landing for testing.';
  hint.textContent = guide;
  dropdown.onchange = () => {
    const pick = data[dropdown.value];
    if (pick) {
      const [name, h, tip] = pick;
      hint.textContent = tip;
      choose({ x: h.x, y: h.y, name });
    } else hint.textContent = guide;
    dropdown.blur();
  };
  bar.append(dropdown, hint);
  el.after(bar);
}
