// The sights of the two faction cities: fountains, statues, gardens, graves, the pond, the paddock and other curiosities.
import { FACTIONS } from '../world/front.js';
import { materials, line, gem, pier, wash } from './masonry.js';
import { herald, seal } from './heraldry.js';
import { hash2 } from '../core/math.js';
import { box, oval, poly } from './strongholds.js';

// ---- Curiosities ----------------------------------------------------------------------------------------------------------------
export function paintSight(g, s, st, o) {
  g.save();
  g.translate(o.x - s.x, o.y - s.y);
  const c = FACTIONS[s.side],
    m = materials[s.side];
  switch (o.kind) {
    case 'statue':
      monument(g, m);
      break;
    case 'fountain':
      for (const [y, r, d, col] of [
        [6, 57, 41, '#120c2057'],
        [1, 56, 40, m.joint],
        [-3, 54, 39, m.light],
        [-5, 50, 35, m.metal],
        [-5, 48, 33, m.ink],
        [-4, 46, 31, st.water],
      ]) {
        oval(g, 0, y, r, d, col);
      }
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4;
        oval(g, Math.cos(a) * 36, -6 + Math.sin(a) * 24, 5, 1, m.white + '77');
      }
      pier(g, m, 0, -6, 14, 42);
      oval(g, 0, -44, 24, 9, m.joint);
      oval(g, 0, -48, 24, 9, m.white);
      oval(g, 0, -48, 19, 6, st.water);
      gem(g, 0, -56, 7, m.metal, m.ink);
      break;
    case 'well':
      oval(g, 3, 6, 28, 14, '#0005');
      oval(g, 0, 0, 24, 15, st.stone);
      oval(g, 0, -5, 24, 15, st.light);
      oval(g, 0, -5, 17, 10, '#12151f');
      box(g, -24, -52, 5, 50, st.beam);
      box(g, 19, -52, 5, 50, st.beam);
      poly(
        g,
        m.tile,
        [
          [-34, -48],
          [0, -74],
          [34, -48],
        ],
        st.beam,
      );
      break;
    case 'pond':
      oval(g, 0, 0, 104, 78, st.stone);
      oval(g, 0, -3, 96, 71, st.water);
      for (let i = 0; i < 9; i++) oval(g, Math.cos(i * 2.4) * 62, Math.sin(i * 2.4) * 44, 11, 6, i % 3 ? '#6aa05a' : '#d88ab0');
      break;
    case 'ring':
      oval(g, 0, 0, 118, 84, st.stone);
      oval(g, 0, 0, 110, 77, s.side === 'sun' ? '#d8bc86' : '#7d7aa8');
      g.strokeStyle = c.color;
      g.lineWidth = 3;
      for (const r of [0.8, 0.4]) {
        g.beginPath();
        g.ellipse(0, 0, 110 * r, 77 * r, 0, 0, 6.283);
        g.stroke();
      }
      for (const x of [-70, 74]) {
        box(g, x - 2, -44, 5, 44, st.beam);
        box(g, x - 14, -34, 28, 5, st.beam);
        oval(g, x, -42, 8, 9, '#c9a86a');
        oval(g, x, -22, 10, 13, '#b8925a');
      }
      break;
    case 'graves':
      for (let i = 0; i < 12; i++) {
        const x = ((i % 4) - 1.5) * 46,
          y = (Math.floor(i / 4) - 1) * 46;
        oval(g, x, y + 9, 15, 20, s.side === 'sun' ? '#7a6644' : '#3a3d5c');
        g.fillStyle = i % 3 ? '#a8a69c' : '#8f9098';
        g.beginPath();
        g.roundRect(x - 10, y - 24, 20, 26, [10, 10, 0, 0]);
        g.fill();
        box(g, x - 5, y - 15, 10, 2, '#5c5c60');
        box(g, x - 4, y - 10, 8, 2, '#5c5c60');
        if (i % 2) oval(g, x + 7, y + 2, 4, 3, i % 3 ? '#e87a8a' : '#ffe08a');
      }
      break;
    case 'garden':
      oval(g, 0, 4, 127, 89, m.joint);
      oval(g, 0, 1, 127, 89, m.light);
      oval(g, 0, 0, 122, 85, m.sun ? '#556330' : '#235971');
      for (let i = 0; i < 260; i++) {
        const a = i * 2.4,
          d = Math.sqrt(i / 260),
          x = Math.cos(a) * 118 * d,
          y = Math.sin(a) * 80 * d;
        if (m.sun) oval(g, x, y, 6, 4, i % 3 ? st.leaf[i % 2] : '#9aa753');
        else line(g, m.metal + '70', 1, x - 3, y, x + 3, y);
        if (i % 6 === 0) {
          oval(g, x, y, 7, 5, m.sun ? '#44602d' : '#50aa8e');
          for (let j = -1; j <= 1; j++)
            oval(
              g,
              x + j * 2,
              y - 3 + (j ? 2 : 0),
              2,
              3,
              m.sun ? ['#ffe59a', '#ffaf50', '#ed4d36'][(i % 5) % 3] : ['#eda3ee', '#ffd5ff', '#d485d4'][j + 1],
            );
        }
      }
      oval(g, 0, 1, 37, 25, m.light);
      oval(g, 0, 0, 34, 22, m.deep);
      seal(g, s.side, 0, 0, 40);
      break;
    case 'paddock':
      oval(g, 0, 0, 96, 60, st.grass);
      g.strokeStyle = st.beam;
      g.lineWidth = 4;
      for (const up of [8, 18]) {
        g.beginPath();
        g.ellipse(0, -up, 94, 58, 0, 0, 6.283);
        g.stroke();
      }
      for (let i = 0; i < 16; i++) box(g, Math.cos(i * 0.3927) * 94 - 3, Math.sin(i * 0.3927) * 58 - 24, 6, 26, st.beam);
      break;
    case 'gallows': // the stocks
      box(g, -34, -6, 68, 10, st.stone);
      box(g, -26, -44, 6, 40, st.beam);
      box(g, 20, -44, 6, 40, st.beam);
      box(g, -28, -34, 56, 14, '#8a6238');
      for (const x of [-14, 0, 14]) oval(g, x, -27, x ? 3.4 : 6, x ? 3.4 : 6, '#1c1512');
      break;
    case 'wagon':
      oval(g, 2, 6, 44, 14, '#0005');
      box(g, -36, -26, 72, 22, '#7a5230');
      poly(
        g,
        '#e9dfc6',
        [
          [-38, -24],
          [-30, -54],
          [30, -54],
          [38, -24],
        ],
        '#b5a37c',
      );
      for (const x of [-24, 24]) {
        oval(g, x, 0, 11, 11, '#3a2818');
        oval(g, x, 0, 7, 7, '#8a6238');
      }
      break;
    case 'crates':
      for (const [x, y] of [
        [-12, 4],
        [12, 6],
        [0, -14],
      ]) {
        box(g, x - 12, y - 22, 24, 22, '#8f683a');
        g.strokeStyle = '#5a3f20';
        g.lineWidth = 2;
        g.strokeRect(x - 11, y - 21, 22, 20);
      }
      break;
    case 'tree':
      gardenTree(g, m, o.x);
      break;
  }
  g.restore();
}

