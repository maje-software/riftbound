// Battlefields, military companies, tactical signals and the timed flight of enemy broadsides.
import { state } from '../core/state.js';
import { war } from '../encounters/war.js';
import { SWING } from '../enemies/companies.js';
import { BURST, FLIGHT, bridgeOpen, captureRadius, disputes, disputeState, highTide } from '../world/disputes.js';
import { ctx as g, inView } from './canvas.js';
import { motion, boots, longbow } from './foeRig.js';
import { at, art, box, circle, dusk, fade, line, lords, pearl, plate, sat, seal, shine, tau } from './battlePaint.js';
import { battleLand } from './bellwake.js';
import { convoyCarts } from './convoy.js';
import { invasion } from './landing.js';
import { bastion, battery, command, landingMarker, refuge, sluice } from './artillery.js';

const { sin, cos, PI } = Math;
const wait = (at) => Math.max(0, Math.ceil(at - state.time));
const ready = (name, seconds) => name + (seconds > 0 ? ' · ' + seconds + 's' : '');

function focus(field, ds) {
  const isle = field.id === 'isle',
    side = ds.planted || ds.owner || 'neutral',
    f = lords[side];
  g.save();
  g.translate(field.x, field.y);
  if (!isle) {
    g.beginPath();
    g.rect(-220, -124, 440, 248);
    g.clip();
  }
  const r = captureRadius;
  circle(0, 0, r, r, f.shade + '24', 0, '#261d3285', 6);
  circle(0, 0, r, r, null, 0, f.edge + 'ce', 2.5);
  circle(0, 0, r - 10, r - 10, null, 0, f.bright + '85', 1);
  for (let k = 0; k < 32; k++) {
    g.rotate(tau / 32);
    if (!(k % 4)) at(0, r, 1, 0, () => art('M0 -18L7 -4L0 9L-7 -4Z', f.cloth, f.bright, 1.8));
    else line(f.edge, 2, 0, r - 10, 0, r - 2);
  }
  circle(0, 0, 27, 26, '#1f203454', 0, f.edge + '99', 2);
  seal(side, 0, 0, 1.35, f.bright + '9c');
  if (ds.planted) {
    const span = (state.time * 0.57) % 1;
    g.globalAlpha *= 1 - span;
    circle(0, 0, 27 + span * (r - 27), 27 + span * (r - 27), null, 0, f.bright, 4);
  }
  g.restore();
}
function escortSeal(b, ds) {
  const open = bridgeOpen(b.index);
  const remaining = wait(ds.flowUntil);
  if (!open) {
    plate('Flooded · Drains in ' + remaining + 's', b.x, b.y - 70, '#dcf7ff');
    return;
  }
  const delay = wait(ds.seals[b.index / 2]);
  at(b.x, b.y, 1, 0, () => {
    const c = delay ? '#969694' : '#82ffdf',
      alert = remaining < 7;
    circle(0, 0, 62, 60, '#182736ec', 0, dusk, 7);
    circle(0, 0, 58, 56, null, 0, c, 3);
    circle(0, 0, 44, 43, null, 0, c, 2);
    art('M-22 18V-16L-11 -5L0 -25L11 -5L22 -16V18L0 28Z', c);
    art('M-15 10L0 -11L15 10L0 2Z', dusk);
    shine(0, 0, 65, c + '62');
    for (let k = 0; k < 12; k++) {
      const a = (tau * k) / 12 + state.time * 0.21;
      circle(cos(a) * 50, sin(a) * 49, 3, 3, c);
    }
    plate(ready('Escort seal', delay), 0, -82, delay ? pearl : c);
    plate('Floods in ' + remaining + 's', 0, 81, alert ? '#ff9973' : pearl);
    if (alert) circle(0, 0, 80, 78, null, 0, '#ff754cb5', 3 + 2 * sin(state.time * 7));
  });
}

