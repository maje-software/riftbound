// The royal causeway. Project stone courses from their real height once, then animate the fire and blood flowing uphill.
import { ctx, stillCanvas } from './canvas.js';
import { aura, chain, gradient, poly } from './ironwork.js';
import { hash2 } from '../core/math.js';
import { citadel, ramp, rampWidth } from '../world/citadel.js';
import { terrainZ } from '../world/elevation.js';

const night = '#080a16',
  gold = '#b88152',
  steel = '#818aa0',
  sides = [-1, 1];
const { head, foot, apron, pylons } = ramp;
let gate; // the height there, asked when first drawn: the land is made after this file is read
const yAt = (y) => y + (gate ??= terrainZ(citadel.x, citadel.y)) - terrainZ(citadel.x, citadel.y + y);
function line(g, colour, width, ...points) {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.beginPath();
  for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.stroke();
}
function lozenge(g, x, y, w, h, c) {
  poly(g, c, x - w, y, x, y - h, x + w, y, x, y + h);
}
function mirror(g, paint) {
  for (const s of sides) {
    g.save();
    g.scale(s, 1);
    paint(s);
    g.restore();
  }
}

// Broken joints, light on the uphill lips and broad slabs narrowing towards the gate.
function paving(g) {
  const base = yAt(apron);
  aura(g, 0, base - 32, 377, 101, '#03010bde');
  const start = 58,
    top = 146,
    bottom = rampWidth(foot);
  poly(g, night, -top, start, top, start, bottom, base - 59, bottom + 21, base + 1, -bottom - 21, base + 1, -bottom, base - 59);
  const courses = 20,
    width = (y) => top + ((bottom - top) * (y - start)) / (foot - start);
  for (let i = 0; i < courses; i++) {
    const a = start + ((foot - start) * i) / courses,
      b = start + ((foot - start) * (i + 1)) / courses;
    const y = yAt(a),
      v = yAt(b),
      w = width(a),
      u = width(b);
    const n = i % 2 ? 7 : 6;
    for (let j = 0; j < n; j++) {
      const from = (j / n) * 2 - 1,
        to = ((j + 1) / n) * 2 - 1;
      const x = from * w,
        xx = to * w,
        c = hash2(i + 203, j);
      poly(
        g,
        gradient(g, y, v - y, c > 0.51 ? '#52536a' : '#474e64', c > 0.33 ? '#393b52' : '#30334b', '#29293d'),
        x + 1,
        y + 1,
        xx - 1,
        y + 1,
        to * u - 1,
        v - 1,
        from * u + 1,
        v - 1,
      );
      line(g, '#a5a6b057', 1.4, x + 2, y + 2, xx - 2, y + 2);
      if (c < 0.3) line(g, '#171322a6', 1.3, x + 10, v - 1, x + 16, v - 9, x + 14, v - 14, x + 28, v - 20);
      if (c > 0.81) poly(g, '#a79dbb20', x + 1, y + 1, xx - 6, y + 1, x + 6, y + 8);
    }
  }
  // The last few courses fan out onto the ordinary ward road.
  for (let k = 0; k < 5; k++) {
    const y = yAt(foot + ((apron - foot) * k) / 5),
      v = yAt(foot + ((apron - foot) * (k + 1)) / 5),
      w = bottom + 4 * k;
    const colour = gradient(g, y, v - y, '#9192a3', '#555774', '#353850', '#171827', '#090919');
    poly(g, colour, -w, y, w, y, w + 3, v, -w - 3, v);
    for (let n = -4; n <= 4; n++) {
      const x = n * 54 + (k % 2) * 23;
      if (Math.abs(x) < w - 2) line(g, '#13122294', 1.5, x, y, x, v);
    }
  }
  const last = yAt(foot);
  mirror(g, () => {
    line(g, night, 23, 122, start, bottom - 23, last);
    line(g, '#675242', 19, 122, start, bottom - 23, last);
    line(g, '#161829', 15, 122, start, bottom - 23, last);
    line(g, '#c4905c', 1.6, 115, start, bottom - 30, last);
    line(g, '#9292ad', 1.6, 133, start, bottom - 12, last);
    for (let j = 0; j < 18; j++) {
      const t = (j + 0.55) / 18,
        x = 122 + t * (bottom - 145),
        y = start + (last - start) * t;
      lozenge(g, x, y, 4, 8, j % 3 ? '#635567' : '#e39d56');
    }
    // Broad diagonal braces under the central blade.
    for (let i = 0; i < 6; i++) {
      const y = 268 + i * 97,
        x = 116 + (y - 58) * 0.117;
      line(g, '#171726', 7, x, y + 47, 42, y, 9, y - 12);
      line(g, '#a5a2b05c', 2, x, y + 44, 42, y - 3, 9, y - 15);
    }
    for (const c of [night, '#a98560', '#211f30']) {
      line(g, c, c === night ? 11 : c === '#a98560' ? 7 : 4, 57, 201, 79, 352, 144, 484, 92, 612, 115, last);
    }
  });
  for (const y of [start, yAt(head) - 10, last - 3]) {
    const w = width(y === start ? start : y === last - 3 ? foot : head);
    g.fillStyle = night;
    g.fillRect(-w, y, 2 * w, 8);
    g.fillStyle = gold;
    g.fillRect(-w, y + 2, 2 * w, 1.6);
  }
}

