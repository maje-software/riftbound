// Painted layers for the opening film. Everything uses a 1600 × 900 stage, including the distant cities.
import { paintHero } from './hero.js';
import { kingdoms, letter, horizon } from './kingdoms.js';
const { sin, cos, PI } = Math,
  tau = 2 * PI;
const saturate = (v) => Math.max(0, Math.min(1, v));
export const noise = (i) => {
  const v = sin(i * 37.943 + 38.014) * 43311.374;
  return v - Math.floor(v);
};
export function palette(g) {
  const poly = (c, ...v) => {
    g.fillStyle = c;
    g.beginPath();
    for (let k = 0; k < v.length; k += 2) g.lineTo(v[k], v[k + 1]);
    g.closePath();
    g.fill();
  };
  const orb = (x, y, r, c, sy = r) => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, r, sy, 0, 0, tau);
    g.fill();
  };
  const wash = (a, b, ...colors) => {
    const f = g.createLinearGradient(0, a, 0, b);
    colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
    return f;
  };
  const line = (c, w, ...v) => {
    g.lineWidth = w;
    g.strokeStyle = c;
    g.beginPath();
    for (let k = 0; k < v.length; k += 2) g.lineTo(v[k], v[k + 1]);
    g.stroke();
  };
  const bloom = (x, y, r, c) => {
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, c);
    f.addColorStop(1, c.slice(0, 7) + '00');
    orb(x, y, r, f);
  };
  const box = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  return { g, poly, orb, wash, line, bloom, box };
}
function cloud(a, x, y, r, c, light, i) {
  const { orb, g } = a;
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  for (let j = 0; j < 12; j++) {
    const w = 40 + noise(103 * i + j) * 122;
    const px = j * 40,
      py = -Math.sin(j * 0.28) * noise(35 + i * 8 + j) * 72;
    orb(px, py + 5, w, light, w * 0.21);
    orb(px, py, w, c, w * 0.217);
  }
  g.restore();
}
export function sky(a, t, kind) {
  const { g, poly, orb, box, wash, bloom } = a;
  const night = kind === 2 || kind === 4,
    burning = kind === 1,
    late = kind === 5;
  const colors = [
    ['#405e91', '#e6a272', '#f6d88a'],
    ['#221736', '#843a64', '#ea7148'],
    ['#101933', '#385679', '#81b8c7'],
    ['#8b4851', '#ff9957', '#fff4b5'],
    ['#151330', '#4e497f', '#db9b95'],
    ['#233056', '#b56570', '#ffc374'],
  ][kind];
  box(-180, -105, 1960, 1100, wash(0, 500, ...colors));
  const x = night ? 1100 : late ? 766 : kind === 3 ? 505 : 1000,
    y = night ? 228 : late ? 389 : 284;
  if (night || late) {
    for (let i = 0; i < 125; i++) {
      const sx = noise(i) * 1740,
        sy = noise(i * 2 + 139) * 354;
      orb(sx, sy, 1 + sin(i + 2 * t) * 0.7, '#d2f1ffcc');
      if (i % 11 === 0) poly('#cef7ff', sx - 3, sy, sx, sy - 8, sx + 3, sy, sx, sy + 8);
    }
  }
  if (!burning) {
    bloom(x, y, 550, night ? '#97c6ff55' : '#ffe279a0');
    bloom(x, y, 176, night ? '#b7ffff7c' : '#fff68cc7');
    orb(x, y, kind === 3 ? 119 : night ? 92 : 65, night ? '#e0effa' : '#fffcda');
    if (night) {
      for (let i = 1; i < 19; i++) orb(x + 59 * cos(127 * i), y + 60 * sin(i), noise(i) * 18 + 4, '#9eafcf3d');
      orb(x + 38, y - 31, 79, '#6777a5a6');
    }
  }
  for (let i = 0; i < 10; i++)
    cloud(
      a,
      noise(8 * i) * 2000 - 380 + t * (4 + i * 0.7),
      56 + noise(3 * i + 40) * 323,
      0.3 + noise(i + 34) * 0.85,
      night ? '#303455' : burning ? '#432346' : '#ba6766',
      night ? '#8493ba' : burning ? '#a24968' : '#ffce8e',
      i,
    );
  for (let z = 0; z < 3; z++) {
    const ox = t * (-1 - z * 1.2);
    g.save();
    g.translate(ox, 0);
    const path = [-240, 970];
    for (let i = -8; i <= 46; i++) {
      let x = i * 42,
        h = 300 + z * 75 + 109 * sin(i * 0.35 + z * 0.65) + noise(i * 61 + z * 7) * 89;
      if (kind === 3 || kind === 5) h += 80;
      path.push(x, h);
    }
    const c = night
      ? ['#695d85', '#4e5275', '#273654']
      : burning
        ? ['#753554', '#482541', '#2a1832']
        : ['#b67067', '#97575d', '#643f58'];
    poly(wash(260 + z * 80, 650 + z * 75, c[z], night ? '#6a9bad' : burning ? '#ac354c' : '#ffc57c'), ...path, 2000, 970);
    for (let i = 4; i < path.length - 3; i += 2) {
      const x = path[i],
        h = path[i + 1];
      if (h < path[i - 1] && h < path[i + 3])
        poly(
          night ? '#b9d5ee4a' : '#ffd79865',
          x,
          h,
          x + 42,
          path[i + 3],
          x + 9,
          h + 33,
          x + 13,
          h + 57,
          x - 6,
          h + 19,
          x - 23,
          h + 36,
        );
    }
    g.restore();
  }
}
function sail(a, t, x, y, k, ruin) {
  const { g, box, poly, line, orb } = a;
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  const dark = ruin ? '#2d1735' : '#563340',
    sun = ruin ? '#9c3853' : '#ffe096',
    mid = ruin ? '#70324e' : '#cc7957';
  poly(mid, -47, 0, -30, -148, 28, -148, 46, 0);
  poly(sun, 5, -144, 29, -144, 46, 0, 4, 0);
  poly(dark, -52, -136, 0, -208, 49, -136);
  poly('#a03943', 0, -208, 49, -136, 18, -141);
  box(-53, -139, 105, 10, dark);
  box(-16, -86, 11, 19, dark);
  for (let i = 0; i < 6; i++) line(dark, 3, -36 + i * 14, -41, -36 + i * 14, -22);
  line(dark, 5, -49, -40, 50, -40);
  line(dark, 5, -49, -23, 50, -23);
  orb(0, -1, 13, dark, 19);
  box(-13, -1, 26, 14, dark);
  g.translate(0, -135);
  g.rotate(0.67 + t * 0.42);
  for (let i = 0; i < 4; i++) {
    g.rotate(PI / 2);
    poly(ruin ? '#401e40' : '#f9dba3', 0, 26, 0, 129, 23, 116, 16, 24);
    line(dark, 4, 0, 0, 0, 134);
    for (let m = 0; m < 7; m++) line('#703b45', 1.7, 0, m * 14 + 29, 17 + m * 0.85, m * 14 + 27);
  }
  orb(0, 0, 10, dark);
  orb(0, 0, 5, sun);
  g.restore();
}
function house(a, x, y, s, ruin) {
  const { g, poly, box, orb } = a;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const wall = ruin ? '#59203a' : '#e1985f',
    roof = ruin ? '#2b142f' : '#823636';
  box(14, -86, 11, 45, roof);
  box(-47, -39, 96, 49, wall);
  poly(roof, -62, -34, -28, -78, 33, -78, 62, -34);
  poly(ruin ? '#9a3c51' : '#ffe49b', 7, 0, 7, -36, 28, -74, 49, -39, 49, 0);
  box(21, -30, 14, 30, '#42213a');
  for (let i = 0; i < 3; i++) {
    box(-40 + i * 16, -27, 9, 15, '#523040');
    orb(-35 + i * 16, -20, 3, '#fff4a3', 6);
  }
  g.restore();
}
function fracture(a, t) {
  const { g, poly, line, bloom, box } = a;
  const f = saturate(t * 0.78),
    w = f * (94 + sin(t * 3) * 8);
  g.save();
  g.translate(828, 345);
  g.rotate(0.11);
  bloom(0, 0, 533, '#f760e5bf');
  let l = [],
    r = [];
  for (let i = 0; i < 19; i++) {
    const x = noise(i) * 49 - 24 + sin(i * 0.66) * 26,
      y = i * 42 - 380,
      d = sin((i * PI) / 18) * (1 + noise(7 * i) * 0.67) * w;
    l.push(x - d, y);
    r.unshift(x + d, y);
  }
  g.shadowBlur = 28;
  g.shadowColor = '#fa6eff';
  const edge = [...l, ...r];
  poly('#190c32', ...edge);
  line('#c440fd', 15, ...edge);
  line('#ffd5ff', 5, ...edge);
  g.shadowBlur = 0;
  g.beginPath();
  for (let i = 0; i < edge.length; i += 2) g.lineTo(edge[i], edge[i + 1]);
  g.clip();
  bloom(40, 80, 180, '#913cf5ca');
  bloom(-12, 226, 105, '#fe55ffb3');
  for (let i = 0; i < 145; i++) orbital(i);
  function orbital(i) {
    const x = noise(i + 7) * 306 - 153,
      y = ((noise(i + 2) * 860 - t * (15 + noise(i) * 100) + 860) % 860) - 416;
    box(x, y, 2, 1 + noise(i) * 9, '#eacbffb2');
  }
  g.restore();
  for (let i = 0; i < 15; i++) {
    const s = i % 2 ? 1 : -1,
      x = 816 + s * (125 + noise(i + 30) * 470),
      y = noise(i) * 411;
    const path = [815 + s * w * 1.02, y];
    for (let j = 1; j < 7; j++) path.push(812 + ((x - 812) * j) / 6, y - j * 29 + noise(i * j) * 74);
    line('#f7b5ff8a', 1 + noise(i) * 2, ...path);
  }
}
function stooks(a, t, ruin) {
  const { g, line, poly } = a;
  g.save();
  for (let i = 0; i < 170; i++) {
    const q = noise(i + 19),
      x = noise(3 * i + 88) * 2010 - 165,
      y = 710 + q * 231;
    const size = 50 + q * 180,
      dx = size * (sin(x * 0.014 + t * 2) * 0.14 - 0.19) + (ruin ? 42 * Math.sign(800 - x) : 0);
    const c = ruin ? '#28142a' : q < 0.4 ? '#9d4f39' : q < 0.58 ? '#743439' : '#381f33';
    line(c, q * 5 + 1, x, y, x + 0.18 * dx, y - size * 0.46, x + dx, y - size);
    if (i % 3 === 0) poly(c, x, y - 10, x - 34, y - size * 0.54, x - 7, y - size * 0.32);
    g.save();
    g.translate(x + dx, y - size);
    g.rotate(dx / size);
    const w = 4 + q * 2;
    for (let j = 0; j < 5; j++) {
      for (const h of [-1, 1]) {
        poly(c, 0, 1, w * 1.8 * h, -10, w * 1.84 * h, -15, 0, -10);
        line(c, 1, w * 1.8 * h, -11, h * w * 3, -33);
      }
      g.translate(0, -8);
    }
    g.restore();
  }
  g.restore();
}
function farm(a, t, b) {
  const { g, poly, orb, box, line, wash } = a;
  const f = b ? saturate(t * 0.95) : 0;
  if (b) fracture(a, t);
  const brown = b ? '#452036' : '#955042';
  for (let j = 0; j < 3; j++) {
    const c = b ? ['#7e2a4b', '#411b35', '#21142c'][j] : ['#daa356', '#cd793b', '#773837'][j];
    g.save();
    g.translate(-t * (4 + j * 6), 0);
    const field = (x) => 487 + j * 100 + sin(x * 0.004 + j * 3) * 56 + f * Math.max(0, 190 - Math.abs(x - 840) * 0.42);
    let p = [-100, 1010];
    for (let x = -100; x < 2080; x += 32) p.push(x, field(x));
    poly(wash(423 + j * 99, 699 + j * 88, c, b ? '#2e152f' : '#fbae4b'), ...p, 2100, 1000);
    if (j === 0) {
      for (let i = 0; i < 23; i++) {
        const x = i * 89 - 42;
        orb(x, field(x), 29 + 22 * noise(i), brown, 17 + noise(i) * 38);
      }
      for (let i = 0; i < 8; i++) {
        const x = 1077 + i * 84;
        house(a, x, field(x) + 13 - (b && i < 3 ? f * 106 : 0), 0.59 + 0.32 * noise(i * 7), b);
      }
      g.save();
      g.translate(474, field(474));
      if (b) {
        g.translate(112 * f, -f * (68 + 9 * t));
        g.rotate(f * (0.16 + t * 0.04));
        poly('#311535', -126, -8, 124, -16, 93, 11, 76, 50, 46, 27, -19, 91, -76, 22);
      }
      sail(a, t, 0, 0, 1.43, b);
      g.restore();
    }
    for (let i = 0; i < 160; i++) {
      const x = noise(i * 57 + j) * 2100;
      line(b ? '#f16e744d' : '#ffdc7966', 2, x, field(x) + (i % 39), x + 23 + noise(i) * 62, field(x + 44) + (i % 39) + 3);
    }
    g.restore();
  }
  if (b) {
    poly('#f9a3f2', 612, 814, 882, 667, 800, 641, 895, 547, 839, 641, 933, 668);
    for (let j = 0; j < 68; j++) {
      const z = (t * 0.091 * (1 + noise(j)) + noise(j + 8)) % 1,
        side = j % 2 ? 1 : -1;
      g.save();
      g.translate(830 + side * (767 * noise(2 * j + 14) * (1 - z) + 82), 670 - z * 543);
      g.rotate(t * 0.54 + j);
      const d = 2 + noise(j * 7) * 29;
      poly('#27162e', -d, -d * 0.6, d, -d * 0.4, d * 0.8, d * 0.3, -d * 0.4, d);
      line('#eb77c5', 2, -d, -d * 0.6, d, -d * 0.4);
      g.restore();
    }
  } else {
    for (let i = 0; i < 8; i++) {
      const x = 868 + i * 26 + t * 48,
        y = 182 + (i % 3) * 26 + sin(i + t) * 13 - t * 9;
      const h = sin(t * 4 + i) * 9;
      line('#442539', 2, x - 13, y + h, x - 5, y - 4, x, y, x + 6, y - 4, x + 13, y + h);
    }
  }
  stooks(a, t, b);
  if (b && t < 0.48) box(-100, -100, 1800, 1100, 'rgba(255,220,176,' + 0.7 * (1 - t / 0.48) + ')');
}
export function paintScene(g, w, h, shot, seconds, hero, still) {
  const t = still ? 3.5 : seconds,
    a = palette(g);
  g.save();
  const base = Math.max(w / 1600, h / 900);
  g.setTransform(base, 0, 0, base, w * 0.5, h * 0.5);
  const s = 1 + t * 0.008;
  g.scale(s, s);
  g.translate(-800, -450);
  if (shot === 1 && !still) g.translate(11 * sin(t * 35) * Math.exp(-t * 0.66), 7 * cos(t * 36) * Math.exp(-t * 0.65));
  sky(a, t, shot);
  if (shot < 2) farm(a, t, shot === 1);
  else if (shot === 2) letter(a, t);
  else if (shot < 5) kingdoms(a, t, shot === 4);
  else {
    horizon(a, t);
    const run = saturate(2.5 - t),
      x = 565 + 134 * Math.min(2.25, t);
    g.save();
    g.translate(x, 623);
    g.scale(3.65, 3.65);
    a.orb(0, 14, 25, '#120f1f9b', 4);
    const angle = run > 0.4 ? -0.43 : -1.44;
    paintHero(g, { ...hero, walkBlend: run, walkCycle: Math.min(t, 2.35) * 17, face: angle }, t, angle);
    g.restore();
  }
  g.restore();
}
