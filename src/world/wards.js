// City plans drawn between the riverbanks, old roads and mountain passes. Coordinates are local to each plaza.
// prettier-ignore
export const outlines = {
  home: [
    [1420, 0],[1420,620],[990,1100],[605,1450],[0,1550],[-710,1550],[-1320,995],[-1360,480],[-1360,0],
    [-1360,-570],[-935,-1010],[-600,-1100],[0,-1100],[580,-1100],[1180,-925],[1420,-525],
  ],
  sun: [
    [1740,0],[1740,770],[1480,1300],[860,1980],[310,2090],[0,2090],[-1210,2090],[-1610,1840],[-2210,1240],
    [-2250,537],[-2250,0],[-2250,-630],[-1830,-1100],[-1220,-1490],[330,-1490],[800,-1340],[1100,-1100],
    [1630,-720],[1740,-340],
  ],
  moon: [
    [3020,0],[3020,503],[2510,521],[2090,710],[1900,1370],[1280,1610],[0,1610],[-630,1600],
    [-1020,1100],[-934,460],[-1090,0],[-1250,-535],[-1260,-950],[-1150,-1150],[-800,-1540],
    [-320,-1870],[1140,-1870],[1700,-1600],[2410,-1400],[2970,-795],
  ],
};
export const entries = { home: [0, 4, 8, 12], sun: [0, 5, 10, 16], moon: [10, 6, 0, 13] };
export const gatesAt = (side) => entries[side].map((i) => outlines[side][i]);
export const bounds = Object.fromEntries(
  Object.entries(outlines).map(([side, points]) => [
    side,
    {
      x0: Math.min(...points.map((p) => p[0])),
      x1: Math.max(...points.map((p) => p[0])),
      y0: Math.min(...points.map((p) => p[1])),
      y1: Math.max(...points.map((p) => p[1])),
    },
  ]),
);
// Early reject for the overwhelmingly common probe outside the city. The padded test also
// protects slanted walls from new trees. The ordinary containment test includes the plaza.
export function insideWard(side, x, y, pad = 0) {
  const b = bounds[side];
  if (x < b.x0 - pad || x > b.x1 + pad || y < b.y0 - pad || y > b.y1 + pad) return false;
  const pts = outlines[side];
  let inside = false,
    near = false;
  for (let j = pts.length - 1, i = 0; i < pts.length; j = i++) {
    const [ax, ay] = pts[j],
      [bx, by] = pts[i],
      dx = bx - ax,
      dy = by - ay;
    if (ay > y !== by > y && x < ax + (dx * (y - ay)) / dy) inside = !inside;
    if (pad && !near) {
      const u = x - ax,
        v = y - ay,
        t = Math.max(0, Math.min(1, (u * dx + v * dy) / (dx * dx + dy * dy)));
      near = (u - dx * t) ** 2 + (v - dy * t) ** 2 < pad * pad;
    }
  }
  return near ? pad > 0 : inside;
}
export function curtain(side, cx, cy) {
  const walls = [],
    towers = [],
    idx = entries[side],
    points = outlines[side];
  const gates = gatesAt(side).map(([x, y]) => ({ x: x + cx, y: y + cy, a: Math.atan2(y, x) }));
  const gap = side === 'home' ? 140 : 166;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length,
      [x, y] = points[i],
      dx = points[j][0] - x,
      dy = points[j][1] - y,
      length = Math.hypot(dx, dy);
    // A tower on the near bank projects up the screen. Give that pier a
    // longer setback so its crown never closes the east/west road in projection.
    const setback = (d)=> side!=='home' && d>0 && Math.abs(d)>Math.abs(dx)*1.7 ? Math.min(length-35,421*length/d) : gap;
    const a = idx.includes(i) ? setback(dy) : 0,
      b = length - (idx.includes(j) ? setback(-dy) : 0);
    const point = (d) => ({ x: cx + x + (dx * d) / length, y: cy + y + (dy * d) / length });
    if (a) towers.push({ ...point(a), gate: true });
    else if (length > 375) towers.push(point(0));
    if (b < length) towers.push({ ...point(b), gate: true });
    const n = Math.ceil((b - a) / 170);
    for (let k = 0; k < n; k++) {
      const p = point(a + ((b - a) * k) / n),
        q = point(a + ((b - a) * (k + 1)) / n);
      walls.push({ ...p, x2: q.x, y2: q.y, r: side === 'home' ? 13 : 16 });
      if (k === 4 && n >= 7) towers.push(p);
    }
  }
  return { walls, towers, gates };
}
// Grounds behind the inner squares, with each building measured to its tallest roof.
// [design, centre, threshold, frontage, height, inscription].
// prettier-ignore
const plots={
 home:[
 ['clock',-495,-635,330,343,'THE BELLMARKET'],
 ['glass',535,-646,400,290,'SEEDKEEPERS'],
 ['bakery',-903,-318,342,276,'MALT ROW'],
 ['pavilion',-1120,245,226,155],
 ['hall',-876,643,436,289,'THE WEAVERS'],
 ['mill',-493,1178,301,354,'WINDWARD'],
 ['bakery',292,1054,269,212],
 ['pavilion',607,937,239,167],
 ['quay',911,567,346,359,'CARAVAN COURT'],
 ['hall',923,-169,380,357,'WINTER HALL'],
 ['arcade',-898,927,256,172],
 ['pavilion',269,1340,233,153],
 ],
 sun:[
 ['crown',-717,-1052,535,322,'ORRA’S CLOISTER'],
 ['forge',-1410,-552,477,422,'THE GREAT FOUNDRY'],
 ['arcade',-1405,-152,495,233],
 ['hall',-1880,-178,302,351,'QUARTERMASTERS'],
 ['arena',-1602,840,630,566,'GROUND OF SPEARS'],
 ['forge',-1100,1495,321,348],
 ['quay',-571,1540,457,387,'HART MESS'],
 ['pavilion',-793,1854,353,185],
 ['arcade',-350,1880,345,201],
 ['hall',440,1809,415,333,'BANNERS HALL'],
 ['pavilion',970,1417,320,202],
 ['crown',1355,848,407,453,'CROWN GATE'],
 ['arcade',1305,306,345,158],
 ['mill',1328,-136,279,401],
 ['pavilion',408,-1002,286,188],
 ['arcade',-81,-1165,413,159],
 ['pavilion',353,1310,278,167],
 ],
 moon:[
 ['glass',-153,-1145,601,478,'WINTER ORCHARD'],
 ['spire',716,-1012,450,567,'THE BLUE ARCHIVE'],
 ['arcade',1295,-1335,428,226],
 ['orrery',1779,-662,630,592,'ASTRAL COURT'],
 ['spire',2489,-446,414,519,'SPIRE OF SIGHS'],
 ['glass',2431,-125,389,243],
 ['arcade',1850,-181,430,250],
 ['hall',1329,-165,404,355,'WARD OF KEYS'],
 ['pavilion',2718,210,271,102],
 ['quay',1363,643,435,434,'MOTH WEAVERS'],
 ['pavilion',1815,535,250,270],
 ['shrine',1495,1230,441,342,'VIGIL OF ASH'],
 ['arcade',841,1187,434,201],
 ['pavilion',613,1420,364,154],
 ['shrine',-357,1420,355,351,'THE LAST VOW'],
 ['pavilion',907,-687,224,200],
 ],
};
export function wardPlots(side, cx, cy) {
  return plots[side].map(([kind, x, y, w, h, sign], i) => ({ kind, x: x + cx, y: y + cy, w, h, sign, ward: side, ordinal: i }));
}
