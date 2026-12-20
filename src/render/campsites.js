// Layered expedition remains with moving wind vanes, fire, swarms and orreries. Only visible sites are painted.
import { campsites } from '../world/copses.js';
import { state } from '../core/state.js';
import { cam, ctx, W, H } from './canvas.js';
import { depthSource } from './depth.js';
import { brush } from './understory.js';
import { glow, shade } from './landscape.js';

const ink = '#181728',
  cream = '#ffeeb0',
  gold = '#efa743',
  wood = '#844732',
  iron = '#46536a';
const colours = [
  ['#55202c', '#af352d', '#f38948'],
  ['#123044', '#297c80', '#70d7bc'],
  ['#362145', '#754066', '#ea8b84'],
  ['#5b3027', '#b67629', '#f8c05c'],
];
function plank(b, path) {
  b.l(path, ink, 10);
  b.l(path, wood, 6);
  b.l(path, '#dc934d', 2);
}
function brass(b, x, y, r) {
  b.dot(x, y, r, r, '#a15c2c', 0, ink, 2);
  b.dot(x - 1, y - 1, r * 0.7, r * 0.7, gold);
  b.dot(x - 1.6, y - 1.6, r * 0.32, r * 0.32, cream);
}
function bivouac(b, v, [shade, cloth, light]) {
  const { p, l, dot, grad } = b;
  l('M-106 1L-34 -94L94 4M-106 4v-13M94 6v-12', ink, 4);
  l('M-106 -1L-34 -96L94 2', cream, 1.5);
  p('M-92 -7L-41 -85L22 -79L70 -5L-6 11Z', shade, ink, 4);
  p('M-39 -89Q-5 -76 24 -85Q31 -56 74 -7Q30 6 -10 10L-43 -77Z', grad(-83, 6, light, cloth, shade), ink, 4);
  for (let i = 0; i < 3; i++)
    b.at(-30 + i * 20, -78, 1, 0, () => {
      p('M0 0Q5 24 35 76L25 59L9 23L4 30Z', shade + '99');
      l('M1 1Q6 23 31 65', light, 2);
    });
  p('M-97 -5Q-61 -36 -40 -90Q-17 -42 1 13L-14 7L-42 -45L-79 0Z', grad(-80, 4, cream, light, cloth), ink, 3);
  p('M-73 1L-42 -52L-14 8Z', ink);
  l('M-61 -18L-41 -59L-8 4M-92 -8L-71 -4M-5 8L-2 6L0 10L67 -9', gold, 3);
  plank(b, 'M-44 -81L-39 -115');
  p('M-39 -113Q-20 -119 -2 -105L-16 -102L-8 -92Q-25 -102 -41 -96Z', cloth, ink, 2);
  l('M-36 -110Q-24 -112 -12 -106', light);
  brass(b, -42, -84, 6);
  dot(48, 15, 26, 8, '#0a0c186f');
  for (let i = 0; i < 11; i++)
    dot(48 + 21 * Math.cos(i * 0.57), 16 + 6 * Math.sin(i * 0.57), 6, 4, i % 2 ? iron : '#777879', 0, ink);
  l('M36 11L57 19M34 19L60 9', ink, 7);
  l('M36 11L57 19M34 19L60 9', '#ba6534', 4);
  if (v % 2) {
    plank(b, 'M-80 16L-59 -29L-39 17');
    l('M-59 -26L-59 -12', ink, 2);
    dot(-59, -5, 10, 9, iron, 0, ink);
    dot(-59, -11, 11, 3, ink);
    l('M-67 -5L-63 -1', cream);
  }
}
function apiary(b, v, [, cloth, light]) {
  const { l, p, dot, grad, at } = b;
  plank(b, 'M-66 -36L-71 4M30 -39L40 4M-74 -28L48 -29');
  for (let i = 0; i < 3; i++)
    at(-50 + i * 40, -31, 0.74 + 0.13 * ((v + i) % 3), 0, () => {
      p('M-21 -1L-17 -38Q-12 -67 8 -57Q18 -53 19 -29L23 0Z', grad(-60, 0, '#f4bc54', '#88472b'), ink, 3);
      for (let j = 0; j < 6; j++) {
        const w = 22 - j * j * 0.44,
          y = -6 - 9 * j;
        dot(0, y, w, 7, '#c17828', 0, ink, 2);
        dot(-1, y - 2, w - 2, 4, '#f0a43c');
        dot(-w * 0.47, y - 3, w * 0.29, 2, cream);
      }
      dot(0, -12, 6, 4, ink);
      p('M-27 -44L-4 -65L4 -65L28 -44Q0 -39 -27 -44', cloth, ink);
      l('M-23 -46L-3 -63M-22 -45L17 -45', light);
    });
  for (let i = 0; i < 9; i++)
    at(49 + i * 4, 5, 0.78 + 0.22 * Math.cos(i), 0.38 * Math.sin(i * 4), () => {
      l('M0 0Q-7 -19 0 -43', '#1c472f', 4);
      p('M-3 -9Q-26 -10 -22 -24Q-2 -23 -3 -9 M-3 -16Q0 -33 12 -34Q16 -21 -3 -16', '#71a642', ink, 1.6);
      for (let j = 0; j < 5; j++) dot(6 * Math.cos(1.257 * j), -43 + 6 * Math.sin(1.257 * j), 5, 4, i % 2 ? cream : '#ec7660');
      dot(0, -43, 5, 5, gold);
    });
}
function mill(b, v, [shade, cloth, light]) {
  const { p, l, grad } = b;
  plank(b, 'M-68 8L-14 -89L49 6M-50 -18L32 -20M-42 -38L20 -39M-12 -5L-12 -98');
  p('M-47 -51L-48 -99L19 -105L33 -58L-6 -41Z', grad(-105, -41, '#f0a458', wood, '#522e2e'), ink, 4);
  for (let i = 0; i < 5; i++) b.at(i * 15 - 45, -90, 1, 0, () => l('M0 0L5 37', '#542c2a', 2));
  p('M-64 -89L-23 -125L6 -119L38 -96L-7 -86Z', cloth, ink, 4);
  l('M-58 -90L-25 -119L3 -116M-50 -91L28 -96', light, 4);
  if (v % 2) p('M-61 -89L-23 -124L9 -118L34 -98L9 -108L-9 -106L-31 -109L-39 -100L-46 -101Z', cream);
  p('M-70 2L-41 -19L-11 1L-16 9L-58 13Z', iron, ink);
  p('M-70 2L-41 -19L-25 -6L-42 -8L-51 0Z', '#97a19d');
  p('M26 8L16 -7L28 -15L44 -12L50 0L42 10Z', shade, ink);
}
function sail(b, v, [shade, cloth, light]) {
  for (let i = 0; i < 4; i++)
    b.at(0, 0, 1, (i * Math.PI) / 2, () => {
      plank(b, 'M0 0L0 -64');
      b.p('M3 -23L3 -68L20 -68L15 -30Z', v % 2 ? cream : light, ink, 2);
      b.p('M4 -66L19 -66L18 -58L4 -62Z', cloth);
      b.l('M4 -45L17 -41M4 -35L15 -32', shade, 2);
    });
  brass(b, 0, 0, 10);
}
function bones(b, v) {
  const { g, p, l, at, grad } = b;
  const face = grad(-88, 2, '#fff3c0', '#e9c393', '#96614c');
  for (let j = 0; j < 5; j++)
    at(10 + j * 17, -2, 1 - j * 0.095, 0.18 + j * 0.05, () => {
      p('M-6 4Q-30 -63 7 -96Q-14 -51 8 -2Z', face, ink, 3);
      l('M-12 -16Q-20 -43 -9 -67', cream, 2);
    });
  at(-35, 4, 0.84 + v * 0.04, -0.24, () => {
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      p('M20 -44Q94 -52 60 -121Q57 -69 16 -80L5 -63Z', grad(-114, -40, '#30263b', '#9f6540', '#f7c977'), ink, 4);
      l('M29 -73L35 -51M44 -77L50 -60M55 -85L63 -73', ink, 3);
      g.restore();
    }
    p('M-46 -60L-28 -87L-7 -79L1 -92L25 -89L44 -59L37 -32L23 -28L12 -1L-10 5L-17 -23L-42 -33Z', face, ink, 4);
    p('M-37 -56L-13 -48L-23 -34L-34 -40Z M13 -47L36 -57L32 -39L24 -34Z M-6 -12L0 -28L6 -12Z', ink);
    p('M-34 -65L-19 -81L-9 -68L-4 -35L-20 -57Z', cream);
    l('M14 -85L6 -65L15 -67L10 -53M-7 -2L-6 -9M5 -7L6 -2', '#805b49', 2);
  });
}
function furnace(b, v) {
  const { p, l, dot, grad } = b;
  p('M-68 4L-51 -58L-12 -76L10 -69L32 -49L44 7Z', grad(-70, 6, '#a38567', '#67544d', '#3d3037'), ink, 4);
  p('M-19 -64L-24 -112L6 -112L9 -65Z', iron, ink);
  for (const y of [-113, -104, -76, -67])
    b.at(-8, y, 1, 0, () => {
      l('M-20 0H18', ink, 8);
      l('M-18 0H16', '#95614a', 5);
    });
  dot(-9, -112, 16, 4, '#ff8b42');
  l('M-41 -59H19M-50 -44H34M-54 -27H38M-60 -10L40 -12M-31 -57V-47M5 -43V-29M24 -28V-13M-50 -27V-12', '#382839', 3);
  p('M-44 6Q-39 -67 -5 -49Q8 -46 9 5Z', grad(-46, 5, '#5c2d35', '#f65927', '#ffea7d'), ink, 6);
  l('M-33 -24L-34 5M-20 -32L-20 4M-6 -31L-6 4M1 -22L1 5M-42 -13L7 -13', ink, 4);
  for (let i = 0; i < 5 + v; i++)
    b.at(32 + i * 6, 7 + 4 * Math.sin(i), 1, 0, () => {
      const h = 15 + 18 * Math.sin(i * 1.2) ** 2;
      dot(0, -h / 2, 6, h / 2, iron, -0.1, ink, 2);
      dot(-2, -h + 2, 3, 3, '#f6a251');
    });
}
function astrolabe(b, v, [shade, cloth, light]) {
  const { l, p, dot } = b;
  for (let i = 0; i < 3; i++)
    b.at(0, -i * 11, 1 - i * 0.18, 0, () => {
      p('M-69 -7L-42 -17L43 -17L69 -7L55 6L-53 6Z', iron, ink);
      l('M-58 -6H56', i === 2 ? gold : '#a7baca', 3);
      l('M-35 -4H34', shade, 5);
    });
  p('M-26 -32Q-81 -57 -48 -123Q-63 -48 0 -44Q65 -48 46 -123Q83 -56 21 -31Z', cloth, ink, 4);
  l('M-52 -106Q-70 -58 -18 -36M53 -106Q68 -58 18 -36', light, 4);
  dot(0, -97, 47, 47, '#121a3644', 0, ink, 7);
  dot(0, -97, 47, 47, null, 0, gold, 4);
  for (let i = 0; i < 14; i++) b.at(0, -97, 1, (i * Math.PI) / 7, () => l('M0 -46V-40', cream, 2));
  brass(b, 0, -39, 10);
}
function dial(b, v, [shade, cloth, light]) {
  b.dot(0, 0, 41, 17, null, 0, ink, 7);
  b.dot(0, 0, 41, 17, null, 0, gold, 4);
  b.dot(0, 0, 22, 43, null, -0.63, cream, 2);
  brass(b, 41, 0, 5);
  brass(b, -41, 0, 5);
  b.dot(0, 0, 13, 13, cloth, 0, ink, 4);
  b.dot(-4, -4, 7, 7, light);
  b.dot(-5, -5, 3, 3, cream);
}
function loom(b, v, [shade, cloth, light]) {
  const { p, l, dot } = b;
  plank(b, 'M-76 6L-54 -121M73 1L56 -119M-65 -97L64 -108');
  for (let i = -3; i <= 3; i++)
    b.at(15 * i, -102 - i, 1, 0, () => {
      const h = 52 + 14 * Math.cos(i * 2.35 + v);
      l('M0 1L0 ' + h, ink, 4);
      l('M0 1L0 ' + h, cream, 1.4);
      b.at(0, h, 1, 0, () => {
        p('M0 -3L6 7L0 21L-7 6Z', cloth, ink, 2);
        p('M0 0L4 8L0 16L-4 7Z', light);
        dot(-1, 5, 1.8, 2.5, cream);
      });
    });
  p('M-80 -111Q-9 -93 83 -123L60 -103L58 -76L48 -100Q12 -82 -28 -93L-39 -82L-42 -92L-60 -69L-55 -99Z', cloth, ink, 3);
  l('M-64 -107Q-11 -92 73 -119', light, 3);
  l('M-67 -22Q0 -43 69 -22', shade, 7);
  brass(b, -58, -103, 6);
  brass(b, 57, -112, 6);
}

