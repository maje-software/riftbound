// Patterns for each machine. Only the host chooses targets, spin, branches and delayed copies.
import { simRng } from '../core/seed.js';
import { orbit, roomAt, gap } from '../world/helix.js';

const tau = Math.PI * 2,
  angle = () => simRng() * tau;
const turn = () => (simRng() < 0.5 ? -1 : 1);
export function salvo(e, targets, cast, sound, reinforce) {
  const c = roomAt(),
    p = targets[Math.floor(simRng() * targets.length)];
  const aim = Math.atan2(p.y - e.y, p.x - e.x),
    a = angle(),
    sign = turn(),
    n = ++e.casts;
  const red = '#ff5070',
    ice = '#65edff',
    gold = '#ffbd44',
    violet = '#d289ff';
  const fury = e.hp < e.max * 0.4;
  const fire = (at, label, kind, delay, color, opts) =>
    cast({
      x: at.x,
      y: at.y,
      kind,
      label,
      delay: e.boss ? delay : delay * 0.82,
      color,
      school: color === gold ? 'kiln' : color === ice ? 'winter' : color === red ? 'archive' : 'void',
      ...opts,
      share: e.boss ? (opts.share ?? (fury ? 0.4 : 0.32)) * 1.15 : 0.19,
    });
  function line(at, dir, delay, label = 'Rail strike', width = 34) {
    fire(at, label, 'line', delay, red, { a: dir, len: e.boss ? 2150 : 1000, half: width });
  }
  function lance(at, dir, spin, delay) {
    fire(at, 'Solar spindle', 'beam', delay, gold, { a: dir, len: 1740, spin, lasts: 3.35, half: 28 });
  }
  function star(at, dir, count, delay, spin) {
    for (let j = 0; j < count; j++) lance(at, dir + (tau * j) / count, spin, delay + 0.07 * j);
  }
  const mark = (at, t, r = 130) => fire(at, 'Impact forecast', 'circle', t, gold, { r });
  function ripple(at, t, dir) {
    fire(at, 'Resonance', 'wave', t, ice, {
      speed: 355,
      width: 47,
      until: 1690,
      gaps: [dir, dir + Math.PI],
      gap: 0.36,
      lowPulse: true,
    });
  }
  function jaws(at, dir, t) {
    fire(at, 'Compression', 'gate', t, red, {
      a: dir,
      reach: 720,
      span: 850,
      half: 38,
      gap: 113,
      offset: turn() * 136,
      drift: turn() * 110,
      lasts: 2.7,
    });
  }
  function saw(at, t, count = 4) {
    fire(at, 'Molecular saw', 'blades', t, gold, { a, spin: sign * 2.1, reach: 440, count, radius: 40, lasts: 3 });
  }
  function pool(at, t) {
    fire(at, 'Liquid tungsten', 'pool', t, violet, { r: 128, lasts: 6, share: 0.19 });
  }
  function siege() {
    for (let j = 0; j < 8; j++) {
      const dir = a + (j * tau) / 8;
      if (j !== n % 8) mark(orbit(c, dir, 450), 1.24 + 0.09 * j, 211);
    }
    fire(c, 'Bunker buster', 'donut', 2.5, gold, { r0: 305, r: c.r + 80 });
  }
  e.face = aim;
  e.flash = 0.65;
  sound(e.boss ? (n % 2 ? 'helix-laser' : 'helix-slam') : 'helix-drone');
  switch (e.model) {
    case 0: {
      // Kestrel telegraphs its entire flight path with a fan of strafing lines.
      const span = fury ? 3 : 2;
      for (let j = -span; j <= span; j++) line(e, aim + j * 0.23, 0.95 + 0.12 * Math.abs(j), 'Scissor fan');
      if (n % 2 === 0) {
        const dir = aim + 0.18 * sign;
        line(e, dir, 1.45, 'Afterburner', 85);
        e.rush = 1.46;
        e.heading = dir;
      }
      break;
    }
    case 1:
      if (n % 3 === 0) siege();
      else {
        targets.forEach((q) => pool(q, 1.45));
        fire(e, 'Blast door', 'cone', 1.18, gold, { a: aim, w: 1.06, r: 740 });
      }
      break;
    case 2: {
      // Lux radiates outwards. Umbra sweeps inwards from the edge of a moving gap.
      if (e.twin) {
        jaws(p, aim + Math.PI / 2, 1.4);
        if (e.enraged) jaws(p, aim, 2.45);
      } else star(e, aim, e.enraged ? 5 : 3, 1.25, sign * 0.68);
      break;
    }
    case 3:
      for (let j = 0; j < 3; j++) ripple(j === 1 ? c : e, 0.73 + j * 0.75, a + j * 0.6);
      break;
    case 4:
      if (n % 3 === 1) reinforce(9);
      // A seed sprouts from the marked location, then flowers in an opening spiral.
      fire(p, 'Seedburst', 'circle', 1.1, '#54f79c', { r: 113 });
      for (let j = 0; j < (fury ? 9 : 6); j++) {
        const bud = orbit(p, a + sign * j * 2.4, 160 + j * 44);
        if (gap(c, bud) < c.r) fire(bud, 'Vine bloom', 'pool', 1.5 + j * 0.21, '#54f79c', { r: 91, lasts: 4, share: 0.19 });
      }
      break;
    case 5:
      // Cache positions, then repeat the previous cast from that abandoned timeline.
      for (const echo of e.echoes || []) {
        saw(echo, 0.9, 3);
        mark(echo, 3.9, 240);
      }
      e.echoes = targets.map((q) => ({ x: q.x, y: q.y }));
      for (const q of targets) mark(q, 1.05, 180);
      break;
    case 7:
      if (gap(e, p) < 168) fire(e, 'Rivet punch', 'cone', 0.69, gold, { a: aim, w: 1.28, r: 182 });
      else mark(p, 1.35, 79);
      break;
    case 8:
      line(e, aim, 1.16, 'Needle driver', 23);
      break;
    case 9:
      mark(p, 1.27, 90);
      break;
  }
}
