// Atlas signposts point to entrances and local trails. Picking one never explores a cell or attunes a waypoint.
import { survey } from '../core/scout.js';
import { visitedOn } from '../render/survey.js';
import { entranceAt } from '../world/expeditions.js';
import { archiveDoor } from '../world/archive.js';
import { wayhouseList } from '../world/wayhouses.js';
import { DUNGEON_GATE, MAW_GATE, MATRIARCH_DEN } from '../core/constants.js';
import { visitedMainland } from '../render/survey.js';
import { offices } from '../world/states.js';
import { provinces } from '../world/provinces.js';
import { FACTIONS } from '../world/front.js';
import { chartAt } from '../core/scout.js';
import { player } from '../core/state.js';
import { progress } from '../player/progress.js';
import { citadel, wards } from '../world/citadel.js';
import { halls, mouths } from '../world/caves.js';
import { launchPad, islands } from '../world/sky.js';
import { belfryGate } from '../world/relief.js';
import { warrenGate } from '../world/warren.js';
import { hatch } from '../world/works.js';
import { villages } from '../world/coast.js';
import { port, dock, anchorage, landing, wreck, gate, shrines } from '../world/tide.js';
import { arch, throne, watch } from '../world/umbrage.js';
import { passes } from '../world/gloam.js';
import { westLanding } from '../render/skybreakChart.js';
import { waypoints } from '../world/waypoints.js';
import { dens } from '../world/aerie.js';

function trails(chart) {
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
          ? 'Follow the tunnel to the lift back up.'
          : h.kind === 'lake'
            ? 'Look for a passage along the shore.'
            : 'Follow the lit tunnels.',
      ])
      .concat([
        ['The Hollow Archive', archiveDoor, 'Mythic · Enter through the hourglass seal.'],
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
          ['Saltwind ferry', dock, 'Return to the old continent.'],
          ['The Stranded Mercy', anchorage, 'Board the Bellhaven skiff with E.'],
          ...villages.map((h) => [h.name, h, 'Visit the settlement and look for work.']),
          ...shrines.map((h, i) => [
            h.name + ' beacon',
            h,
            progress().bosses.includes('beacon' + i) ? 'Already lit.' : 'Clear its guards, then light the beacon with E.',
          ]),
          ['Pearl Vault', gate, 'Light all three beacons to open the vault.'],
        ];
  if (chart !== 'ground') return [];
  return [
    ['Vesperra ferry', port, 'Take the ferry south of the Drowned Belfry with E.'],
    [
      'Hollowroot Descent',
      mouths.find((m) => m.name === 'Hollowroot Descent') || mouths[0],
      'Enter the Underroads and follow the southern tunnels from the Bone Market.',
    ],
    ...mouths
      .filter((m) => m.tint)
      .map((m) => [m.name + ' lift', m, 'Press E under the light to descend. The old haul road leads to ' + m.destination + '.']),
    ['Nightgate', arch, 'Break the five guards to open the pass. Recommended level 60.'],
    ...passes.map((p, i) => [
      p.name,
      p,
      i === 0
        ? 'Follow the western road through the Gloamspine into the Twilight Marches.'
        : 'Approach from Lumenfall and follow the road south between the peaks.',
    ]),
    ['Sunken Crown', throne, watch.open ? 'Enter the buried throne with E.' : 'Clear the guards at Nightgate.'],
    ...wayhouseList.map((w) => [w.name, w.gate, w.legend]),
    [
      'Skybreak Isle',
      westLanding,
      'From Foxholt, follow the Claw northeast, then cross the causeway. The turquoise ramp leads onto the high bridge.',
    ],
    ['Lantern Warren', warrenGate, 'Go east to wake the wardens. Each victory opens a bridge for the whole party.'],
    ['Cinderclock Works', hatch, 'Enter the lift and power the bridge.'],
    ['Drowned Belfry', belfryGate, 'Walk east through the flooded halls.'],
    ['Verdant Covenant', DUNGEON_GATE, 'Three wings lie beyond the arch.'],
    ['Armored Matriarch', MATRIARCH_DEN, 'Clear the den, then defeat the Ancient One to earn flight.'],
    ['Cleansing Maw', MAW_GATE, 'Gather at the gate to begin the raid.'],
    ...dens.map(({ name, gate, index }) => [
      name,
      gate,
      index === 2 ? 'A dragon sleeps beyond the gate. Enter with E.' : 'Approach the cavern and enter with E.',
    ]),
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
