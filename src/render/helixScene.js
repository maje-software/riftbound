// The aerial dock, deep machinery shafts and seven enclosed rotor halls of the Helix Engine.
import { inlay, drive } from './helixInlay.js';
import { NET } from '../core/session.js';
import { prettyKey } from '../ui/bindings.js';
import { frontSettings } from '../save/settings.js';
import { orisonTime } from '../audio/orisonScore.js';
import { suspension, dischargeLight } from './orisonLight.js';
import { frameEnemies } from './frameEnemies.js';
import { state, player, slots } from '../core/state.js';
import {
  helix as h,
  uplink,
  pylons,
  orbit,
  gap,
  checkpoint,
  objective,
  zone,
  roomAt,
  elevator,
  decks,
  gate,
  node,
  taskText,
  quotas,
  priority,
  needsSweep,
  address,
  addressEnd,
  throneHeight,
  knocking,
} from '../world/helix.js';
import { rail } from '../world/helixPlans.js';
import { ctx as g, W, H, cam, inView, zoom } from './canvas.js';
import { at, tau, circle, line, plate, box, shine, fade, poly, floor } from './battlePaint.js';
import { openView } from './effects.js';
import { drawLastTurn } from './lastTurn.js';
import { drawParty, drawCombat } from './actors.js';
import { throneCaption } from '../encounters/helixVoice.js';
import { drawThrone, drawArms } from './orisonThrone.js';
import { drawMech } from './helixMechs.js';
import { helixSky } from './helixSky.js';
import { beginArsenal, discharge } from './orisonWeapons.js';
import { drawShapes } from './shapes.js';
import { drawDistrict } from './helixDistrict.js';

const { sin, cos, PI } = Math,
  ink = '#080f22',
  mint = '#89faff',
  gold = '#ffcf6c',
  red = '#ff5577',
  bright = '#eeffff';
