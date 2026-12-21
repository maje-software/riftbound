// Group adjacent collision footprints into continuous, sloping rock faces.
import { hash2 } from '../core/math.js';
import { regionAt } from '../world/regions.js';

const geology = {
  plains: `pine`,
  glade: `pine`,
  forest: `fen`,
  isle: `pine`,
  abyss: `rime`,
  pale: `ice`,
  shadow: `basalt`,
  march: `basalt`,
  cinder: `fire`,
  ashfall: `fire`,
  spore: `moss`,
  glass: `mesa`,
  claw: `mesa`,
};
const compact = {
  basalt: [`spire`, `notch`, `columns`, `notch`, `spire`, `columns`],
  alpine: [`slate`, `notch`, `columns`, `slate`, `spire`, `notch`],
  fire: [`cone`, `fire`, `cone`],
  mesa: [`butte`, `mesa`, `butte`],
  ice: [`horn`, `cirque`, `ice`, `cirque`],
  rime: [`frost`, `tarn`, `rime`, `tarn`],
  pine: [`bluff`, `pine`, `karst`, `bluff`],
  fen: [`tor`, `fen`, `needle`, `tor`],
  moss: [`karst`, `moss`, `bluff`, `karst`],
};
function rock(point) {
  return point.inner === undefined
    ? geology[regionAt(point.x, point.y).id] || `alpine`
    : point.inner || point.y >= 22200
      ? `basalt`
      : `alpine`;
}
function vista(point) {
  if (point.inner && point.x >= 26100 && point.x <= 27500 && point.y < 23900) return `west`;
  if (point.x > 38850 && point.x < 40700 && point.y > 25100 && point.y < 25800) return `falls`;
}
function bounds(feet) {
  let t = Infinity,
    n = -Infinity,
    r = Infinity,
    i = -Infinity;
  for (let a of feet)
    ((t = Math.min(t, a.x - a.r)), (n = Math.max(n, a.x + a.r)), (r = Math.min(r, a.y)), (i = Math.max(i, a.y)));
  return { l: t, r: n, back: r, front: i };
}
function incline(feet) {
  let t = feet[0],
    n = feet.at(-1),
    r = n.x - t.x;
  if (Math.abs(r) < 180) return 0;
  let i = rock(t) === 'fen' ? 0.49 : 0.34;
  return Math.max(-i, Math.min(i, (n.y - t.y) / r));
}
function fits(feet) {
  let { l: t, r: n, front: r, back: i } = bounds(feet);
  if (r - i < 220) return true;
  let a = rock(feet[0]) === `fen`;
  if (r - i > (a ? 1130 : 630) || n - t < (a ? 410 : 560)) return false;
  let o = incline(feet),
    s = feet.map((e) => e.y - o * (e.x - t));
  return Math.max(...s) - Math.min(...s) < 203;
}
function shape(feet, key, index) {
  let r = feet[0],
    i = feet.at(-1),
    a = rock(r),
    { l: o, r: s, front: c, back: l } = bounds(feet),
    u = hash2(r.x, i.y),
    d = hash2(i.x, r.y),
    f = s - o < 550,
    p = compact[a],
    m = f ? p[index % p.length] : a,
    h = f ? 0 : incline(feet),
    g = (o + s) * 0.5,
    _ = feet.reduce((e, t) => e + t.r, 0) / feet.length,
    v = Math.max(...feet.map((e) => e.y - (e.x - g) * h)) - (f ? 0 : Math.min(54, (c - l) * 0.16)),
    y = _ * (f ? 0.99 : 0.91),
    b = (s - o) * (f ? 1.16 : 1.073),
    x = {
      feet: feet,
      x: g,
      y: v,
      w: b,
      h: f
        ? Math.min(535, Math.max(b * (m === a ? 0.65 : 0.77 + u * 0.29), c - l + _ * 1.57))
        : Math.min(610, Math.max(310, b * (0.28 + u * 0.12), _ * (2.29 + d * 0.72))),
      toe: y,
      slope: h,
      stone: a,
      face: m,
      flip: (index + Math.floor(index / 5)) % 2 == 1,
    };
  key === `west` && b > 1260 && Object.assign(x, { h: 548, slope: -0.095, flip: false });
  key === `falls` && b > 1630 && Object.assign(x, { h: 542, slope: 0.059, flip: false });
  let S = Math.min(1, Math.max(0, (x.w - 270) / 645));
  const tall=a==='mesa'||a==='alpine'||a==='basalt';
  x.h*=1.13+S*(.16+.1*d)+(tall?.26+.18*u:.06*u);
  if(tall && f){x.w*=1.09;x.h=Math.max(x.h,x.w*.88);}
  return x;
}
function place(group) {
  for (let t = 0; t < group.length; t++) {
    let n = group[t];
    if (n.face === n.stone && n.w>850) continue;
    let r = compact[n.stone],
      i = -1;
    for (let a = -1; a < r.length; a++) {
      let o = a < 0 ? n.face : r[a];
      if(o===n.stone && n.w<380)continue;
      let s = 720000,
        c = n.flip;
      for (let r = t - 1; r >= 0; r--) {
        let t = group[r],
          i = n.y - t.y;
        if (i > 850) break;
        if (t.face !== o) continue;
        let a = (n.x - t.x) ** 2 + i * i;
        a < s && ((s = a), (c = !t.flip));
      }
      s > i && ((n.face = o), (n.flip = c), (i = s));
      if (s === 720000) break;
    }
  }
}
export function planRanges(runs) {
  let t = [];
  for (let n of runs) {
    if (!n.length) continue;
    let e = 0,
      r = Math.floor(hash2(n[0].y, n[0].x) * 24);
    for (; e < n.length;) {
      let i = n[e],
        a = vista(i),
        o = rock(i),
        s = a ? 16 : o === `fen` ? 11 : 7 + Math.floor(hash2(i.x, i.y) * 5),
        c = [n[e++]];
      for (; e < n.length && c.length < s;) {
        let t = n[e];
        if (rock(t) !== o || vista(t) !== a || !fits([...c, t])) break;
        c.push(t);
        e++;
      }
      t.push(shape(c, a, r++));
    }
  }
  return (t.sort((e, t) => e.y - t.y), place(t), t);
}