function monument(g, m) {
  oval(g, 0, 4, 44, 16, '#100c204e');
  for (const [w, y, h, c] of [
    [80, -2, 9, m.joint],
    [79, -6, 6, m.light],
    [64, -30, 24, m.shade],
    [54, -29, 20, m.stone],
    [76, -35, 9, m.joint],
    [76, -35, 4, m.light],
  ]) {
    box(g, -w * 0.5, y, w, h, c);
  }
  box(g, -20, -24, 40, 13, m.joint);
  for (const x of [-11, 0, 11]) gem(g, x, -18, 3, m.metal);
  if (m.sun) {
    // The founder's bronze hart, poised above the pool.
    const bronze = wash(g, 0, -105, 0, -35, m.light, m.metal, m.joint);
    herald(
      g,
      'M-36 -84L-24 -79Q-3 -72 10 -79L18 -102L29 -106L41 -94L38 -89L28 -91L22 -63L31 -69L45 -51L41 -48L28 -59L16 -51L5 -62L-13 -62L-25 -51L-21 -35L-28 -35L-35 -55L-29 -65Z',
      bronze,
      m.ink,
      2,
    );
    herald(g, 'M-16 -68L-4 -60L-12 -53L-8 -36L-14 -36L-20 -55Z M14 -63L24 -50L39 -41L37 -37L18 -45L4 -60Z', m.shade, m.ink);
    herald(g, 'M12 -81L21 -98L17 -74L1 -71L-19 -77Z M28 -95L35 -91L31 -96Z', m.light);
    for (const x of [0, 9]) {
      line(g, m.metal, 4, 19 + x, -99, 7 + x, -110, 3 + x, -129, 7 + x, -139);
      line(g, m.metal, 3, 6 + x, -116, -1 + x, -120, -6 + x, -133);
      line(g, m.metal, 3, 11 + x, -108, 14 + x, -121);
    }
    oval(g, 28, -99, 1.7, 1.7, m.ink);
  } else {
    // A silver lunar armillary, with two rings turned edge-on around the great moth.
    pier(g, m, 0, -34, 19, 50);
    oval(g, 0, -92, 40, 40, m.metal);
    oval(g, 0, -92, 35, 35, m.deep);
    seal(g, m.side, 0, -92, 64);
    for (const q of [-1, 1]) {
      g.beginPath();
      g.ellipse(0, -92, 56, 24, q * 0.66, 0, Math.PI * 2);
      g.lineWidth = 2;
      g.strokeStyle = m.light;
      g.stroke();
      gem(g, q * 44, -127, 6, m.white, m.cloth);
    }
    gem(g, 0, -139, 6, m.metal, m.ink);
  }
}

function gardenTree(g, m, seed) {
  oval(g, 4, 4, 30, 11, '#150e2560');
  for (const q of [-1, 1]) {
    line(g, m.ink, 9, 0, 0, 0, -35, 21 * q, -53);
    line(g, m.joint, 5, -1, 0, -1, -35, 21 * q, -53);
  }
  const colors = m.sun ? ['#3b5328', '#637632', '#93a43c', '#c8c451'] : ['#18495c', '#216378', '#358fa1', '#68bfbb'];
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4,
      r = 1 - i / 22,
      x = Math.cos(a) * 27 * r,
      y = -59 + Math.sin(a) * 21 * r - i * 1.12,
      d = 9 + hash2(seed, i) * 12;
    oval(g, x, y, d, d * 0.84, colors[0]);
    oval(g, x, y - 4, d - 1, d * 0.75, colors[1]);
    oval(g, x - 2, y - 8, d * 0.8, d * 0.58, colors[2]);
    oval(g, x - 4, y - 12, d * 0.57, d * 0.3, colors[3]);
    if (i % 3 === 0) for (let j = -1; j <= 1; j++) oval(g, x + 5 * j, y + j * 3, 2.5, 2.2, m.sun ? '#ff9449' : '#dfcaff');
  }
}
