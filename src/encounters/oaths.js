// Sunken Crown threshold mechanics. Only the host advances the shared seal; clients see the same progress and shapes.
import { sea, rooms } from '../world/tide.js';
import { clearShapes, shape } from '../combat/shapes.js';
import { asPlayer } from '../core/state.js';
import { announce, burst, fightSfx, gameSfx } from '../core/events.js';

const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) <= r;
// What each oath asks for, in units and seconds. The picture on the floor reads the same numbers.
export const OATH = {
  room: 70, // whoever is this far outside the hall still counts
  crown: 174, // spread apart: the circle in the middle to leave
  apart: 194, // and the room between two players
  hold: 89, // the gold circles
  bell: 85, // the lights to touch in order
  charge: 0.65, // how long the circles must be held
};
export const inHall = (a, room) => near(a, room, room.r + OATH.room);
export function clearOath() {
  Object.assign(sea, { oath: '', clock: 0, charge: 0, marks: 0, steps: 0, need: 0 });
}
// Hand placement also determines the sequence visible on the floor.
export function sealSites() {
  const { x, y } = rooms[sea.stage];
  const points =
    sea.oath === 'mooring'
      ? sea.need > 1
        ? [
            [-195, 0],
            [195, 0],
          ]
        : [[-148, 40]]
      : sea.oath === 'bells'
        ? [
            [-216, 84],
            [0, -164],
            [216, 84],
          ]
        : sea.oath === 'pearl'
          ? [
              [200, -96],
              [-200, -96],
              [0, 204],
            ]
          : [];
  return points.map(([a, b]) => ({ x: x + a, y: y + b }));
}
function status(msg, sound) {
  announce(msg);
  fightSfx(sound);
}
export function tickOath(b, party, dt) {
  const room = rooms[sea.stage];
  const alive = party.filter((o) => inHall(o.avatar, room));
  if (!alive.length) return false;
  if (!sea.oath) {
    const health = b.hp / b.max;
    const next =
      b.index === 3
        ? b.oaths === 1 && health < 0.33
          ? 'pearl'
          : !b.oaths && health < 0.72
            ? 'mooring'
            : ''
        : !b.oaths && health < 0.59
          ? ['mooring', 'bells', 'scatter'][b.index]
          : '';
    if (!next) return false;
    b.oaths = (b.oaths || 0) + 1;
    clearShapes((o) => o.tide === 'rift');
    clearOath();
    sea.oath = next;
    sea.need = Math.min(2, alive.length);
    sea.clock = next === 'scatter' ? 6 : 9;
    b.takes = 0.36;
    b.wind = b.hold = 0;
    b.clock = 1.4;
    status(
      {
        mooring: 'HOLD THE GOLD CIRCLES',
        bells: 'RING THE BELLS IN ORDER',
        scatter: 'SPREAD OUT BEYOND THE CROWN',
        pearl: 'FOLLOW THE PEARL LIGHTS',
      }[next],
      'horn',
    );
  }
  sea.clock = Math.max(0, sea.clock - dt);
  if (sea.oath === 'exposed') {
    sea.text = 'Exposed · +50% damage · ' + Math.ceil(sea.clock) + 's';
    if (sea.clock <= 0) {
      clearOath();
      b.takes = 1;
      sea.text = 'The captain recovers';
    }
    return true;
  }
  sea.need = Math.min(sea.need, alive.length);
  const points = sealSites();
  let done = false;
  if (sea.oath === 'scatter') {
    const ok = alive.every(
      (o) =>
        !near(o.avatar, room, OATH.crown) && alive.every((other) => other === o || !near(o.avatar, other.avatar, OATH.apart)),
    );
    sea.charge = ok ? sea.charge + dt : 0;
    done = sea.charge >= 0.7;
    sea.text = 'Leave the centre · spread apart';
  } else if (sea.oath === 'mooring') {
    sea.marks = points.reduce((mask, h, i) => (alive.some((o) => near(o.avatar, h, OATH.hold)) ? mask | (1 << i) : mask), 0);
    sea.charge = sea.marks === (1 << points.length) - 1 ? sea.charge + dt : 0;
    done = sea.charge >= OATH.charge;
    sea.text = points.length === 1 ? 'Hold the gold circle' : 'Hold both circles together';
  } else {
    const h = points[sea.steps];
    const by = alive.find((o) => near(o.avatar, h, OATH.bell));
    if (by) {
      sea.steps++;
      burst(h.x, h.y, '#96ffe4', 18);
      asPlayer(by, () => gameSfx('heal'));
    }
    done = sea.steps === points.length;
    sea.text = 'Touch the lights in order · ' + sea.steps + ' / ' + points.length;
  }
  sea.text += ' · ' + Math.ceil(sea.clock) + 's';
  if (done) {
    clearOath();
    sea.clock = 4.5;
    sea.oath = 'exposed';
    b.takes = 1.5;
    burst(b.x, b.y, '#8cfdec', 34);
    status('OATH BROKEN · +50% DAMAGE', 'victory');
  } else if (sea.clock <= 0) {
    // Failure leaves a final dodge window. Every player sees the same telegraphs before impact.
    clearOath();
    b.takes = 1;
    b.clock = 2.75;
    sea.text = 'Riptide · run out of the red pools';
    for (const o of alive)
      shape({
        kind: 'pool',
        x: o.avatar.x,
        y: o.avatar.y,
        r: 148,
        delay: 1.5,
        lasts: 3,
        damage: 32,
        share: 0.13,
        tide: 'rift',
        warns: true,
        school: 'abyss',
        color: '#ff6479',
        label: 'RIPTIDE',
      });
    status(sea.text.toUpperCase(), 'horn');
  }
  return true;
}
