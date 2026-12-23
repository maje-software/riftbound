// Leaving without a key: whoever walks back into the entrance of a palace, a dungeon or a raid is outside again.
// Going in and the way back behind a fallen boss still take E (player/interact.js).
import { pocketAt } from '../core/constants.js';
import { reporting } from '../core/events.js';
import { player } from '../core/state.js';
import { fights } from '../encounters/fights.js';
import { pressed } from '../encounters/rules.js';
import { courtDoor } from './civic.js';
import { airborne } from './flight.js';
import { present } from './ready.js';

// Most entrances are also where one arrives. So a door only takes those who have been away from it since they came in, since it
// was shut and since somebody fought them on its threshold: nobody is led out by standing still.
const AWAY = 12, // so far beyond its edge
  expected = new WeakMap(); // avatar -> the door that would take it

// The entrance of the place that the current player is in, or nothing while it is shut.
function entrance() {
  const court = courtDoor();
  if (court) return court;
  for (const f of fights()) {
    const door = f.exit?.();
    if (door) return { ...door, f };
  }
}
// Once per tick for every living player, on the host (a guest follows like after any other journey: player.tp).
export function tickDoorway() {
  const door = pocketAt(player.x, player.y) && entrance();
  if (!door) return void expected.delete(player);
  const { x, y, r = 46, half = 0, f, leave } = door,
    beyond = Math.hypot(Math.max(0, Math.abs(player.x - x) - half), player.y - y) - r,
    id = x + ':' + y;
  if (beyond > AWAY) expected.set(player, id);
  else if (beyond >= 0) return;
  else if (pressed()) expected.delete(player);
  else if (expected.get(player) === id && present() && !player.jumpT && !airborne()) reporting(f, null, leave);
}
