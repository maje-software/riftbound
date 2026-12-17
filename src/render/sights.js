// The sights of the two faction cities: fountains, statues, gardens, graves, the pond, the paddock and other curiosities.
import { FACTIONS } from '../world/front.js';
import { box, oval, poly } from './strongholds.js';

// ---- Curiosities ----------------------------------------------------------------------------------------------------------------
export function paintSight(g, s, st, o) {
  g.save();
  g.translate(o.x - s.x, o.y - s.y);
  const c = FACTIONS[s.side];
  switch (o.kind) {
    case 'statue':
      oval(g, 4, 8, 44, 18, '#0005');
      box(g, -34, -26, 68, 34, st.stone);
      box(g, -38, -32, 76, 9, st.light);
      box(g, -20, -20, 40, 14, '#b08a3c');
      // A figure with a raised sword, or with a bowed head.
      poly(g, st.light, [
        [-18, -32],
        [-13, -92],
        [13, -92],
        [19, -32],
      ]);
      poly(g, st.dark, [
        [4, -32],
        [5, -92],
        [13, -92],
        [19, -32],
      ]);
      oval(g, s.side === 'sun' ? 0 : 4, -103, 11, 12, st.light);
      if (s.side === 'sun') {
        poly(g, st.light, [
          [10, -86],
          [30, -126],
          [35, -123],
          [17, -80],
        ]);
        poly(g, '#f6dc94', [
          [29, -124],
          [33, -186],
          [38, -124],
        ]);
      } else {
        poly(g, '#e6deff', [
          [-9, -110],
          [-14, -126],
          [-4, -116],
          [4, -128],
          [8, -116],
          [18, -124],
          [14, -108],
        ]);
        poly(g, st.wall, [
          [-16, -80],
          [-6, -62],
          [10, -64],
          [17, -82],
        ]);
      }
      break;
    case 'fountain':
      oval(g, 0, 8, 58, 40, '#0005');
      oval(g, 0, 4, 54, 38, st.dark);
      oval(g, 0, -2, 54, 38, st.light);
      oval(g, 0, -2, 45, 31, st.water);
      box(g, -8, -44, 16, 42, st.stone);
      oval(g, 0, -44, 22, 9, st.light);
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
        st.roofs[0][0],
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
      oval(g, 0, 0, 132, 92, st.grass);
      for (let i = 0; i < 90; i++) {
        const a = i * 2.4,
          r = Math.sqrt(i / 90);
        oval(
          g,
          Math.cos(a) * 120 * r,
          Math.sin(a) * 82 * r,
          5,
          4,
          i % 3 ? st.leaf[i % 2] : ['#e8556a', '#ffd76a', '#f4ecff', '#b98aff'][i % 4],
        );
      }
      oval(g, 0, 0, 20, 14, st.light);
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
      oval(g, 4, 4, 30, 11, '#0005');
      box(g, -5, -40, 10, 42, st.beam);
      for (let i = 0; i < 9; i++) oval(g, Math.cos(i * 2.4) * 20, -62 + Math.sin(i * 2.4) * 18, 18, 16, st.leaf[i % 2]);
      break;
  }
  g.restore();
}

// ---- The picture ------------------------------------------------------------------------------------------------------------------