// The crowned blade is set in the paving. Its tip points to Hemon's door.
function sigil(g) {
  g.save();
  g.translate(0, yAt(444));
  for (const [w, h, c] of [
    [63, 277, night],
    [58, 259, '#907258'],
    [53, 243, '#151728'],
    [43, 228, '#28293d'],
  ])
    lozenge(g, 0, 43, w, h, c);
  mirror(g, () => {
    poly(g, '#64667e', 0, -178, 12, -64, 0, 218);
    poly(g, '#232034', 0, -162, 7, -64, 0, 175);
    line(g, gold, 2, 0, 309, 19, 257, 15, 109);
    poly(g, '#171527', 0, 321, 11, 277, 0, 176);
    poly(g, '#a8855b', 0, 303, 5, 270, 0, 232);
  });
  const n = gradient(g, -82, 151, '#d2b590', '#7e5b49', '#2b1b2b', '#ba8458');
  for (const [w, h, c] of [
    [90, 91, night],
    [85, 86, n],
    [81, 82, night],
    [73, 75, '#4d3545'],
    [70, 72, '#181726'],
  ]) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(0, 0, w, h, 0, 0, 2 * Math.PI);
    g.fill();
  }
  for (let j = 0; j < 24; j++) {
    g.rotate(Math.PI / 12);
    lozenge(g, 0, 77, 2, 4, j % 3 ? '#7c5a4e' : '#d2a469');
  }
  mirror(g, () => {
    poly(g, night, 0, 63, 44, 15, 60, -40, 35, -17, 30, -42, 14, -16, 0, -61);
    poly(g, n, 0, 57, 37, 16, 53, -27, 30, -4, 27, -26, 12, -3, 0, -47);
    poly(g, '#171625', 0, 41, 28, 12, 38, -3, 23, 6, 20, -4, 10, 8, 0, -24);
    line(g, '#c18d62', 2, 0, 47, 30, 18, 46, -11);
  });
  lozenge(g, 0, 2, 16, 32, '#e89d69');
  lozenge(g, 0, 2, 13, 28, '#b5263a');
  poly(g, '#ff754e', 0, -26, 0, 4, -13, 2);
  poly(g, '#770e2c', 0, 30, 0, 4, 13, 2);
  g.restore();
}

