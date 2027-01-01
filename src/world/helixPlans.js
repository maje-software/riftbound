// Survey of the seven machine floors. Coordinates are local to each deck's centre line.
// First hall, second hall and guardian, followed by the intermediate points on each span.
const plans = [
  [[12180, 0], [14460, -430], [17500, 390], [0], [330, -470]],
  [[12460, -520], [15230, 535], [17930, 0], [510], [-520]],
  [[12250, 530], [14760, -530], [17360, 325], [-490, 510], [0]],
  [[12500, -410], [14550, -410], [17800, 0], [0], [580]],
  [[12300, 120], [15000, 590], [17210, -480], [-580], [510]],
  [[12200, 555], [15400, -480], [18000, 0], [590, -600], [530]],
  [[12380, -510], [14600, 535], [17800, 0], [-450], [-580, 610]],
];
// Outer steel rails. Vertices are sampled once, then shared by paint, map, feet and drone hatches.
function contour(deck, room, a) {
  const { cos, sin, abs, max } = Math;
  const u = a + (room * Math.PI) / 4;
  const polygon = (n) => cos(Math.PI / n) / cos(((u + Math.PI * 8) % ((2 * Math.PI) / n)) - Math.PI / n);
  switch (deck) {
    case 0:
      return room === 2 ? polygon(8) : 1 / (1 + 0.31 * abs(sin(u)) ** 4);
    case 1:
      return max(0.79, 1 - 0.34 * abs(sin(2 * u)));
    case 2:
      return 0.84 + 0.16 * cos(3 * u);
    case 3:
      return 0.89 + 0.11 * cos(8 * u);
    case 4:
      return 0.85 + 0.15 * cos(5 * u);
    case 5:
      return polygon(room === 2 ? 12 : 6);
    default:
      return room === 2 ? 1 : 0.86 + 0.14 * cos(4 * u);
  }
}
const sides = 72,
  arc = (2 * Math.PI) / sides;
export function floorPlan(i, j, r, offset) {
  const row = plans[i],
    base = 27800 + i * 3000;
  const point = ([x, y]) => ({ x: offset + x, y: base + y });
  const origin = point(row[j]);
  const edge = Array.from({ length: sides }, (_, k) => {
    const a = k * arc,
      length = r * contour(i, j, a);
    return [Math.cos(a) * length, Math.sin(a) * length];
  });
  const spans = [];
  if (j < 2)
    for (const y of row[3 + j]) {
      const end = point(row[j + 1]);
      if (!y) spans.push([origin, end]);
      else spans.push([origin, { x: (origin.x + end.x) / 2, y: base + y, r: 0 }, end]);
    }
  return { ...origin, base, r, edge, spans };
}
// Intersect a ray with the edge between its adjacent vertices.
export function rail(c, a) {
  if (!c.edge) return 0;
  const i = Math.floor((((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / arc) % sides;
  const [x, y] = c.edge[i],
    [u, v] = c.edge[(i + 1) % sides];
  return (x * v - u * y) / ((v - y) * Math.cos(a) - (u - x) * Math.sin(a));
}
export function hallFloor(c, p, r = 0) {
  const x = p.x - c.x,
    y = p.y - c.y;
  const d = Math.hypot(x, y);
  if (d > c.r - r) return false;
  return d < c.r * 0.66 - r || d <= rail(c, Math.atan2(y, x)) - r;
}
export function onSpan(c, p, r) {
  for (const path of c.spans)
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i],
        x = b.x - a.x,
        y = b.y - a.y;
      const k = Math.min(1, Math.max(0, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y)));
      if (Math.hypot(a.x + x * k - p.x, a.y + y * k - p.y) <= 130 - r) return true;
    }
  return false;
}
