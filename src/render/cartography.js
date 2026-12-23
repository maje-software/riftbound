// Engraved features for the atlas, painted only when the terrain sheet is baked.
import {spans} from '../world/spans.js';
import { hash2, terrainNoise } from '../core/math.js';
import { world, OVERWORLD_WIDTH as width, southBorder } from '../core/constants.js';
import { ferries } from '../world/homelands.js';
import { bridges } from '../world/rivers.js';
import { regionAt } from '../world/regions.js';
import { trees } from '../world/map.js';
const tau = Math.PI * 2;
function poly(g, col, ...ps) {
  g.beginPath();
  for (const [x, y] of ps) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = col;
  g.fill();
}
function oval(g, x, y, w, h, col, stroke = 0) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, tau);
  if (stroke) {
    g.lineWidth = stroke;
    g.strokeStyle = col;
    g.stroke();
  } else {
    g.fillStyle = col;
    g.fill();
  }
}
const groves = {
  forest: ['#102934', '#245343', '#679956'],
  pale: ['#435674', '#8298af', '#f1f4e6'],
  glade: ['#102834', '#308052', '#b1b55f'],
  plains: ['#354033', '#6a8f46', '#d2cd65'],
  abyss: ['#372137', '#752946', '#cc4861'],
  cairn: ['#352f40', '#686772', '#c5b398'],
  spore: ['#102237', '#216c70', '#64d495'],
};
function grove(g, x, y, style) {
  const palette = groves[style];
  if (!palette) return;
  const [dark, middle, lite] = palette;
  g.save();
  g.translate(x, y);
  g.globalAlpha = 0.75;
  for (let k = 0; k < 3; k++) {
    const u = k === 0 ? 0 : k === 1 ? -85 : 80,
      v = k === 0 ? -94 : 0,
      h = 132 + hash2(x + k, y) * 132;
    oval(g, u, v, 104, 38, '#1214228a');
    if (style === 'spore') {
      g.fillStyle = '#9bdbbf';
      g.fillRect(u - 20, v - h * 0.68, 40, h * 0.66);
      oval(g, u, v - h * 0.55, 98, 58, dark);
      oval(g, u, v - h * 0.69, 86, 58, middle);
      oval(g, u - 16, v - h * 0.78, 55, 33, lite);
    } else {
      poly(
        g,
        dark,
        [u - 100, v],
        [u - 55, v - h * 0.37],
        [u - 72, v - h * 0.33],
        [u, v - h],
        [u + 81, v - h * 0.3],
        [u + 55, v - h * 0.35],
        [u + 96, v],
        [u, v + 26],
      );
      poly(g, middle, [u - 62, v - 16], [u, v - h], [u + 36, v - 19]);
      poly(g, lite, [u - 65, v - h * 0.32], [u, v - h], [u + 31, v - h * 0.61], [u, v - h * 0.68]);
    }
  }
  g.restore();
}
// Grove clusters and wind streaks underneath the shaded relief.
export function atlasRelief(g) {
  g.save();
  const cols = width / 370,
    rows = world.h / 320;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = 370 * (i + hash2(i, j)),
        y = 320 * (j + hash2(i, j + 8)),
        v = terrainNoise(x, y, 1180, 903);
      if (v < 0.32 || v > 0.77) {
        g.globalAlpha = 0.18;
        const hue = v > 0.77 ? '#fff1b2' : '#17263e';
        oval(g, x, y, 250, 107, hue + '48');
        g.beginPath();
        g.strokeStyle = hue;
        g.lineWidth = 13;
        g.moveTo(x - 145, y + 27);
        g.bezierCurveTo(x - 40, y - 80, x + 40, y - 84, x + 145, y - 16);
        g.stroke();
      }
    }
  g.globalAlpha = 1;
  const seen = new Set();
  for (const tree of trees) {
    const { x, y } = tree,
      key = Math.floor(x / 675) * 1000 + Math.floor(y / 675);
    if (seen.has(key)) continue;
    seen.add(key);
    const biome = regionAt(x, y).id;
    if (hash2(x, y) < (biome === 'pale' ? .25 : .58)) grove(g, x, y, biome);
  }
  g.restore();
}
export function atlasRiver(g, course) {
  const ramp = g.createLinearGradient(0, southBorder - 750, 0, southBorder + 750);
  ramp.addColorStop(0, '#5cbcd3');
  ramp.addColorStop(0.35, '#99deea');
  ramp.addColorStop(0.61, '#f5b560');
  ramp.addColorStop(1, '#dc613c');
  g.beginPath();
  for (let i = 0; i < course.points.length; i += 3) {
    const p = course.points[i];
    g.lineTo(p.x, p.y);
  }
  const mouth = course.points.at(-1);
  g.lineTo(mouth.x, mouth.y);
  for (const [w, col] of [
    [course.w * 3.1, '#3525396b'],
    [course.w * 2.4, '#133550'],
    [course.w * 1.65, course.name === 'The Rimeflow' ? ramp : '#62bfd2'],
    [course.w * 0.44, '#e4fffa95'],
  ]) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.stroke();
  }
}
export function atlasCrossings(g) {
  for (const b of bridges) {
    g.save();
    g.translate(b.x, b.y);
    g.rotate(Math.atan2(b.ay, b.ax));
    if (b.long>200)g.scale(b.long/175,1.15);
    g.fillStyle = '#392234';
    g.fillRect(-185, -86, 370, 172);
    g.fillStyle = '#fcdd94';
    g.fillRect(-175, -54, 350, 108);
    g.fillStyle = '#c99555';
    for (let i = -2; i <= 2; i++) g.fillRect(i * 76 - 14, -53, 28, 106);
    g.restore();
  }
}
// Keep the city's street plan at every zoom. The long-range print lies under the travel symbols.
// Near the gates use the same towers, curtains and building footprints that block movement on the ground.
const palettes = {
  sun: ['#856448', '#67212c', '#a63136', '#fbbd79', '#f6ca84'],
  moon: ['#476980', '#15314b', '#126078', '#67c4cd', '#d1ece5'],
  home: ['#80745c', '#4c4038', '#a2593c', '#db9458', '#ffdda0'],
};
function roofPlan(g, b, [, ink, roof, light, trim]) {
  const h = b.h ?? b.d,
    x = b.x - b.w / 2,
    y = b.y - h,
    w = b.w;
  const wall = ['wall', 'bastion', 'tower', 'rampart', 'fence'].includes(b.type);
  const grass = b.type === 'gardenPlot';
  g.fillStyle = '#111b2463';
  g.fillRect(x + 10, y + 14, w, h);
  g.fillStyle = ink;
  g.fillRect(x, y, w, h);
  g.fillStyle = grass ? '#83a562' : wall || b.kind === 'keep' ? trim : roof;
  g.fillRect(x + 6, y + 6, w - 12, h - 12);
  if (wall || grass) return;
  poly(
    g,
    b.kind === 'keep' ? '#fff4c5' : light,
    [x + 7, y + 7],
    [x + w - 7, y + 7],
    [x + w * 0.76, y + h * 0.49],
    [x + w * 0.24, y + h * 0.49],
    [x + 7, y + h - 7],
  );
  poly(g, '#121d353b', [x + w - 7, y + 7], [x + w - 7, y + h - 7], [x + w * 0.76, y + h * 0.52]);
}
export function atlasHamlet(g, p) {
  for (const b of p.buildings) roofPlan(g, b, palettes[p.side]);
}
export function atlasTown(g, s, outline) {
  const [earth, ink, roof, , trim] = palettes[s.side];
  g.save();
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  for (const [u, v] of outline) g.lineTo(s.x + u, s.y + v);
  g.closePath();
  g.fillStyle = earth;
  g.fill();
  g.strokeStyle = ink;
  g.lineWidth = 29;
  g.stroke();
  g.save();
  g.clip();
  g.lineWidth = 250;
  g.strokeStyle = '#15233442';
  g.stroke();
  g.strokeStyle = trim + '49';
  g.lineWidth = 48;
  g.stroke();
  g.beginPath();
  for (const p of s.gates) {
    g.moveTo(p.x, p.y);
    g.lineTo(s.x, s.y);
  }
  g.strokeStyle = trim + '65';
  g.lineWidth = 121;
  g.stroke();
  oval(g, s.x, s.y, 343, 310, trim + '49');
  oval(g, s.x, s.y, 234, 210, '#1426394f');
  oval(g, s.x, s.y, 215, 194, trim + '62');
  for (const b of s.buildings) roofPlan(g, b, palettes[s.side]);
  g.restore();
  g.beginPath();
  for (const w of s.walls) {
    g.moveTo(w.x, w.y);
    g.lineTo(w.x2, w.y2);
  }
  for (const [width, c] of [
    [73, ink],
    [39, trim],
  ]) {
    g.lineWidth = width;
    g.strokeStyle = c;
    g.stroke();
  }
  for (const t of s.towers) {
    const r = t.gate ? 66 : 55;
    oval(g, t.x, t.y, r, r, ink);
    oval(g, t.x, t.y - 6, r * 0.73, r * 0.73, trim);
    oval(g, t.x, t.y - 6, r * 0.44, r * 0.44, t.gate ? roof : earth);
  }
  g.restore();
}
export function ship(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const ink = '#152039';
  oval(g, 0, 109, 302, 75, '#90e7d2a1');
  poly(g, ink, [-290, 16], [20, 84], [311, -14], [190, 134], [-121, 154]);
  poly(g, '#b86b47', [-210, 59], [12, 111], [230, 37], [174, 99], [-107, 128]);
  g.fillStyle = ink;
  g.fillRect(-8, -320, 23, 411);
  poly(g, '#ef8755', [0, -312], [-167, -312], [-117, -274], [-168, -253], [0, -253]);
  poly(g, '#ffebc2', [-31, -236], [-185, -164], [-263, -17], [-26, 31]);
  poly(g, '#eebb75', [30, -245], [222, -11], [35, 28]);
  poly(g, '#fff1c8', [32, -240], [164, -49], [32, -3]);
  g.restore();
}
function compass(g, x, y) {
  g.save();
  g.translate(x, y);
  const gold = '#d9ae70',
    dark = '#152639',
    light = '#ffebbf';
  g.globalAlpha = 0.87;
  for (const [r, w, c] of [
    [1130, 18, gold],
    [950, 32, gold],
    [896, 12, light],
    [550, 21, gold],
  ])
    oval(g, 0, 0, r, r, c, w);
  for (let i = 0; i < 48; i++) {
    g.rotate(tau / 48);
    g.fillStyle = i % 3 ? gold : light;
    g.fillRect(-13, -1090, 26, i % 3 ? 55 : 101);
  }
  for (const i of [1, 3, 5, 7, 2, 4, 6, 0]) {
    g.save();
    g.rotate((i * tau) / 8);
    const r = i % 2 ? 833 : i ? 1260 : 1440;
    poly(g, dark, [-229, -195], [0, -r - 60], [229, -195], [0, 31]);
    poly(g, gold, [-180, -181], [0, -r], [173, -181], [0, 0]);
    poly(g, light, [-181, -181], [0, -r], [0, 0]);
    if (i === 0) poly(g, '#db694b', [-118, -624], [0, -r], [112, -624], [0, -711]);
    g.restore();
  }
  oval(g, 0, 0, 190, 190, dark);
  oval(g, 0, 0, 139, 139, gold);
  oval(g, 0, 0, 78, 78, light);
  g.fillStyle = light;
  g.textAlign = 'center';
  g.font = 'bold 360px Georgia';
  g.fillText('N', 0, -1530);
  g.restore();
}
export function atlasVoyages(g) {
  // Keep the compass in open water, below Skybreak.
  g.save();
  g.translate(70000, 46280);
  g.scale(1.22, 1.22);
  compass(g, 0, 0);
  g.restore();
  for (let i=0;i<ferries.length;i+=2) {
    const jetty=ferries[i];
    g.save();
    g.beginPath();
    g.moveTo(jetty.x, jetty.y);
    g.lineTo(jetty.to.x, jetty.to.y);
    g.strokeStyle = '#ffe2a4';
    g.lineWidth = 45;
    g.setLineDash([65, 104]);
    g.stroke();
    g.restore();
    ship(g, (jetty.x+jetty.to.x)*.5, (jetty.y + jetty.to.y) * 0.5, i?0.78:1.17);
  }
  for(const s of spans){
    g.save();g.translate(s.cx,s.cy);
    g.fillStyle='#302239';g.fillRect(-s.len,-56,s.w,112);
    g.fillStyle='#ead7ac';g.fillRect(-s.len,-26,s.w,52);
    for(const x of [-s.half,s.half])g.fillRect(x-27,-102,54,204);
    g.restore();
  }
}
