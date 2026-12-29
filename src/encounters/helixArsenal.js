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
      delay,
      color,
      school: color === gold ? 'kiln' : color === ice ? 'winter' : color === red ? 'archive' : 'void',
      share: e.boss ? (fury ? 0.4 : 0.32) : 0.145,
      ...opts,
    });
  function line(at, dir, delay, label = 'Rail strike', width = 34) {
    fire(at, label, 'line', delay, red, { a: dir, len: e.boss ? 2150 : 1000, half: width });
  }
  function lance(at, dir, spin, delay, color = ice) {
    fire(at, 'Ionic shear', 'beam', delay, color, { a: dir, len: 1740, spin, lasts: 3.35, half: 28 });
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
  function chase() {
    for (const q of targets) {
      const dir = angle();
      for (let j = 0; j < 4; j++) mark(orbit(q, dir, j * 126), 0.92 + j * 0.34, 103 + j * 12);
    }
  }
  function barrage() {
    for (let j = -2; j <= 2; j++) line(e, aim + j * 0.23, 0.95 + 0.12 * Math.abs(j), 'Scissor fan');
    if (fury || n % 2) chase();
  }
  function siege() {
    for (let j = 0; j < 8; j++) {
      const dir = a + (j * tau) / 8;
      if (j !== n % 8) mark(orbit(c, dir, 450), 1.24 + 0.09 * j, 211);
    }
    fire(c, 'Bunker buster', 'donut', 2.5, gold, { r0: 305, r: c.r + 80 });
    if (n % 2 === 0) jaws(p, aim, 1.5);
  }
  function seraph() {
    star(c, a, 4, 0.99, sign * 0.91);
    ripple(e, 1.57, aim);
    if (fury) saw(p, 2.35, 3);
  }
  e.face = aim;
  e.flash = 0.65;
  if (e.model === 6 && (e.phase >= 2 || n % 3 === 1)) sound('helix-arc');
  sound(e.boss ? (n % 2 ? 'helix-laser' : 'helix-slam') : 'helix-drone');
  switch (e.model) {
    case 0: {
      barrage();
      if (n % 2 === 0) {
        const dir = aim + 0.18 * sign;
        line(e, dir, 1.45, 'Afterburner', 85);
        e.rush = 1.46;
        e.heading = dir;
      }
      if (fury) star(c, a, 3, 1.54, sign * 0.72);
      break;
    }
    case 1:
      if (n % 3 === 0) siege();
      else {
        targets.forEach((q) => pool(q, 1.45));
        fire(e, 'Blast door', 'cone', 1.18, gold, { a: aim, w: 1.06, r: 740 });
        ripple(e, 1.7, a);
      }
      if (fury) jaws(c, a, 2);
      break;
    case 2: {
      const dir = e.twin ? 1 : -1;
      lance(e, aim - 0.65 * dir, dir * 0.68, 1.25, e.twin ? violet : ice);
      if (n % 2 === 0 || e.enraged) jaws(p, aim + Math.PI / 2, 1.4);
      if (e.enraged) star(c, a, 3, 1.8, dir);
      break;
    }
    case 3:
      for (let j = 0; j < 3; j++) ripple(j === 1 ? c : e, 0.73 + j * 0.75, a + j * 0.6);
      if (n % 2) star(c, a, 3, 1.8, sign * 0.67);
      else for (const q of targets) saw(q, 1.34, 3);
      break;
    case 4:
      if (n % 3 === 1) reinforce(9);
      for (let j = 0; j < 6; j++) pool(orbit(c, a + (j * tau) / 6, 277 + simRng() * 309), 1.1 + j * 0.22);
      chase();
      if (fury) saw(e, 1.28);
      break;
    case 5:
      // Cache positions, then repeat the previous cast from that abandoned timeline.
      for (const echo of e.echoes || []) {
        saw(echo, 0.9, 3);
        mark(echo, 3.9, 240);
      }
      e.echoes = targets.map((q) => ({ x: q.x, y: q.y }));
      for (const q of targets) {
        mark(q, 1.05, 180);
        jaws(q, a, 2.05);
      }
      if (fury) ripple(c, 1.3, a);
      break;
    case 6:
      if (e.phase === 0 || e.phase === 3) barrage();
      if (e.phase === 1 || e.phase === 3) siege();
      if (e.phase >= 2) seraph();
      if (e.phase === 0) saw(e, 1.45, 5);
      if (e.phase === 1) for (const q of targets) pool(q, 1.35);
      if (e.phase === 3) {
        if (simRng() < 0.5) jaws(c, a + 1.57, 2.45);
        else star(orbit(c, a, 422), aim, 3, 2.4, -sign * 0.91);
        if (e.critical) for (const q of targets) mark(q, 2.7, 250);
      }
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
