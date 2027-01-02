// The travelling post. Only draw the hero’s current roadside errand, using the same ground points and beats as E.
import { player, state } from '../core/state.js';
import { closeEnough } from '../combat/altitude.js';
import { nearbyWork, postalScene } from '../quests/postWork.js';
import { ctx as g, inView } from './canvas.js';
import { light } from './gradients.js';
import { stroke, spot, plane, gem, box } from './travertine.js';

const { cos, sin, PI } = Math;
const night = '#1c162d',
  coal = '#352639',
  shade = '#5d3741',
  rust = '#a65432',
  brass = '#e29c46',
  gold = '#ffcc60',
  cream = '#fff5b0',
  parchment = '#ffdd99',
  white = '#fffcec',
  water = '#75edff',
  slate = '#42435e',
  steel = '#78829d',
  cold = '#d4ecf0',
  green = '#92f5a4';
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
function arc(x, y, rx, ry, width, color, start = 0, length = 2 * PI) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, start, start + length);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
function bolt(x, y, metal = gold) {
  spot(g, x, y, 3, 3, night);
  spot(g, x, y, 2, 2, metal);
  spot(g, x - 0.5, y - 0.7, 1, 1, cream);
}
function twin(fn) {
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    fn(s);
    g.restore();
  }
}
function flecks(t, x, y, w, h, c, n = 7) {
  for (let i = 0; i < n; i++) {
    const f = (t * 0.57 + i * 0.312) % 1,
      dx = x + sin(i * 21.37 + f * 1.6) * w,
      r = sin(f * PI);
    gem(g, dx, y - f * h, r * 1.9, r * 4, c);
  }
}
function words(name, color, x, y) {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 12px Georgia';
  const w = g.measureText(name).width / 2 + 10;
  plane(g, night + 'ec', x - w - 5, y, x - w, y - 10, x + w, y - 10, x + w + 5, y, x + w, y + 10, x - w, y + 10);
  stroke(g, color, 1.4, x - w, y + 10, x + w, y + 10);
  g.fillStyle = white;
  g.fillText(name, x, y);
}
function chevron(x, y, hue) {
  plane(g, night, x - 10, y - 7, x, y - 3, x + 10, y - 7, x, y + 7);
  plane(g, hue, x - 7, y - 5, x, y - 2, x + 7, y - 5, x, y + 4);
}
// The closed rim and four arrowheads appear only during a catch, hammer, shutter or landing window.
function dial(color, active, t) {
  spot(g, 0, 2, 69, 42, '#17133336');
  arc(0, 2, 70, 42, 4.5, night + 'a0');
  arc(0, 2, 70, 42, 2, active ? color : '#fff0c94d');
  if (!active) return;
  light(g, 0, -8, 92, color + '5b', 0.72);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2;
    const x = cos(a) * 70,
      y = 2 + sin(a) * 42;
    gem(g, x, y, 6, 8, night);
    gem(g, x, y, 4, 6, color);
    gem(g, x, y, 1.5, 3, white);
    arc(0, 2, 63, 36, 2.4, color, t * 0.7 + a, 0.55);
  }
}
function crate(w, h) {
  const y = -h;
  spot(g, 3, 3, w + 8, 11, '#14132689');
  plane(g, night, -w - 3, -h, w + 3, -h, w, 4, 0, 10, -w, 4);
  plane(g, shade, -w, y + 2, w, y + 2, w - 2, 2, 0, 7, -w + 2, 2);
  plane(g, rust, -w, y + 2, 0, y + 2, 0, 6, -w + 2, 1);
  stroke(g, brass, 1.6, -w + 2, -3, 0, 2, w - 2, -3);
  twin(() => {
    stroke(g, night, 3, w - 6, y + 1, w - 7, 2);
    bolt(w - 6, y + 6, brass);
  });
  plane(g, night, -w - 3, y, 0, y - 8, w + 3, y, 0, y + 7);
  plane(g, brass, -w, y, 0, y - 6, w, y, 0, y + 5);
  plane(g, shade, -w + 8, y, 0, y - 4, w - 8, y, 0, y + 3);
}
function crane(s, t) {
  const { phase, ready } = s;
  const h = 26 + phase * 70;
  const f = sin(t * 6.6) * 15;
  spot(g, 0, 0, 24 - 7 * phase, 8 - 2 * phase, '#0d112c9e');
  arc(0, 0, 24 + 36 * phase, 12 + 21 * phase, 2.5, ready ? cream : brass);
  if (ready) flecks(t, 0, -5, 24, 45, gold, 5);
  g.save();
  g.translate(0, -h);
  g.rotate(-0.07 + sin(t * 3.2) * 0.08);
  light(g, 0, 0, 64, ready ? '#ffdc6696' : '#e79d4944');
  // Folded wings hinge on the central ridge. The longer neck and trailing thread travel with the body.
  plane(g, night, -11, 9, -24, -25 - f, 8, -7, 17, 6);
  plane(g, brass, -8, 6, -19, -20 - f, 7, -5, 13, 5);
  stroke(g, cream, 1, -17, -17 - f, -4, -1);
  stroke(g, rust, 2.8, -16, 6, -26, 13 + sin(t * 4) * 3, -36, 10, -40, 13);
  plane(g, night, -44, -6, -6, -4, 11, 1, 21, -21, 28, -18, 38, -7, 24, -13, 20, 9, 0, 15, -17, 9);
  plane(g, gold, -38, -4, -3, -2, 12, 3, 22, -19, 25, -14, 18, 7, 3, 12, -15, 7);
  plane(g, cream, -38, -4, -5, -1, 4, 7, -14, 4);
  plane(g, rust, 1, 12, 10, 0, 18, 6);
  plane(g, white, 10, 1, 22, -19, 17, 1);
  plane(g, brass, 22, -18, 27, -16, 34, -9, 25, -14);
  spot(g, 24, -16, 1.4, 1.4, night);
  plane(g, night, -17, 7, -5, -6, -38, -24 + f, 1, -12, 12, 4, -6, 10);
  plane(g, parchment, -13, 6, -2, -5, -30, -20 + f, 0, -10, 9, 3, -5, 8);
  plane(g, white, -28, -19 + f, 1, -10, 9, 3);
  plane(g, brass, -13, 6, -2, -5, 5, 4);
  spot(g, -3, 6, 4.4, 4.4, shade);
  spot(g, -3, 5, 3.4, 3.4, '#de4837');
  gem(g, -3, 5, 1.5, 2.3, cream);
  g.restore();
}
function anvil(s, t) {
  crate(28, 16);
  const { ready, phase } = s;
  light(g, 0, -56, 68, ready ? '#ff962587' : '#d640183f');
  plane(
    g,
    night,
    -35,
    -14,
    -28,
    -24,
    -12,
    -28,
    -15,
    -42,
    -30,
    -45,
    -31,
    -62,
    29,
    -62,
    27,
    -55,
    49,
    -52,
    32,
    -41,
    15,
    -40,
    12,
    -27,
    27,
    -23,
    30,
    -14,
  );
  plane(
    g,
    slate,
    -31,
    -16,
    -26,
    -22,
    -9,
    -26,
    -12,
    -45,
    -27,
    -48,
    -28,
    -59,
    27,
    -59,
    24,
    -53,
    43,
    -51,
    30,
    -44,
    12,
    -43,
    8,
    -25,
    25,
    -21,
    27,
    -16,
  );
  plane(g, steel, -27, -57, 26, -57, 23, -52, 43, -51, 26, -47, -25, -48);
  plane(g, cold, -28, -60, 23, -60, 27, -57, -28, -56);
  plane(g, steel, -11, -43, 5, -43, 2, -29, -8, -25);
  stroke(g, night, 3, -18, -46, 9, -45, 19, -46);
  gem(g, 1, -36, 6, 8, night);
  gem(g, 1, -37, 4, 5, ready ? gold : '#f46e3d');
  const wire = ready ? cream : '#ff8052';
  g.save();
  g.translate(0, -62);
  g.globalAlpha = 0.3 + 0.7 * phase;
  light(g, 0, 0, 47, '#ffb42bf4');
  g.restore();
  for (let i = 0; i < 5; i++) arc(-6 + i * 4, -64, 7, 5, 2.5, wire);
  stroke(g, wire, 2.2, 13, -64, 21, -67, 24, -84 - sin(t * 3) * 3, 18, -85);
  if (ready) flecks(t, 0, -62, 21, 44, cream);
}
function trough(s, t) {
  crate(34, 27);
  spot(g, 0, -29, 35, 12, night);
  spot(g, 0, -30, 33, 10, brass);
  spot(g, 0, -29, 31, 8, '#258ca7');
  arc(1, -28, 27, 5, 1.6, water, t * 3, 3.5);
  for (let i = 0; i < 3; i++) arc(-8 + i * 7, -30, 7, 6, 2, brass);
  light(g, 0, -28, 52, '#7aeeff73');
  for (let j = 0; j < 5; j++) {
    const f = (t * 0.56 + j / 5) % 1;
    g.save();
    g.globalAlpha = 0.8 * (1 - f);
    spot(g, -14 + j * 6 + sin(j + t * 3) * 5, -30 - 48 * f, 5 + 3 * f, 8 + 6 * f, cold);
    g.restore();
  }
}
function shutter(s, t) {
  const c = s.ready ? water : cream;
  const sweep = (s.phase - 0.5) * 78;
  plane(g, s.ready ? '#154997ad' : '#ffc4688d', -14, -38, 14, -38, sweep + 53, 28, sweep - 53, 28);
  crate(22, 16);
  stroke(g, night, 18, 0, -18, 0, -63);
  stroke(g, brass, 12, 0, -18, 0, -63);
  stroke(g, shade, 6, 0, -20, 0, -60);
  spot(g, 0, -52, 26, 26, night);
  spot(g, 0, -52, 23, 23, brass);
  spot(g, 0, -52, 20, 20, shade);
  spot(g, 0, -52, 17, 17, s.ready ? '#2156a4' : '#ff9933');
  light(g, 0, -52, 65, s.ready ? '#4f9bff95' : '#ffd572db');
  gem(g, 0, -52, 11, 16, c);
  gem(g, 0, -52, 4, 10, white);
  // Geared vanes close over the lens. Their gap follows the same phase as the cone on the ground.
  g.save();
  g.translate(0, -52);
  g.rotate(s.phase * 2.4);
  twin(() => {
    const x = 1.5 + 14 * s.phase;
    plane(g, night, x, -13, 20, -13, 28, 0, 20, 13, x, 13);
    plane(g, slate, x + 2, -11, 18, -11, 25, 0, 18, 11, x + 2, 11);
    stroke(g, s.ready ? water : steel, 2, x + 2, -10, x + 2, 10);
    bolt(21, 0);
  });
  g.restore();
  if (s.ready) flecks(t, 0, -18, 23, 51, water, 6);
}
function moth(s, t, settled) {
  const v = settled ? 0.21 + 0.06 * sin(4 * t) : 0.47 + 0.53 * Math.abs(cos(t * 9));
  const h = settled ? 39 : 64 + sin(t * 5) * 8;
  crate(17, 12);
  box(g, -12, -32, 24, 17, '#734991');
  spot(g, 0, -32, 14, 5, brass);
  for (let i = 1; i <= 4; i++) stroke(g, '#f7ccff', 1.4, -12, -32 + i * 4, 12, -32 + i * 4);
  g.beginPath();
  g.moveTo(-5, -32);
  g.quadraticCurveTo(-28, -61, 0, -h);
  g.strokeStyle = '#ffe4fc';
  g.lineWidth = 1;
  g.stroke();
  g.save();
  g.translate(settled ? 0 : 9 * sin(t * 3), -h);
  light(g, 0, 0, 54, '#f097ff88');
  twin(() => {
    g.save();
    g.scale(v, 1);
    plane(g, night, 1, -2, 15, -20, 38, -24, 31, -2, 18, 3, 25, 14, 16, 25, 3, 12);
    plane(g, '#ae58bb', 3, -1, 17, -18, 35, -21, 29, -4, 11, 4, 22, 14, 15, 21, 4, 11);
    plane(g, '#f6c4ff', 3, 2, 16, -15, 32, -18, 23, -6);
    spot(g, 24, -12, 4, 4, night);
    spot(g, 24, -12, 2, 2, cream);
    gem(g, 12, 11, 5, 7, '#ffc9ef');
    g.restore();
    stroke(g, night, 1.8, 0, -4, 4, -13, 10, -15);
    spot(g, 10, -15, 2, 2, cream);
  });
  spot(g, 0, 3, 5, 12, night);
  spot(g, 0, 3, 3, 9, cream);
  gem(g, 0, 3, 2, 5, '#d4509d');
  g.restore();
  if (!settled) flecks(t, 0, -28, 21, 53, '#ffe1fe', 5);
}
// The same icon at two scales, on a physical station and on the board showing the next three steps.
function sky(j, c) {
  if (j === 0) {
    for (let k = 0; k < 8; k++) {
      g.rotate(PI / 4);
      gem(g, 0, -14, 2.5, 4, cream);
    }
    spot(g, 0, 0, 10, 10, c);
    spot(g, -2, -2, 6, 6, cream);
  } else if (j === 1) {
    g.save();
    g.rotate(PI / 4);
    gem(g, 0, 0, 17, 3, c);
    gem(g, 0, 0, 3, 17, c);
    g.restore();
    gem(g, 0, 0, 4, 19, white);
    gem(g, 0, 0, 19, 4, white);
    gem(g, 0, 0, 7, 8, c);
    gem(g, 0, 0, 3, 4, white);
  } else {
    spot(g, -2, 0, 13, 15, c);
    spot(g, 4, -4, 12, 13, night);
    arc(-2, 0, 12, 14, 2, white, PI * 0.46, PI * 0.94);
    gem(g, 8, -5, 2, 6, cream);
    gem(g, 8, -5, 5, 2, cream);
  }
}
function fungi(j, c) {
  stroke(g, night, 11, 0, 15, 1, 5, -1, -6);
  stroke(g, '#dfa67e', 7, 0, 15, 1, 5, -1, -6);
  stroke(g, white, 3, 1, 14, 2, 4, 0, -6);
  switch (j) {
    case 0:
      plane(g, night, -21, 6, -16, -4, -11, -14, -2, -19, 9, -17, 15, -9, 18, 3, 22, 7, 0, 9);
      plane(g, rust, -18, 5, -13, -4, -9, -12, -2, -17, 8, -15, 13, -8, 16, 3, 18, 5, 0, 6);
      plane(g, c, -17, 4, -7, -13, 0, -16, 8, -12, 11, -5, -5, -2);
      spot(g, -4, -10, 4.3, 3, cream);
      spot(g, 5, -6, 2, 2, cream);
      stroke(g, parchment, 2.5, -16, 5, -5, 7, 16, 5);
      break;
    case 1:
      plane(g, night, -14, 1, -9, -16, -3, -24, 3, -23, 10, -13, 14, 2, 9, 8, -6, 9);
      plane(g, c, -11, 0, -7, -15, -2, -21, 2, -20, 9, -10, 11, 1, 8, 6, -6, 7);
      for (const [x, y] of [
        [0, -15],
        [-5, -8],
        [4, -8],
        [0, 0],
        [-7, 1],
        [7, 1],
      ]) {
        gem(g, x, y, 3.5, 5, '#2a5271');
        gem(g, x, y - 2, 1.6, 2, night);
      }
      break;
    case 2:
      plane(g, night, -21, -11, 21, -11, 16, 3, 7, 10, -7, 10, -15, 4);
      plane(g, c, -18, -10, 18, -10, 13, 2, 7, 8, -5, 8, -13, 2);
      spot(g, 0, -10, 21, 8, night);
      spot(g, 0, -10, 18, 6, c);
      spot(g, 0, -9, 15, 4, '#843a70');
      stroke(g, white, 2.5, -16, -10, -13, -7, -3, -5);
      break;
  }
}
function stamp(j, c) {
  if (j === 1) return sky(j, c);
  if (j === 0) {
    plane(g, c, -13, 15, -10, -3, -2, -1, -5, -10, 6, -17, 16, -18, 12, -4, 2, 0, 8, 3, -6, 9);
    stroke(g, white, 2.5, -14, 16, 0, 0, 10, -13);
  } else {
    twin(() => {
      spot(g, 7, -6, 9, 9, c);
      plane(g, c, 0, -5, 15, -2, 0, 16);
    });
    stroke(g, white, 2, -12, -7, -9, -11, -6, -11);
  }
}
function symbol(work, mark, x, y, size = 1) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  ({ lens: sky, brew: fungi, press: stamp })[work](mark.j, mark.color);
  g.restore();
}
function lens(mark, t) {
  crate(19, 13);
  const c = mark.color;
  twin(() => {
    stroke(g, night, 9, 10, -17, 28, -39, 30, -60);
    stroke(g, brass, 5, 10, -17, 28, -39, 30, -60);
    bolt(30, -60);
  });
  g.save();
  g.translate(0, -51 + sin(t * 1.9 + mark.j) * 3);
  light(g, 0, 0, 62, c + '75');
  gem(g, 0, 0, 34, 39, night);
  gem(g, 0, 0, 31, 35, c);
  plane(g, white, -31, 0, 0, -35, 0, -24);
  plane(g, steel, 31, 0, 0, 35, 0, 26);
  gem(g, 0, 0, 25, 29, night);
  symbol('lens', mark, 0, 0);
  g.restore();
}
function planter(mark, t) {
  const c = mark.color;
  spot(g, 0, 2, 31, 11, night + '80');
  plane(g, night, -29, -25, 29, -25, 18, 2, 0, 7, -17, 3);
  plane(g, '#285859', -26, -23, 26, -23, 16, 0, 0, 4, -15, 0);
  stroke(g, green, 2, -22, -14, 0, -9, 23, -14);
  spot(g, 0, -26, 30, 11, night);
  spot(g, 0, -27, 27, 9, brass);
  spot(g, 0, -27, 24, 7, shade);
  twin(() => {
    plane(g, night, 6, -26, 21, -43, 36, -44, 32, -31, 18, -23);
    plane(g, '#54ac71', 11, -26, 23, -40, 33, -41, 27, -31, 17, -25);
    stroke(g, green, 1.3, 15, -27, 26, -36);
  });
  light(g, 0, -38, 65, c + '68');
  g.save();
  g.translate(0, -25);
  g.rotate(0.08 * sin(1.9 * t + mark.j));
  symbol('brew', mark, 0, -19, 1.24);
  g.restore();
  flecks(t, 0, -29, 24, 48, c, 5);
}
function press(mark, t, active) {
  const y = -54 - (active ? sin(4 * t) * 3 : 0);
  crate(30, 13);
  twin(() => {
    stroke(g, night, 10, 24, -15, 24, -67);
    stroke(g, brass, 6, 24, -15, 24, -67);
    bolt(24, -60);
  });
  plane(g, night, -33, -61, -26, -76, 26, -76, 33, -61, 26, -58, -26, -58);
  box(g, -25, -73, 50, 8, rust);
  stroke(g, night, 8, 0, -70, 32, -93);
  stroke(g, brass, 4, 0, -70, 32, -93);
  spot(g, 32, -93, 6, 6, night);
  spot(g, 32, -93, 4, 4, mark.color);
  box(g, -13, y, 26, 21, steel);
  box(g, -23, y + 17, 46, 6, night);
  box(g, -21, y + 19, 42, 2, brass);
  plane(g, white, -20, -18, 14, -19, 23, -13, 0, -9, -22, -12);
  spot(g, 0, y, 23, 23, night);
  spot(g, 0, y, 20, 20, brass);
  spot(g, 0, y, 18, 18, night);
  symbol('press', mark, 0, y, 0.79);
}
function sequence(s, t) {
  const m = s.marks[1];
  g.save();
  g.translate(m.x, m.y - m.z - 134);
  twin(() => {
    stroke(g, night, 4, 38, 11, 38, 52);
    stroke(g, brass, 2, 38, 11, 38, 52);
  });
  plane(g, night, -74, 0, -66, -24, 66, -24, 74, 0, 66, 24, -66, 24);
  stroke(g, brass, 2, -70, 0, -64, -21, 64, -21, 70, 0, 64, 21, -64, 21, -70, 0);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 43,
      mark = s.marks[s.row[i]];
    const active = i === s.index,
      done = i < s.index;
    if (active) light(g, x, 0, 34, mark.color + '9a');
    spot(g, x, 0, 17, 17, active ? cream : slate);
    spot(g, x, 0, 15, 15, night);
    symbol(s.work, mark, x, 0, s.work === 'brew' ? 0.6 : 0.71);
    if (i < 2) stroke(g, parchment, 1.8, x + 20, -3, x + 23, 0, x + 20, 3);
    if (active) chevron(x, -28 + 2 * sin(t * 4), cream);
    if (done) {
      stroke(g, night, 5, x - 7, 9, x, 14, x + 12, 2);
      stroke(g, green, 3, x - 7, 9, x, 14, x + 12, 2);
    }
  }
  g.restore();
}
function postbox(mark, t) {
  const ward = mark.side === 'wardens';
  const c = ward ? gold : green;
  crate(28, 43);
  box(g, -26, -40, 52, 8, night);
  stroke(g, brass, 2, -24, -30, 23, -30);
  gem(g, 0, -18, 10, 10, c);
  gem(g, 0, -18, 5, 6, night);
  g.save();
  g.translate(0, -65 + sin(3 * t) * 3);
  light(g, 0, 0, 52, c + '75');
  if (ward) {
    plane(g, night, -20, -13, 0, -21, 20, -13, 15, 4, 0, 19, -15, 4);
    plane(g, rust, -17, -11, 0, -17, 17, -11, 12, 2, 0, 15, -12, 2);
    plane(g, c, -8, 1, -11, -8, -3, -4, 1, -14, 9, -3, 6, 7, -1, 11);
  } else {
    arc(0, 0, 17, 17, 4, night);
    arc(0, 0, 17, 17, 2, c);
    plane(g, '#388575', -8, 7, -10, -5, 2, -13, 11, -14, 9, 2, -4, 12);
    stroke(g, c, 2.4, -10, 12, 6, -9);
  }
  g.restore();
  words(mark.name, c, 0, -108);
}
function boards(s, t) {
  const active = s.row[s.index];
  if (!s.end) sequence(s, t);
  for (const m of s.marks) {
    if (!inView(m.x, m.y - m.z, 180)) continue;
    g.save();
    g.translate(m.x, m.y - m.z);
    if (s.end) {
      dial(m.side === 'wardens' ? gold : green, true, t);
      postbox(m, t);
    } else {
      const on = m.j === active;
      dial(m.color, on, t);
      if (s.work === 'lens') lens(m, t);
      if (s.work === 'brew') planter(m, t);
      if (s.work === 'press') press(m, t, on);
      words(m.name, m.color, 0, 26);
      if (on) chevron(0, -95 + sin(t * 4) * 3, m.color);
    }
    g.restore();
  }
}
export function drawPostWork() {
  const q = nearbyWork();
  if (!q) return;
  const s = postalScene(q);
  if (!s.marks.some((m) => inView(m.x, m.y - m.z, 182))) return;
  const t = calm?.matches ? 0 : state.time;
  g.save();
  g.lineCap = g.lineJoin = 'round';
  if (s.row) boards(s, t);
  else {
    const m = s.aim;
    const nearby = closeEnough(player, m, 72);
    const active = s.ready && (s.work !== 'moth' || nearby);
    g.translate(m.x, m.y - m.z);
    dial(m.color, active, t);
    if (s.work === 'catch') crane(s, t);
    if (s.work === 'temper') (s.last ? trough : anvil)(s, t);
    if (s.work === 'shadow') shutter(s, t);
    if (s.work === 'moth') moth(s, t, active);
    if (nearby) {
      const c = active ? m.color : steel;
      const y = -114;
      gem(g, 0, y, 12, 15, night);
      gem(g, 0, y, 9, 12, c);
      if (active) stroke(g, night, 2.5, -5, y, -1, y + 5, 6, y - 5);
      else {
        stroke(g, night, 2, -4, y - 5, 4, y - 5, -4, y + 5, 4, y + 5, -4, y - 5);
      }
    }
  }
  g.restore();
}