function impactZone(q) {
  const u = 1 - (q.at - state.time) / FLIGHT;
  if (u < 0 || u > 1 || !inView(q.x, q.y, q.r + 24)) return;
  const threat = war.pledge && q.side !== war.pledge,
    c = threat ? '#ff522d' : '#79f8ef';
  at(q.x, q.y, 1, 0, () => {
    circle(0, 0, q.r, q.r, threat ? '#d831254a' : '#4ee5df21', 0, dusk + 'ae', 7);
    circle(0, 0, q.r, q.r, null, 0, c, 4);
    circle(0, 0, q.r * (1 - u), q.r * (1 - u), null, 0, threat ? '#ffe6a0' : '#cdfafa', 2);
    for (let k = 0; k < 8; k++) {
      g.rotate(tau / 8);
      g.save();
      g.translate(0, q.r);
      art('M-10 -2L0 -16L10 -2Z', c, dusk, 1.2);
      g.restore();
    }
    if (threat) plate('Broadside', 0, q.r - 34, '#ffb383');
  });
}
function broadside(q, field) {
  const u = 1 - (q.at - state.time) / FLIGHT,
    s = field.sites[q.from];
  if (u < 0) return;
  if (u <= 1) {
    const x0 = s.x + (q.from === 1 ? 82 : -82),
      y0 = s.y - 167;
    const arc = (v) => y0 + (q.y - y0) * v - 980 * v * (1 - v);
    const x = x0 + (q.x - x0) * u,
      y = arc(u);
    if (u < 0.19) {
      g.save();
      g.globalAlpha *= 1 - u / 0.19;
      shine(x0, y0, 102, '#ffdd86df');
      for (let k = 0; k < 8; k++)
        circle(x0 + sin(k * 7) * 160 * u, y0 + cos(k * 7) * 130 * u, 6 + u * 54, 5 + u * 56, k % 2 ? '#ffdc8a' : '#5142557a');
      g.restore();
    }
    if (!inView(x, y, 140)) return;
    for (let i = 9; i > 0; i--) {
      const v = Math.max(0, u - i * 0.009);
      circle(x0 + (q.x - x0) * v, arc(v), 9 - i * 0.83, 9 - i * 0.83, i % 2 ? '#ffc066af' : '#e847278a');
    }
    shine(x, y, 39, '#ff7924ba');
    circle(x, y, 8, 8, dusk, 0, '#ffb43f', 2);
    circle(x - 3, y - 3, 3, 2, '#d9a190');
  } else if (inView(q.x, q.y, 220)) {
    const p = sat((state.time - q.at) / BURST);
    at(q.x, q.y, 1, 0, () => {
      g.globalAlpha *= 1 - p;
      shine(0, 0, q.r * (0.62 + p), '#ff8d29ea');
      circle(0, 0, q.r * Math.sqrt(p), q.r * Math.sqrt(p), null, 0, '#ffe69c', 5);
      for (let j = 0; j < 23; j++) {
        const a = (j * tau) / 23,
          u = sin(j * 43) * 0.28 + 0.64;
        const x = cos(a) * p * q.r * u,
          y = sin(a) * p * q.r * u - 44 * sin(PI * p);
        line(j % 2 ? '#ffd76b' : '#ffe4af', 2, x, y, x * 1.4, y * 1.3);
        if (!(j % 3)) circle(x, y, 15 + p * 26, 12 + p * 36, j % 2 ? '#4c364793' : '#2d243b9e');
        circle(x * 1.42, y * 1.37, 4, 3, j % 3 ? dusk : '#ffb434', a);
      }
      shine(0, -30, 81, '#ffe89ccc');
    });
  }
}
export function disputeGround(id) {
  const field = disputes[id],
    ds = disputeState[id];
  if (!field) return;
  battleLand(field);
  if (id === 'isle') invasion(field);
  else for (const b of field.bridges) if (b.index !== 1 && inView(b.x, b.y, 280)) escortSeal(b, ds);
  if (inView(field.x, field.y, 255)) focus(field, ds);
}

export function disputeObjects(id, enqueue) {
  const field = disputes[id],
    ds = disputeState[id],
    isle = id === 'isle';
  if (!field) return;
  const place = (x, y, draw) => {
    if (inView(x, y, 242))
      enqueue(y, () =>
        at(x, y, 1, 0, () => {
          g.lineJoin = g.lineCap = 'round';
          draw();
        }),
      );
  };
  if (ds.convoy) convoyCarts(field, ds.convoy, place);
  for (const side of ['sun', 'moon']) {
    const { x, y } = field.exits[side];
    place(x, y, () => {
      landingMarker(0, 0, isle, side);
      plate('Return to capital', 0, isle ? -165 : -169, lords[side].bright);
      if (isle && (side === 'sun') === highTide(state.time)) plate('Reinforcements', 0, 74);
    });
  }
  for (const [k, o] of field.obstacles.entries()) {
    const side = o.x < field.x ? 'sun' : 'moon';
    place(o.x, o.y, () => {
      if (k > 3) return bastion(isle, o.y < field.y, side === 'moon');
      const site = field.sites[k + 1],
        f = lords[side];
      if (k > 1) refuge(side, isle);
      else if (isle) battery(side, wait(ds.guns[k]));
      else sluice(side, ds.flow === 0);
      const cool = k < 2 ? wait(ds.guns[k]) : 0;
      plate(ready(site.name, cool), 0, k < 2 && isle ? -164 : -190, cool ? pearl : f.bright);
      if (k < 2 && !isle) plate((ds.flow === 0 ? 'North' : 'South') + ' dry · ' + wait(ds.flowUntil) + 's', 0, -166);
      const y = site.y - o.y;
      circle(0, y, 21, 14, '#1415257d', 0, f.edge, 2);
      seal(side, 0, y, 0.84);
    });
  }
  place(field.x, field.y - 102, () => {
    const side = ds.planted || ds.owner || 'neutral';
    command(isle, side, ds.planted);
  });
  place(field.x, field.y - 252, () => {
    plate(ready(field.sites[0].name, wait(ds.plantUntil)), 0, 0);
    box(-64, 14, 128, 9, dusk);
    box(-62, 16, 124, 5, '#564052');
    box(0, 16, -62 * ds.meter, 5, lords[ds.meter > 0 ? 'sun' : 'moon'].edge);
    box(-1, 13, 2, 11, pearl);
  });
  // Shell warnings sit above architecture, below troops and character spell effects.
  for (const q of ds.rounds)
    enqueue(field.y + 2200, () => {
      impactZone(q);
      broadside(q, field);
    });
}