const ring = (r, color, w = 2) => circle(0, 0, r, r, null, 0, color, w);
function arc(r, start, end, c, w = 3) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.arc(0, 0, r, start, end);
  g.stroke();
}
function radial(n, fn, spin = 0) {
  g.save();
  g.rotate(spin);
  for (let j = 0; j < n; j++) {
    fn(j);
    g.rotate(tau / n);
  }
  g.restore();
}
function label(text, x, y, size, c) {
  g.font = 'bold ' + size + 'px Georgia, serif';
  g.fillStyle = c;
  g.textAlign = 'center';
  g.fillText(text, x, y);
}
function lens(r, c) {
  circle(0, 0, r, r, ink, 0, '#829bc0', 2);
  ring(r * 0.84, c, 3);
  shine(0, 0, r, c + '9a');
  ring(r * 0.56, bright, 1.5);
  circle(0, 0, r * 0.36, r * 0.36, bright);
}
function turbine(r, c, speed) {
  ring(r + 5, '#0b0d1c', 15);
  ring(r + 9, '#7b8199', 3);
  circle(0, 0, r, r, ink);
  radial(
    12,
    (i) => {
      poly(
        [
          [0, -r * 0.18],
          [r * 0.28, -r * 0.42],
          [r * 0.28, -r * 0.9],
          [r * 0.06, -r * 0.97],
          [-r * 0.09, -r * 0.55],
        ],
        i % 2 ? '#555e82' : '#40486b',
        '#121325',
        2,
      );
      line('#91a1bb', 2, r * 0.25, -r * 0.88, r * 0.1, -r * 0.93);
      box(0, -r * 0.82, 3, r * 0.18, c);
    },
    speed * state.time,
  );
  ring(r * 0.76, c + '77', 2);
  lens(r * 0.24, c);
}
function trident(r, c) {
  radial(3, () => {
    poly(
      [
        [-0.08 * r, -0.23 * r],
        [-0.32 * r, -0.54 * r],
        [0, -r],
        [0.27 * r, -0.55 * r],
        [0.09 * r, -0.32 * r],
        [0.07 * r, -0.56 * r],
        [0, -0.67 * r],
        [-0.11 * r, -0.5 * r],
      ],
      c,
    );
    line(c, 2, -0.42 * r, -0.52 * r, 0, -1.1 * r, 0.4 * r, -0.55 * r);
  });
}
function drum(r, c) {
  const metal = fade(0, -r, 0, r, '#7888a7', '#303955', '#17243c', '#344265');
  for (let i = 4; i > 0; i--) {
    const radius = r + 21 - i * 7;
    circle(0, i * 26, radius, radius, metal, 0, ink, 9);
    circle(0, i * 26 + 5, radius, radius, null, 0, i % 2 ? c : '#91a2b3', 2);
  }
  for (let j = -14; j <= 14; j++) {
    const a = j * 0.1,
      x = sin(a) * r,
      y = cos(a) * r;
    const w = cos(a) * r * 0.036;
    poly(
      [
        [x - w, y - 2],
        [x + w, y - 2],
        [x + w - Math.sign(x) * 10, y + 82],
        [x, y + 102],
        [x - w - Math.sign(x) * 10, y + 81],
      ],
      '#364765',
      ink,
      3,
    );
    line(j % 3 ? c : '#efbf76', 3, x, y + 22, x - Math.sign(x) * 7, y + 71);
  }
  circle(0, 0, r + 18, r + 18, metal, 0, ink, 5);
  ring(r + 14, '#aaaec4', 2);
}
const tones = [
  ['#303f60', '#1a2942', '#234664'],
  ['#59404b', '#31243b', '#654240'],
  ['#453862', '#25203f', '#534572'],
  ['#4e4761', '#252638', '#564761'],
  ['#324957', '#192c42', '#2c5553'],
  ['#3b476e', '#191e3f', '#344375'],
  ['#462e50', '#211b36', '#54304b'],
];
function chassis(r, c, idx, room) {
  drum(r, c);
  const [face, dark, edge] = tones[idx];
  circle(0, 0, r, r, fade(-r, -r, r, r, face, dark, edge, dark), 0, ink, 6);
  // Interlocking, bolted segments with inlaid power conduits and etched registration marks.
  for (let k = 0; k < 5; k++) {
    const outer = r - 54 - (k * (r - 182)) / 5,
      inner = r - 54 - ((k + 1) * (r - 182)) / 5,
      n = 32 - 5 * k;
    radial(
      n,
      (j) => {
        const w = PI / n - 0.007;
        const verts = [
          [inner + 4, -w],
          [outer - 3, -w],
          [outer - 3, 0],
          [outer - 3, w],
          [inner + 4, w],
          [inner + 4, 0],
        ].map(([d, a]) => [cos(a) * d, sin(a) * d]);
        poly(verts, (j + room) % 4 ? face + '88' : edge + '99', dark, 2);
        line('#bfc9ec35', 2, inner + 9, 0, inner + 9, w * inner - 8, outer - 17, w * outer - 8);
        if (j % 3 === 1) {
          line(ink + '88', 7, inner + 14, 0, outer - 25, 0, outer - 14, -10);
          line(c + '5b', 1.7, inner + 14, 0, outer - 25, 0, outer - 14, -10);
        }
        circle(outer - 15, 11, 3, 3, dark, 0, '#8486a8', 0.75);
      },
      k * 0.24,
    );
    ring(outer, ink + 'af', 4);
    ring(outer - 4, '#999bb94a', 2);
  }
  radial(12, (i) => {
    const d = r - 22;
    arc(d, -0.24, 0.24, ink, 37);
    arc(d, -0.236, 0.236, i % 2 ? '#526079' : '#49536a', 30);
    arc(d + 8, -0.232, 0.232, '#8590aa', 3);
    arc(d, -0.2, 0.2, c, 4);
    for (let j = -4; j <= 4; j++) at(0, 0, 1, j * 0.039, () => box(d - 12, -2, 7, 4, ink));
    poly(
      [
        [d + 24, -13],
        [d + 34, 0],
        [d + 24, 13],
        [d - 24, 11],
        [d - 30, 0],
        [d - 24, -11],
      ],
      '#83869e',
      ink,
      3,
    );
    box(d - 14, -4, 28, 8, c);
  });
  ring(r - 48, c + 'ab', 2);
  ring(r * 0.48, c + '40', 3);
  circle(0, 0, 178, 178, ink, 0, '#7d829e', 6);
  ring(161, c + 'ab', 6);
  radial(8, (i) => {
    poly(
      [
        [17, -33],
        [-55, -145],
        [0, -156],
        [64, -141],
        [69, -66],
      ],
      i % 2 ? face : edge,
      ink,
      3,
    );
  });
  circle(0, 0, 88, 88, dark, 0, '#78829c', 6);
  trident(64, c + 'cf');
  ring(18, c, 2);
}
function gantry(x, y, c, side) {
  at(x, y, side, 0, () => {
    poly(
      [
        [-70, 5],
        [-52, -137],
        [-26, -154],
        [-15, -271],
        [7, -307],
        [26, -166],
        [64, -142],
        [75, 8],
        [0, 59],
      ],
      fade(-74, 0, 64, 0, '#161a36', '#434969', '#8a9db4', '#303455', '#1c2844'),
      ink,
      6,
    );
    poly(
      [
        [-12, -258],
        [1, -280],
        [10, -171],
        [0, -136],
        [-10, -168],
      ],
      c,
      ink,
      3,
    );
    for (let j = 0; j < 5; j++) box(-32, -106 + j * 20, 64, 9, j === 1 ? c : ink);
    shine(0, -264, 68, c + 'aa');
    at(0, -130, 1, 0.7, () => lens(31, c));
  });
}
function docking() {
  const { r } = uplink;
  for (const side of [-1, 1])
    at(0, 0, 1, 0, () => {
      g.scale(side, 1);
      poly(
        [
          [205, -306],
          [385, -443],
          [430, -423],
          [494, -200],
          [655, -51],
          [655, 11],
          [440, 146],
          [364, 292],
          [233, 80],
        ],
        fade(182, -286, 620, -14, '#282840', '#8d9ebd', '#444361', '#262a42'),
        ink,
        9,
      );
      poly(
        [
          [385, -362],
          [416, -355],
          [453, -156],
          [608, -31],
          [467, -69],
          [267, -87],
        ],
        '#1a2542',
        ink,
        4,
      );
      line(mint, 4, 407, -330, 449, -135, 593, -23);
      line(gold, 3, 619, 0, 440, 109);
      gantry(286, -286, mint, 1);
    });
  gantry(0, -405, gold, 1);
  chassis(r, mint, 0, 2);
}
export function drawUplink() {
  if (!inView(uplink.x, uplink.y, 890)) return;
  const t = state.time;
  at(uplink.x, uplink.y, 1, 0, () => {
    floor('helix-dock', 1470, 1490, docking);
    for (const s of [-1, 1]) at(s * 485, 3, 1, 0, () => turbine(93, mint, s * 0.93));
    for (const [i, p] of pylons.entries()) {
      const x = p.x - uplink.x,
        y = p.y - uplink.y,
        hot = h.shields & (1 << i);
      line(hot ? '#fb518caa' : '#62f7ff55', 5, 0, 0, x, y);
      circle(x, y, 64, 64, ink + 'aa', 0, hot ? red : mint, 4);
      if (hot) shine(x, y - 44, 135, '#ff668877');
    }
    if (h.shields) {
      circle(0, 0, 182, 182, '#6abaff32', 0, '#98d9ff', 4);
      for (let j = 0; j < 6; j++) {
        const f = (j / 6 + t * 0.17) % 1;
        circle(0, 70 - f * 246, 185 * Math.sqrt(1 - f * f), 57 * (1 - f * 0.76), null, 0, '#9cd5ff83', 2);
      }
      shine(0, -105, 182, '#7eaaff72');
    } else {
      radial(5, () => arc(106, -0.52, 0.52, gold, 6), -t);
      shine(0, 0, 150, '#58ffcb8b');
    }
    plate('THE HELIX ENGINE', 0, -134, gold);
    plate(h.shields ? 'DESTROY THE SHIELD GENERATORS' : 'E  ·  BOARD', 0, 130, mint);
  });
}
// An elevator well running behind the decks. Machine traffic passes between distant towers.
// Cut glass inspection panels into the cached floor, then lay the struts over the glass.
function windows(r, k) {
  radial(
    12,
    () => {
      g.beginPath();
      g.arc(0, 0, r * 0.88, -0.178, 0.178);
      g.arc(0, 0, r * 0.737, 0.178, -0.178, true);
      g.closePath();
      g.save();
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = '#ffffffb0';
      g.fill();
      g.restore();
      g.strokeStyle = ink;
      g.lineWidth = 9;
      g.stroke();
      arc(r * 0.876, -0.175, 0.175, k + 'ae', 2);
      arc(r * 0.741, -0.175, 0.175, '#a7b3c6a1', 3);
      for (const angle of [-0.092, 0.092])
        at(0, 0, 1, angle, () => {
          line(ink, 10, r * 0.738, 0, r * 0.88, 0);
          line('#8494ac', 3, r * 0.738, -3, r * 0.88, -3);
        });
    },
    PI / 12,
  );
}
function rim(c) {
  g.beginPath();
  for (const [x, y] of c.edge) g.lineTo(x, y);
  g.closePath();
}
function platform(c) {
  const k = c.color;
  g.save();
  g.translate(0, 44);
  poly(c.edge, '#0d1126', '#05071b', 17);
  g.restore();
  g.save();
  rim(c);
  g.clip();
  furniture(c);
  g.restore();
  rim(c);
  for (const [width, color] of [
    [24, ink],
    [16, '#687897'],
    [9, '#20304b'],
    [4, k],
  ]) {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
  }
  for (let i = 0; i < c.edge.length; i += 3) {
    const [x, y] = c.edge[i];
    circle(x, y, 9, 9, ink, 0, k, 2);
    circle(x, y, 4, 4, k);
  }
}
function furniture(c) {
  const { r, color: k, deck: i } = c;
  chassis(r, k, i, c.index);
  windows(r, k);
  inlay(c);
  const hue = k + 'bd';
  // Each factory has a different signature engraved on the floor.
  radial([6, 8, 3, 12, 7, 12, 3][i], (j) => {
    const z = r * 0.69;
    if (i === 0) {
      for (let l = 0; l < 5; l++) line(k + '57', 4, -31, -z + l * 28, 0, -z + l * 28 - 19, 31, -z + l * 28);
    } else if (i === 1) {
      for (let l = 0; l < 7; l++) box(-62, -z + l * 11, 124, 6, l % 2 ? '#131023' : '#ff834c77');
    } else if (i === 2 || i === 6) {
      poly(
        [
          [0, -z - 80],
          [z * 0.39, -z * 0.31],
          [0, -z * 0.58],
          [-z * 0.39, -z * 0.31],
        ],
        k + '16',
        k + '5d',
        3,
      );
      poly(
        [
          [0, -z - 65],
          [31, -z + 8],
          [0, -z + 60],
          [-31, -z + 8],
        ],
        ink + '99',
        k + '80',
        2,
      );
    } else if (i === 3) {
      for (let l = -2; l < 3; l++) box(l * 12, -z + Math.abs(l) * 12, 6, 101 - Math.abs(l) * 24, k + '5b');
    } else if (i === 4) {
      for (let l = 0; l < 6; l++) circle(-41 + l * 15, -z + sin(l) * 16, 35, 15, k + '22', l * 0.55, k + '61', 2);
    } else label(String(j || 12), 0, -z, 58, hue);
  });
  for (const side of [-1, 1]) {
    gantry(side * r * 0.48, -r * 0.88, k, 1);
    const w = side * r * 0.75;
    for (let n = 0; n < 4; n++) {
      g.beginPath();
      g.moveTo(w, -r * 0.63);
      g.quadraticCurveTo(side * r * 0.75, -r * 1.3 - n * 46, side * r * 0.45, -r - 100);
      g.strokeStyle = n % 2 ? ink : k + '88';
      g.lineWidth = n % 2 ? 11 : 5;
      g.stroke();
    }
  }
  label('0' + (i + 1) + '   /   ' + ['A', 'B', 'Ω'][c.index % 3], 0, -r + 148, 47, k + 'ac');
  label(c.name.toUpperCase(), 0, r - 109, 32, k + 'bf');
}
function hall(c) {
  if (!inView(c.x, c.y, c.r + 420)) return;
  at(c.x, c.y, 1, 0, () => {
    const { r, color: k } = c,
      t = state.time;
    floor('helix-hall' + c.index, 2 * r + 240, 2 * r + 720, () => platform(c));
    for (const s of [-1, 1]) {
      const x = s * r * 0.75,
        y = -r * 0.69;
      if (inView(c.x + x, c.y + y, 104)) at(x, y, 1, 0, () => turbine(75, k, s * 0.5));
    }
    drive(c, t);
    if (c.index > h.step) poly(c.edge, '#090c2296');
    if (c.index === h.step && h.purge > 0) {
      const f = 1 - h.purge / 5.4;
      circle(0, 0, r * f, r * f, '#ff4b472e', 0, red, 7);
      radial(16, () => line('#ff535877', 4, 0, -r * f, 0, -r), t * 0.25);
      ring(r - 54, red, 7);
    }
    if (c.index === h.step && h.lift > 0) shine(0, 0, r, '#ff483aa8');
  });
}
function link(c, to, locked) {
  const a = Math.atan2(to.y - c.y, to.x - c.x),
    from = rail(c, a),
    len = gap(c, to) - from - rail(to, a + PI) + 70,
    start = orbit(c, a, from - 35);
  if (!inView(start.x, start.y, len + 150)) return;
  at(start.x, start.y, 1, a, () => {
    const k = locked ? red : c.color;
    box(0, -143, len, 315, ink);
    for (let j = 0; j < len; j += 86) {
      const width = Math.min(84, len - j);
      box(j, -130, width, 260, fade(0, -130, 0, 130, '#1b203b', '#475674', '#2c324b', '#161a31'));
      for (const s of [-1, 1]) {
        box(j, s * 118 - 5, width, 10, '#777f99');
        box(j + 7, s * 118 - 2, Math.max(1, width - 13), 4, k);
        box(j + 13, s * 92, 12, 5, ink);
      }
    }
    for (let j = 0; j < len - 80; j += 155) {
      const x = j + ((state.time * 65) % 155);
      if (x < len - 34) line(k + 'af', 6, x, -34, x + 22, 0, x, 34);
    }
    if (locked) {
      box(31, -130, 26, 260, '#180d25');
      for (let i = 0; i < 4; i++) box(30 + 8 * i, -130, 3, 260, i === 2 ? bright : red);
      for (const s of [-1, 1]) at(41, 121 * s, 1, 0, () => lens(29, red));
    }
  });
}
function beacon(p, k, title, r = 78, progress = 0) {
  if (!inView(p.x, p.y, r + 174)) return;
  at(p.x, p.y, 1, 0, () => {
    const t = state.time;
    circle(0, 0, r, r, k + '23', 0, k + 'bc', 3);
    radial(6, () => arc(r + 7, 0.13, 0.71, k, 3), t * 0.73);
    if (progress > 0) arc(r - 9, -PI / 2, -PI / 2 + progress * tau, bright, 6);
    for (let i = 0; i < 9; i++) {
      const f = (i / 9 + t * 0.45) % 1;
      box(sin(i * 67) * r * 0.74, -f * 87, 3, 6, k + 'bf');
    }
    const y = -34 + sin(t * 3) * 5;
    shine(0, y, 69, k + '98');
    poly(
      [
        [0, y - 28],
        [18, y],
        [0, y + 28],
        [-18, y],
      ],
      ink,
      k,
      3,
    );
    poly(
      [
        [0, y - 15],
        [9, y],
        [0, y + 15],
        [-9, y],
      ],
      k,
    );
    plate(title, 0, -r - 24, k);
  });
}
function sites() {
  const d = zone();
  for (let i = 0; i < 5; i++) {
    const p = d.sites[i];
    if (i >= 3 && h.caches & (1 << (i - 3))) continue;
    if (i === 2) {
      beacon(p, h.locks === 3 ? gold : red, h.locks === 3 ? 'E  ·  ASCEND' : 'LIFT SEALED', 114);
      continue;
    }
    const on = i < 2 && !(h.locks & (1 << i)),
      k = i >= 3 ? gold : on ? mint : '#86839b';
    if (!inView(p.x, p.y, 390)) continue;
    at(p.x, p.y, 1, 0, () => {
      if (i < 2) {
        for (const s of [-1, 1]) gantry(s * 78, -80, k, 1);
        turbine(90, k, on ? 1.1 : 0);
      } else {
        box(-43, -47, 86, 61, ink);
        box(-39, -43, 78, 52, '#935944');
        box(-39, -24, 78, 6, k);
        for (const x of [-29, 22]) box(x, -48, 7, 59, k);
      }
    });
    beacon(p, k, i >= 3 ? 'SEALED CACHE' : on ? 'E  ·  BREAK RELAY' : 'OFFLINE', i >= 3 ? 61 : 105);
  }
}
function stations(c) {
  const cp = checkpoint();
  beacon(cp, mint, 'EVAC', 53);
  if (h.mode === 'district') return sites();
  if (h.mode === 'cleared') {
    const p = elevator();
    for (let j = 0; j < 3; j++) {
      at(p.x, p.y, 1, state.time * (j + 1), () => arc(140 + j * 12, 0, 3.8, j === 2 ? gold : mint, 5));
    }
  }
  if (h.mode === 'lift' || h.mode === 'cleared')
    return beacon(elevator(), gold, h.mode === 'lift' ? 'NEXT DECK' : 'SKYREACH', 106);
  if (h.mode === 'ready') return beacon(c, c.color, c.name.toUpperCase(), 142);
  if (h.mode !== 'trial') return;
  if (h.hits >= quotas[c.task]) return;
  if (priority(c.task)) {
    for (let i = 0; i < 4; i++)
      if (!(h.locks & (1 << i))) beacon(node(c, i), gold, ['MIRROR', 'CRYO', 'FIREWALL'][[2, 4, 6].indexOf(c.deck)], 70);
    return;
  }
  const escort = c.task === 'escort';
  if (!escort)
    for (let i = 0; i < 4; i++) {
      const p = node(c, i);
      circle(p.x, p.y, 111, 111, ink + '48', 0, '#b4b7ed64', 2);
      if (c.task === 'code') plate(['I', 'II', 'III', 'IV'][i], p.x, p.y + 71, c.color);
    }
  if ((c.task === 'key' || c.task === 'plant') && h.held) {
    const runner = slots.find((s) => s.id === h.held)?.avatar;
    if (runner) at(runner.x, runner.y - 91 + sin(state.time * 4) * 6, 1, state.time * 2, () => lens(16, gold));
  }
  const labels = {
    escort: 'CARRIER',
    vent: 'E · VENT',
    silence: 'E · MUTE',
    plant: h.held ? 'PLANT' : 'SEED',
    rewind: h.hits >= 4 ? 'REWIND' : 'RECORD',
    echo: 'ECHO ' + ((h.hits % 3) + 1),
    root: h.hits === 4 ? 'E · ROOT' : 'E · UNLOCK',
    circuit: h.hits % 2 ? 'GROUND' : 'LINK',
    code: 'E  ·  TRANSMIT',
    key: h.held ? 'DEPOSIT' : 'CORE',
    switch: 'SWITCH',
  };
  beacon(objective(), gold, labels[c.task], escort ? 158 : 113, h.hits / quotas[c.task]);
}
// The last burst uses the kill coordinates, so a retreating party can see the reactor fail behind them.
function collapse(c) {
  if (h.alert <= 0 || !['cleared', 'district', 'lift'].includes(h.mode)) return;
  const f = (4 - h.alert) / 4,
    final = h.mode === 'cleared',
    k = final ? gold : c.color;
  at(h.fallX, h.fallY, final ? 1.6 : 1, 0, () => {
    g.globalAlpha *= Math.min(1, 2.6 * (1 - f));
    shine(0, -70, 170 + 270 * f, k + 'a5');
    for (let j = 0; j < 3; j++) {
      const q = Math.max(0, f - 0.11 * j);
      if (q) ring(25 + 630 * Math.sqrt(q), j === 1 ? bright : k, 9 * (1 - q));
    }
    radial(
      38,
      (i) => {
        const r = (180 + i * 9) * Math.sqrt(f);
        at(r, 0, 1, 11 * f + i, () => {
          poly(
            [
              [-6, -15],
              [9, 4],
              [4, 13],
              [-4, 9],
            ],
            i % 2 ? k : '#657294',
            ink,
            2,
          );
          line(bright, 2, -5, -12, 6, 3);
        });
      },
      f * 0.55,
    );
    at(0, -70, 1 + sin(PI * f), f * tau, () => trident(67, bright));
  });
}
function overlays(c) {
  if (h.mode === 'ready' && h.alert > 0) {
    const f = h.alert / 1.7;
    at(cam.x, cam.y, 1, 0, () => {
      g.globalAlpha = Math.min(1, 1.6 * f);
      for (let i = 0; i < 28; i++) {
        const y = H * ((i * 0.173 + 3 * (1 - f)) % 1);
        const x = i % 2 ? W * (1 - i * 0.003) : W * i * 0.003;
        box(x, y, 4, 110, c.color);
      }
      plate('0' + (c.deck + 1) + '  /  ' + c.title.toUpperCase(), W / 2, H * 0.34, c.color);
    });
  }
  const t = state.time;
  if (h.morph > 0 && frontSettings.shake) {
    for (let i = 0; i < 20; i++) {
      const x = cam.x + W * (0.5 + 0.49 * sin(34 * i + t * 12)),
        y = cam.y + H * (0.5 + 0.49 * cos(i * 36 + t * 12));
      box(x, y, W * 0.26, (i % 5) * 4 + 2, i % 2 ? '#ff315a45' : '#29faff3f');
    }
  }
  if (h.purge > 0) {
    if (c.deck !== 6)
      plate('HOLD SPACE  ·  ' + h.purge.toFixed(1), player.x, player.y - 162, player.flying && player.alt >= 0.12 ? mint : red);
    return;
  }
  if (h.mode === 'battle' && gap(player, c) < c.r) return;
  const goal = objective(),
    d = gap(player, goal);
  if (d > 198 && !(h.mode === 'trial' && h.hits >= quotas[c.task])) {
    const a = Math.atan2(goal.y - player.y, goal.x - player.x),
      p = orbit(player, a, 136 + sin(t * 4) * 6);
    at(p.x, p.y, 1, a, () =>
      poly(
        [
          [-14, -16],
          [16, 0],
          [-14, 16],
          [-5, 0],
        ],
        gold,
        ink,
        3,
      ),
    );
  }
}
function consoleBar(c) {
  if (h.mode === 'battle' && (c.deck === 6 || !h.purge)) return;
  const w = Math.min(414, innerWidth * 0.6);
  if (w < 215) return;
  const title = h.mode === 'district' ? zone().name : c.title;
  const trial = h.mode === 'trial';
  const stamp = trial ? c.name.toUpperCase() : 'ROOM ' + (h.step + 1) + ' / 21';
  const k = h.purge > 0 ? red : c.color;
  const line2 = trial && needsSweep(c.task) ? h.remaining + ' left  ·  ' + taskText() : taskText();
  const y = trial ? 88 / zoom : H - (innerHeight < 700 ? 218 : 248) / zoom;
  at(cam.x + W / 2, cam.y + y, 1 / zoom, 0, () => {
    const half = w * 0.5;
    poly(
      [
        [-half + 14, -24],
        [half - 14, -24],
        [half, -8],
        [half - 9, 23],
        [-half + 9, 23],
        [-half, -8],
      ],
      '#090c1de8',
      k + '9b',
      1.5,
    );
    g.textAlign = 'center';
    g.font = '700 11px system-ui';
    g.fillStyle = k;
    g.fillText('0' + (c.deck + 1) + '  /  ' + title.toUpperCase() + '     ◆     ' + stamp, 0, -7, w - 31);
    g.font = '600 14px system-ui';
    g.fillStyle = bright;
    g.fillText(line2, 0, 12, w - 35);
    const f =
      h.mode === 'trial'
        ? (1 - h.remaining / Math.max(1, h.strength) + h.hits / quotas[c.task]) / 2
        : h.purge > 0
          ? h.purge / 5.4
          : (h.step + (h.mode === 'cleared' ? 1 : 0)) / 21;
    box(-half + 15, 21, (w - 30) * f, 3, k);
  });
}
// Only a projection occupies the dais until the speech finishes. Its feet settle at the boss spawn.
function descent(c) {
  const t = Math.min(addressEnd, orisonTime(h, state.time)),
    height = throneHeight(t),
    y = c.y - height;
  const release = Math.min(1, Math.max(0, (t - addressEnd + 4) / 4));
  const seated = 1 - release * release * (3 - 2 * release);
  const a = Math.min(1, t / 1.4);
  box(cam.x - 30, cam.y - 30, W + 60, H + 60, '#06061975');
  at(c.x, c.y, 1, 0, () => {
    circle(0, 0, 215, 100, '#05041388', 0, c.color + '75', 3);
    shine(0, 0, 430, c.color + '60');
    for (const hit of knocking) {
      const since = t - hit;
      if (since > 0 && since < 1) {
        const r = 160 + since * 690;
        circle(0, 0, r, r * 0.71, null, 0, '#ff895abf', 10 * (1 - since));
      }
    }
    for (const s of [-1, 1]) {
      line('#dd845055', 4, s * 320, -1100, s * 320, 0);
      for (let i = 0; i < 16; i++) {
        const f = (t * 0.31 + i / 16) % 1;
        box(s * (320 + sin(71 * i) * 30), -1000 * f, 3, 14, gold + '8e');
      }
    }
  });
  const { charge, unfold } = suspension(c.x, y);
  drawThrone(c.x, y, t, release);
  drawMech({
    x: c.x,
    y,
    r: 99,
    kind: 'helixMech',
    model: 6,
    hp: 1,
    max: 1,
    phase: 0,
    anim: t,
    face: PI / 2 + sin(t * 0.93) * 0.3,
    seated,
    charge,
    unfold,
    flash: 0,
  });
  drawArms(c.x, y, t, release);
  drawParty();
  at(cam.x, cam.y, 1 / zoom, 0, () => {
    const width = W * zoom,
      height = H * zoom,
      band = Math.min(115, height * 0.155),
      mid = width / 2;
    box(-3, -3, width + 6, band * 0.6, '#050613ed');
    box(-3, height - band, width + 6, band + 3, '#050613ed');
    box(0, height - band, width, 1, c.color + '60');
    box(0, height - band, (width * t) / addressEnd, 2, gold);
    g.globalAlpha *= a;
    label('O R I S O N    /    THE HELIX ENGINE', mid, band * 0.35, Math.min(16, width / 32), gold);
    if (NET.role !== 'guest' && t >= 1 && width >= 410) {
      g.font = '600 11px system-ui';
      g.textAlign = 'right';
      g.fillStyle = '#cfcae1';
      g.fillText(prettyKey('e') + '  ·  SKIP', width - 18, band * 0.34, width * 0.19);
    }
    const i = address.findLastIndex((start) => start <= t);
    if (i < 0) return;
    const text = throneCaption(i);
    const font = Math.min(23, Math.max(13, height / 36), width / 26);
    g.font = font + 'px Georgia,serif';
    const rows = [''];
    for (const word of text.split(' ')) {
      const line = (rows.at(-1) + ' ' + word).trim();
      if (g.measureText(line).width > width * 0.85) rows.push(word);
      else rows[rows.length - 1] = line;
    }
    g.globalAlpha *= Math.min(1, (t - address[i]) / 0.15, ((address[i + 1] || addressEnd) - t) / 0.26);
    g.textAlign = 'center';
    g.fillStyle = bright;
    rows.forEach((line, j) =>
      g.fillText(line, mid, height - band * 0.5 + (j - (rows.length - 1) / 2) * font * 1.25 + font * 0.33),
    );
  });
}

