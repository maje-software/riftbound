// The Black Altar. Fixed steps keep the replay and live inputs on the same combat clock.
export const spells = ['Soulbolt', 'Bone Graves', 'Raise Dead', 'Soul Harvest', 'Grave Pact', 'The Unburied'];
export const hints = [
  'Fire a seeking soul. Hold to repeat.',
  'Drive bone spears up through NULL.',
  'Call two skeletons to your side.',
  'Drain life from NULL and heal 22 health.',
  'Slip away from harm and summon a wraith.',
  'Raise five champions. Their strikes restore health.',
];
export const cooldown = [0.8, 4.5, 8, 6.5, 7, 21];
export const phaseNames = ['', 'The Awakening', 'Event Horizon', 'Last Singularity'];
export const life = 820,
  dt = 1 / 120;
const { min, max, abs, sin, PI } = Math;
const clamp = (x, l = 0, h = 1) => min(h, max(l, x));
export function begin(emit = () => {}, demo = false) {
  return {
    emit,
    demo,
    t: 0,
    hp: 100,
    bhp: life,
    x: 282,
    y: 536,
    bx: 969,
    by: 537,
    phase: 1,
    cd: [0, 0, 0, 0, 0, 10],
    evade: 0,
    inv: 0,
    roll: 0,
    run: 0,
    stride: 0,
    vel: 0,
    cast: null,
    queue: null,
    attack: null,
    next: 1.55,
    sequence: 0,
    phaseTime: -10,
    hit: 0,
    bhit: 0,
    fx: [],
    strikes: [],
    pets: [],
    end: 0,
    walk: 0,
    travel: 0,
    action: '',
    actionTime: 0,
    auto: 0,
    stage: 0,
    events: [],
    fray: 0,
  };
}
export function input(s, id) {
  if (s.end) return;
  if (id === 'dodge') {
    if (!s.evade) {
      s.evade = 1.55;
      s.inv = 0.48;
      s.roll = 0.43;
      s.emit('pact', 0.46, 1.42, -0.38);
      s.travel = s.vel > 2 ? 1 : s.vel < -2 ? -1 : s.x > 340 ? -1 : 1;
      effect(s, 'dust', s.x, s.y, 0.54);
    }
  } else if (id >= 0 && id <= 5 && s.cd[id] < 0.22) {
    s.queue = { slot: +id, expires: s.t + 1.05 };
  }
}
function effect(s, type, x, y, len, arg = 0) {
  s.fx.push({ type, x, y, len, arg, start: s.t });
}
function strike(s, n, direct = true) {
  if (s.end) return;
  s.bhp = max(0, s.bhp - n);
  s.bhit = max(s.bhit, direct ? 0.54 : 0.16);
  if (direct) {
    s.emit('strike', 0.57, 0.93 + sin(s.t * 5) * 0.09, 0.42);
    effect(s, 'impact', s.bx - 30, s.by - 200, 0.44);
  }
  if (!s.bhp) {
    s.end = s.t;
    s.attack = null;
    s.emit('shatter', 1, 0.96, 0.3);
    s.events.push([s.t, 'down', s.hp]);
    effect(s, 'fall', s.bx - 30, s.by - 200, 2.22);
  } else if (s.bhp <= life * (s.phase === 1 ? 0.65 : 0.3) && s.phase < 3) {
    s.phase++;
    s.phaseTime = s.t;
    s.emit('phase', 0.83, 1 + (s.phase - 2) * 0.09, 0.48);
    s.events.push([s.t, 'phase', s.phase]);
  }
}
function harm(s, n) {
  if (s.inv > 0) {
    effect(s, 'evaded', s.x, s.y - 16, 0.62);
    return;
  }
  s.hp = max(0, s.hp - n);
  s.hit = 0.84;
  s.emit('hurt', 0.84, 0.98, -0.48);
  s.events.push([s.t, 'hurt', n]);
  if (!s.hp) {
    s.end = s.t;
    s.attack = null;
  }
}
function raise(s, count, kind) {
  for (let i = 0; i < count; i++) {
    const row = kind === 'champion' ? [0, -1, 2, -2, 1][i] : kind === 'wraith' ? -0.32 : i ? 1.55 : -1.5;
    const x = s.x + 122 + row * 21,
      y = s.y + row * 23;
    s.pets.push({
      start: s.t + i * 0.112,
      x,
      y,
      from: x,
      index: i,
      kind,
      dx: s.bx - 146 - abs(row) * 44 + (kind === 'wraith' ? 60 : 0),
      next: 1.38 + i * 0.21,
      attack: -1,
      lasting: kind === 'wraith' ? 3.3 : kind === 'champion' ? 4.2 : 5.2,
    });
  }
}
function release(s, id) {
  s.emit(
    ['soul', 'grave', 'raise', 'harvest', 'pact', 'legion'][id],
    id === 0 ? 0.75 : 0.95,
    1 + sin(s.t * 3) * 0.036,
    -0.22,
  );
  s.events.push([s.t, spells[id], s.bhp]);
  const fx = s.bx - 31,
    fy = s.by - 201;
  switch (id) {
    case 0: {
      const len = (fx - s.x - 126) / 1180;
      effect(s, 'bolt', s.x + 127, s.y - 236, len);
      s.strikes.push({ at: s.t + len, n: 23 });
      break;
    }
    case 1:
      effect(s, 'bone', fx, 535, 1.24);
      s.strikes.push({ at: s.t + 0.26, n: 66 });
      break;
    case 2:
      raise(s, 2, 'guard');
      break;
    case 3:
      effect(s, 'siphon', fx, fy, 0.74);
      s.strikes.push({ at: s.t + 0.32, n: 29, heal: 22 });
      break;
    case 4:
      raise(s, 1, 'wraith');
      s.inv = 1.4;
      effect(s, 'veil', s.x, s.y, 1.4);
      break;
    case 5:
      raise(s, 5, 'champion');
      break;
  }
}
export function gap(s) {
  const a = s.attack;
  // Opposing arc breaks revolve in the same projected floor plane as the expanding ring.
  const phi = 0.34 + 0.0029 * (s.x - 275) + 0.0032 * (s.y - 536) + a.age * 1.53;
  return abs(sin(phi)) < 0.22;
}
function hazard(s, move) {
  if (!s.attack && s.t >= s.next) {
    const ring = s.sequence++ % 2 === 1;
    const duration = ring ? 1.24 - 0.13 * s.phase : 2.49 - 0.18 * s.phase;
    s.attack = { ring, age: 0, x: clamp(s.x + 0.28 * s.vel, 133, 650), y: s.y, duration, r: 0, resolved: false };
    s.emit(ring ? 'ring' : 'well', 0.88, ring ? 1 : 1.08, -0.03);
  }
  const a = s.attack;
  if (!a) return;
  a.age += dt;
  if (a.ring) {
    a.r = max(0, (a.age - a.duration) * (518 + 48 * s.phase));
    const dist = Math.hypot(s.bx - s.x, (s.by - s.y) * 4);
    if (!a.resolved && a.r >= dist - 8) {
      a.resolved = true;
      if (!gap(s)) harm(s, 22 + s.phase * 3);
      else effect(s, 'evaded', s.x, s.y - 16, 0.62);
    }
    if (a.r > 1070) {
      s.attack = null;
      s.next = s.t + 0.95 - 0.19 * s.phase;
    }
  } else {
    if (a.age > a.duration * 0.44 && a.age < a.duration && s.inv === 0) {
      const pull = clamp((a.x - s.x) / 155, -1, 1);
      s.x += (move ? 0.48 : 1) * pull * dt * (110 + 14 * s.phase);
    }
    if (!a.resolved && a.age >= a.duration) {
      a.resolved = true;
      s.emit('collapse', 0.93, 0.98, -0.25);
      effect(s, 'implosion', a.x, a.y, 0.77);
      if (abs(s.x - a.x) < 109 + 6 * s.phase) harm(s, 27 + 4 * s.phase);
    }
    if (a.age > a.duration + 0.49) {
      s.attack = null;
      s.next = s.t + 0.77 - 0.17 * s.phase;
    }
  }
}
const script = [
  [1.23, 0],
  [2.05, 2],
  [3.16, 0],
  [4, 1],
  [5.02, 0],
  [5.86, 4],
  [6.94, 0],
  [7.76, 3],
  [8.79, 0],
  [9.62, 1],
  [10.66, 2],
  [11.73, 0],
  [12.57, 0],
  [13.39, 4],
  [14.43, 1],
  [15.49, 5],
  [16.55, 3],
  [17.62, 0],
  [18.45, 0],
  [19.31, 1],
  [20.4, 0],
  [21.22, 0],
  [22.05, 0],
  [22.88, 0],
];
function autoplay(s) {
  while (script[s.auto] && s.t >= script[s.auto][0]) input(s, script[s.auto++][1]);
  const a = s.attack;
  if (!a) return 0;
  if (a.ring) {
    if (!a.resolved && a.r > s.bx - s.x - 87 && s.inv === 0) input(s, 'dodge');
  } else if (s.sequence !== 3 && a.age > 0.66 && a.age < 1.81) {
    const sign = a.x <= 305 ? 1 : -1;
    if ((s.x - a.x) * sign < 231) return sign;
  }
  return 0;
}
export function tick(s, move = 0, fire = false) {
  s.t += dt;
  s.hit = max(0, s.hit - 3 * dt);
  s.bhit = max(0, s.bhit - 3 * dt);
  s.fx = s.fx.filter((e) => s.t - e.start < e.len);
  if (s.end) {
    s.run = max(0, s.run - 6 * dt);
    s.roll = 0;
    s.inv = 0;
    s.cast = null;
    return;
  }
  if (s.demo) move = autoplay(s);
  s.cd = s.cd.map((c) => max(0, c - dt));
  s.evade = max(0, s.evade - dt);
  s.inv = max(0, s.inv - dt);
  s.roll = max(0, s.roll - dt);
  s.vel += (move * 244 - s.vel) * dt * 14;
  s.x = clamp(s.x + dt * (s.vel + (s.roll ? s.travel * 295 * sin((PI * s.roll) / 0.43) : 0)), 194, 615);
  s.run += (abs(s.vel) / 244 - s.run) * dt * 12;
  s.stride += s.vel * dt * 0.056;
  if (s.run > 0.4 && s.walk < s.t) {
    s.emit('pace', 0.39, 1 + 0.09 * sin(s.t * 5), -0.37);
    s.walk = s.t + 0.26;
  }
  if (s.cast) {
    const c = s.cast,
      age = s.t - c.start;
    if (!c.sent && age >= (c.id ? 0.46 : 0.3)) {
      c.sent = true;
      release(s, c.id);
    }
    if (age >= (c.id ? 0.99 : 0.76)) s.cast = null;
  }
  if (s.queue?.expires < s.t) s.queue = null;
  if (!s.cast) {
    const slot = s.queue?.slot ?? (fire ? 0 : -1);
    if (slot !== -1 && !s.cd[slot]) {
      s.queue = null;
      s.cast = { id: slot, start: s.t, sent: false };
      s.cd[slot] = cooldown[slot];
      s.action = spells[slot];
      s.actionTime = s.t;
    }
  }
  for (const p of s.pets) {
    const a = s.t - p.start;
    if (a < 0) continue;
    p.x = p.from + (p.dx - p.from) * clamp((a - 0.32) / 0.92);
    if (a >= p.next) {
      p.attack = s.t;
      p.next += 1.19;
      const champion = p.kind === 'champion';
      s.strikes.push({
        at: s.t + 0.27,
        n: champion ? 8 : p.kind === 'wraith' ? 13 : 7,
        pet: p,
        heal: champion ? 1 : 0,
      });
    }
  }
  s.pets = s.pets.filter((p) => s.t - p.start < p.lasting);
  for (const v of s.strikes) {
    if (v.at > s.t || s.end) continue;
    if (v.pet) {
      effect(s, 'cut', v.pet.x + 70, v.pet.y - 87, 0.33);
      s.emit('strike', 0.2, 1.44, 0.39);
    }
    strike(s, v.n, !v.pet);
    if (v.heal && s.hp < 100) {
      s.hp = min(100, s.hp + v.heal);
      if (v.heal > 1) effect(s, 'heal', s.x, s.y - 14, 0.7);
    }
  }
  s.strikes = s.strikes.filter((v) => v.at > s.t);
  if (!s.end) hazard(s, move);
  s.x = clamp(s.x, 194, 615);
}
