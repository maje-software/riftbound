// Kestrel Bell, the windlass across the cut and the forge on the floor below.
import { player, slots, state } from '../core/state.js';
import { chimeActive } from '../encounters/chime.js';
import { terrainZ } from '../world/elevation.js';
import { tower, landing, forge, kestrel, liftPosition } from '../world/kestrel.js';
import { ctx, inView, stillCanvas } from './canvas.js';
import { light, linear } from './gradients.js';
import { herald } from './heraldry.js';
import { shelf } from './pictures.js';
import { addLamp } from './sunlight.js';
import { gem, plane, spot, stroke } from './travertine.js';

const { cos, sin, PI } = Math;
const ink = '#241929',
  deep = '#433042',
  gold = '#e49341',
  straw = '#ffdc7c',
  pale = '#ffface',
  cyan = '#96fff2',
  teal = '#148784';
const art = shelf();

// Paint the masonry and chased copper at double resolution, leaving the moving fittings separate.
function plate(id, width, top, bottom, paint) {
  const picture = art.keep(id, () => {
    const c = stillCanvas(width * 2, (top + bottom) * 2);
    const g = c.getContext('2d');
    g.lineCap = g.lineJoin = 'round';
    g.scale(2, 2);
    g.translate(width / 2, top);
    paint(g);
    return c;
  });
  ctx.drawImage(picture, -width / 2, -top, width, top + bottom);
}
function pair(g, paint) {
  g.save();
  paint(1);
  g.scale(-1, 1);
  paint(-1);
  g.restore();
}
function timber(g, x, y, u, v, w = 11) {
  stroke(g, w + 3, ink, x, y, u, v);
  stroke(g, w, '#714035', x, y, u, v);
  stroke(g, w * 0.48, '#c27643', x - 1, y - 1, u - 1, v - 1);
  stroke(g, 1.2, '#f9b669', x - 2, y - 2, u - 2, v - 2);
}
function rivet(g, x, y, r = 2.5) {
  spot(g, x, y, r + 1.2, r + 1.2, deep);
  spot(g, x, y, r, r, gold);
  spot(g, x - r / 3, y - r / 3, r * 0.58, r * 0.54, pale);
}
function diamond(g, x, y, r, color = cyan) {
  gem(g, x, y, r, r * 1.4, ink);
  gem(g, x, y, r * 0.81, r * 1.14, straw);
  gem(g, x, y, r * 0.61, r * 0.95, '#14405a');
  gem(g, x, y, r * 0.39, r * 0.62, color);
}
function ladder(g, x, y, up, steps) {
  for (const side of [-1, 1]) timber(g, x + side * 11, y, x + side * 11, y + up * steps, 5);
  for (let i = 0; i < steps; i++) {
    const v = y + up * i;
    timber(g, x - 12, v, x + 12, v, 4);
    for (const side of [-1, 1]) spot(g, x + side * 11, v, 1.1, 1.1, ink);
  }
}
function pulley(g, x, y, r, t = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(t);
  spot(g, 0, 0, r + 2, r + 2, ink);
  spot(g, 0, 0, r, r, '#bc7643');
  spot(g, 0, 0, r - 3, r - 3, deep);
  for (let i = 0; i < 6; ++i) {
    g.rotate(PI / 3);
    stroke(g, 2.5, gold, 0, 0, 0, r - 2);
    spot(g, 0, r - 1.5, 1.4, 1.4, straw);
  }
  rivet(g, 0, 0, r * 0.3);
  g.restore();
}
function feather(g, x, y, angle, scale) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale, scale);
  herald(g, 'M0 -15Q-8 -9 -6 2L-3 3L-6 4L-2 10L1 12L6 0L3 0L6 -3Q6 -10 0 -15Z', gold, ink, 1.4);
  herald(g, 'M0 -14Q-6 -9 -5 1L-1 3Z M0 -12L4 -6L1 -4Z M0 -2L0 15L-2 15Z', pale);
  g.restore();
}
function vane(g) {
  // A hunting bird in profile, one wing lifted above the ridge.
  stroke(g, 6, ink, 0, 0, 0, -27);
  stroke(g, 3, straw, 0, 0, 0, -27);
  stroke(g, 5, ink, -33, -14, 32, -14);
  stroke(g, 2.3, gold, -33, -14, 32, -14);
  herald(g, 'M26 -20L41 -14L26 -8L29 -14Z M-25 -14L-34 -21L-40 -20L-35 -14L-40 -8L-34 -7Z', straw, ink);
  herald(
    g,
    'M-1 -30L8 -55L14 -47L14 -35L19 -37Q30 -37 29 -26L25 -28L19 -23L12 -18L-5 -19L-26 -9L-24 -15L-34 -14L-26 -21L-14 -24L-30 -33L-23 -34L-35 -43L-21 -41L-28 -54L-12 -47Z',
    gold,
    ink,
    2.4,
  );
  herald(g, 'M-3 -25L-24 -45L-18 -44L-24 -50L-13 -45L1 -31L-8 -42L5 -32L12 -35L21 -34L24 -31L18 -31L12 -28L12 -24Z', straw);
  herald(g, 'M-14 -24L2 -29L13 -25L-5 -22L-22 -16Z M18 -29L23 -28L19 -25Z', '#98462d');
  spot(g, 18, -31, 1.8, 1.8, ink);
  diamond(g, 0, -14, 6);
}
function roof(g) {
  // Hipped copper roof. Each tile course laps the one below it.
  herald(g, 'M-79 -192L-71 -206L-60 -207L-16 -251L0 -261L14 -251L60 -207L72 -207L79 -192L63 -185L0 -181L-63 -185Z', deep, ink, 3);
  const tiles = ['#28616b', '#277175', '#296674', '#30757a'];
  for (let i = 0; i < 5; i++) {
    const w = 70 - i * 11,
      y = -196 - 11 * i,
      n = 10 - i;
    for (let j = 0; j < n; j++) {
      const u = (j * 2) / n - 1,
        v = u + 2 / n;
      const a = w * u,
        b = w * v,
        top = w - 12;
      const shade = j > n * 0.65;
      plane(g, shade ? '#174157' : tiles[(i * 3 + j) % 4], a, y, u * top, y - 12, v * top, y - 12, b - 1, y, (a + b) / 2, y + 3);
      stroke(g, 1.6, shade ? '#247071' : '#56ae9c', a + 1, y - 1, (a + b) / 2, y + 1, b - 1.5, y - 1);
    }
  }
  pair(g, () => {
    stroke(g, 6, deep, 0, -257, 55, -202, 75, -194);
    stroke(g, 3, gold, 0, -257, 55, -202, 75, -194);
    stroke(g, 1.4, pale, 1, -259, 56, -204);
    herald(g, 'M38 -196Q69 -198 83 -212L77 -192L63 -184L5 -181L0 -192Z', gold, ink, 2);
    stroke(g, 2, straw, 14, -191, 64, -196, 77, -202);
  });
  herald(g, 'M-36 -191L0 -225L36 -191L16 -193L0 -177L-16 -193Z', gold, ink, 2.5);
  herald(g, 'M-24 -194L0 -219L24 -194L0 -182Z', '#174058', ink);
  diamond(g, 0, -199, 10);
}
function body(g) {
  spot(g, 3, 3, 101, 20, '#170e2580');
  spot(g, 0, 0, 72, 13, '#170e25a0');
  herald(g, 'M-75 -6L-64 -92L-49 -106L49 -106L64 -92L75 -6L46 6L-46 6Z', '#463141', ink, 3);
  // Limestone blocks beneath the timber frame.
  for (let i = 0; i < 6; ++i) {
    const y = -89 + i * 15,
      x = -58 - i;
    const cuts = i % 2 ? [x, -38, -9, 21, 44, -x] : [x, -24, 1, 34, -x];
    for (let j = 1; j < cuts.length; ++j) {
      const l = cuts[j - 1],
        r = cuts[j] - 2;
      const left = j < 3;
      plane(g, left ? '#ad8072' : '#825665', l + 1, y, r, y, r, y + 12, l, y + 13);
      plane(g, left ? '#e4ad7b' : '#b18170', l + 1, y, r, y, r - 2, y + 2, l + 1, y + 4);
      stroke(g, 2, '#75485a', l + 1, y + 11, r - 3, y + 11);
    }
  }
  pair(g, (s) => {
    const bright = s < 0;
    herald(g, 'M39 5L48 -88L63 -89L68 -44L77 -35L83 -5L68 2Z', bright ? '#bf8763' : '#825064', ink, 2.3);
    herald(g, 'M45 3L57 -72L58 -24L67 1Z', '#62404e');
    for (const y of [-65, -35, -11]) {
      const x = 48 - y * 0.1;
      stroke(g, 9, ink, x - 3, y, x + 12, y - 4);
      stroke(g, 5, '#ab6750', x - 4, y, x + 12, y - 4);
      stroke(g, 2, '#f6ca8e', x - 4, y - 2, x + 11, y - 6);
    }
    timber(g, 49, -104, 50, -195, 13);
    timber(g, 46, -105, 68, -130, 7);
    timber(g, 48, -164, 22, -193, 8);
    for (const y of [-171, -151, -113]) {
      stroke(g, 9, ink, 42, y, 57, y);
      stroke(g, 5, gold, 42, y, 57, y);
      rivet(g, 49, y, 2);
    }
  });
  // The ladder descends into an open stone throat, over a pool of amber light.
  herald(g, 'M-38 -4L-36 -45Q-32 -68 0 -79Q32 -68 36 -45L38 -4Z', '#9d5a45', ink, 3);
  herald(g, 'M-29 0L-27 -41Q-22 -61 0 -67Q22 -61 27 -41L29 0Z', linear(0, -63, 0, 0, ink, '#45212a', '#e36d2a'), ink, 4);
  pair(g, () => {
    for (let i = 0; i < 4; i++) {
      const x = 30 - 3 * i,
        y = -22 - 13 * i;
      stroke(g, 6, ink, x, y, x + 8, y - 4);
      stroke(g, 3, '#eaa466', x, y - 1, x + 8, y - 5);
    }
  });
  spot(g, 0, -3, 33, 9, ink);
  spot(g, 0, -4, 25, 6, '#994327');
  ladder(g, 0, -4, -8, 4);
  diamond(g, 0, -68, 10);
  timber(g, -66, -101, 66, -101, 16);
  stroke(g, 4, ink, -69, -110, 69, -110);
  stroke(g, 2, straw, -69, -111, 69, -111);
  for (const x of [-56, -34, 0, 34, 56]) rivet(g, x, -100, 3.5);
  // Crane arm, hanging block and lifting hook.
  timber(g, -51, -131, -107, -194, 8);
  timber(g, -47, -196, -119, -196, 11);
  pulley(g, -111, -192, 10);
  stroke(g, 3, ink, -116, -187, -116, -133, -107, -133, -107, -187);
  stroke(g, 1.3, '#d59b5c', -116, -187, -116, -133, -107, -133, -107, -187);
  pulley(g, -111, -132, 7);
  herald(g, 'M-111 -127V-120Q-122 -105 -104 -107L-103 -115Q-114 -109 -111 -117Z', '#c8afa1', ink, 2);
}
function rooted(g, broken) {
  // Bitter ivy and loose stones on the windward side.
  for (let i = 0; i < (broken ? 27 : 7); i++) {
    const x = -72 + 7 * sin(i * 11) + 5 * sin(i * 0.6) + i * 0.76,
      y = 1 - i * 3.7;
    g.save();
    g.translate(x, y);
    g.rotate(sin(i * 5) * 1.24);
    const scale = 0.78 + sin(i * 13) * 0.3;
    g.scale(scale, scale);
    herald(g, 'M-7 -4L-3 -3L-2 -6L4 -4L7 -5L6 1L1 7L-5 1Z', i % 3 ? '#468053' : '#8fa94d', ink);
    plane(g, '#dcd67b', -6, -2, -2, -5, 3, -3, 0, -2, 1, 5);
    g.restore();
    if (i % 5 === 1) spot(g, x + 3, y, 2, 2, '#fec358');
  }
  for (let i = 0; i < (broken ? 13 : 4); i++) {
    const x = (i % 2 ? 1 : -1) * (66 + 31 * sin(i * 7)),
      y = 6 + 6 * sin(i * 9);
    plane(g, ink, x - 9, y, x - 6, y - 9, x + 4, y - 9, x + 9, y - 3, x + 3, y + 3);
    plane(g, '#ac7a64', x - 7, y - 3, x - 5, y - 8, x + 4, y - 8, x + 7, y - 5, x + 1, y);
    stroke(g, 2, '#f7c18b', x - 5, y - 8, x + 3, y - 8);
  }
}
function ruin(g) {
  body(g);
  // A storm peeled off the eastern half of the roof.
  timber(g, 8, -207, 70, -180, 6);
  timber(g, 62, -210, 47, -176, 8);
  timber(g, 17, -238, 31, -191, 6);
  herald(
    g,
    'M-74 -189L-82 -177L-55 -204L-12 -244L3 -237L-6 -219L5 -223L-11 -201L10 -197L-3 -183L-17 -186L-52 -180Z',
    teal,
    ink,
    3,
  );
  for (let i = 0; i < 4; i++) {
    const x = -69 + i * 13,
      y = -190 - i * 12;
    stroke(g, 4, ink, x, y, -15, y - 4);
    stroke(g, 2, '#59c7b7', x + 2, y - 2, -16, y - 6);
  }
  timber(g, -65, -188, 49, -170, 9);
  stroke(g, 4, ink, -6, -194, 0, -149, 11, -143, 10, -131, 18, -125);
  stroke(g, 2, '#e2a451', -6, -194, 0, -149, 11, -143, 10, -131, 18, -125);
  g.save();
  g.translate(-6, -238);
  g.rotate(-0.58);
  vane(g);
  g.restore();
  stroke(g, 3, ink, -65, -40, -53, -44, -57, -55, -45, -59);
  feather(g, -33, -175, 1.41, 0.61);
  rooted(g, true);
}
function restored(g) {
  body(g);
  roof(g);
  g.save();
  g.translate(0, -252);
  vane(g);
  g.restore();
  rooted(g, false);
}