function helm(side, captain, archer, a) {
  const f = lords[side],
    sun = side === 'sun';
  if (archer) {
    art('M-11 6Q-14 -7 -3 -15L9 -7L12 5L3 11L-8 9Z', f.shade, dusk);
    art('M-11 6L-8 -6L-3 -14Q11 -6 11 7L3 -4L-4 0Z', f.cloth, dusk, 1.4);
    art('M-7 5L-4 0L3 -4L10 4L6 10L-3 10Z', dusk);
    line(f.edge, 2, -11, 5, -8, -4, -4, -9, 4, -8);
    line(f.bright, 1.4, -2, 1, 1, 2);
    line(f.bright, 1.4, 5, 2, 7, 1);
    art('M-7 4L4 6L10 4L7 10L0 12Z', f.cloth, dusk, 1.2);
    return;
  }
  const shell = fade(-11, 0, 10, -4, f.steel, f.light, f.bright, f.steel);
  at(-1, -7, 1, 0.12 * a.breath + 0.28 * a.sway, () => {
    if (!captain) {
      art(sun ? 'M-3 0Q-12 -9 -20 0Q-18 -17 4 -6L3 2Z' : 'M-4 3L-24 -6L-13 -8L-18 -15Q2 -9 3 -3L5 2Z', f.cloth, dusk);
      line(f.edge, 1.4, -12, -6, -3, -3);
    } else {
      art(
        sun
          ? 'M-4 4L-12 -5L-18 -18L-13 -15L-11 -22L-9 -12L-3 -17L-7 -7L0 1ZM6 2L12 -9L10 -19L15 -13L19 -18L15 -5L10 3Z'
          : 'M-4 4Q-21 2 -24 -14L-15 -8L-20 -22Q-4 -15 0 -1ZM4 4Q10 -17 18 -22L16 -11L22 -14Q17 1 7 6Z',
        f.edge,
        dusk,
        1.5,
      );
      line(pearl, 1.2, -10, -8, -4, -4);
    }
  });
  art(sun ? 'M-10 5L-10 -4Q-8 -11 1 -11Q11 -11 11 2L8 8L0 11L-9 8Z' : 'M-10 7Q-14 -6 -1 -14L9 -6L12 5L5 12L-4 10Z', shell, dusk);
  art('M-6 -2L3 0L11 -2L9 3L5 4L4 9L2 4L-5 3Z', dusk);
  line(f.edge, 2.3, -9, -4, 2, -3, 10, -5);
  line(f.bright, 1.2, -3, 1, 0, 2);
  line(f.bright, 1.2, 6, 2, 8, 1);
  art('M-7 -6L-2 -11L-3 -7Z', pearl);
  art('M-1 -5L2 -12L6 -5L3 -1Z', f.edge, dusk, 1);
}
function glaive(side, a, captain) {
  const f = lords[side],
    x = 12 + 10 * a.strike - 6 * a.wind,
    y = -5 + a.sway * 2 - 8 * a.wind;
  line(dusk, 8, 4, -12, 10, -7, x, y);
  line(f.light, 5, 4, -12, 10, -7, x, y);
  at(x, y, captain ? 1.17 : 1, 0.48 + 0.14 * a.sway - 1.06 * a.wind + 1.24 * a.strike, () => {
    if (a.strike > 0.12) {
      g.save();
      g.globalAlpha *= a.strike * 0.9;
      art('M0 -36Q-38 -28 -31 22Q-29 -24 0 -27Z', f.edge);
      art('M0 -40Q-41 -32 -33 11Q-30 -33 0 -39Z', pearl);
      g.restore();
    }
    line(dusk, 5, 0, -17, 0, 10);
    line('#bc7d3d', 2.6, 0, -17, 0, 10);
    art(side === 'sun' ? 'M-4 -8L-4 -24L0 -34L4 -26L4 -8Z' : 'M-4 -8Q-9 -22 3 -36Q0 -26 4 -21L4 -8Z', f.light, dusk, 1.5);
    art('M0 -9L1 -30L3 -22L3 -9Z', pearl);
    art('M-8 -12L0 -9L8 -12L6 -6L-7 -6Z', f.edge, dusk, 1.5);
    circle(0, 0, 4, 4, f.steel, 0, dusk, 1.5);
  });
}
function archerShot(e, f) {
  const u = 1 - e.swing / SWING,
    dx = e.tx - e.x,
    dy = e.ty - e.y;
  if (e.shootingPlayer || u >= 1 || !Number.isFinite(dx + dy)) return;
  at(e.x + u * dx, e.y - 9 + u * dy - 90 * u * (1 - u), 1, Math.atan2(dy - 90 + 180 * u, dx), () => {
    line(dusk, 3, -26, 0, 0, 0);
    line(f.bright, 1.6, -26, 0, 0, 0);
    art('M-7 -4L5 0L-7 4ZM-27 0L-33 -3L-27 -4L-22 0L-27 4L-33 3Z', f.edge, dusk, 0.8);
  });
}

