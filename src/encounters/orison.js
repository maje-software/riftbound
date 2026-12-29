// The three frames act independently in Annihilation. Only the host picks a program and locks its targets.
import { POCKETS } from '../core/constants.js';
import { simRng } from '../core/seed.js';
import { state } from '../core/state.js';
import { orbit, gap, roomAt } from '../world/helix.js';
import { systems, programs } from '../world/orison.js';

const tau = Math.PI * 2;
const bearing = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);
const point = ({ x, y }) => ({ x, y });
const pick = (arr) => arr[Math.floor(simRng() * arr.length)];
const turns = () => simRng() * tau;
const inside = (c, p, margin = 105) => (gap(c, p) < c.r - margin ? p : orbit(c, bearing(c, p), c.r - margin));

// Cooldowns, shuffled decks and old player positions stay on the host. A new chassis never inherits an old attack.
const controllers = new WeakMap();
function controller(e) {
  let brain = controllers.get(e);
  if (brain?.phase === e.phase) return brain;
  for (const { key } of systems) e[key] = null;
  const now = state.time;
  brain = {
    phase: e.phase,
    next: [0, 1, 2, 3].map((i) => now + (e.phase === 0 ? 1.15 : e.phase === 3 ? 0.22 + i * 0.19 : 0.35)),
    decks: systems.map(() => []),
    memory: [],
    last: [],
    rush: null,
  };
  controllers.set(e, brain);
  return brain;
}

function choose(brain, i) {
  const bag = brain.decks[i];
  if (!bag.length) {
    for (let j = 0; j < programs[i].length; j++) bag.push(j);
    for (let j = bag.length - 1; j > 0; j--) {
      const k = Math.floor(simRng() * (j + 1));
      [bag[j], bag[k]] = [bag[k], bag[j]];
    }
    const last = bag.length - 1;
    if (bag[last] === brain.last[i]) [bag[0], bag[last]] = [bag[last], bag[0]];
  }
  return (brain.last[i] = bag.pop());
}