function bell(g) {
  // Patina catches in the bands around the skirt.
  herald(g, 'M-8 12V0Q0 -8 8 0V12Z', gold, ink, 2.6);
  spot(g, 0, 4, 4, 5, deep);
  const bronze = linear(-34, 0, 34, 0, '#65384a', '#b0693e', '#ffe089', '#e89c54', '#ad5736', '#723444', '#e08b40');
  herald(g, 'M-24 32Q-24 6 0 7Q24 6 24 32Q26 48 35 52L35 59Q0 70 -35 59L-35 52Q-26 48 -24 32Z', bronze, ink, 3);
  herald(g, 'M-22 19Q0 10 22 19L23 26Q0 20 -23 26Z M-27 43Q0 38 27 43L32 50Q0 45 -32 50Z', teal, '#573644', 1.5);
  herald(g, 'M-23 28Q-19 26 -18 40L-27 42Z M11 24L21 25L21 34L17 29L13 43L12 30Z', '#3aaf967a');
  herald(g, 'M-21 20Q0 13 19 20Q0 16 -21 22Z M-29 45Q0 40 18 43L-29 47Z M-33 53Q0 46 33 53Q0 51 -34 57Z', straw);
  feather(g, 0, 33, 0.43, 0.9);
  for (const x of [-17, 17]) gem(g, x, 32, 2.4, 4.2, straw);
  spot(g, 0, 58, 35, 6, ink);
  spot(g, 0, 58, 31, 3, '#94492e');
  spot(g, 0, 57, 24, 1.5, '#492233');
  stroke(g, 2, straw, -33, 56, -21, 53, -15, 53);
}
function banner(g, side, t, broken) {
  g.save();
  g.scale(side, 1);
  g.translate(71, -108);
  const a = sin(t) * 3,
    b = sin(t - 0.9) * 4,
    c = sin(t - 1.6) * 5;
  stroke(g, 7, ink, -10, 0, 17, 0);
  stroke(g, 3, gold, -10, 0, 17, 0);
  rivet(g, 17, 0);
  plane(g, ink, -9, 1, 13, 1, 15 + a, 18, 19 + b, 34, 26 + c, 58, 14 + c, 50, 8 + c, 65, 1 + b, 42, 2 + a, 30, -6 + a, 20);
  plane(g, '#0a5064', -7, 2, 11, 2, 13 + a, 18, 17 + b, 34, 23 + c, 54, 14 + c, 46, 8 + c, 60, 3 + b, 42, 4 + a, 30, -4 + a, 20);
  plane(g, teal, -5, 2, 7, 2, 8 + a, 22, 5 + b, 39, 4 + a, 24, -2 + a, 17);
  stroke(g, 1.5, straw, 9, 2, 11 + a, 20, 15 + b, 36, 19 + c, 49);
  feather(g, 5 + a, 19, -0.2, 0.81);
  if (broken) herald(g, 'M-6 6L4 12L2 18L14 21L4 21L10 30L0 26Z', deep);
  g.restore();
}
function peal(g, age) {
  // A damped swing, a delayed strike of the clapper, then three fading waves of sound.
  const swing = age >= 0 ? Math.exp(-age * 1.36) : 0;
  const a = sin(age * 8) * swing;
  g.save();
  g.translate(0, -183);
  g.rotate(a * 0.68);
  g.save();
  g.rotate(sin(age * 10 - 0.4) * swing * 0.32);
  stroke(g, 5, ink, 0, 48, 0, 67);
  rivet(g, 0, 67, 6);
  if (kestrel.forge) {
    spot(g, 0, 67, 5.5, 5.5, '#ff562a');
    spot(g, -1, 66, 3.5, 3.5, straw);
    light(g, 0, 67, 25, '#ff562acc');
  } else {
    spot(g, 0, 67, 5.5, 5.5, '#487e9d');
    spot(g, -1, 66, 3, 3, cyan);
  }
  g.restore();
  plate('bell', 88, 8, 78, bell);
  light(g, 0, 58, 39 + 19 * swing, kestrel.forge ? '#ffd0688a' : '#69ecff75', 0.45);
  g.restore();
  if (age < 0 || age > 2.5) return;
  for (let i = 0; i < 3; i++) {
    const v = (age - 0.18 - i * 0.32) / 1.6;
    if (v < 0 || v >= 1) continue;
    g.save();
    g.globalAlpha *= 0.92 * (1 - v) ** 2;
    g.strokeStyle = i === 1 ? cyan : straw;
    g.lineWidth = 2.8;
    g.beginPath();
    g.ellipse(0, -129 - 30 * v, 24 + 162 * v, 8 + 64 * v, 0, 0, 2 * PI);
    g.stroke();
    for (let j = 0; j < 8; j++) {
      const u = ((j + 0.25) * PI) / 4 + v * (i % 2 ? 0.32 : -0.32);
      gem(g, cos(u) * (24 + 162 * v), -129 - 30 * v + sin(u) * (8 + 64 * v), 4, 7, pale);
    }
    g.restore();
  }
}
// Ease a landmark out of the way as the hero passes behind it.
function cover(x, y, w, h) {
  const d = y - player.y;
  if (d < 0 || d > h) return 1;
  const edge = Math.min(1, d / 32, (h - d) / 36, (w - Math.abs(x - player.x)) / 23);
  return 1 - 0.58 * Math.max(0, edge);
}
function drawTower({ x, y }) {
  const g = ctx,
    t = state.time;
  g.translate(x, y);
  g.lineJoin = g.lineCap = 'round';
  const active = chimeActive(),
    age = kestrel.rung >= 0 ? t - kestrel.rung : -1;
  // Let the strike show through the wake. Once the bird attacks, clear the floor for its warnings.
  const fading = active && age >= 0 ? Math.max(0, 1 - age) : 0;
  g.globalAlpha *= active ? 0.28 + 0.65 * fading : cover(x, y, 117, 311);
  plate(kestrel.bell ? 'raised' : 'fallen', 314, 323, 35, kestrel.bell ? restored : ruin);
  if (kestrel.bell) {
    peal(g, age);
    banner(g, -1, t * 2.37, false);
    banner(g, 1, t * 2.37 + 0.7, false);
    light(g, 0, -198, 24, '#75fff080');
    if (!active) {
      lantern(g, -111, -107, t);
      if (kestrel.won >= 0) {
        for (let i = 0; i < 6; i++) feather(g, 31 + i * 5, -113 + sin(9 * i) * 3, i * 0.6 - 1.4, 0.48);
      }
    }
  } else {
    banner(g, -1, t * 2.37, true);
    g.save();
    g.translate(97, -38);
    g.rotate(1.18);
    plate('bell', 88, 8, 78, bell);
    g.restore();
    rivet(g, 92, -7, 5);
  }
  light(g, 0, -10, 32 + 2 * sin(6 * t), kestrel.forge ? '#ffb548a0' : '#f89e3e66', 0.7);
  gem(g, 0, -45 + sin(t * 3) * 2, 3, 5, pale);
}
function plankFloor(g, w, depth) {
  for (let i = 0; i < 4; i++) {
    const y = (i * depth) / 4 - depth / 2,
      b = y + depth / 4;
    plane(g, ink, -w - i, y + 1, -w - i - 1, b + 2, w + i + 1, b + 2, w + i, y + 1);
    plane(g, i % 2 ? '#8e5345' : '#b26e4d', -w - i, y, -w - i - 1, b - 1, w + i + 1, b - 1, w + i, y);
    stroke(g, 1.4, '#e9a367', -w - i + 1, y + 1, w + i - 1, y + 1);
    stroke(g, 1.5, '#683a39', 11 - i * 8, b - 2, 22 - i * 9, b - 3);
    for (const s of [-1, 1]) spot(g, s * (w - 9 + i), y + 3, 1.5, 1, ink);
  }
}
// The route board shows what is actually here, without covering up the planks.
function signs(g) {
  g.save();
  g.translate(102, 5);
  spot(g, 0, 3, 38, 8, '#17112477');
  timber(g, 0, 1, 0, -77);
  diamond(g, 0, -82, 10);
  for (const [i, label] of ['PLANKS', 'ROPE', 'BRIDGE'].entries()) {
    g.save();
    g.translate(0, -62 + i * 20);
    g.rotate(i === 1 ? 0.025 : -0.06);
    herald(g, 'M-38 -9H29L41 0L29 9H-38Z', '#563230', ink, 2);
    stroke(g, 1.3, '#cc8550', -35, -7, 28, -7, 36, -1);
    g.fillStyle = pale;
    g.textAlign = 'center';
    g.font = 'bold 11px Georgia,serif';
    g.fillText(label, -6, 4);
    g.translate(26, 0);
    if (i === 0) g.rotate(-PI / 2);
    stroke(g, 2.5, cyan, 0, -4, 5, 0, 0, 4);
    g.restore();
  }
  g.restore();
}
function slip(g, complete) {
  spot(g, 0, 2, 88, 19, '#21132971');
  // Hoofprints flee the wreck, taking a snapped length of harness with them.
  if (!complete) {
    for (let i = 0; i < 6; i++) {
      g.save();
      g.translate(-41 - i * 11, 21 + (i % 2) * 8 + i * 6);
      g.rotate(0.8);
      herald(g, 'M-5 -5Q-8 6 0 6Q8 6 5 -5L2 -5Q4 2 0 2Q-4 2 -2 -5Z', '#35202d91');
      g.restore();
    }
    stroke(g, 4, ink, 43, 2, 69, 15, 95, 20, 87, 29, 68, 22, 76, 11);
    stroke(g, 2, gold, 43, 2, 69, 15, 95, 20, 87, 29, 68, 22, 76, 11);
  }
  plankFloor(g, 52, 26);
  pair(g, (side) => {
    if (!complete && side === 1) {
      timber(g, 55, 2, 62, -36);
      plane(g, ink, 56, -31, 56, -51, 62, -40, 70, -49, 67, -29);
      plane(g, '#dc9b62', 58, -29, 58, -44, 62, -35, 68, -45, 65, -27);
      pulley(g, 74, -6, 10);
      return;
    }
    timber(g, 75, 0, 56, -49, 8);
    timber(g, 53, 3, 53, -106);
    for (const y of [-11, -50, -96]) {
      stroke(g, 8, ink, 46, y, 60, y);
      stroke(g, 5, gold, 46, y, 60, y);
      rivet(g, 53, y);
    }
    pulley(g, 49, -108, 12);
    diamond(g, 53, -126, 7);
    timber(g, 51, -74, 74, -103, 7);
    stroke(g, 3, ink, 53, -106, 82, -106);
    stroke(g, 2, gold, 53, -107, 82, -107);
  });
  if (!complete) {
    timber(g, -48, -102, -4, -90, 7);
    timber(g, 46, -9, 20, -22, 6);
    stroke(g, 3, ink, -39, -93, -35, -72, -41, -49, -39, -35);
    stroke(g, 1.5, straw, -39, -93, -35, -72, -41, -49, -39, -35);
  }
  signs(g);
}
function lantern(g, x, y, t) {
  g.save();
  g.translate(x, y);
  g.rotate(0.09 * sin(t * 2.71 + x));
  stroke(g, 2.5, ink, 0, 0, 0, 20);
  diamond(g, 0, 25, 11, straw);
  light(g, 0, 25, 29 + 2 * sin(t * 7), '#ff9f3ace');
  gem(g, 0, 25, 3, 7, pale);
  g.restore();
}
function drawSlip({ x, y }) {
  const g = ctx;
  g.translate(x, y);
  g.lineCap = g.lineJoin = 'round';
  plate(kestrel.lift ? 'pier' : 'wreck', 312, 148, 75, (draw) => slip(draw, kestrel.lift));
  lantern(g, -80, -105, state.time);
  if (kestrel.lift) lantern(g, 80, -105, state.time);
}
function gondola(g) {
  plankFloor(g, 38, 27);
  pair(g, () => {
    timber(g, 40, 4, 49, -89, 5);
    stroke(g, 6, ink, 31, 12, 40, -10, 40, -27, 28, -27);
    stroke(g, 3, gold, 31, 12, 40, -10, 40, -27, 28, -27);
    pulley(g, 49, -91, 7);
  });
  herald(g, 'M-41 11H41L37 21H-37Z', deep, ink, 2);
  stroke(g, 2, straw, -36, 15, 36, 15);
  diamond(g, 0, 16, 8);
}
function drawRopeway() {
  const g = ctx;
  // Anchor to the rendered rider between ticks and co-op snapshots. An empty cradle follows the world clock.
  const rider = slots.find((s) => s.avatar.cable)?.avatar;
  const car = rider || liftPosition(state.time);
  const a = tower.y - terrainZ(tower.x, tower.y) - 117;
  const b = landing.y - terrainZ(landing.x, landing.y) - 108;
  const rise = rider ? rider.cableRise || 0 : car.rise;
  const y = car.y - (rider?.z ?? terrainZ(car.x, car.y)) - rise + 10;
  if (chimeActive()) g.globalAlpha *= 0.46;
  g.lineCap = g.lineJoin = 'round';
  // The two cables bend where they bear the moving cradle.
  for (const side of [-49, 49]) {
    const x = tower.x + side,
      u = landing.x + side,
      v = car.x + side;
    stroke(g, 4.3, ink, x, a, v, y - 91, u, b);
    stroke(g, 1.8, '#cc8147', x - 1, a, v - 1, y - 91, u - 1, b);
    pulley(g, x, a, 9, (car.y - tower.y) / 19);
  }
  g.translate(car.x, y);
  plate('car', 126, 107, 33, gondola);
  light(g, 0, 16, 21, '#65ffe1a1');
}
export function kestrelObjects(add) {
  if (!inView((tower.x + landing.x) / 2, tower.y + 112, Math.abs(tower.x - landing.x) / 2 + 210, 700)) return;
  for (const site of [tower, landing]) {
    const z = terrainZ(site.x, site.y),
      y = site.y - z;
    if (!inView(site.x, y - 105, 175, 265)) continue;
    addLamp(site.x, y - 35);
    add(y, site === tower ? drawTower : drawSlip, site, z);
  }
  if (kestrel.lift) add(landing.y + 1, drawRopeway, null);
}

