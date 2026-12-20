// Salt on the lens gallery and a drowned garden. One shared footprint drives the wall, floor and atlas edges.
import { state } from '../core/state.js';
import { ctx as g, cam, W, H } from './canvas.js';
import { art, at, box, circle, fade, line, plate, shine, tau, view, dusk } from './battlePaint.js';
const { sin, cos, PI } = Math;
const rand = (n) => {
  const u = sin(n * 41.01384) * 87653;
  return u - Math.floor(u);
};
const ivory = '#ffebaf',
  brass = '#c9884b',
  teal = '#7af7f3',
  fern = '#9ffeab';

function rock(x, y, k, j) {
  at(x, y, k, j * 0.16, () => {
    art('M-48 -6L-39 -28L-11 -42L23 -34L48 -12L38 3L10 9L-36 5Z', fade(0, -40, 0, 8, '#578087', '#24444e', '#172337'), dusk, 2);
    art('M-48 -6L-39 -28L-10 -37L-8 -13L-31 5Z', '#243244');
    art('M-37 -26L-11 -41L24 -34L11 -31L-6 -31L-17 -22L-27 -24L-28 -14Z', j > 0 ? '#6eaa6d' : '#63847b');
  });
}
function blossom(x, y, k, t, pink = false) {
  at(x, y, k, t * 0.15, () => {
    for (let i = 0; i < 7; i++) {
      g.rotate(tau / 7);
      art('M0 0Q-12 -8 0 -18Q9 -6 0 0Z', pink ? '#ec9cb7' : '#5edfa2', '#193e49', 1);
      line('#f9eccd', 0.65, 0, -5, 1, -13);
    }
    circle(0, 0, 6.5, 6.5, '#ef9f58', 0, dusk, 1.3);
    circle(-1, -2, 4, 3, ivory);
  });
}
function crystal(x, y, k, a) {
  at(x, y, k, a, () => {
    art('M-12 0L-13 -43L0 -67L12 -46L10 -5Z', fade(0, -64, 0, 0, '#d8fbc9', '#5ad4bb', '#1a5e6e'), dusk, 2);
    art('M0 -64L11 -45L7 -11L1 -38Z', '#d1ffeb99');
    line('#b9eee2', 2, -9, -43, -1, -54);
    line('#368593', 1, 0, -52, -3, -4);
  });
}
function undertow(site, t) {
  const x = cam.x,
    y = cam.y;
  box(x - 8, y - 8, W + 16, H + 16, fade(x, y, x, y + H, '#0d2636', '#114962', '#081a30'));
  for (let j = Math.floor(y / 74); j * 74 < y + H + 75; j++)
    for (let i = Math.floor(x / 204); i * 204 < x + W + 202; i++) {
      const u = i * 204 + 67 * sin(2 * j + t * 0.37),
        v = j * 74 + sin(i * 3.7 + t) * 5;
      line('#77d1dd26', 2.4, u, v, u + 50, v - 8, u + 129, v - 11, u + 174, v);
      line('#0a263a83', 3, u + 23, v + 6, u + 62, v + 1, u + 119, v + 1);
    }
  for (let j = 0; j < 12; j++) {
    const u = site.x + Math.sign((j % 2) - 0.5) * (610 + 370 * rand(j * 2 + 1)),
      v = site.y - 1220 + 228 * j;
    if (!view(u, v, 270)) continue;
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
function undergrowth(site, t) {
  const x = cam.x,
    y = cam.y;
  box(x - 8, y - 8, W + 16, H + 16, fade(x, y, x, y + H, '#101629', '#103446', '#123843', '#08101d'));
  for (let i = Math.floor(x / 130); i * 130 < x + W + 150; i++) {
    const u = i * 130;
    for (let j = Math.floor(y / 580) - 1; j * 580 < y + H + 500; j++) {
      const v = j * 580 + 289 * rand(i + j);
      at(u, v, 1, 0, () => {
        art(
          'M-77 10L-55 -194L-20 -222L-25 -436L0 -557L13 -467L28 -205L68 -111L91 18L19 32Z',
          fade(0, -550, 0, 0, '#152136', '#254451', '#102332'),
          '#112037',
          3,
        );
        art('M-20 -222L-25 -436L-2 -551L5 -171L-48 -56Z', '#3060684a');
        if (i % 4 === 0) {
          box(-18, -390, 36, 376, fade(-18, 0, 18, 0, '#30d8c600', '#62efe778', '#30d8c600'));
          for (let k = 0; k < 12; k++) {
            const a = rand(k) * 29 - 13,
              b = -380 + ((t * 182 + rand(k + 10) * 326) % 345);
            line('#89e2da99', 1, a, b, a - 1, b + 45);
          }
          shine(0, -12, 113, '#65e3c282', 0.24);
        }
        rock(4, -11, 1.48, 1);
        for (let d = -1; d <= 1; d++) crystal(d * 20, 2, 0.36 + rand(i + j + d), d * 0.3);
      });
    }
  }
}
const footprints = new Map();
function footprint(site) {
  if (footprints.has(site)) return footprints.get(site);
  const shape = new Path2D();
  for (const b of site.floor) shape.roundRect(b.x - b.rx, b.y - b.ry, b.rx * 2, b.ry * 2, b.r);
  footprints.set(site, shape);
  return shape;
}
function inlaid(site, t) {
  const a = site.arena;
  at(a.x, a.y, 1, 0, () => {
    for (const r of [455, 439, 325, 160]) circle(0, 0, r, r, null, 0, '#172b39a6', 8);
    for (const r of [455, 439, 325, 160]) circle(0, 0, r, r, null, 0, '#dbb16999', 2);
    for (let j = 0; j < 32; j++) {
      g.rotate(tau / 32);
      if (j % 4) line('#c59b66b0', 2, 0, 320, 0, 339);
      else art('M0 124L42 187L0 303L-42 187Z', '#142e40aa', '#ac8d5b99', 3);
      art('M0 438L5 447L0 455L-5 447Z', '#deb974');
    }
    for (const s of [-1, 1]) {
      const grad = fade(0, 0, 604, 0, '#72fff035', '#ccfff321', '#bbfbfa00');
      at(0, 0, 1, t * 0.32 + (s > 0 ? 0 : PI), () => art('M0 0L640 -124V124Z', grad));
    }
  });
}
function tile(site) {
  for (let j = Math.floor(cam.y / 67); j * 67 < cam.y + H; j++) {
    const y = j * 67;
    for (let i = Math.floor(cam.x / 125) - 1; i * 125 < cam.x + W; i++) {
      const x = i * 125 + Math.abs(j % 2) * 63;
      const u = i * 37 + j;
      box(x + 1, y + 1, 123, 65, ['#3d5664', '#405966', '#3b5260', '#424f60'][Math.floor(rand(u) * 4)]);
      line('#688081', 1, x + 3, y + 64, x + 3, y + 2, x + 122, y + 2);
      line('#233742', 1, x + 3, y + 64, x + 122, y + 64, x + 122, y + 3);
      if (i % 3 === 0) line('#60767c', 1.7, x + 21, y + 14, x + 63, y + 18, x + 84, y + 17);
    }
  }
  const g1 = site.x;
  for (const dx of [-108, 108]) line('#b78d59', 4, g1 + dx, site.y + 1070, g1 + dx, site.y - 80);
  line('#1f414f', 155, g1, site.y + 1075, g1, site.y - 80);
  for (const dx of [-69, 69]) line('#be9756', 2, g1 + dx, site.y + 1070, g1 + dx, site.y - 80);
  for (let j = 0; j < 15; j++)
    at(g1, site.y + 68 * j, 1, 0, () => {
      art('M-26 15L0 -14L26 15L0 0Z', '#cbac787d');
    });
}
function soil(site, t) {
  const ax = site.x,
    ay = site.y;
  for (let j = Math.floor(cam.y / 42); j * 42 < cam.y + H + 30; j++) {
    for (let i = Math.floor(cam.x / 59); i * 59 < cam.x + W + 61; i++) {
      const k = i * 257 + j;
      const x = i * 59 - 19 * rand(k + 6),
        y = j * 42 + 34 * rand(k + 9);
      circle(
        x,
        y,
        10 + 35 * rand(k),
        9 + 21 * rand(k + 42),
        ['#4f7455', '#265656', '#436555', '#335c53'][Math.floor(rand(k + 49) * 4)],
        rand(k),
        '#18373840',
        1,
      );
      if (rand(k + 19) > 0.73) {
        for (let z = 0; z < 3; z++) line('#8ba662', 1.3, x + z * 3, y, x + z * 5 - 2, y - 6 - rand(z + k) * 8);
        if (rand(k + 20) > 0.57) blossom(x + 13, y, rand(k + 6) * 0.38 + 0.19, t, k % 2);
      }
    }
  }
  at(ax, ay, 1, 0, () => {
    const creek = 'M124 1230Q174 718 -118 656Q-317 520 59 362Q242 266 218 -20Q175 -220 411 -340Q624 -525 292 -914';
    for (const [c, w] of [
      ['#243a38', 76],
      ['#699476', 65],
      ['#20586a', 59],
      ['#28767a', 43],
      ['#89dcca66', 3],
    ])
      art(creek, null, c, w);
  });
}
function lamps(site, t) {
  for (const b of site.floor) {
    for (const s of [-1, 1]) {
      const x = b.x + s * (b.rx * 0.73),
        y = b.y - b.ry * 0.81;
      if (!view(x, y, 190)) continue;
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
  if (!view(o.x, o.y, 160)) return;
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
    b = site.tower,
    path = footprint(site);
  if (b) undertow(site, t);
  else undergrowth(site, t);
  at(0, 49, 1, 0, () => {
    g.lineWidth = 18;
    g.strokeStyle = '#0d1928';
    g.stroke(path);
    g.fillStyle = '#101a26';
    g.fill(path);
  });
  for (let i = 5; i >= 0; i--)
    at(0, i * 7, 1, 0, () => {
      g.lineWidth = 8;
      g.strokeStyle = b
        ? ['#f3ba72', '#6a3d32', '#a47347', '#51373a', '#322f37', '#4b4448'][i]
        : ['#96bd70', '#4c8965', '#3a684f', '#235250', '#1f393e', '#1d2637'][i];
      g.stroke(path);
    });
  g.save();
  g.clip(path);
  g.fillStyle = b ? '#223644' : '#345849';
  g.fill(path);
  if (b) {
    tile(site);
    inlaid(site, t);
  } else soil(site, t);
  g.restore();
  lamps(site, t);
  for (let j = 0; j < site.devices.length; j++) {
    const d = site.devices[j],
      lit = run.lit & (1 << j);
    if (view(d.x, d.y, 220)) device(d, site, lit, t, j);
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
        circle(a, q, 2.5, 2.5, '#fffab1');
        shine(a, q, 12, '#ffdf4e9b');
      }
  }
  portal(site.exit, 'Exit', site.colour, t);
  const a = site.arena;
  if (run.stage === 'clear') portal(a, 'Return', fern, t);
  else if (view(a.x, a.y, 550)) {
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
