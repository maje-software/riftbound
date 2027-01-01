// Articulated wolves, foxes and cats. Tail bones carry the ember stream and fur as the animal turns and jumps.
import { wounds } from './gore.js';
import { ctx as g } from './canvas.js';
import { ink, ivory, piece, gradient } from './foeRig.js';
import { line, lines, oval, shape } from './horses.js';
import { beginFigure, part } from './parts.js';

const { sin, cos, max, abs, PI } = Math;
const coats = {
  // Underside, pelt, guard hairs, throat, eye
  stalker: ['#242138', '#4f507b', '#939bc3', '#e1ddde', '#ffe067'],
  prairieProwler: ['#63331d', '#ce642e', '#ffbb52', '#fff2c6', '#b1f459'],
  moorStalker: ['#202839', '#485b6e', '#9fbfc4', '#f6f7e9', '#79f3fb'],
  ashStalker: ['#1e1324', '#4d3441', '#b95631', '#ff9b41', '#fff196'],
  mossStalker: ['#1f3230', '#566e45', '#a6c16b', '#feebc4', '#cbfc5a'],
  lynxProwler: ['#4c2920', '#9e5133', '#dc994a', '#fff1cc', '#84fbbe'],
  rareStalker: ['#25183e', '#683e93', '#ce9fff', '#f8ebf5', '#f5d671'],
  duneProwler: ['#8a543b', '#d9914c', '#ffe197', '#fff5d6', '#59f7f4'],
  companion: ['#36262f', '#915737', '#ebad67', '#fff1cc', '#6dfde2'],
};
function local(x, y, angle, draw) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  draw();
  g.restore();
}
// Flames, all of a figure at once: each of the three colours is filled just once.
const LAYERS = [
  [1, '#e9361ad9'],
  [0.7, '#ff8a16'],
  [0.4, '#fff194'],
];
function fire(count, t, trail, flame) {
  for (const [k, colour] of LAYERS) {
    g.beginPath();
    for (let j = 0; j < count; j++) flame(j, tongue, k, t, trail);
    g.fillStyle = colour;
    g.fill();
  }
}
function tongue(k, t, trail, x, y, offset, base, height) {
  const clock = offset + t * 9.4;
  const h = height * (0.69 + 0.2 * sin(clock) + 0.13 * cos(clock * 1.26)),
    lean = -h * (0.31 + trail + 0.25 * sin(clock * 0.81));
  const s = base * k,
    rise = h * k,
    tip = x + lean * k,
    bend = 2.6 * cos(clock * 1.12) * k;
  g.moveTo(x - s, y);
  g.bezierCurveTo(
    x - 1.36 * s + lean * k * 0.4,
    y - rise * 0.39,
    x + bend + lean * k * 0.6 + s * 0.52,
    y - rise * 0.64,
    tip,
    y - rise,
  );
  g.bezierCurveTo(tip + s, y - rise * 0.79, x + s + bend * 0.52, y - rise * 0.52, x + s, y);
  g.quadraticCurveTo(x, y + s * 0.75, x - s, y);
}
const tailFlame = (j, tongue, k, t, trail) => {
  const v = points[j + 3];
  tongue(k, t, trail, v.x, v.y - v.ny * 0.28, (j + 3) * 1.43, 2.9, 6 + (j + 3) * 0.98);
};
const maneFlame = (i, tongue, k, t, trail) =>
  tongue(k, t, trail, -10.8 + i * 3.1, -12.5 - 2 * sin(i * 0.52), i * 1.51, 3.6, 8 + i * 1.67);