const tiles = new Map(),
  drawings = { bivouac, apiary, mill, bones, furnace, astrolabe, loom, sail, dial };
function image(kind, v) {
  const key = kind + v;
  if (!tiles.has(key)) {
    const canvas = document.createElement('canvas');
    const moving = kind === 'sail' || kind === 'dial';
    canvas.width = moving ? 304 : kind === 'bones' ? 540 : 464;
    canvas.height = moving ? 304 : 376;
    const g = canvas.getContext('2d');
    g.scale(2, 2);
    const foot = moving ? 76 : 158;
    g.translate(canvas.width / 4, foot);
    drawings[kind](brush(g), v, colours[v]);
    tiles.set(key, { canvas, foot });
  }
  return tiles.get(key);
}
function place(kind, v) {
  const { canvas, foot } = image(kind, v);
  ctx.drawImage(canvas, -canvas.width / 4, -foot, canvas.width / 2, canvas.height / 2);
}
function fire(t) {
  // Two tongues of fire curl independently around a bright centre.
  for (let i = 0; i < 3; i++) {
    const wave = Math.sin(7 * t + i * 3.8),
      h = [27, 20, 13][i] + 6 * Math.sin(8 * t + i * 2.1),
      w = [11, 8, 5][i],
      x = [0, 5, -2][i];
    ctx.beginPath();
    ctx.moveTo(x - w, 0);
    ctx.bezierCurveTo(x - w - 1, -12, x + 6 * wave, -h * 0.66, x + 7 * wave, -h);
    ctx.bezierCurveTo(x + w, -h * 0.62, x + w, -12, x + w, 0);
    ctx.quadraticCurveTo(x, 5, x - w, 0);
    ctx.fillStyle = ['#ff6226', '#ffbe34', '#fff7a9'][i];
    ctx.fill();
  }
}
function paint(o) {
  const { x, y, kind, variant: v } = o;
  const t = state.time + o.phase;
  ctx.translate(x, y);
  ctx.scale(o.flip * o.scale, o.scale);
  shade(0, 0, 88, 19);
  place(kind, v);
  if (kind === 'mill' || kind === 'astrolabe') {
    const wheel = kind === 'mill';
    ctx.translate(wheel ? -14 : 0, -97);
    ctx.rotate(t * (wheel ? 0.71 : 0.39));
    place(wheel ? 'sail' : 'dial', v);
    if (!wheel) glow(0, 0, 54, colours[v][2], 0.36 + 0.22 * Math.sin(t * 3));
  } else if (kind === 'bivouac' || kind === 'furnace') {
    const forge = kind === 'furnace';
    ctx.translate(forge ? -9 : 48, forge ? -114 : 12);
    glow(0, 0, 47, '#ff7626', 0.42 + Math.sin(t * 11) * 0.13);
    if (!forge) fire(t);
    for (let j = 0; j < 9; j++) {
      const k = (j * 0.383 + t * 0.56) % 1,
        dx = 12 * Math.cos(k * 6 + j) + k * 24,
        dy = -k * (forge ? 69 : 47);
      ctx.globalAlpha = 0.68 * Math.sin(k * Math.PI);
      ctx.fillStyle = k < 0.29 ? '#fff191' : k < 0.48 ? '#ff8334' : '#9f938a90';
      ctx.beginPath();
      ctx.arc(dx, dy, k < 0.48 ? 1.8 : 2 + 5 * k, 0, 6.284);
      ctx.fill();
    }
  } else if (kind === 'apiary' || kind === 'loom') {
    for (let i = 0; i < 7; i++) {
      const px = kind === 'loom' ? 15 * (i - 3) : 68 * Math.sin(t * 1.64 + i * 7.87),
        py =
          kind === 'loom'
            ? -40 + 14 * Math.cos((i - 3) * 2.35 + v)
            : -80 + 29 * Math.cos(i + t * 2.64) + Math.sin(i + t * 5) * 12;
      if (kind === 'loom') glow(px, py, 20, colours[v][2], 0.47 + 0.38 * Math.sin(t * 4 + i));
      else {
        ctx.fillStyle = ink;
        ctx.fillRect(px - 3, py - 2, 6, 4);
        ctx.fillStyle = gold;
        ctx.fillRect(px - 1, py - 2, 2, 4);
        ctx.fillStyle = cream;
        ctx.fillRect(px - 3, py - 4, 3, 2);
      }
    }
  }
}
export function setupCampsites() {
  depthSource((add) => {
    for (const p of campsites)
      if (!(p.x>50500&&p.y<33700)&&p.x > cam.x - 155 && p.x < cam.x + W + 155 && p.y > cam.y - 93 && p.y < cam.y + H + 425) add(p.y, paint, p);
  });
}