function hearth(g) {
  spot(g, 0, 1, 99, 15, '#140f23a0');
  // The throat rises up into daylight. Brass rungs echo the ladder inside the arch above.
  timber(g, 17, -7, 17, -108);
  timber(g, 77, -7, 77, -108);
  timber(g, 17, -84, 35, -101, 6);
  timber(g, 77, -84, 60, -101, 6);
  timber(g, 9, -108, 83, -108, 12);
  ladder(g, 46, -10, -9, 13);
  spot(g, 46, -125, 39, 10, ink);
  spot(g, 46, -124, 31, 6, '#f8c783');
  spot(g, 46, -123, 20, 4, pale);
  pulley(g, 17, -107, 9);
  pulley(g, 77, -107, 9);
  g.save();
  g.translate(-36, 0);
  herald(g, 'M-53 0L-47 -22L-43 -61L-23 -77L-18 -107L18 -107L23 -77L43 -61L47 -22L53 0Z', '#493348', ink, 3);
  for (let j = 0; j < 7; j++) {
    const x = j < 2 ? 17 : 40,
      y = -102 + j * 14;
    const n = j < 2 ? 2 : 4;
    for (let i = 0; i < n; i++) {
      const u = -x + (i * 2 * x) / n,
        v = u + (2 * x) / n - 1;
      plane(g, i % 2 ? '#69425a' : '#80505d', u + 2, y, v, y, v - 1, y + 11, u, y + 11);
      stroke(g, 2, '#b57262', u + 2, y + 1, v - 1, y + 1);
    }
  }
  herald(g, 'M-46 -63L-18 -87L0 -90L18 -87L46 -63L38 -52L0 -65L-38 -52Z', teal, ink, 3);
  stroke(g, 2, straw, -40, -63, -17, -82, 0, -87, 17, -82, 40, -63);
  for (const side of [-1, 1]) feather(g, side * 17, -72, side * 1.99, 0.8);
  diamond(g, 0, -72, 11);
  for (const y of [-109, -95]) timber(g, -22, y, 22, y, 6);
  spot(g, 0, -113, 26, 6, ink);
  spot(g, 0, -114, 23, 4, '#9b6256');
  spot(g, 0, -113, 17, 3, ink);
  herald(g, 'M-33 -8L-30 -39Q0 -79 30 -39L33 -8Z', '#ad603e', ink, 3);
  herald(g, 'M-26 -10L-23 -33Q0 -70 23 -33L26 -10Z', '#240f20', ink, 3);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) stroke(g, 3, ink, side * (26 - j), -22 - j * 10, side * (32 - j), -22 - j * 12);
    rivet(g, side * 40, -35, 3);
  }
  for (let j = 0; j < 11; j++) {
    const x = sin(j * 14) * 19;
    gem(g, x, -12 - sin(j * 11) * 2, 5, 5, j % 2 ? '#6f3e4a' : '#533040');
  }
  timber(g, -50, -5, 50, -5, 7);
  g.restore();
  // Old tongs, a hammer and the anvil set into a great stump.
  stroke(g, 4, ink, 81, 1, 95, -39);
  stroke(g, 4, ink, 97, 1, 80, -37);
  rivet(g, 89, -19);
  timber(g, 66, -6, 94, -17, 6);
  stroke(g, 16, ink, 90, -25, 99, -10);
  stroke(g, 12, '#897896', 90, -25, 99, -10);
  stroke(g, 2, '#ffcd92', 86, -24, 94, -11);
  g.translate(5, 9);
  timber(g, -19, -2, 19, -2, 16);
  herald(g, 'M-25 -11L-12 -17V-23Q-35 -27 -42 -37L-14 -33L-12 -39H24V-28L13 -23V-17L20 -11Z', '#655c7d', ink, 3);
  herald(g, 'M-36 -35L-11 -31L-10 -37H23L19 -32L-3 -30L4 -13L-9 -18L-9 -26Z', '#a2a2b8');
  stroke(g, 2.2, pale, -10, -37, 22, -37);
  // The smith’s two striking marks match the hammering sequence.
  herald(g, 'M-20 -31L-20 -27L-24 -31L-22 -31L-27 -34L-19 -33L-17 -35L-13 -33L-16 -32L-19 -27Z', straw);
  herald(g, 'M14 -30C9 -35 6 -29 14 -24C22 -29 19 -35 14 -30Z', '#ff7f4c', ink, 1);
  stroke(g, 1.3, ink, 1, -29, 2, -25, 4, -29, 2, -24, -1, -26);
}
function stoke(g, t) {
  g.save();
  g.translate(-36, 0);
  for (let i = 0; i < 6; i++) {
    const v = (t * 0.47 + i / 6) % 1;
    g.save();
    g.globalAlpha *= 0.38 * (1 - v);
    spot(g, v * (22 + 7 * cos(t * 1.2 + 7 * v)), -114 - v * 63, 7 + v * 15, 8 + v * 10, '#ae94a4');
    g.restore();
  }
  const flare = sin(t * 7) * 2 + cos(t * 17);
  light(g, 0, -18, 72 + flare, '#ff67268c');
  for (let j = 0; j < 7; j++) {
    const x = j * 6 - 18,
      v = sin(j * 13 + t * 9),
      y = -39 + Math.abs(x) * 0.8 + v * 6;
    plane(g, j % 2 ? '#ff6a18' : '#ff8029', x - 6, -13, x - 5, -22, x + v * 5, y, x + 6, -22, x + 6, -13);
    plane(g, '#ffe258', x - 4, -12, x, -25 + v * 4, x + 5, -12);
  }
  spot(g, 0, -13, 18, 5, pale);
  light(g, 0, -12, 38, '#ffe077ac');
  light(g, 0, -77, 24, '#ffe38874');
  for (let j = 0; j < 14; j++) {
    const v = (t * 0.65 + j * 0.371) % 1;
    const x = 17 * sin(j * 9 + v * 3),
      y = -16 - v * 53;
    gem(g, x, y, 1.9 * (1 - v), 4 * (1 - v), j % 2 ? straw : pale);
  }
  g.restore();
  stroke(g, 2, straw, -6, -29, 23, -29);
  light(g, 3, -29, 25, '#ffad567c');
}
export function drawKestrelForge(lights) {
  const { x, y } = forge;
  if (!inView(x, y, 380, 750)) return;
  const g = ctx,
    z = terrainZ(x, y),
    t = state.time;
  lights.push([x + 40, y - 94, 190]);
  if (kestrel.forge) lights.push([x - 35, y, 310]);
  if (!inView(x, y - z, 200, 250)) return;
  g.save();
  g.translate(x, y - z);
  g.lineJoin = g.lineCap = 'round';
  g.globalAlpha *= cover(x, y, 108, 138);
  plate('hearth', 230, 147, 31, hearth);
  plane(g, '#ffdb7c20', 23, -125, 70, -125, 97, -7, 0, -7);
  light(g, 46, -123, 72, '#ffd18d87', 0.7);
  for (let j = 0; j < 11; j++) {
    const v = (t * 0.24 + j * 0.381) % 1;
    spot(g, 46 + cos(j * 27 + v * 4) * 22, -112 + v * 102, 0.9, 1.6, pale);
  }
  if (kestrel.forge) stoke(g, t);
  else {
    // The broken lintel and apron of rubble vanish when the smith repairs the firebox.
    stroke(g, 3, ink, -65, -49, -57, -51, -60, -60, -49, -58, -45, -65);
    for (let i = 0; i < 8; i++) {
      const x = -66 + 12 * (i % 6),
        y = sin(i * 29) * 5;
      plane(g, '#80505b', x - 8, y - 8, x + 2, y - 14, x + 9, y - 7, x + 3, y + 1, x - 7, y + 1);
      plane(g, '#c17a5d', x - 8, y - 8, x + 2, y - 14, x + 9, y - 7, x - 1, y - 5);
      stroke(g, 2, ink, x - 7, y, x + 3, y + 1, x + 9, y - 7);
    }
    light(g, -36, -14, 18, '#ff71307e');
    gem(g, -36, -14, 3, 2, '#ffa163');
  }
  g.restore();
}