// A continuous chain gives the tail a delayed follow through. Only the tip rolls up as a cat runs.
// Its eleven joints are laid anew for each tail that is drawn: middle, half width and the way across.
const points = Array.from({ length: 11 }, () => ({ x: 0, y: 0, nx: 0, ny: 0 }));
// Outline each strip just once, including the bright upper ridge and the pale brush at its tip.
function strip(start, end, top, bottom, colour, weight = 0) {
  g.beginPath();
  for (let i = start; i <= end; i++) {
    const v = points[i];
    g.lineTo(v.x - top * v.nx, v.y - top * v.ny);
  }
  for (let i = end; i >= start; i--) {
    const v = points[i];
    g.lineTo(v.x + bottom * v.nx, v.y + bottom * v.ny);
  }
  g.closePath();
  g.fillStyle = colour;
  g.fill();
  if (weight) {
    g.strokeStyle = ink;
    g.lineWidth = weight;
    g.stroke();
  }
}
function train(kind, a, p, twin = 0) {
  const [shadow, fur, high, pale] = p;
  const ash = kind === 'ashStalker',
    lynx = kind === 'lynxProwler',
    fox = kind === 'duneProwler',
    silky = kind === 'rareStalker' || fox,
    cat = kind === 'prairieProwler',
    pet = kind === 'companion';
  const tip = lynx ? 10 : cat || silky ? 27 : 24;
  let x = -12,
    y = -10;
  for (let j = 0; j <= 10; j++) {
    const u = j * 0.1;
    const sway = sin(a.tide * (pet ? 7.1 : 3.8) - u * 2.1 + twin * 0.9);
    const angle =
      0.47 -
      u * (cat ? 2.76 : 1.55) +
      (ash ? 0.61 : pet ? 0.69 : 0.44) * sway +
      a.walk * (0.25 * cos(a.phase - u * 3.1) + u * 0.58) +
      0.26 * a.sleep -
      0.28 * a.wind +
      0.12 * a.strike +
      0.53 * twin;
    const r = (cat ? 1.55 : lynx ? 4.1 : silky ? 6.8 : 5.25) * (0.51 + 0.71 * sin(PI * u)) * (1 - u ** 7 * 0.85);
    const joint = points[j];
    joint.x = x;
    joint.y = y;
    joint.nx = sin(angle) * r;
    joint.ny = cos(angle) * r;
    x -= tip * 0.1 * cos(angle);
    y += tip * 0.1 * sin(angle);
  }
  strip(0, 10, 1, 1, twin ? shadow : fur, 1.25);
  strip(0, 10, -0.12, 0.94, shadow);
  strip(1, 9, 0.86, -0.49, high);
  strip(7, 10, 0.95, 0.55, lynx || cat ? shadow : ash ? '#e84312' : pale);
  if (!cat && !lynx) {
    const v = points[7],
      q = points[5];
    shape(
      ash ? '#ff9216' : pale,
      [v.x + v.nx * 0.4, v.y + v.ny * 0.4],
      [q.x - q.nx * 0.45, q.y - q.ny * 0.45],
      [v.x - v.nx * 0.75, v.y - v.ny * 0.75],
    );
  }
  if (ash) {
    fire(8, a.tide, 0.21 + 0.43 * a.walk, tailFlame);
    for (let j = 0; j < 5; j++) {
      const at = points[6 + j],
        age = (a.tide * 1.6 + j * 0.37) % 1;
      oval(at.x - age * 8, at.y - 5 - age * 12, 0.58 * (1 - age), 1.2 * (1 - age), '#ffae3b', -0.36);
    }
  }
}
// The hind leg and the foreleg of one side.
function legs(kind, a, p, side, hip) {
  const [shadow, fur, high, pale] = p,
    far = side < 0,
    [hind, fore] = [-1, 1].map((front) => {
      const arc = a.phase + (front === side ? 0 : PI) + (front < 0 ? 0.19 : 0) * a.walk,
        stride = sin(arc) * a.walk,
        lift = max(0, cos(arc)) * a.walk,
        x = 10 * front + side * 2.7,
        toe = x + stride * (8 - 4 * abs(a.pitch)) + (front > 0 ? 5 : -2.8) * a.strike + (front > 0 ? 6 : 8) * a.sleep,
        y = 10.5 - lift * 5.9 - (far ? 2 : 0) + a.pitch * stride * 2,
        knee = [x - front * 4 + stride * 3, 1.7 + hip - lift * 3];
      return { toe, y, lift, knee, joints: [[x, -6 + hip], knee, [toe - 1, y - 4], [toe, y - 2.3]] };
    }),
    shin = ({ knee, toe, y }) => [
      [knee[0] + 1, knee[1] + 0.3],
      [toe + 0.1, y - 4],
    ],
    fetlock = ({ toe, y }) => [
      [toe - 0.8, y - 4],
      [toe + 0.1, y - 2],
    ];
  lines(ink, 6.1, hind.joints, fore.joints);
  lines(far ? shadow : fur, 4.3, hind.joints, fore.joints);
  if (!far) {
    lines(high, 1.1, shin(hind), shin(fore));
    lines(pale, 3.3, fetlock(hind), fetlock(fore));
  }
  for (const { toe, y, lift } of [hind, fore])
    local(toe, y - 1, -lift * 0.39, () => {
      const paw = () => piece('M-2 1Q-3 -3 1 -3Q5 -3 5 1L4 2H-1Z', far ? shadow : high, 1);
      if (far) return paw();
      part('paw ' + kind, () => {
        paw();
        piece('M0 -2Q3 -3 4 0L-.7 0Z', pale, 0);
        line(shadow, 0.63, [2, -0.4], [2.3, 1]);
      });
    });
}
// What a creature wears on its shoulders. That of the ash hound burns and that of the thornwood wolf sways.
function mantle(kind, p) {
  const [dark, , , pale] = p;
  if (kind === 'moorStalker') {
    for (const i of [2, 1, 0])
      local(2 - i * 5, -12 - i * 0.45, -0.27 + 0.12 * i, () => {
        piece('M-8 0L-4 -6L2 -7L6 -2L4 6L0 9L-4 4Z', gradient(-5, -7, 6, 13, '#b5e1ec', '#425f7c', '#213755'), 1.1);
        piece('M-7 -.5L-4 -5L2 -6L-1 -3L-1 6L-3 0Z', '#aed6e4', 0);
        piece('M-4 1L0 6L4 2L0 9Z', '#c4985a', 0);
      });
  } else if (kind === 'lynxProwler') {
    for (let j = 0; j < 14; j++) oval(-14 + j * 0.97, -8 + sin(4 * j) * 3, 1.13, 0.84, dark, j);
  } else if (kind === 'prairieProwler') {
    piece('M-16 -11L-12 -14L-9 -6L-13 -9ZM-10 -14L-5 -14L-2 -5L-8 -9ZM-3 -14L2 -14L3 -7Z', dark, 0);
    piece('M-6 -3L-4 -4L-1 -3L-3 -1Z', pale, 0);
  } else if (kind === 'duneProwler') {
    piece('M-14 -12Q-5 -16 8 -15L3 -11L0 -13L-7 -10L-6 -12L-12 -9Z', pale, 0);
  }
}

