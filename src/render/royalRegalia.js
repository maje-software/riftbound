// A sovereign's crown uses the same lines at portrait scale and in the throne room.
import { herald, seal } from './heraldry.js';
import { materials, gem, oval, line } from './masonry.js';

export function diadem(g, side, t) {
  const m = materials[side];
  g.save();
  g.lineJoin = 'round';
  for (const q of [1, -1]) {
    g.save();
    g.scale(q, 1);
    if (m.sun) {
      herald(
        g,
        'M14 -39L26 -57L21 -73L31 -64L32 -79L37 -66L34 -57L44 -61L49 -78L53 -67L62 -74L54 -58L34 -45L30 -31Z',
        m.metal,
        m.ink,
        2.5,
      );
      line(g, m.white, 2, 24, -44, 30, -53, 47, -60, 52, -65);
      herald(g, 'M21 -28L6 -54L20 -47L34 -55L39 -36L31 -23Z', m.metal, m.ink, 2.5);
      gem(g, 28, -39, 5, m.cloth, m.deep);
    } else {
      herald(g, 'M12 -42Q31 -64 59 -70Q57 -44 37 -39Q57 -35 44 -15L41 -3L35 -23L26 -15L19 -30Z', m.light, m.ink, 2.8);
      herald(g, 'M18 -42Q39 -58 55 -64Q48 -47 32 -45L43 -55L21 -36Z M28 -33Q47 -37 42 -21L38 -28L34 -25Z', m.cloth);
      oval(g, 43, -51, 4, 4, m.white, m.deep);
      const x = 44 + Math.sin(t * 2) * 3;
      line(g, m.metal, 2, 42, -15, x, 17);
      gem(g, x, 23, 5, m.metal, m.ink);
      line(g, m.white, 1.2, x - 2, 23, x, 19);
    }
    g.restore();
  }
  if (m.sun) {
    herald(g, 'M-33 -33L-21 -60L-12 -48L0 -76L12 -48L21 -60L33 -33L0 -23Z', m.metal, m.ink, 3);
    herald(g, 'M-29 -36L0 -31L29 -36L0 -27Z', m.white);
    oval(g, 0, -46, 12, 12, m.cloth, m.ink);
    gem(g, 0, -46, 6, m.white);
  } else {
    herald(g, 'M-35 -37L-16 -46L0 -39L16 -46L35 -37L0 -23Z', m.metal, m.ink, 3);
    herald(g, 'M-18 -69Q0 -41 18 -69Q21 -43 0 -42Q-21 -43 -18 -69Z', m.white, m.ink, 2.5);
    gem(g, 0, -63 + Math.sin(t * 2) * 2, 6, m.metal, m.deep);
    gem(g, 0, -34, 8, m.deep, m.white);
    gem(g, 0, -34, 4, m.glass);
  }
  g.restore();
}

export function mantle(g, side, breath) {
  const m = materials[side];
  g.save();
  g.translate(0, -breath);
  for (const q of [1, -1]) {
    g.save();
    g.scale(q, 1);
    if (m.sun) {
      herald(g, 'M16 50Q42 41 61 55L79 51L92 68L89 86L54 71L43 91L19 69Z', m.metal, m.ink, 3);
      herald(g, 'M21 52L61 56L76 55L61 67L50 63L38 78Z', m.white);
      for (let j = 0; j < 6; j++) {
        const x = 7 + j * 11,
          y = 75 - 4 * j;
        oval(g, x, y, 8, 7, '#ffedc5');
        oval(g, x + 2, y + 3, 2, 2.5, m.ink);
      }
    } else {
      herald(g, 'M19 64Q51 42 87 33Q86 66 63 71Q77 73 67 94Q40 87 28 74Z', m.deep, m.metal, 3);
      herald(g, 'M36 64L81 40L67 57L59 58L62 50Z M36 68L66 74L62 87Z', m.metal);
      gem(g, 58, 58, 4, m.light);
      for (let j = 0; j < 8; j++) oval(g, 7 + 5 * j, 76 - 2 * j, 2, 2, m.white);
    }
    g.restore();
  }
  oval(g, 0, 76, 16, 16, m.deep, m.metal);
  seal(g, side, 0, 76, 27);
  g.restore();
}
