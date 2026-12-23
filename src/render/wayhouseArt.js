// Salt on the lens gallery and a drowned garden. One shared footprint drives the wall, floor and atlas edges.
import { state } from '../core/state.js';
import { ctx as g, cam, W, H, inView, stillCanvas } from './canvas.js';
import { art, at, box, circle, fade, floor, line, plate, shine, still, tau, trace, dusk } from './battlePaint.js';
const { sin, cos, PI } = Math;
const rand = (n) => {
  const u = sin(n * 41.01384) * 87653;
  return u - Math.floor(u);
};
const ivory = '#ffebaf',
  brass = '#c9884b',
  fern = '#9ffeab';

// Rocks, flowers and crystals are pictures: a garden shows hundreds of them.
function rock(x, y, k, j) {
  at(x, y, k, j * 0.16, () =>
    still('grotto rock ' + (j > 0), 104, 60, 46, () => {
      art('M-48 -6L-39 -28L-11 -42L23 -34L48 -12L38 3L10 9L-36 5Z', fade(0, -40, 0, 8, '#578087', '#24444e', '#172337'), dusk, 2);
      art('M-48 -6L-39 -28L-10 -37L-8 -13L-31 5Z', '#243244');
      art('M-37 -26L-11 -41L24 -34L11 -31L-6 -31L-17 -22L-27 -24L-28 -14Z', j > 0 ? '#6eaa6d' : '#63847b');
    }),
  );
}
function blossom(x, y, k, t, pink = false) {
  // One picture for the small ones in the grass and a finer one for the large.
  const size = k < 1 ? 0.6 : 2.4;
  at(x, y, k / size, t * 0.15, () =>
    still('grotto blossom ' + size + !!pink, 40 * size, 40 * size, 20 * size, () => {
      g.scale(size, size);
      for (let i = 0; i < 7; i++) {
        g.rotate(tau / 7);
        art('M0 0Q-12 -8 0 -18Q9 -6 0 0Z', pink ? '#ec9cb7' : '#5edfa2', '#193e49', 1);
        line('#f9eccd', 0.65, 0, -5, 1, -13);
      }
      circle(0, 0, 6.5, 6.5, '#ef9f58', 0, dusk, 1.3);
      circle(-1, -2, 4, 3, ivory);
    }),
  );
}
function crystal(x, y, k, a) {
  at(x, y, k, a, () =>
    still('grotto crystal', 32, 74, 70, () => {
      art('M-12 0L-13 -43L0 -67L12 -46L10 -5Z', fade(0, -64, 0, 0, '#d8fbc9', '#5ad4bb', '#1a5e6e'), dusk, 2);
      art('M0 -64L11 -45L7 -11L1 -38Z', '#d1ffeb99');
      line('#b9eee2', 2, -9, -43, -1, -54);
      line('#368593', 1, 0, -52, -3, -4);
    }),
  );
}
// The whole view in shades from top to bottom.
const depths = (...shades) => at(cam.x, cam.y, 1, 0, () => box(-8, -8, W + 16, H + 16, fade(0, 0, 0, H, ...shades)));
function undertow(site, t) {
  const x = cam.x,
    y = cam.y;
  depths('#0d2636', '#114962', '#081a30');
  // The swell: every crest in one path and the shade under it in another.
  const crests = new Path2D(),
    troughs = new Path2D();
  for (let j = Math.floor(y / 74); j * 74 < y + H + 75; j++)
    for (let i = Math.floor(x / 204); i * 204 < x + W + 202; i++) {
      const u = i * 204 + 67 * sin(2 * j + t * 0.37),
        v = j * 74 + sin(i * 3.7 + t) * 5;
      crests.moveTo(u, v);
      crests.lineTo(u + 50, v - 8);
      crests.lineTo(u + 129, v - 11);
      crests.lineTo(u + 174, v);
      troughs.moveTo(u + 23, v + 6);
      troughs.lineTo(u + 62, v + 1);
      troughs.lineTo(u + 119, v + 1);
    }
  trace(crests, null, '#77d1dd26', 2.4);
  trace(troughs, null, '#0a263a83', 3);
  for (let j = 0; j < 12; j++) {
    const u = site.x + Math.sign((j % 2) - 0.5) * (610 + 370 * rand(j * 2 + 1)),
      v = site.y - 1220 + 228 * j;
    if (!inView(u, v, 270)) continue;
    at(u, v, 1, 0, () => {
      for (let i = 0; i < 4; i++) circle(0, 4, 44 + i * 16 + 5 * sin(i + t), 19 + i * 6, null, 0, '#81d6cc4e', 2);
      for (let i = -2; i <= 1; i++) rock(i * 29, 12 * sin(i), 0.95 + rand(i), -1);
      if (j % 3) return;
      at(0, -35, 1, 0.09 * cos(t * 0.4), () => {
        art('M-54 25L-47 -8L-29 -62L7 -76L33 -23L64 -4L43 16L-4 34Z', '#684537', dusk, 4);
        line('#4c2c28', 8, -21, -3, 9, -181);
        line('#653936', 6, -74, -121, 71, -91);
        art(
          'M-65 -118L64 -92Q30 -49 65 -18L18 -37L15 -60L9 -40L-26 -61L-39 -95Z',
          fade(0, -110, 0, -37, '#dbc693', '#84583f'),
          dusk,
          3,
        );
        line('#d1b37e', 1, -39, 2, 8, -171, 37, -17);
      });
    });
  }
}
const PILLARS = 4; // with different crystals at their feet
function paintPillar() {
  art(
    'M-77 10L-55 -194L-20 -222L-25 -436L0 -557L13 -467L28 -205L68 -111L91 18L19 32Z',
    fade(0, -550, 0, 0, '#152136', '#254451', '#102332'),
    '#112037',
    3,
  );
  art('M-20 -222L-25 -436L-2 -551L5 -171L-48 -56Z', '#3060684a');
}
function pillarFoot(shape) {
  rock(4, -11, 1.48, 1);
  for (let d = -1; d <= 1; d++) crystal(d * 20, 2, 0.36 + rand(shape * 5 + d), d * 0.3);
}
function undergrowth(t) {
  const x = cam.x,
    y = cam.y;
  depths('#101629', '#103446', '#123843', '#08101d');
  for (let i = Math.floor(x / 130); i * 130 < x + W + 77; i++) {
    const u = i * 130;
    for (let j = Math.floor(y / 580); j * 580 < y + H + 562; j++) {
      const v = j * 580 + 289 * rand(i + j);
      if (!inView(u + 7, v - 262, 84, 300)) continue;
      const shape = Math.floor(rand(i * 3 + j) * PILLARS);
      at(u, v, 1, 0, () => {
        if (i % 4) {
          still('grotto pillar ' + shape, 190, 600, 562, () => {
            paintPillar();
            pillarFoot(shape);
          });
          return;
        }
        // Water runs down every fourth one, behind the rock at its foot.
        still('grotto pillar', 190, 600, 562, paintPillar);
        box(-18, -390, 36, 376, fade(-18, 0, 18, 0, '#30d8c600', '#62efe778', '#30d8c600'));
        g.beginPath();
        for (let k = 0; k < 12; k++) {
          const a = rand(k) * 29 - 13,
            b = -380 + ((t * 182 + rand(k + 10) * 326) % 345);
          g.moveTo(a, b);
          g.lineTo(a - 1, b + 45);
        }
        g.lineWidth = 1;
        g.strokeStyle = '#89e2da99';
        g.stroke();
        shine(0, -12, 113, '#65e3c282', 0.24);
        pillarFoot(shape);
      });
    }
  }
}
// What stays the same in each wayhouse: its outline, how far it reaches and, in the garden, where the flowers grow: those that
// stand wholly on the floor and not in the creek.
const CREEK = 'M124 1230Q174 718 -118 656Q-317 520 59 362Q242 266 218 -20Q175 -220 411 -340Q624 -525 292 -914';
const plans = new Map();
function planOf(site) {
  let plan = plans.get(site);
  if (plan) return plan;
  const shape = new Path2D();
  for (const b of site.floor) shape.roundRect(b.x - b.rx, b.y - b.ry, b.rx * 2, b.ry * 2, b.r);
  plan = {
    shape,
    x0: Math.min(...site.floor.map((b) => b.x - b.rx)),
    x1: Math.max(...site.floor.map((b) => b.x + b.rx)),
    y0: Math.min(...site.floor.map((b) => b.y - b.ry)),
    y1: Math.max(...site.floor.map((b) => b.y + b.ry)),
    flowers: [], // [x, y, size, pink]
  };
  if (!site.tower) {
    const probe = stillCanvas(1, 1).getContext('2d'),
      creek = new Path2D(CREEK);
    eachPatch(plan, (x, y, k) => {
      if (rand(k + 19) <= 0.73 || rand(k + 20) <= 0.57) return;
      const u = x + 13,
        size = rand(k + 6) * 0.38 + 0.19,
        r = 18 * size;
      if (![-r, r].every((d) => probe.isPointInPath(shape, u + d, y) && probe.isPointInPath(shape, u, y + d))) return;
      probe.lineWidth = 76 + 2 * r;
      if (!probe.isPointInStroke(creek, u - site.x, y - site.y)) plan.flowers.push([u, y, size, k % 2 !== 0]);
    });
  }
  plans.set(site, plan);
  return plan;
}
// Patches of soil on an uneven grid, k tells them apart.
function eachPatch({ x0, x1, y0, y1 }, visit) {
  for (let j = Math.floor(y0 / 42); j * 42 < y1 + 30; j++)
    for (let i = Math.floor(x0 / 59); i * 59 < x1 + 61; i++) {
      const k = i * 257 + j;
      visit(i * 59 - 19 * rand(k + 6), j * 42 + 34 * rand(k + 9), k);
    }
}
const SOILS = ['#4f7455', '#265656', '#436555', '#335c53'],
  SLABS = ['#3d5664', '#405966', '#3b5260', '#424f60'];