export function drawHelix() {
  if (h.mode === 'fall') return drawLastTurn(h.timer);
  openView(g);
  const c = roomAt();
  helixSky(c);
  const trio = decks[c.deck];
  for (const o of trio) hall(o);
  for (const o of trio.slice(0, 2)) {
    for (const path of o.spans) {
      for (let i = 1; i < path.length; i++)
        link(
          i === 1 ? o : { ...path[i - 1], color: o.color },
          i === path.length - 1 ? roomAt(o.index + 1) : path[i],
          h.step <= o.index && i === 1,
        );
      if (path.length > 2) {
        const { x, y } = path[1];
        circle(x, y, 153, 153, '#202943', 0, o.color, 5);
        circle(x, y, 112, 112, '#353e5a', 0, ink, 13);
        at(x, y, 1, 0, () => turbine(88, o.color, 0.55));
      }
      if (h.step === o.index) {
        const p = gate(o, path[1]);
        plate('SEALED', p.x, p.y - 62, red);
      }
    }
  }
  if (h.mode === 'district') {
    const d = zone();
    link(c, { x: d.x - 2340, y: d.y, r: 0 }, false);
    drawDistrict(d);
  }
  if (h.mode === 'throne') {
    descent(c);
    g.restore();
    return;
  }
  const orison = h.mode === 'battle' && h.step === 20;
  if (orison) {
    const boss = frameEnemies().find((e) => e.kind === 'helixMech' && e.model === 6 && e.hp > 0);
    if (boss) at(boss.x, boss.y - 184, 1, 0, () => dischargeLight(h.phase));
  }
  drawShapes(inView);
  stations(c);
  collapse(c);
  if (orison) beginArsenal();
  drawCombat(inView);
  if (orison) discharge();
  drawParty();
  overlays(c);
  consoleBar(c);
  g.restore();
}