// All footprints are immutable once announced, even when the boss lunges or a marked player moves.
function fireSystem(e, targets, i, brain, sound, cast) {
  const c = roomAt(),
    q = pick(targets),
    rack = systems[i],
    pattern = choose(brain, i);
  const dir = bearing(e, q),
    side = simRng() < 0.5 ? -1 : 1,
    a = turns();
  const now = state.time;
  const order = { at: now, pattern, dir, side, x: e.x, y: e.y };
  e[rack.key] = order;
  e.casts++;
  sound(rack.sound);
  const power = e.critical ? 0.46 : e.phase === 3 ? 0.41 : 0.37;
  const school = ['archive', 'kiln', 'winter', 'abyss'][i];
  let slot = 0;
  const fire = (from, kind, after, opts) => {
    cast(e, {
      share: power,
      label: programs[i][pattern],
      x: from.x,
      y: from.y,
      kind,
      delay: rack.wind + after,
      school,
      color: rack.color,
      emitter: i,
      salvoIndex: slot++,
      ...opts,
    });
  };
  const line = (from, angle, after = 0, half = 43, len = 2170) => fire(from, 'line', after, { a: angle, half, len });
  const strike = (at, after = 0, r = 146) => fire(inside(c, at, 25), 'circle', after, { r });
  const burn = (at, after) => fire(inside(c, at), 'pool', after, { r: 118, lasts: 4.3, share: 0.23 });
  const ring = (at, after, r0, r) => fire(at, 'donut', after, { r0, r });
  const beam = (at, angle, after, spin, lasts = 2.55) => fire(at, 'beam', after, { a: angle, len: 2110, half: 30, spin, lasts });
  const wave = (at, after, angle, speed = 568) =>
    fire(at, 'wave', after, {
      gaps: [angle, angle + Math.PI],
      gap: 0.34,
      speed,
      width: 59,
      until: Math.ceil(c.r + gap(c, at) + 60),
      lowPulse: true,
    });
  const gate = (angle, after, offset, drift) =>
    fire(c, 'gate', after, {
      a: angle,
      reach: c.r,
      span: c.r,
      half: 40,
      offset,
      drift,
      gap: 127,
      lasts: 2.23,
    });
  const blades = (at, after, count, reach, spin) => fire(at, 'blades', after, { a, reach, count, spin, radius: 47, lasts: 2.16 });
  const broadside = (at, angle, after, width) => fire(at, 'cone', after, { a: angle, w: width, r: 735 });
  const cross = (at, angle, after) => {
    for (const s of [-1, 1]) {
      const u = angle + s * 0.79;
      // A cut starting beyond the south wall belongs to another instance and cannot hit its own mark.
      // Shorten the lead-in along the beam, preserving the marked point, direction and far end.
      const south = POCKETS.helix.bottom - 1 - at.y;
      const back = Math.sin(u) < 0 ? Math.min(1010, south / -Math.sin(u)) : 1010;
      line(orbit(at, u + Math.PI, back), u, after + (s + 1) * 0.095, 50, back + 1010);
    }
  };
  const flurry = (at, count, radius, skip, spacing) => {
    for (let j = 0; j < count; j++)
      if (j !== skip) strike(orbit(at, a + (side * j * tau) / count, radius), j * spacing, Math.min(211, radius * 0.5));
  };
  const rush = () => {
    // Travel along the warned stripe. The endpoint stays inside the arena even if the target hugs the rim.
    const end = inside(c, orbit(q, dir, 265), 140);
    const angle = bearing(e, end),
      distance = gap(e, end);
    line(e, angle, 0, 96, distance + 68);
    strike(end, 0.26, 209);
    order.toX = end.x;
    order.toY = end.y;
    brain.rush = { start: now + rack.wind, end, origin: point(e) };
  };

  if (i === 0) {
    switch (pattern) {
      case 0: // A real dash followed by a cut back down the same lane.
        rush();
        cross({ x: order.toX, y: order.toY }, dir, 0.52);
        break;
      case 1:
        broadside(e, dir - 0.54 * side, 0, 0.92);
        broadside(e, dir + 0.61 * side, 0.31, 0.96);
        line(e, dir, 0.68, 98);
        blades(q, 0.61, 3, 366, side * 2.39);
        break;
      case 2:
        for (let j = -3; j <= 3; j++) line(e, dir + j * 0.235, 0.07 * Math.abs(j), 32);
        for (const p of targets) for (let j = 0; j < 4; j++) strike(orbit(p, a, j * 137), 0.28 + j * 0.22, 111 + j * 9);
        break;
      case 3:
        blades(e, 0, 6, 685, side * 3.42);
        ring(e, 0.39, 209, 617);
        strike(e, 0.91, 223);
        break;
      case 4: {
        // Mirrored swords return to the last sampled positions after the current marks.
        const memory = brain.memory.length ? brain.memory : targets.map((p) => orbit(c, bearing(p, c), gap(p, c)));
        for (const p of targets) cross(p, dir, 0);
        for (const p of memory) cross(p, dir + Math.PI / 4, 0.64);
        break;
      }
      case 5:
        for (let j = 0; j < 3; j++) broadside(e, dir + (side * j * tau) / 3, j * 0.28, 1.07);
        for (const p of targets) strike(p, 0.86, 172);
        break;
    }
    brain.memory = targets.map(point);
  } else if (i === 1) {
    switch (pattern) {
      case 0:
        for (const p of targets) {
          strike(p, 0, 174);
          for (let j = 1; j <= 4; j++) strike(orbit(p, dir + side * 0.38 * j, 119 * j), 0.17 * j, 129 + j * 9);
          burn(p, 0.73);
        }
        break;
      case 1:
        flurry(c, 8, 450, Math.floor(simRng() * 8), 0.056);
        ring(c, 0.79, 326, c.r + 20);
        strike(c, 1.42, 359);
        break;
      case 2:
        gate(a, 0, side * 146, -side * 226);
        gate(a + Math.PI * 0.5, 0.41, -side * 118, side * 253);
        for (const p of targets) burn(p, 0.32);
        break;
      case 3:
        // Every other rail fires first, then the gaps light up in reverse order.
        for (let j = -4; j <= 4; j++) {
          const root = orbit(orbit(c, dir + Math.PI, c.r), dir + Math.PI * 0.5, j * 217);
          line(root, dir, j % 2 === 0 ? 0 : 0.53, 86);
        }
        wave(e, 0.42, dir);
        break;
      case 4:
        for (let j = -1; j <= 1; j++) {
          const yaw = dir + j * 0.71;
          for (let k = 0; k < 6; k++) strike(orbit(e, yaw, 128 + 171 * k), k * 0.14 + Math.abs(j) * 0.16, 114 + k * 9);
        }
        break;
      case 5:
        strike(q, 0, 213);
        flurry(c, 11, 775, -1, 0.059);
        for (const p of targets) ring(p, 0.82, 168, 492);
        break;
    }
  } else if (i === 2) {
    switch (pattern) {
      case 0:
        for (let j = 0; j < 4; j++) beam(c, a + (j * tau) / 4, 0.055 * j, side * 1.31);
        wave(e, 0.37, dir);
        break;
      case 1:
        for (const s of [-1, 1]) {
          const tower = orbit(c, a + (s * Math.PI) / 2, 554);
          beam(tower, bearing(tower, q), (s + 1) * 0.13, s * 1.15);
          blades(tower, 0.57, 3, 359, -s * 2.36);
        }
        break;
      case 2:
        for (let j = 0; j < 3; j++) wave(j === 1 ? c : e, j * 0.44, dir + side * j * 0.92, 535 + 53 * j);
        for (const p of targets) strike(p, 0.32, 165);
        break;
      case 3:
        for (let j = 0; j < 5; j++) {
          const post = orbit(c, a + (j * tau) / 5, 892);
          beam(post, bearing(post, q) - side * 0.34, 0.11 * j, side * 0.76, 1.95);
        }
        break;
      case 4:
        for (const p of targets) {
          for (let j = 0; j < 5; j++) strike(orbit(p, a + (side * j * tau) / 5, 205), j * 0.107, 119);
          strike(p, 0.69, 152);
        }
        break;
      case 5:
        blades(c, 0, 8, 912, side * 3.95);
        blades(e, 0.45, 4, 534, -side * 2.65);
        ring(c, 0.79, 390, 685);
        break;
    }
  } else {
    // The last tenth of the reactor has its own clock, even while all three frames fire.
    switch (pattern) {
      case 0:
        ring(c, 0, 690, c.r + 23);
        ring(c, 0.38, 344, 704);
        strike(c, 0.76, 362);
        wave(c, 0.92, a, 677);
        break;
      case 1:
        for (const p of [...targets, ...brain.memory]) {
          strike(p, 0, 177);
          blades(p, 0.33, 3, 262, side * 2.6);
        }
        break;
      case 2:
        for (let j = 0; j < 3; j++) beam(e, a + (j * tau) / 3, 0, -side * 1.73, 2.2);
        gate(a, 0.35, 0, -side * 255);
        break;
    }
  }
  // A different axis of pressure between primary blows, including during the first three forms.
  if (e.phase !== 3) {
    if (i === 0) blades(c, 0.8, 4, 843, -side * 2.42);
    if (i === 1) wave(c, 0.76, a, 511);
    if (i === 2) for (const p of targets) burn(p, 0.84);
  }
}