// Cut away the flanks to show the hot rock and the iron ribs that support the road.
function parapet(g) {
  const top = yAt(head),
    base = yAt(foot),
    a = rampWidth(head),
    b = rampWidth(foot);
  const band = (x, w, fill, up = 0) =>
    poly(g, fill, a + x, top - up, a + x + w, top - up, b + x + w, base - up, b + x, base - up);
  aura(g, 233, base - 271, 211, 418, '#110419c9');
  band(-4, 86, night);
  band(10, 53, '#3c1629');
  band(16, 31, '#952538');
  band(21, 12, '#db422a');
  band(22, 3, '#ffa64e');
  for (let i = 0; i < 15; i++) {
    const t = (i + 0.5) / 15,
      x = a + (b - a) * t,
      y = top + (base - top) * t;
    aura(g, x + 27, y, 43, 67, '#ff42235a');
    poly(g, night, x + 5, y - 34, x + 64, y - 12, x + 84, y + 33, x + 41, y + 19, x + 5, y + 5);
    poly(g, '#33344c', x + 9, y - 29, x + 60, y - 8, x + 75, y + 24, x + 33, y + 6);
    poly(g, '#151522', x + 9, y - 29, x + 47, y - 6, x + 75, y + 24, x + 38, y + 4);
    line(g, steel, 2, x + 14, y - 26, x + 57, y - 8, x + 73, y + 19);
    line(g, '#b54c40', 2, x + 16, y + 8, x + 43, y + 17, x + 79, y + 29);
  }
  band(-4, 23, night, 18);
  band(-4, 6, '#65677e', 15);
  band(-9, 2, '#c47f48');
  band(48, 21, night, 21);
  band(49, 14, '#4c4e68', 25);
  band(47, 3, steel, 25);
  for (let i = 0; i < 18; i++) {
    const t = i / 18,
      x = a + (b - a) * t,
      y = top + (base - top) * t;
    line(g, night, 3, x + 49, y - 22, x + 64, y - 22);
    lozenge(g, x + 55, y - 9, 3, 4, gold);
  }
  // A low outside retaining wall with light leaking through the joints.
  for (let i = 0; i < 10; i++) {
    const t = (i + 0.5) / 10,
      x = a + (b - a) * t + 58,
      y = top + (base - top) * t;
    poly(g, night, x - 16, y - 15, x - 9, y - 82, x + 10, y - 18, x + 8, y + 3);
    poly(g, '#505672', x - 12, y - 15, x - 9, y - 72, x - 3, y - 21, x + 5, y - 4);
    poly(g, '#242843', x - 9, y - 70, x + 6, y - 19, x - 3, y - 21);
    line(g, '#bd8f6b', 1.5, x - 9, y - 73, x - 13, y - 21);
  }
}