export function disputeSoldier(e) {
  const f = lords[e.side],
    captain = e.role === 'captain',
    archer = e.role === 'archer',
    size = captain ? 1.32 : 1;
  const a = motion(e, Math.cos(e.face));
  a.strike = sat((e.swing || 0) / SWING);
  a.wind = e.ai?.state === 'combat' && e.cool > 0 ? sat(1 - e.cool / (archer ? 0.55 : 0.28)) : 0;
  if (archer && a.strike > 0) archerShot(e, f);
  at(e.x, e.y, size, 0, () => {
    g.lineJoin = g.lineCap = 'round';
    circle(0, 10, 18, 7, '#2018328a', 0, !war.pledge ? '#fcf6e88a' : e.friend ? '#86ffe1' : '#ff5847', 1.7);
    if (captain || e.hp < e.max * (e.friend ? 0.5 : 1)) {
      const y = captain ? -60 : -49;
      box(-16, y, 32, 5, dusk);
      box(-15, y + 1, 30 * sat(e.hp / e.max), 3, e.friend ? f.edge : '#ff6655');
    }
    g.scale(a.facing, 1);
    boots(a, f.steel, f.edge);
    g.translate(3 * a.strike - 2 * a.wind - 4 * a.hit + a.sway, -a.bob - 2 * a.hit + 2 * a.stagger);
    g.rotate(a.turn + 0.12 * a.strike - 0.11 * a.wind - 0.18 * a.hit);
    at(-4, -14, 1, 0.13 * a.breath + 0.3 * a.walk + 0.14 * a.strike, () => {
      if (captain) {
        art('M-3 0Q-7 15 -25 20L-18 21L-20 27L4 20L6 2Z', f.shade, dusk);
        art('M-4 1Q-7 15 -16 17L-9 17L-15 25L1 18L4 2Z', f.cloth);
        line(f.edge, 1, -18, 24, 0, 18);
      } else if (archer) {
        line(dusk, 9, -4, 17, -11, -5);
        for (let j = 0; j < 3; j++) line(f.edge, 1.3, -12, -1, -17 + j * 4, -10);
      }
    });
    art('M-10 -15L9 -14L7 -3L10 5L2 9L-10 6L-8 -2Z', f.cloth, dusk);
    art('M-10 -15L9 -15L8 -7L0 -2L-8 -6Z', archer ? f.shade : f.light, dusk, 1);
    line(dusk, 3, -8, -1, 7, -1);
    box(-1, -3, 4, 4, f.edge);
    line(f.edge, 2, -9, -11, 1, -5, 9, -11);
    if (!archer) glaive(e.side, a, captain);
    at(0.7, -20 + 0.56 * a.breath, 1, -a.turn * 0.69 + 0.14 * a.strike, () => helm(e.side, captain, archer, a));
    if (archer) longbow(a, a.wind, a.strike, f.edge, f.cloth);
    else
      at(-8 + 4 * a.wind, -5 + 2 * a.sway, 1, -0.11 + 0.12 * a.sway, () => {
        art(
          e.side === 'sun' ? 'M-10 -10L0 -13L10 -10Q13 3 0 15Q-13 4 -10 -10Z' : 'M-11 0L-8 -12L0 -9L9 -12L11 1L0 15Z',
          f.edge,
          dusk,
          2,
        );
        art('M-8 -8Q0 -12 8 -8L7 0L0 11L-7 3Z', f.cloth, dusk, 0.9);
        seal(e.side, 0, -1, 0.55);
      });
    if (a.hit > 0.01) {
      g.globalAlpha *= a.hit;
      shine(0, -8, 22, '#fff4dca1');
      line('#fff1c4', 1.6, -6, -4, 16, -25);
    }
  });
}