function livingMantle(kind, a, p) {
  const [dark, fur, high] = p;
  if (kind === 'ashStalker') {
    fire(7, a.tide, 0.18 + a.walk * 0.58, maneFlame);
    part('ember plates', () => {
      for (let i = 0; i < 7; i++)
        local(-10.8 + i * 3.1, -12 + sin(i * 0.68) * 1.2, -0.45, () => {
          piece('M-4 -7Q-1 -5 3 -5L5 2L.5 7L-3 1Z', gradient(-3, -6, 4, 10, high, dark, fur), 0.9);
          piece('M-3 -6L1 -4L3 0L0 -2Z M1 -2L3 1L0 4L1 1Z', '#ffa232', 0);
        });
    });
  } else if (kind === 'mossStalker') {
    for (let i = 0; i < 5; i++)
      local(-12 + i * 4, -13 - 1.2 * sin(i), -0.74 + 0.15 * sin(i + a.tide * 3), () =>
        part('moss leaf', () => {
          piece('M-1 4Q-4 -1 -1 -7Q5 -3 1 5Z', gradient(-3, -3, 6, 3, high, fur, dark), 0.68);
          line('#c2e67d', 0.7, [0, 4], [-1, -5]);
        }),
      );
  }
}

function ear(kind, a, p, back) {
  const [dark, fur, high, pale] = p;
  const fox = kind === 'duneProwler',
    lynx = kind === 'lynxProwler',
    cat = kind === 'prairieProwler';
  const twitch = max(0, sin(3.2 * a.tide + (back ? 1.7 : 0))) ** 20;
  local(back ? 5 : -3, back ? -6 : -5, (back ? 0.53 : -0.46) - 0.29 * a.wind - 0.24 * twitch - 0.29 * a.walk, () =>
    part((back ? 'far ear ' : 'ear ') + kind, () => {
      if (cat) {
        piece('M-3 2C-9 -6 -2 -10 3 -5L4 2Z', back ? dark : fur, 1.1);
        piece('M-3 -1Q-4 -6 1 -4L2 -1Z', pale, 0);
      } else {
        if (lynx) piece('M-3 -8L-5 -16L-1 -12L1 -16L1 -6Z', dark, 1);
        if (fox) g.scale(1.34, 1.54);
        piece('M-3 4Q-5 -5 -2 -11Q4 -6 5 1Z', back ? dark : gradient(-3, -7, 5, 8, dark, high, fur), 1.1);
        piece('M-2 2L-2 -8Q2 -3 2 -1Z', back ? fur : kind === 'ashStalker' ? '#ef5d22' : '#c57663', 0);
        piece('M-2 0L-1 -3L1 -1L1 -3L3 0Z', back ? high : pale, 0);
      }
    }),
  );
}
function antlers(kind, a, p) {
  const stars = kind === 'rareStalker';
  part('antlers ' + kind, () => {
    for (const s of [-1, 1])
      local(s * 4, -6, s * 0.25, () => {
        const ivory = stars ? '#eedaff' : '#e4bb74';
        piece(
          'M-1 1L-4 -6L-10 -8L-11 -14L-8 -10L-5 -9L-5 -15L-2 -18L-3 -12L0 -8L5 -13L4 -8L1 -5L1 0Z',
          gradient(-8, -14, 10, 12, ivory, stars ? '#a875ef' : '#9c6339', p[0]),
          0.76,
        );
        line(ivory, 0.93, [-3, -15], [-4, -11], [-2, -8], [0, -3]);
        if (!stars) piece('M-4 -10Q-8 -11 -6 -16Q-2 -15 -4 -10ZM-9 -8Q-16 -8 -15 -12Q-11 -13 -9 -8Z', '#96bd46', 0.53);
      });
  });
  if (stars)
    for (const s of [-1, 1])
      local(s * 4, -6, s * 0.25, () => {
        const k = 1 + 0.24 * sin(a.tide * 5 + s);
        g.scale(k, k);
        piece('M4 -13L5 -16L6 -13L8 -12L6 -11L5 -8L4 -11L1 -12Z', '#ffebac', 0);
      });
}
function snout(kind, a, p) {
  const [dark, fur, high, pale, eye] = p;
  const cat = kind === 'lynxProwler' || kind === 'prairieProwler',
    fox = kind === 'duneProwler',
    ash = kind === 'ashStalker',
    stars = kind === 'rareStalker';
  const heat = ash ? '#f35219' : stars ? '#af79ff' : high;
  const snarl = 0.5 * a.wind + 0.19 * a.strike + 0.08 * max(0, sin(5 * a.tide)) * (1 - a.sleep);
  if (kind === 'mossStalker' || stars) antlers(kind, a, p);
  ear(kind, a, p, true);
  // Hinge the jaw behind the cheek. The nose stays fixed to the upper teeth on a bite.
  local(3, 3, snarl, () =>
    part('jaw ' + kind, () => {
      piece('M-1 -1L14 0L11 5L1 6L-4 4Z', dark, 1.1);
      piece('M2 1L12 2L10 4L1 4Z', '#d96059', 0);
      piece('M2 5L8 4L11 3L8 6L2 6Z', pale, 0);
      piece('M4 3L6 0L7 3ZM9 3L11 -1L11 3Z', ivory, 0.35);
    }),
  );
  const struck = a.hit > 0.65;
  part((struck ? 'struck skull ' : 'skull ') + kind, () =>
    piece(
      'M-9 -3L-7 -8Q-2 -11 5 -9L11 -5L11 -2L18 0L16 4L6 4L-4 7L-9 3L-5 1L-11 0L-7 -2Z',
      struck ? ivory : gradient(-7, -7, 14, 12, high, fur, dark),
      1.2,
    ),
  );
  ear(kind, a, p, false);
  const shut = a.sleep > 0.32 || a.hit > 0.56 || sin(a.tide * 1.71) > 0.998;
  part((shut ? 'face with shut eyes ' : 'face ') + kind, () => {
    piece('M-11 -5L-4 -3L2 1L8 2L4 6L-3 10L-2 6L-8 8L-5 4L-13 2L-6 1Z', gradient(-4, -3, 4, 12, high, fur, dark), 0.88);
    piece('M-10 -4L-4 -2L0 1L-6 0L-4 1L-6 1L-2 4L-9 2L-4 1Z', heat, 0);
    piece('M1 1L10 0L15 2L14 4L8 4L6 7L6 4L-1 8L0 5L-4 3Z', pale, 0.6);
    piece('M11 0L13 -2L19 0L17 3L14 4L11 3Z', dark, 0);
    piece('M14 -1L18 0L15 2L12 1Z', ink, 0.44);
    piece('M14 -.5L17 -.1L14.6 .61Z', '#e6ddcc', 0);
    if (cat) {
      piece('M7 3L10 4L8 10L7 8Z', ivory, 0.7);
      for (let j = 0; j < 3; j++) line(ivory, 0.38, [10, 2], [18 + j, 3 + j * 1.3]);
      piece('M-5 -6L0 -5L-1 -2ZM-1 -8L4 -8L4 -5Z', dark, 0);
    }
    piece('M-4 -7Q1 -9 6 -7L10 -4L7 -3L2 -5L-3 -5Z', heat, 0);
    piece('M-2 -5L4 -4L10 -5L9 -1L6 1L3 0Z', ink, 0);
    if (shut) {
      line(heat, 0.68, [2, -3.8], [5, -1.2], [8, -2.5]);
    } else {
      piece('M1 -4L9 -3L7 -1L5 -.5Z', eye, 0);
      oval(6, -2, 0.51, 1.32, ink, -0.18);
      oval(4.7, -2.84, 0.71, 0.43, '#fff8d0');
    }
    if (fox || stars) {
      piece('M5 -10L9 -7L6 -4L3 -7Z', '#ebad4d', 0.6);
      piece('M5 -9L8 -7L6 -5L4 -7Z', stars ? '#f1dbff' : '#4bfff3', 0);
    }
    if (ash) {
      line('#ffc151', 0.9, [-6, -6], [-1, -4], [1, -5], [3, -3]);
      line('#e6411a', 1.15, [-7, -2], [-5, -1], [-6, 1], [1, 3]);
    }
  });
}
export function beast(e, a, sniff = 0) {
  beginFigure();
  const kind = e.kind,
    p = coats[kind] || coats.stalker;
  const [dark, fur, high, pale] = p;
  const pet = kind === 'companion',
    ash = kind === 'ashStalker',
    stars = kind === 'rareStalker',
    cat = kind === 'lynxProwler' || kind === 'prairieProwler';
  const hip = -a.bob + a.wind * 1.5 - a.strike * 1.5 + a.sleep * 6 + a.stagger * 3;
  const head = 4 * a.strike - 2 * a.wind - 4 * a.hit - 3 * a.sleep;
  local(0, hip, 0, () => {
    if (stars) train(kind, a, p, 1);
    train(kind, a, p);
  });
  legs(kind, a, p, -1, hip);
  local(0, hip, 0.025 * a.sway, () => {
    part('body ' + kind, () => {
      piece(
        'M-18 -4C-18 -17 -8 -13 1 -15L10 -18Q20 -11 14 1L7 5L1 3L-6 2L-12 4Z',
        gradient(0, -15, 0, 19, high, fur, dark, dark),
        1.2,
      );
      piece('M-16 -7Q-15 -14 -9 -12L1 -14L-3 -11L-7 -11L-13 -6L-12 -9Z', high, 0);
      piece('M-10 -2L-1 0L6 -4L2 2L-5 1Z', pale, 0);
      piece(
        'M3 -14L-7 -14L4 -19L2 -16L11 -21L16 -16L10 -7L5 -2L5 -7L-6 -4L1 -10L-5 -8Z',
        gradient(-1, -19, 5, 15, high, fur, dark),
        0.8,
      );
      piece('M1 -13L6 -15L0 -10L2 -11L-4 -6L1 -11L-3 -9Z', high, 0);
      mantle(kind, p);
    });
    livingMantle(kind, a, p);
    g.translate(-6, -6);
    wounds(e);
  });
  legs(kind, a, p, 1, hip);
  local(10 + head * 0.36, hip - 7 + a.breath * 0.44 + sniff * 3, 0.055 * a.sway + sniff * 0.24, () =>
    part('neck ' + kind, () => {
      piece('M-5 -9L2 -13L11 -7L6 4L1 8L1 5L-4 8L-3 4L-8 4Q-2 0 -5 -9Z', gradient(4, -9, 1, 18, dark, fur, high), 0.94);
      piece('M-6 2L0 -1L8 -4L2 6L2 3L-3 6L-2 2Z', pale, 0);
      if (pet || stars || ash) {
        piece('M-7 -9L-4 -9Q-4 0 7 2L5 5Q-6 3 -7 -9Z', pet ? '#bf3923' : stars ? '#8a58bb' : '#633e3c', 1);
        piece('M0 0L4 1L5 4L2 7L-1 4Z', pet ? '#ffde6e' : p[4], 0.84);
        piece('M0 1L2 2L2 5L0 3Z', ivory, 0);
      }
    }),
  );
  const y = hip - 13 + a.breath - 2.5 * a.wind + a.strike * 2 + a.sleep * 4 + a.sway * 1.2;
  local(
    13 + head + sniff * 2,
    y + sniff * 9,
    0.24 * a.sleep + 0.14 * a.stagger - 0.25 * a.hit + 0.1 * a.pitch + 0.06 * sin(a.tide * 1.5) * (1 - a.walk),
    () => {
      if (sniff) g.rotate(0.55 * sniff);
      if (cat) g.scale(0.9, 1.03);
      snout(kind, a, p);
    },
  );
}