// A split iron crown holds each brazier above its buttress.
function pylon(g, i) {
  const x = rampWidth(pylons[i]) + 34,
    y = yAt(pylons[i]);
  g.save();
  g.translate(x, y);
  const scale = 0.85 + i * 0.095;
  g.scale(scale, scale);
  aura(g, 0, 7, 112, 48, '#050313fa');
  const metal = gradient(g, -146, 150, '#8997b6', '#4d526c', '#282d49', '#19192e', '#434765');
  for (let n = 0; n < 3; n++) {
    const w = 62 - n * 6,
      v = 10 - n * 10;
    poly(g, night, -w, v - 13, w, v - 13, w, v, -w, v);
    poly(g, '#353951', -w, v - 12, w, v - 12, w - 5, v - 7, -w + 4, v - 7);
    line(g, n === 1 ? gold : steel, 2, -w + 2, v - 12, w - 2, v - 12);
  }
  poly(g, night, -50, -11, -41, -95, 0, -159, 41, -95, 50, -11);
  poly(g, metal, -43, -15, -33, -96, 0, -123, 34, -96, 44, -15);
  mirror(g, () => {
    poly(g, '#0f1120', 0, -12, 0, -115, 20, -93, 29, -15);
    poly(g, '#333751', 25, -19, 22, -82, 34, -91, 42, -18);
    line(g, steel, 2, 24, -77, 30, -18);
    line(g, gold, 2, 32, -79, 37, -19);
    poly(g, night, 23, -85, 49, -133, 40, -173, 69, -135, 58, -90, 0, -54);
    poly(g, '#5c647d', 29, -87, 54, -131, 45, -160, 65, -133, 52, -93, 2, -60);
    poly(g, '#1e2035', 40, -90, 58, -127, 46, -159, 65, -133, 52, -93, 2, -60);
    line(g, '#bea582', 2, 45, -161, 55, -130, 33, -91);
    line(g, '#de7147', 2, 58, -103, 53, -89, 21, -68);
  });
  // One long flared blade on the outer side, facing away from the player.
  const h = 175 + 20 * i;
  poly(g, night, 29, -33, 59, -95, 93, -h, 91, -98, 66, -39, 60, -12);
  poly(g, metal, 40, -43, 62, -91, 88, -h + 15, 86, -102, 59, -36, 57, -22);
  poly(g, '#212339', 88, -h + 15, 75, -108, 50, -44, 58, -34, 86, -102);
  line(g, '#cdab7d', 2.3, 89, -h + 10, 87, -100, 59, -29);
  poly(g, night, -48, -101, 48, -101, 35, -73, 0, -62, -35, -73);
  poly(g, '#874238', -41, -96, 41, -96, 31, -79, 0, -69, -31, -79);
  poly(g, '#fb8949', -39, -96, 39, -96, 25, -91, -25, -91);
  line(g, gold, 3, -45, -99, 45, -99);
  poly(g, night, 0, -80, 27, -63, 25, -32, 0, -10, -25, -32, -27, -63);
  poly(g, '#986043', 0, -75, 23, -61, 21, -34, 0, -15, -21, -34, -23, -61);
  poly(g, '#451426', 0, -70, 19, -59, 18, -36, 0, -19, -18, -36, -19, -59);
  lozenge(g, 0, -46, 11, 21, '#eba968');
  lozenge(g, 0, -46, 7, 15, '#ae0d2b');
  poly(g, '#ff8861', 0, -61, 0, -45, -7, -46);
  g.restore();
}

let masonry, feet, middle; // the picture, and the heights of the pylons and of the sigil on it
const size = 1000,
  scale = 1.5;
function bake() {
  const c = stillCanvas(size * scale, size * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale);
  g.translate(size / 2, 0);
  g.lineJoin = g.lineCap = 'round';
  paving(g);
  sigil(g);
  mirror(g, () => {
    parapet(g);
    for (let i = 1; i < pylons.length; i++) {
      const a = pylons[i - 1],
        b = pylons[i];
      chain(g, rampWidth(a) + 76, yAt(a) - 56, rampWidth(b) + 81, yAt(b) - 87, 29, 12);
    }
    for (let i = 0; i < pylons.length; i++) pylon(g, i);
  });
  return c;
}

export function drawRoyalRamp(lights, t, fire) {
  masonry ??= bake();
  feet ??= pylons.map(yAt);
  middle ??= yAt(444);
  ctx.drawImage(masonry, -size / 2, 0, size, size);
  aura(ctx, 0, middle, 58, 69, '#fd251f45');
  aura(ctx, 0, middle - 2, 22, 36, '#ff793986');
  for (const s of sides) {
    for (let i = 0; i < pylons.length; i++) {
      const y = pylons[i],
        x = s * (rampWidth(y) + 34),
        r = 0.85 + i * 0.095;
      fire(x, feet[i] - 101 * r, 44 * r, '#ff501f', t + i + s);
      lights.push([citadel.x + x, citadel.y + y - 78, 376]);
    }
    for (let j = 0; j < 16; j++) {
      const v = (j * 0.38 + t * 0.18 + hash2(j, s)) % 1;
      const y = foot - v * (foot - head),
        x = s * (rampWidth(y) + 26 + Math.sin(7 * v + j) * 5);
      const h = yAt(y);
      const a = 1 - Math.abs(2 * v - 1);
      ctx.save();
      ctx.globalAlpha *= a;
      line(ctx, '#ffb051', 1.8, x, h, x + s, h + 11);
      aura(ctx, x, h, 9, 15, '#ff4a24c0');
      ctx.restore();
    }
  }
}
