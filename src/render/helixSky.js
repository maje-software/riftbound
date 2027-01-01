// Seven moving vistas below the Helix. Static engravings are cached separately from the travelling machinery.
import { decks } from '../world/helix.js';
import { state } from '../core/state.js';
import { hash2 as noise } from '../core/math.js';
import { backdrop } from './viewCache.js';
import { cam, ctx as g, W, H, onSurface } from './canvas.js';
import { at, box, circle, fade, line, poly, shine, still, tau } from './battlePaint.js';
import { arc, dial, diamond, star, flare, ice, fire, jade, white, gold, violet, pink } from './helixForge.js';
import { current } from './orisonStorm.js';

const { sin, cos, PI } = Math;
const dark = '#06081c';
const palettes = [
  ['#040d29', '#175681', '#292550', ice],
  ['#240e28', '#b13b27', '#390f24', '#ff9c39'],
  ['#170d3b', '#603080', '#142057', '#e38bff'],
  ['#18102d', '#9f624b', '#301536', gold],
  ['#021d29', '#0e645f', '#202044', jade],
  ['#08072a', '#27429f', '#351d62', '#6dcbff'],
  ['#11051c', '#721236', '#1c0b30', '#ff3765'],
];
function skyline(c) {
  for (let i = 0; i < 148; i++) {
    g.rotate(tau / 148);
    const h = 7 + noise(i, 4) ** 3 * 39;
    box(-5, -205 - h, 10, h + 10, dark);
    box(-4, -205 - h, 2, h, c + '95');
    if (i % 3 === 0) box(-4, -206 - h, 5, 3, white);
  }
}
// A hollow world with city blocks on the shell and concentric armoured plates around its polar engine.
function planet(t) {
  shine(0, 0, 420, '#63dcffaa');
  still('helix orbital city', 540, 540, 270, () => {
    skyline(ice);
    circle(0, 0, 211, 211, fade(-156, -156, 158, 146, '#d1ffff', '#5895cb', '#224c85', '#171637', '#080820'), 0, ice, 4);
    g.save();
    g.beginPath();
    g.arc(0, 0, 210, 0, tau);
    g.clip();
    g.translate(-53, -41);
    for (let i = 0; i < 14; i++) {
      const r = 64 + i * 16;
      arc(0, 0, r, 0, tau, dark, 16);
      const count = 9 + i * 2;
      for (let j = 0; j < count; j++) {
        const a = tau * (j / count + i * 0.03);
        arc(0, 0, r, a, a + tau / count - 0.013, ['#31537c', '#6279ae', '#183058', '#183967'][Math.floor(noise(i, j) * 4)], 13);
        arc(0, 0, r - 5, a, a + tau / count - 0.027, '#adcdf98f', 2);
        if (noise(j, i) > 0.5) arc(0, 0, r + 2, a, a + 0.056, j % 5 ? ice : gold, 2);
      }
    }
    g.restore();
    circle(0, 0, 210, 210, fade(-130, -180, 100, 156, '#bbffff81', '#1a4d871a', '#070920cc'));
    arc(0, 0, 209, 3, 5.5, white, 3);
  });
  at(-53, -41, 1, 0, () => {
    dial(59, t * 0.24, ice, 'gear');
    dial(38, -t * 0.47, gold);
    flare(0, 0, 25 + 4 * sin(3 * t), ice);
  });
  at(0, 0, 1, -0.32, () => {
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.ellipse(0, 0, 332 + i * 12, 43 + i * 7, 0, -0.92, PI + 0.92);
      g.strokeStyle = [dark, ice, '#adc8ff78', '#fff6c6a3'][i];
      g.lineWidth = [17, 3, 5, 1][i];
      g.stroke();
    }
    for (let j = 0; j < 13; j++) {
      const a = t * 0.26 + (j * tau) / 13;
      if (sin(a) < 0 && Math.abs(cos(a)) < 0.63) continue;
      diamond(cos(a) * 341, sin(a) * 48, 9, 5, gold, dark);
    }
  });
}
function furnace(t) {
  shine(0, 0, 410, '#ff9500ce');
  for (let j = 0; j < 4; j++)
    at((j - 1.5) * 103, -290 + (j % 2) * 119, 1, 0, () => {
      box(-39, -590, 78, 590, fade(-39, 0, 39, 0, dark, '#864148', '#422334', dark));
      for (let k = 0; k < 5; k++) box(-48, -25 - 80 * k, 96, 20, '#20132a');
      box(-29, 0, 58, 1200, fade(-29, 0, 29, 0, '#f4251440', fire, '#fff296', '#ff8032', '#f4251440'));
      for (let k = 0; k < 14; k++) box(-22 + noise(k, 3) * 42, (t * 296 + k * 71) % 850, 3, 48, white + 'b0');
      circle(0, 0, 45, 12, fire, 0, dark, 7);
      shine(0, 28, 98, '#ff9c1ac5');
    });
  at(0, 130, 1, 0, () => {
    dial(188, t * 0.22, fire, 'gear');
    dial(140, -t * 0.48, gold);
    flare(0, 0, 65, fire);
  });
}
function prism(t, i) {
  const c = i % 2 ? ice : violet;
  poly(
    [
      [0, -120],
      [45, -12],
      [0, 121],
      [-45, -12],
    ],
    fade(-45, 0, 45, 0, c, dark, '#9f56dc', white),
    c,
    2,
  );
  poly(
    [
      [0, -120],
      [0, 2],
      [-45, -12],
    ],
    '#efffffa6',
  );
  poly(
    [
      [0, 121],
      [14, -33],
      [45, -12],
    ],
    c + '99',
  );
  line(white, 2, -45, -12, 0, 2, 45, -12);
  diamond(0, 0, 17, 49, dark, white);
  star(0, 0, 11 + 4 * sin(t + i), c, t);
}
function mirrors(t) {
  for (let j = 0; j < 6; j++)
    at(0, 0, 1, (j * PI) / 3 + t * 0.13, () => {
      line(ice + '64', 2, -500, 0, 500, 0);
      at(0, -181, 1 + 0.17 * sin(t + j), 0, () => prism(t, j));
    });
  at(0, 0, 1.15, 0.35 * sin(t), () => prism(t, 1));
  shine(0, 0, 209, '#dd5affa6');
}
function choir(t) {
  for (let j = -5; j <= 5; j++) {
    const x = j * 49,
      y = Math.abs(j) * 73 - 284 + 24 * sin(t * 2 + j);
    box(x - 22, y, 44, 950, fade(x - 22, 0, x + 22, 0, dark, '#d9955a', '#ffe5a7', '#8a4242', dark));
    circle(x, y, 22, 10, dark, 0, gold, 4);
    box(x - 8, y + 37, 16, 142, dark);
    box(x - 4, y + 42, 8, 120 + 19 * sin(t * 3 + j), gold);
    shine(x, y, 55, gold + '92');
    line(gold + '84', 2, x, y, x, -850);
    for (let k = 0; k < 3; k++) circle(x, y - ((t * 110 + k * 81 + 23 * j + 700) % 242), 25, 9, null, 0, gold + 'a6', 2);
  }
  at(0, 162, 1, 0, () => {
    dial(137, t * 0.37, gold);
    dial(108, -t * 0.25, gold, 'gear');
    flare(0, 0, 36, gold);
  });
}
function garden(t) {
  for (let j = 0; j < 4; j++) {
    const x = j * 114 - 171,
      y = sin(t * 0.5 + j) * 76 + (j % 2 ? 134 : -128);
    at(x, y, 1, 0.08 * sin(t + j), () => {
      line('#081527', 13, 0, 710, 0, 40);
      line(jade, 2, 0, 640, 0, 50);
      circle(0, 0, 56, 132, fade(-56, 0, 56, 0, dark, '#0a876d', '#184959', dark), 0, '#76f297', 3);
      for (let k = 0; k < 15; k++) {
        const a = k * 0.44 + t;
        circle(19 * sin(a), -91 + 13 * k, 7, 19, k % 2 ? '#8cf294' : '#409d86', sin(a) * 1.2);
      }
      for (let k = -1; k <= 1; k++) circle(0, k * 87, k ? 48 : 61, 14, null, 0, gold, 4);
      diamond(0, -127, 12, 26, gold, dark);
      shine(0, 0, 107, '#9dff447a');
    });
  }
}
function chronos(t) {
  const c = '#6da5ff';
  for (let i = 0; i < 4; i++)
    dial(287 - i * 39, (i % 2 ? 1 : -1) * t * (0.13 + i * 0.047), i % 2 ? gold : c, i % 2 ? 'gear' : 'ticks');
  circle(0, 0, 144, 144, '#131032cf', 0, c, 4);
  for (let j = 0; j < 12; j++) at(0, 0, 1, (j * PI) / 6, () => diamond(0, -118, j % 3 ? 4 : 9, 16, gold));
  for (let j = 0; j < 3; j++)
    at(0, 0, 1, t * [0.15, -0.43, 1.82][j], () => {
      poly(
        [
          [0, 34],
          [-7, 0],
          [0, -95 - j * 21],
          [7, 0],
        ],
        j === 2 ? ice : gold,
        dark,
        2,
      );
    });
  flare(0, 0, 22, ice);
}
function collapse(t) {
  shine(0, 0, 386, '#ff2735da');
  for (let j = 0; j < 3; j++) dial(268 - j * 34, t * (j % 2 ? 0.15 : -0.2), j ? pink : gold, j ? 'ticks' : 'gear');
  circle(0, 0, 151, 151, '#070311', 0, white, 4);
  for (let j = 0; j < 9; j++)
    at(0, 0, 1, t * 0.09 + (j * tau) / 9, () => {
      poly(
        [
          [-14, -269],
          [0, -347],
          [14, -269],
          [0, -206],
        ],
        dark,
        gold,
        2,
      );
      diamond(0, -275, 8, 26, pink);
      current(t, 0, -250, 0, -151, pink, j, 0.86);
    });
  for (let i = 0; i < 12; i++) arc(0, 0, 128 + i * 3, i + t * 0.42, i + t * 0.42 + 2.1, pink + 'ac', 2);
  at(0, 0, 1, -0.25, () => {
    circle(0, 0, 324, 28, null, 0, fire, 5);
    circle(0, 0, 326, 24, null, 0, white, 3);
    line('#ff5e71', 4, -480, 0, 480, 0);
    flare(-143, 0, 17, fire);
  });
}
const vista = [planet, furnace, mirrors, choir, garden, chronos, collapse];
// Include the full orbit of each moving machine, its light and any trailing pipes.
const extent = [450, 1150, 525, 1150, 980, 385, 520];
// The far skyline drifts continuously across both spans. A nearer shipping lane crosses the view faster.
export function helixSky(c) {
  const t = state.time,
    i = c.deck,
    [top, mid, low, k] = palettes[i];
  const w = (1000 * W) / H;
  const dx = ((cam.x + W / 2 - decks[i][0].x) * 1000) / H;
  const dy = ((cam.y + H / 2 - 27800 - i * 3000) * 1000) / H;
  const wrap = (v, m) => ((v % m) + m) % m;
  // The hall paints an opaque disk above this sky. Its glass starts at
  // 0.737 of the radius (windows in helixScene). Stay inside that edge.
  const x0 = ((c.x - cam.x) * 1000) / H,
    y0 = ((c.y - cam.y) * 1000) / H,
    solid = g.globalAlpha === 1 && g.globalCompositeOperation === 'source-over' ? ((c.r * 0.71) * 1000) / H : 0;
  const hidden = (x, y, r) => solid > r && (x - x0) ** 2 + (y - y0) ** 2 < (solid - r) ** 2;
  if (hidden(w / 2, 500, Math.hypot(w / 2, 500) + 35)) return;
  at(cam.x, cam.y, H / 1000, 0, () => {
    // This layer only drifts with the camera. Share the existing full-resolution
    // landscape cache, keeping the twinkle, machine traffic and orreries live.
    const key = `helix/${c.index}/${cam.x}/${cam.y}/${W}/${H}`;
    backdrop(g, key, (target) =>
      onSurface(target, () => {
        box(-35, -35, w + 70, 1070, fade(0, 0, 0, 1000, top, mid, low, dark));
        for (let j = 0; j < 14; j++) {
          const x = wrap(noise(i, j) * (w + 800) - 0.05 * dx, w + 800) - 400,
            y = 166 + noise(j, 13) * 667 - dy * 0.03,
            r = 220 + 240 * noise(4, j);
          if (!hidden(x, y, r)) shine(x, y, r, j % 2 ? k + '44' : '#9176ff34');
        }
      }),
    );
    for (let j = 0; j < 290; j++) {
      const x = wrap(j * 571 - dx * 0.065, w + 30) - 15,
        y = wrap(631 * j - dy * 0.065, 1040) - 20;
      if (hidden(x, y, 11)) continue;
      if (j % 19 === 0) star(x, y, 5 + sin(j + t) * 2, k, 0.15);
      else box(x, y, (j % 3) + 1, (j % 3) + 1, j % 5 ? '#fdfaff89' : k);
    }
    const drift = Math.sin(dx * 0.00056);
    const scenery = (x, y, scale, angle, paint) => {
      if (!hidden(x, y, extent[i] * scale)) at(x, y, scale, angle, paint);
    };
    scenery(w * 0.105 - 48 * drift, 361 - dy * 0.065 + sin(0.25 * t) * 8, 0.89, -0.11, () => vista[i](t));
    // The other side of the shaft: docking arms and a second, smaller array.
    scenery(w * 0.942 - 55 * drift, 623 - dy * 0.09, 0.62, 0.32, () => {
      if (i === 0) {
        dial(225, t * 0.19, k, 'gear');
        dial(157, -t * 0.32, k);
        flare(0, 0, 42, k);
      } else if (i === 6) {
        for (let j = 0; j < 4; j++) dial(247 - j * 31, t * (0.17 - j * 0.15), j % 2 ? fire : pink, 'gear');
      } else vista[i](t + 3);
    });
    for (let j = 0; j < 21; j++) {
      const x = wrap(j * 427 - 0.19 * dx, w + 290) - 145,
        y = wrap(j * 719 - 0.19 * dy, 1450) - 200,
        scale = 0.41 + noise(j, i) * 0.8;
      // Bound the rotated span from the beacon at -68 to the base at h.
      const h = 230 + noise(2, j) * 281,
        centre = ((h - 80) * scale) / 2;
      if (hidden(x + centre * sin(0.19), y + centre * cos(0.19), centre + 86 * scale)) continue;
      at(x, y, scale, -0.19, () => {
        box(-27, 0, 54, h, '#070b23d0');
        line(k + '70', 3, -24, h, -24, 2, 24, 2);
        for (let l = 0; l < 10; l++) box(-16, 12 + 22 * l, 32, 4, l % 4 ? '#465580' : k);
        line('#091229', 3, 11, 0, 11, -68);
        star(11, -68, 6 + sin(t * 4 + j) * 3, k);
      });
    }
    for (let j = 0; j < 44; j++) {
      const x = wrap(237 * j + t * (j % 3 === 0 ? -97 : 62) - dx * 0.29, w + 230) - 115;
      const y = wrap(517 * j - dy * 0.29 + sin(t * 0.53 + j) * 19, 1040) - 20;
      if (i === 1 || i === 4) {
        const rise = wrap(y - t * (i === 1 ? 128 : 38), 1040) - 20;
        if (hidden(x, rise, 11)) continue;
        star(x, rise, 3 + (j % 5), k, t + j);
        continue;
      }
      if (hidden(x, y, 62)) continue;
      if (i === 2 && j % 5 === 1) at(x, y, 0.19, t * 0.15 + j, () => prism(t, j));
      else
        at(x, y, 0.34 + (j % 3) * 0.15, j % 3 === 0 ? PI - 0.17 : -0.17, () => {
          line(k + '79', 3, -86, 0, 8, 0);
          poly(
            [
              [-20, -8],
              [26, 0],
              [-20, 8],
              [-12, 0],
            ],
            '#0c1133',
            k,
            1.4,
          );
          flare(-14, 0, 5, k);
        });
    }
  });
}