// Each lane schedules from its own last cast. A shift resets the clocks, never a sibling weapon.
export function driveOrison(e, targets, dt, sound, walk, cast) {
  const brain = controller(e),
    now = state.time,
    c = roomAt(),
    p = targets[0];
  const last = e.phase === 3;
  const pace = e.critical ? 0.78 : 1;
  const rush = brain.rush;
  if (rush) {
    const u = Math.min(1, Math.max(0, (now - rush.start) / 0.26));
    const f = u * u * (3 - 2 * u);
    e.x = rush.origin.x + (rush.end.x - rush.origin.x) * f;
    e.y = rush.origin.y + (rush.end.y - rush.origin.y) * f;
    if (u >= 1) brain.rush = null;
  } else if (e.phase === 0) {
    if (gap(e, p) > 164) walk(e, p, dt, 247);
  } else if (e.phase === 1) {
    walk(e, orbit(c, e.seed + e.anim * 0.27, 246), dt, 114);
  } else {
    const place = orbit(c, e.anim * (last ? 0.64 : 0.84) + e.seed, 345 + 110 * Math.sin(1.3 * e.anim));
    walk(e, place, dt, last ? 296 : 381);
  }
  e.face = bearing(e, p);
  for (let i = 0; i < 4; i++) {
    if ((i === 3 ? !e.critical : !last && i !== e.phase) || now < brain.next[i]) continue;
    fireSystem(e, targets, i, brain, sound, cast);
    const period = last ? [1.46, 1.83, 1.64, 2.28][i] : [1.43, 1.71, 1.54][i];
    brain.next[i] = now + pace * (period + 0.26 * simRng());
  }
}
