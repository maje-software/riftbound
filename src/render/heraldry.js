// The royal seals are cut in stone, embroidered on standards and painted on shields.
const shapes = new Map();
export function herald(g, d, color, edge, weight = 1.6) {
  let p = shapes.get(d);
  if (!p) shapes.set(d, (p = new Path2D(d)));
  g.fillStyle = color;
  g.fill(p);
  if (edge) {
    g.lineWidth = weight;
    g.strokeStyle = edge;
    g.stroke(p);
  }
}

export function seal(g, side, x, y, size, ink) {
  const sun = side === 'sun',
    metal = ink || (sun ? '#ffe392' : '#ecfdfc');
  g.save();
  g.translate(x, y);
  g.scale(size / 64, size / 64);
  if (sun) {
    herald(
      g,
      'M-12 2L0 7L12 2L8 16L3 29L-3 29L-8 16Z M-3 -1L0 -6L3 -1L0 4Z M-5 -16A5 5 0 1 1 5 -16A5 5 0 1 1 -5 -16 M-2 -24L0 -31L2 -24Z',
      metal,
    );
    for (const s of [1, -1]) {
      g.scale(s, 1);
      herald(
        g,
        'M6 4L10 -3Q30 -8 28 -24L23 -15L24 -29L19 -18L19 -11L14 -9L16 -20L12 -26L11 -14L7 -17L9 -8L4 -1Z M11 10L16 2L26 1L20 8Z M-3 30L-11 27L-15 14L-9 19Z',
        metal,
      );
    }
  } else {
    herald(g, 'M-9 -28A10 10 0 1 0 9 -28A10 13 0 0 1 -9 -28 M0 -11Q8 -3 0 24Q-8 -3 0 -11Z M-2 -23L0 -28L2 -23L0 -19Z', metal);
    for (const s of [1, -1]) {
      g.scale(s, 1);
      herald(g, 'M4 -6Q12 -14 30 -18Q29 2 16 3L6 1L21 -10L6 -4Z M5 5L16 5Q28 10 14 19L10 30L9 14L14 11L9 10L3 15Z', metal);
    }
  }
  g.restore();
}