function soil(plan) {
  eachPatch(plan, (x, y, k) => {
    const colour = SOILS[Math.floor(rand(k + 49) * 4)];
    circle(x, y, 10 + 35 * rand(k), 9 + 21 * rand(k + 42), colour, rand(k), '#18373840', 1);
    if (rand(k + 19) > 0.73)
      for (let z = 0; z < 3; z++) line('#8ba662', 1.3, x + z * 3, y, x + z * 5 - 2, y - 6 - rand(z + k) * 8);
  });
}
function paving(site, { x0, x1, y0, y1 }) {
  for (let j = Math.floor(y0 / 67); j * 67 < y1; j++) {
    const y = j * 67;
    for (let i = Math.floor(x0 / 125) - 1; i * 125 < x1; i++) {
      const x = i * 125 + Math.abs(j % 2) * 63;
      box(x + 1, y + 1, 123, 65, SLABS[Math.floor(rand(i * 37 + j) * 4)]);
      line('#688081', 1, x + 3, y + 64, x + 3, y + 2, x + 122, y + 2);
      line('#233742', 1, x + 3, y + 64, x + 122, y + 64, x + 122, y + 3);
      if (i % 3 === 0) line('#60767c', 1.7, x + 21, y + 14, x + 63, y + 18, x + 84, y + 17);
    }
  }
  const x = site.x;
  for (const dx of [-108, 108]) line('#b78d59', 4, x + dx, site.y + 1070, x + dx, site.y - 80);
  line('#1f414f', 155, x, site.y + 1075, x, site.y - 80);
  for (const dx of [-69, 69]) line('#be9756', 2, x + dx, site.y + 1070, x + dx, site.y - 80);
  for (let j = 0; j < 15; j++) at(x, site.y + 68 * j, 1, 0, () => art('M-26 15L0 -14L26 15L0 0Z', '#cbac787d'));
  at(site.arena.x, site.arena.y, 1, 0, () => {
    for (const r of [455, 439, 325, 160]) circle(0, 0, r, r, null, 0, '#172b39a6', 8);
    for (const r of [455, 439, 325, 160]) circle(0, 0, r, r, null, 0, '#dbb16999', 2);
    for (let j = 0; j < 32; j++) {
      g.rotate(tau / 32);
      if (j % 4) line('#c59b66b0', 2, 0, 320, 0, 339);
      else art('M0 124L42 187L0 303L-42 187Z', '#142e40aa', '#ac8d5b99', 3);
      art('M0 438L5 447L0 455L-5 447Z', '#deb974');
    }
  });
}
// The floor, its rim and the shadow under it: one picture, with the turning beams or the flowers over it.
const RIM = 60; // the shadow and the rim reach so far around the floor
function paintGround(site, plan) {
  const path = plan.shape;
  at(0, 49, 1, 0, () => {
    g.lineWidth = 18;
    g.strokeStyle = '#0d1928';
    g.stroke(path);
    g.fillStyle = '#101a26';
    g.fill(path);
  });
  const rims = site.tower
    ? ['#f3ba72', '#6a3d32', '#a47347', '#51373a', '#322f37', '#4b4448']
    : ['#96bd70', '#4c8965', '#3a684f', '#235250', '#1f393e', '#1d2637'];
  for (let i = 5; i >= 0; i--)
    at(0, i * 7, 1, 0, () => {
      g.lineWidth = 8;
      g.strokeStyle = rims[i];
      g.stroke(path);
    });
  g.save();
  g.clip(path);
  g.fillStyle = site.tower ? '#223644' : '#345849';
  g.fill(path);
  if (site.tower) paving(site, plan);
  else {
    soil(plan);
    at(site.x, site.y, 1, 0, () => {
      for (const [c, w] of [
        ['#243a38', 76],
        ['#699476', 65],
        ['#20586a', 59],
        ['#28767a', 43],
        ['#89dcca66', 3],
      ])
        art(CREEK, null, c, w);
    });
  }
  g.restore();
}
function ground(site, plan, t) {
  const x = (plan.x0 + plan.x1) / 2,
    y = (plan.y0 + plan.y1) / 2;
  at(x, y, 1, 0, () =>
    floor('wayhouse ' + site.id, plan.x1 - plan.x0 + 2 * RIM, plan.y1 - plan.y0 + 2 * RIM, () => {
      g.translate(-x, -y);
      paintGround(site, plan);
    }),
  );
  if (!site.tower) {
    for (const [u, v, k, pink] of plan.flowers) if (inView(u, v, 15)) blossom(u, v, k, t, pink);
    return;
  }
  g.save();
  g.clip(plan.shape);
  for (const turn of [PI, 0])
    at(site.arena.x, site.arena.y, 1, t * 0.32 + turn, () =>
      art('M0 0L640 -124V124Z', fade(0, 0, 604, 0, '#72fff035', '#ccfff321', '#bbfbfa00')),
    );
  g.restore();
}
function lamps(site, t) {
  for (const b of site.floor) {
    for (const s of [-1, 1]) {
      const x = b.x + s * (b.rx * 0.73),
        y = b.y - b.ry * 0.81;
      if (!inView(x, y, 190)) continue;
      if (site.tower) {
        if (b.rx < 200) continue;
        at(x, y, 1, 0, () => {
          circle(0, 0, 22, 9, '#152537a6');
          box(-9, -67, 18, 68, fade(-9, 0, 9, 0, '#263945', '#59666c', '#27313e'));
          for (const h of [-62, -10]) box(-14, h, 28, 7, brass);
          art('M-17 -65L-15 -91L0 -105L15 -91L17 -65Z', brass, dusk, 2);
          art('M-12 -70V-90H12V-70Z', ivory);
          line('#984d3e', 3, 0, -90, 0, -70);
          shine(0, -77, 88 + 5 * cos(t * 4 + x), '#ffcf6977');
        });
      } else {
        rock(x, y, 0.56 + rand(x) * 0.7, 1);
        for (let i = 0; i < 3; i++) crystal(x + i * 10, y, 0.6 + rand(i + y) * 0.6, (i - 1) * 0.44);
        shine(x, y - 18, 86, '#8affc760');
      }
    }
  }
}
function device(d, site, lit, t, index) {
  const c = lit ? fern : ivory;
  at(d.x, d.y, 1, 0, () => {
    circle(0, 0, 65, 30, '#11273a80', 0, c, 1);
    circle(0, 0, 44, 21, '#273539', 0, brass, 3);
    if (site.tower) {
      art('M-31 0L-16 -19L-16 -57H16V-19L31 0Z', fade(-24, 0, 24, 0, '#976636', '#ffcb76', '#9c6741'), dusk, 3);
      for (const h of [-17, -34]) box(-22, h, 44, 6, '#735236');
      at(0, -58 + 5 * sin(t * 2), 1, 0, () => {
        circle(0, 0, 38, 38, '#163442', 0, brass, 6);
        circle(0, 0, 31, 31, lit ? '#4bb2af' : '#77615e', 0, ivory, 2);
        for (let i = 0; i < 4; i++) {
          g.rotate(PI / 2);
          art('M-6 -6L0 -31L6 -6Z', ivory, dusk, 1);
        }
        circle(0, 0, 16, 16, c);
        shine(0, 0, lit ? 130 : 80, lit ? '#87f4edd9' : '#ffca7577');
      });
    } else if (!index) {
      blossom(0, -7, 2.4, t, true);
      if (!lit) {
        at(0, -33 + 4 * sin(t * 2), 1, sin(t) * 0.17, () => art('M0 -28Q31 4 0 9Q-31 4 0 -28Z', '#ffdd69', dusk, 2));
        shine(0, -33, 86, '#ffcc4cd0');
      }
    } else {
      for (let j = 0; j < 12; j++) rock(43 * cos(j * 0.525), 26 * sin(j * 0.525), 0.36, 1);
      circle(0, -4, 41, 21, '#2d8997', 0, '#91ffe6', 2);
      for (let k = 0; k < 16; k++) circle(22 * cos(3 * k), -10 - 49 * ((t * 0.45 + rand(k)) % 1), 2, 4, fern);
      shine(0, -17, 88, '#56ffda9e');
    }
    plate(lit ? 'Restored' : d.name, 0, -112, c);
  });
}
function portal(o, name, c, t) {
  if (!inView(o.x, o.y, 160)) return;
  at(o.x, o.y, 1, 0, () => {
    circle(0, 0, 47, 19, '#0e344b', 0, c, 3);
    circle(0, -40, 28, 45, '#1d5269ba', 0, c, 4);
    circle(0, -40, 18 + 5 * sin(t * 3), 37, null, 0, ivory, 2);
    shine(0, -36, 82, c + '66');
    plate(name, 0, 39, c);
  });
}
export function wayhouseFloor(site, run) {
  const t = state.time,
    b = site.tower;
  if (b) undertow(site, t);
  else undergrowth(t);
  ground(site, planOf(site), t);
  lamps(site, t);
  for (let j = 0; j < site.devices.length; j++) {
    const d = site.devices[j],
      lit = run.lit & (1 << j);
    if (inView(d.x, d.y, 220)) device(d, site, lit, t, j);
    if (lit && b) {
      let x = d.x,
        y = d.y - 65;
      for (const [u, v] of [
        [site.x, site.y + 270],
        [site.x, site.arena.y],
      ]) {
        line('#57e7e53b', 12, x, y, u, v);
        line('#b6fff6ab', 2, x, y, u, v);
        x = u;
        y = v;
      }
    }
  }
  if (!b) {
    const route =
      run.lit & 1
        ? [
            [692, 656],
            [705, 377],
            [539, 206],
            [291, 143],
            [20, 37],
            [0, -524],
          ]
        : [
            [0, 953],
            [-162, 767],
            [-234, 497],
            [0, 339],
            [318, 364],
            [469, 492],
            [707, 648],
          ];
    for (let j = 1; j < route.length; j++)
      for (let i = 0; i < 6; i++) {
        const [x, y] = route[j - 1],
          [u, v] = route[j],
          p = ((i + t * 0.83) % 6) / 6;
        const a = site.x + x * (1 - p) + u * p + sin(i + t) * 8,
          q = site.y + y * (1 - p) + v * p + cos(t * 3 + i) * 6;
        if (!inView(a, q, 14)) continue;
        circle(a, q, 2.5, 2.5, '#fffab1');
        shine(a, q, 12, '#ffdf4e9b');
      }
  }
  portal(site.exit, 'Exit', site.colour, t);
  const a = site.arena;
  if (run.stage === 'clear') portal(a, 'Return', fern, t);
  else if (inView(a.x, a.y, 550)) {
    circle(a.x, a.y, a.r, a.r, null, 0, site.colour + '8c', 2);
    if (run.stage === 'search')
      at(a.x, a.y, 1, 0, () => {
        if (!b) {
          rock(0, 0, 1.2, 1);
          blossom(0, -42, 2, t, true);
        }
        for (let i = 0; i < 8; i++) {
          g.rotate(tau / 8);
          art('M-7 80L0 57L7 80L0 90Z', site.colour, dusk);
        }
        plate(b ? 'Signal the keeper' : 'The first root', 0, -108, ivory);
      });
  }
}
export function outsideMouth(gate, t) {
  at(gate.x, gate.y - 35, 1, 0, () => {
    circle(0, 0, 106, 38, '#091d2ab3');
    for (const s of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const a = j * 0.372;
        rock(s * 71 * cos(a), -82 * sin(a), 1 - j * 0.042, s);
      }
    art('M-49 2Q-40 -95 0 -88Q48 -79 50 2Z', fade(0, -77, 0, 1, '#0d162c', '#183539', '#367263'), dusk, 3);
    for (const s of [-1, 1]) {
      crystal(s * 53, -2, 1, s * 0.34);
      crystal(s * 70, -5, 0.8, s * 0.69);
      for (let j = 0; j < 4; j++) blossom(s * (83 - j * 14), -26 - j * 23, 0.7, t + j, j % 2);
    }
    shine(0, -21, 70, '#7effb376');
    for (let j = 0; j < 9; j++) circle(sin(t * 0.95 + j) * 30, -(12 * j + t * 18) % 76, 2.2, 2.2, ivory);
  });
}

