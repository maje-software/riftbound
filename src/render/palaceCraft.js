// Small drawing vocabulary for the two royal residences, including their inlaid arms.
const palettes = {
  sun: {
    sun: true,
    ink: '#2d1927',
    shadow: '#321721',
    coal: '#351b23',
    dark: '#632737',
    cloth: '#a21f35',
    fold: '#420e28',
    light: '#f26447',
    trim: '#edb64e',
    metal: '#bb7029',
    glint: '#fff0a2',
    leaf: '#a9af43',
    ecru: '#f5d595',
    rock: '#b97649',
    crack: '#854533',
    white: '#fff6ce',
    wax: '#ffe192',
    glass: '#f89d36',
    carpet: '#8e182e',
    tile: '#f1dca7',
    tint: '#f9c761',
    sky: '#ffcf66',
  },
  moon: {
    sun: false,
    ink: '#102242',
    shadow: '#091736',
    coal: '#171938',
    dark: '#1c3659',
    cloth: '#15567b',
    fold: '#121d4b',
    light: '#43dbc8',
    trim: '#bfeee6',
    metal: '#5383a1',
    glint: '#fffceb',
    leaf: '#54bd99',
    ecru: '#a7d4d6',
    rock: '#4e728e',
    crack: '#2c4767',
    white: '#f2ffff',
    wax: '#a7fffb',
    glass: '#6eeedd',
    carpet: '#0c5967',
    tile: '#96c9c7',
    tint: '#7be8e3',
    sky: '#98ecfa',
  },
};
const curves = new Map();
export const brass = (side) => palettes[side];
export const sides = [-1, 1];
export const tau = Math.PI * 2;
export function craft(g) {
  const rect = (c, x, y, w, h) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  const shade = (x, y, dx, dy, ...colors) => {
    const f = g.createLinearGradient(x, y, x + dx, y + dy);
    colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
    return f;
  };
  const bar = (x, y, w, h, ...colors) => rect(shade(x, y, w, 0, ...colors), x, y, w, h);
  const band = (x, y, w, h, ...colors) => rect(shade(x, y, 0, h, ...colors), x, y, w, h);
  const finish = (c, e, t) => {
    if (c) {
      g.fillStyle = c;
      g.fill();
    }
    if (e) {
      g.strokeStyle = e;
      g.lineWidth = t;
      g.stroke();
    }
  };
  const oval = (c, x, y, w, h, e, t = 1, r = 0) => {
    g.beginPath();
    g.ellipse(x, y, w, h, r, 0, tau);
    finish(c, e, t);
  };
  const trace = (a) => {
    g.beginPath();
    g.moveTo(a[0], a[1]);
    for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
  };
  const line = (e, t, ...a) => {
    trace(a);
    finish(null, e, t);
  };
  const poly = (c, a, e, t = 1) => {
    trace(a);
    g.closePath();
    finish(c, e, t);
  };
  const facet = (c, x, y, w, h, e, t = 1) => poly(c, [x - w, y, x, y - h, x + w, y, x, y + h], e, t);
  const shape = (c, d, e, t = 1) => {
    let path = curves.get(d);
    if (!path) {
      path = new Path2D(d);
      curves.set(d, path);
    }
    if (c) {
      g.fillStyle = c;
      g.fill(path);
    }
    if (e) {
      g.strokeStyle = e;
      g.lineWidth = t;
      g.stroke(path);
    }
    return path;
  };
  const star = (c, x, y, r, n = 6, ratio = 0.36, e = null, t = 1) => {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (Math.PI * i) / n,
        k = i & 1 ? r * ratio : r;
      g.lineTo(x + Math.sin(a) * k, y - Math.cos(a) * k);
    }
    g.closePath();
    finish(c, e, t);
  };
  const light = (x, y, r, c, scale = 1) => {
    g.save();
    g.translate(x, y);
    g.scale(1, scale);
    const f = g.createRadialGradient(0, 0, 0, 0, 0, r);
    f.addColorStop(0, c);
    f.addColorStop(1, c.slice(0, 7) + '00');
    rect(f, -r, -r, r * 2, r * 2);
    g.restore();
  };
  const ring = (r, n, paint, turn = 0) => {
    g.save();
    g.rotate(turn);
    for (let i = 0; i < n; i++) {
      g.save();
      g.translate(0, -r);
      paint(i);
      g.restore();
      g.rotate(tau / n);
    }
    g.restore();
  };
  const mirror = (paint) => {
    for (const s of sides) {
      g.save();
      g.scale(s, 1);
      paint(s);
      g.restore();
    }
  };
  return { g, rect, shade, bar, band, oval, poly, facet, line, shape, star, light, ring, mirror };
}

