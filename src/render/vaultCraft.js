// Tiny mesh tools for the covenant and workshop families: embossed plates, chased rings and turned castings.
export const metal = 'mbd7743',
  gilt = 'pefc381',
  flint = 'm52404a',
  night = 'c13152a',
  patina = 'm367d80',
  ocean = 'm223f54',
  ice = '!78f5e3',
  sun = '!ffbd40',
  wax = 'bffe3aa';
export const sides = [-1, 1],
  tau = 2 * Math.PI;
const { sin, cos } = Math;
// Diamond-section vanes can be smoothly rounded at the stem then swept into hooks at the tip.
export function vane(m, a, b, w, colour, low = colour, bend = 0, y = 1.8, f = 0.48) {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    k = w / (Math.hypot(dx, dz) || 1);
  const u = [a[0] + dx * f + dz * k * bend, a[1] + (b[1] - a[1]) * f, a[2] + dz * f - dx * k * bend];
  if (w >= 3.2 && Math.hypot(dx, dz) > 7) {
    // Bent, bevelled edge with a broad centre ridge. Keep filigree planar at distant scale.
    const profile = [
      [0, 0.017],
      [0.52 * f, 0.69],
      [f, 1],
      [f + 0.48 * (1 - f), 0.72],
      [1, 0.017],
    ];
    const rows = profile.map(([d, r]) => {
      const curl = 4 * d * (1 - d) * bend;
      const px = a[0] + dx * d,
        pz = a[2] + dz * d,
        py = a[1] + (b[1] - a[1]) * d;
      return [
        [1, 0],
        [0.79, 0.54],
        [0, 1],
        [-0.79, 0.54],
        [-1, 0],
        [-0.81, -0.31],
        [0, -0.62],
        [0.81, -0.31],
      ].map(([ex, ey]) => [px + dz * k * (curl + ex * r), py + ey * r * y, pz - dx * k * (curl + ex * r)]);
    });
    m.surface(rows, (i, j) => (j < 2 || j === 7 ? colour : low));
    return;
  }
  const l = [u[0] + dz * k, u[1], u[2] - dx * k],
    r = [u[0] - dz * k, u[1], u[2] + dx * k],
    peak = [u[0], u[1] + y, u[2]];
  m.tri(a, l, peak, colour);
  m.tri(l, b, peak, colour);
  m.tri(a, peak, r, low);
  m.tri(peak, b, r, low);
}
export function spine(m, colour, points) {
  for (let i = 1; i < points.length; i++) m.rod(points[i - 1], points[i], points[i - 1][3], points[i][3], colour);
}
export function lathe(m, x, y, z, profile, dy, colour, n = 15, lean = 0) {
  const rows = profile.map(([h, r]) =>
    Array.from({ length: n }, (_, i) => {
      const a = (tau * i) / n;
      return [x + r * cos(a) + lean * h, y + dy * r * sin(a), z + h];
    }),
  );
  m.surface(rows, typeof colour === 'string' ? colour : (i) => colour[i % colour.length]);
}
// A toroidal band, vertical in the XZ plane. The four bevels have their own surface normals.
export function rim(m, [x, y, z], r, w, c, n = 18, ratio = 1) {
  const points = [];
  for (let i = 0; i <= n; i++) {
    const a = (tau * i) / n;
    points.push(
      [
        [r - w, 0],
        [r, w],
        [r + w, 0],
        [r, -w],
      ].map(([b, h]) => [x + cos(a) * b, y + h, z + sin(a) * b * ratio]),
    );
  }
  m.surface(points, c);
}
export function jewel(m, a, r, c, rimColour = gilt) {
  const [x, y, z] = a;
  m.rod([x, y - 1, z], [x, y, z], r * 1.24, r * 1.17, rimColour);
  if (c[0] === '!' && r >= 2.8) {
    // Inset crystal with a brighter core, dark backing, and a pin reflection.
    m.ball([x, y + 0.1, z], [r, r * 0.63, r], 'p' + c.slice(1), 8, 5);
    m.ball([x, y + r * 0.48, z], [r * 0.63, r * 0.31, r * 0.65], c, 7, 4);
    m.ball([x - r * 0.28, y + r * 0.75, z + r * 0.34], r * 0.17, '!fffde8', 5, 4);
  } else m.ball([x, y + 0.12, z], [r, r * 0.54, r], c, 7, 4);
}
export function cog(m, [x, y, z], r, theta, teeth = 10, col = metal) {
  const points = [];
  for (let i = 0; i <= teeth * 4; i++) {
    const a = theta + (tau * i) / (teeth * 4),
      rad = i % 4 < 2 ? r : r * 0.81;
    points.push(
      [
        [r * 0.57, 0],
        [r * 0.67, 1.8],
        [rad, 1.5],
        [rad, -1.5],
        [r * 0.65, -1],
      ].map(([d, h]) => [x + cos(a) * d, y + h, z + sin(a) * d]),
    );
    if (!(i % 8)) m.rod([x, y, z], [x + r * 0.6 * cos(a), y, z + r * 0.6 * sin(a)], r * 0.13, r * 0.1, col);
  }
  m.surface(points, col);
  jewel(m, [x, y + 1, z], r * 0.21, patina);
}
export function bell(m, [x, y, z], r, tilt, colour, light = ice) {
  const h = r * 1.2;
  const rings = [
    [-h, r],
    [-h + 0.12 * r, r * 1.025],
    [-h + 0.25 * r, r * 0.83],
    [-h + 0.5 * r, r * 0.67],
    [-h + 0.89 * r, r * 0.58],
    [0, r * 0.49],
    [0.22 * r, 0.05],
  ];
  lathe(m, x, y, z, rings, 1, [gilt, metal, colour, colour, gilt, metal], 12, tilt);
  m.rod([x, y, z], [x - h * tilt, y + r * 0.31, z - h * 1.13], 1.15, 1.15, flint);
  m.ball([x - h * tilt, y + 0.54 * r, z - h * 1.13], r * 0.25, light, 7, 4);
  for (const s of sides) {
    m.rod(
      [x + s * r * 0.27, y + 0.51 * r, z],
      [x + s * r * 0.4 - tilt * h * 0.78, y + r * 0.7, z - h * 0.78],
      r * 0.069,
      r * 0.11,
      metal,
    );
  }
}