// The lens room crowns the old harbour watchtower. Keep the port below clear of the turning light.
export function outsideLantern(gate, t) {
  at(gate.x, gate.y - 251, 1, 0, () => {
    circle(0, 23, 57, 10, '#141e2d95');
    art('M-52 17L-40 3L40 3L52 17L40 29L-40 29Z', fade(-52, 0, 52, 0, '#323749', '#938678', '#4c5267'), dusk, 3);
    art('M-41 -28H41V13L28 21H-28L-41 13Z', fade(-40, 0, 41, 0, '#287383', '#e9f8d8', '#cef4f9', '#245262'), dusk, 4);
    for (const x of [-38, -23, 23, 38]) {
      line(dusk, 7, x, -28, x, 14);
      line(brass, 3, x - 1, -28, x - 1, 14);
    }
    line(dusk, 8, 0, -54, 0, -80);
    circle(0, -78, 5.5, 5.5, ivory, 0, brass, 2);
    art(
      'M-52 -29Q-25 -47 0 -68Q23 -46 52 -29L40 -20H-40Z',
      fade(-40, 0, 43, 0, '#274055', '#2d8786', '#376976', '#193146'),
      dusk,
      3,
    );
    line(brass, 3, -47, -28, -27, -24, 27, -24, 47, -28);
    for (const x of [-28, -10, 10, 28]) line('#87bbc7', 1.5, 0, -65, x, -29);
    shine(0, -5, 76, '#fef0a88f');
    at(0, -4, 1, sin(t * 0.69) * 0.4, () => {
      art('M3 -12L344 -67V74L3 9Z', fade(0, 0, 344, 0, '#fff8bdb8', '#f9f2c44a', '#fefbea00'));
      circle(0, 0, 14, 15, '#fffdd6', 0, ivory, 2);
    });
  });
}