// Hand-enamelled sunstag or the silver moth, with a crescent cut away behind the antennae.
export function arms(b, p, x, y, s = 1) {
  const { g, shade, oval, shape, poly, mirror, star, ring, facet } = b;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  if (p.sun) {
    ring(30, 20, (i) => facet(p.metal, 0, 0, 2.4, i % 2 ? 4 : 9));
    oval(p.metal, 0, 0, 27, 27, p.glint, 1.1);
    oval(p.trim, 0, 0, 22, 22);
    oval(p.glint, 0, 0, 18, 18);
  } else {
    shape(p.glint, 'M14 -29C-21 -28 -27 5 0 19C14 26 29 16 30 3C36 32 3 42 -16 27C-42 7 -25 -40 14 -29Z', p.metal, 1.5);
    star(p.white, 7, -19, 7, 4);
    star(p.trim, -9, -30, 5, 4);
  }
  const gold = shade(-25, -22, 38, 42, p.glint, p.trim, p.metal, p.glint);
  mirror((s) => {
    if (p.sun) {
      shape(
        gold,
        'M3 -2L8 -11L19 -16L14 -26L14 -35L19 -25L24 -22L23 -33L28 -46L28 -31L31 -26L36 -31L38 -41L41 -32L39 -26L44 -32L51 -33L44 -27L40 -20L29 -15L25 -10L33 -12L42 -10L28 -6L16 -7L13 2Z',
        p.fold,
        1.6,
      );
      shape(p.glint, 'M8 -5L12 -11L25 -15L37 -24L30 -17L16 -9Z');
      shape(s < 0 ? p.dark : p.fold, 'M0 -11L8 -6L10 2L16 -1L26 0L17 7L11 6L9 18L3 30L0 32Z', p.trim, 1.3);
      poly(p.glint, [3, 2, 10, 6, 5, 7]);
      poly(p.metal, [3, 10, 7, 12, 2, 21]);
    } else {
      shape(gold, 'M1 2Q18 -18 44 -24Q46 -8 37 -1T21 5Q30 14 21 28Q7 24 1 8Z', p.ink, 1.4);
      shape(p.carpet, 'M6 2Q21 -12 39 -18Q36 -1 21 0L14 4Q21 8 21 22L13 19Z');
      poly(p.glint, [7, 2, 29, -9, 17, 1]);
      oval(p.trim, 27, -6, 4, 3);
      star(p.glint, 15, 12, 4, 4);
      shape(null, 'M0 2Q1 -10 14 -12', p.trim, 1.5);
    }
  });
  if (!p.sun) {
    facet(p.glint, 0, 6, 4, 18, p.ink);
    oval(p.glint, 0, -6, 4, 4, p.ink);
  } else {
    facet(p.trim, 0, -4, 3, 7);
    facet(p.ink, 0, 23, 3, 2);
  }
  g.restore();
}

// A string of gilt pilaster inlays doubles as the edging for hangings and fine carpets.
export function braid(b, p, x, y, length, step, vertical = false) {
  const { g, rect, facet, oval } = b;
  g.save();
  g.translate(x, y);
  if (vertical) g.rotate(Math.PI / 2);
  rect(p.trim, 0, -step * 0.26, length, 1.3);
  rect(p.trim, 0, step * 0.26, length, 1.3);
  const n = Math.round(length / step);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * length) / n;
    facet(null, x, 0, (length / n) * 0.5, step * 0.19, p.trim, 0.9);
    if (i % 2) facet(p.glint, x, 0, step * 0.12, step * 0.16);
    else oval(p.metal, x, 0, step * 0.1, step * 0.1, p.glint, 0.75);
  }
  g.restore();
}
