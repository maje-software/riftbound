// Motion and material details shared by weapon attacks, volleys, spell impacts and travelling magic.
const { sin, cos, PI, min, max } = Math;
const tau = PI * 2;
const clamp = (x) => min(1, max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);
const pearl = '#fff5db';
const sky = '#d8fbff';
const ink = '#152435';

function stroke(g, col, w) {
  g.lineWidth = w;
  g.strokeStyle = col;
  g.stroke();
}
function fill(g, col) {
  g.fillStyle = col;
  g.fill();
}
function oval(g, x, y, w, h, col) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, tau);
  fill(g, col);
}
function triangle(g, c, x, y, ax, ay, bx, by) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(ax, ay);
  g.lineTo(bx, by);
  g.closePath();
  fill(g, c);
}
// Two curved edges taper to nothing, so there is no square end to a fast moving trail.
function strand(g, x, y, ax, ay, bx, by, w, c) {
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(ax, ay + w, bx, by);
  g.quadraticCurveTo(ax, ay - w, x, y);
  fill(g, c);
}

function facet(g, x, y, w, h, base, edge) {
  triangle(g, edge, x - w, y, x + w, y, x, y - h);
  triangle(g, base, x - w, y, x + w, y, x, y + h);
}

// A single broadhead model, whether leaving the string, falling or planted in the earth.
// The contact point (rather than the grip) stays fixed when the shaft flexes.
export function broadhead(g, c, glint = 0) {
  g.fillStyle = '#271a24';
  g.fillRect(-39, -1.8, 32, 3.6);
  g.fillStyle = '#a76e3f';
  g.fillRect(-38, -0.9, 30, 1.65);
  g.fillStyle = '#f3da99';
  g.fillRect(-36, -0.94, 28, 0.6);
  g.fillRect(-14, -1.7, 2, 3.4);
  g.fillRect(-32, -1.7, 2, 3.4);
  triangle(g, ink, 1, 0, -12, -5.4, -12, 5.4);
  triangle(g, '#53809a', 0, 0, -11, 4, -9, 0);
  triangle(g, sky, 0, 0, -11, -4, -9, 0);
  for (let d = -1; d <= 1; d += 2) {
    g.beginPath();
    g.moveTo(-28, 0);
    g.lineTo(-34, 5.3 * d);
    g.lineTo(-41, 5.6 * d);
    g.lineTo(-38, 0);
    g.closePath();
    fill(g, d === 1 ? '#33405a' : c);
    stroke(g, ink, 0.85);
    triangle(g, '#fff8d2b5', -29, 0, -34, d * 5, -37, d * 5);
  }
  if (glint > 0) {
    facet(g, -4, -1, 5 * glint, 1.3, sky, pearl);
    facet(g, -4, -1, 0.85, 6.5 * glint, sky, pearl);
  }
}

export function flight(g, c, t, s, reach) {
  const wind = sin(t * 20 + s);
  const left = -min(87, reach + 17);
  const end = c === '#aa85ff' ? '#bcf3ff' : '#d0fca7';
  strand(g, left, 0, left * 0.52, wind * 2, 16, 0, 7, c + '65');
  for (let d = -1; d <= 1; d += 2) {
    const h = d * (8 + 1.5 * wind);
    strand(g, left * 0.7, h, left * 0.27, h * 1.7, 16, 0, 1.15, end + 'bd');
  }
  g.translate(17, 0);
  broadhead(g, c, clamp(0.52 + wind * 0.6));
}

// Arcane bolt. Offset bronze hoops pass in front of and behind the lens as it tumbles.
export function comet(g, t, s, reach, blood) {
  const phase = t * 11 + s;
  const tint = blood ? '#ef6278' : '#65d9fa';
  const edge = blood ? '#ffd69e' : sky;
  for (let side = -1; side <= 1; side += 2) {
    const wave = sin(phase) * side;
    strand(g, -reach, wave * 7, -reach * 0.44, -wave * 10, 5, 0, 7, side === 1 ? tint + '79' : '#684ccab5');
    strand(g, -reach * 0.92, wave * 4, -reach * 0.49, -wave * 12, 6, 1, 1.3, edge);
    const q = (t * 2.1 + s + side * 0.27 + 1) % 1;
    facet(g, -q * reach, side * (6 + q * 7), 5 * (1 - q), 1.5, tint, edge);
  }
  const tilt = sin(phase * 0.69) * 0.63;
  g.rotate(tilt);
  const radius = 5.8 + cos(phase) * 3.25;
  g.beginPath();
  g.ellipse(0, 0, radius, 14, 0, PI / 2, PI * 1.5);
  stroke(g, ink, 3.6);
  stroke(g, '#b48b55', 1.7);
  oval(g, 0, 0, 10, 10, ink);
  oval(g, 0, 0, 8.5, 8.5, blood ? '#7d1c46' : '#3d4188');
  oval(g, 1, -1, 7.1, 6.8, tint);
  oval(g, 3, -2, 4.3, 3.8, edge);
  g.beginPath();
  g.ellipse(0, 0, radius, 14, 0, -PI / 2, PI / 2);
  stroke(g, '#725232', 3);
  stroke(g, '#fce4a6', 1.5);
  facet(g, 0, -14, 3, 4, '#ae7240', pearl);
  facet(g, 0, 14, 3, 4, '#ae7240', pearl);
  const a = phase * 1.43;
  facet(g, 12 * cos(a), 12 * sin(a), 3, 2, tint, sky);
}

// A rising cast on the bow hand, a narrowing wake, a twist as the steel head touches earth.
export function rainArrow(g, x, y, u, index) {
  const landed = u >= 0.35;
  const h = landed ? 0 : 177 * (1 - (u / 0.35) ** 1.64);
  const lean = 0.22 + sin(31 * index) * 0.1;
  const q = clamp((u - 0.35) / 0.65);
  const tilt = Math.atan(lean) + 0.15 * sin(q * 25) * Math.exp(-q * 5);
  g.save();
  g.translate(x, y);
  const fade = 1 - smooth(clamp((q - 0.74) * 4));
  g.globalAlpha *= fade;
  if (h < 91) {
    oval(g, 0, 1, 6 - h * 0.037, 2, '#14102470');
    if (landed && q < 0.35) {
      const k = q / 0.35;
      g.beginPath();
      g.ellipse(0, 0, 2 + 13 * k, 1 + 5.5 * k, 0, 0, tau);
      stroke(g, pearl, 1.8 * (1 - k));
      const w = 8 * sin(k * PI);
      triangle(g, '#ecc886', -k * 11, -w, -5 * k, -w + 3, -13 * k, -w + 3);
      triangle(g, '#663f27', 12 * k, -w * 1.3, 7 * k, -w, 13 * k, -w);
    }
  }
  g.translate(-lean * h, -h + (landed ? 3 : 0));
  g.rotate(PI / 2 - tilt);
  g.scale(0.83, 0.83);
  if (!landed) {
    strand(g, -99, 0, -30, 0, 4, 0, 5, '#c1e7ff68');
    strand(g, -82, 0, -50, 2, 0, 0, 1.5, sky);
  }
  broadhead(g, index % 3 ? '#a0aef6' : '#8bd3ce', landed ? 0 : 0.46);
  g.restore();
}

// Taper both ends along the swing. The arc remains inside the simulated cone.
export function cleave(g, f, k) {
  const r = f.radius;
  const turn = f.side || 1;
  const head = smooth(clamp(k / 0.72));
  const tail = smooth(clamp((k - 0.19) / 0.81));
  const lo = -1.39 + 2.78 * tail,
    hi = -1.39 + 2.78 * head;
  if (hi - lo < 0.004) return;
  g.translate(0, -11);
  g.rotate(f.face);
  g.scale(1, turn);
  g.globalAlpha = clamp(k * 23) * clamp((1 - k) * 2);
  const edge = (a) => r * (0.912 + 0.055 * cos(a * 1.6));
  const ribbon = (ratio, depth, c) => {
    g.beginPath();
    for (let i = 0; i <= 21; i++) {
      const a = lo + ((hi - lo) * i) / 21,
        d = ratio * edge(a);
      g.lineTo(cos(a) * d, sin(a) * d);
    }
    for (let i = 21; i >= 0; i--) {
      const u = i / 21,
        a = lo + (hi - lo) * u;
      const d = ratio * edge(a) - r * depth * sin(u * PI) * (0.4 + u * 1.2);
      g.lineTo(cos(a) * d, sin(a) * d);
    }
    g.closePath();
    fill(g, c);
  };
  ribbon(1, 0.32, '#1c526c6f');
  ribbon(0.99, 0.144, '#66cfee9a');
  ribbon(0.99, 0.027, sky);
  ribbon(0.755, 0.016, '#a1efffb7');
  g.rotate(hi);
  g.translate(edge(hi), 0);
  for (let i = 0; i < 7; i++) {
    const q = (k * 1.58 + i * 0.137) % 1;
    const x = -q * (10 + 4 * i),
      y = q * (i - 2) * 8;
    facet(g, x, y, 1.5, 10 * (1 - q), '#fab262', pearl);
  }
  facet(g, 0, 0, 10 * (1 - head), 4, sky, pearl);
}

// A bow-shaped siphon shifts back to the caster. A thin strand outlines the entire
// target link while the body moves, so instant damage still registers on the first frame.
export function tether(g, x, y, u, color, highlight, reverse = false, bend = 0.18) {
  const length = Math.hypot(x, y);
  if (length < 1) return;
  g.save();
  g.rotate(Math.atan2(y, x));
  if (reverse) {
    g.translate(length, 0);
    g.scale(-1, 1);
  }
  const bow = min(310, length) * bend * 4;
  const curve = (k) => k * (1 - k) * bow;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(length / 2, bow / 2, length, 0);
  stroke(g, '#24183189', 3.8);
  stroke(g, color, 1.25);
  const a = min(1, 0.13 + 1.5 * u);
  const b = clamp((u - 0.19) * 1.26);
  g.beginPath();
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i <= 12; i++) {
      const t = side > 0 ? 1 - i / 12 : i / 12;
      const q = b + (a - b) * t;
      g.lineTo(length * q, curve(q) + side * t * t * 4.3);
    }
  }
  fill(g, color);
  g.translate(length * a, curve(a));
  g.rotate(Math.atan2((1 - 2 * a) * bow, length));
  facet(g, -2, 0, 12, 3.2, highlight, pearl);
  g.restore();
}

// Volleys fall on the existing strike line. A planted arrow or shattered facet lingers after impact.
export function descent(g, x, y, k, arrow) {
  const q = clamp((k - 0.29) / 0.71);
  const lead = 1 - (1 - q) ** 3;
  const dist = Math.hypot(x, y);
  g.save();
  g.rotate(Math.atan2(y, x));
  const start = dist * lead;
  strand(g, start, 0, (start + dist) * 0.5, sin(k * PI) * 4, dist, 0, arrow ? 3.8 : 6, arrow ? '#edffdbaa' : '#78bdf78f');
  strand(g, start, 0, (start + dist) * 0.5, 0, dist, 0, 1.4, arrow ? '#e9ffd5' : sky);
  const u = clamp(k / 0.42);
  g.translate(dist * u * u, 0);
  if (arrow) {
    g.rotate(0.13 * sin(k * 30) * max(0, k - 0.42));
    broadhead(g, '#b7dc6c', 0.7);
  } else {
    facet(g, 0, 0, 21, 7, '#4d7edf', sky);
    facet(g, 0, 0, 13, 4, '#a1e8ff', '#ffffff');
  }
  g.restore();
  const v = clamp((k - 0.42) / 0.58);
  if (v > 0) {
    g.save();
    g.translate(x, y);
    for (let i = 0; i < 6; i++) {
      g.rotate(tau / 6);
      facet(g, v * (i % 2 ? 28 : 44), 0, 9 * (1 - v), 2, arrow ? '#8dc94e' : '#9187ed', sky);
    }
    g.restore();
  }
}

// Dark stone, ice or cooled lava. These shards grow from a fractured base, then sink as the spell expires.
export function shard(g, x, y, h, skew, ice) {
  if (h < 1) return;
  const w = min(13, h * 0.42);
  const dark = ice ? '#223f68' : '#271f27',
    side = ice ? '#498bafb8' : '#784332';
  const rim = ice ? '#c0f6ff' : '#f9a542';
  const tx = x + skew,
    ty = y - h,
    lx = x - w + skew * 0.22,
    ly = y - h * 0.58,
    rx = x + w + skew * 0.3,
    ry = y - h * 0.66;
  oval(g, x, y + 1, w * 1.47, w * 0.35, '#1a142450');
  triangle(g, dark, lx, ly, tx, ty, rx, ry);
  triangle(g, side, x - w, y, lx, ly, rx, ry);
  triangle(g, dark, x - w, y, rx, ry, x + w, y);
  triangle(g, ice ? '#7cbbd6' : '#aa6748', lx, ly, tx, ty, x + skew * 0.33, y - h * 0.41);
  triangle(g, rim, lx, ly, tx, ty, lx + 2.4, ly + 1);
  triangle(g, rim, rx, ry, tx, ty, rx - 2.3, ry + 8);
  triangle(g, ice ? '#c8f6ff9c' : '#e38442', x + w, y, rx, ry, x + w - 2, y - 3);
  triangle(g, ice ? '#c8f6ff9c' : '#ef9d47', x - w, y, lx, ly, x - w + 3, y);
}

// Each vine starts on the local floor and uncoils upward in a staggered wave.
export function brambles(g, f, k, floorY) {
  for (let i = 0; i < 13; i++) {
    const a = (i * tau) / 13;
    const u = clamp((k - 0.038 * (i % 4)) * 2.85);
    if (!u) continue;
    const r = f.radius * (0.73 + 0.18 * sin(i * 5.1));
    const x = cos(a) * r,
      y = floorY(f, x, sin(a) * r);
    const v = 1 - (1 - u) ** 3;
    const h = (31 + 13 * cos(i * 3.45)) * v;
    g.save();
    g.translate(x, y);
    g.scale(cos(a) < 0 ? -1 : 1, 1);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(21, -h * 0.43, -25 * v, -h * 0.82, 4, -h);
    stroke(g, '#223226', 4.6);
    stroke(g, '#a9c46b', 2.2);
    triangle(g, '#425a27', 2, -h * 0.39, 17 * v, -h * 0.69, 10, -h * 0.37);
    triangle(g, '#c0dd75', 2, -h * 0.39, 17 * v, -h * 0.69, 6, -h * 0.58);
    triangle(g, '#cee594', -4, -h * 0.73, -14 * v, -h, -7, -h * 0.65);
    g.restore();
  }
}

// Vertical cloth panels share seams and flex away from a fixed spar. The bronze
// chevrons and stitched hem move with the folds instead of hovering in front.
export function banner(g, z, t) {
  const growth = clamp(z.age * 6),
    drop = 33 * (1 - growth) ** 3;
  oval(g, 0, 3, 14, 4.6, '#291b2279');
  g.save();
  g.translate(0, -drop);
  g.fillStyle = '#361d19';
  g.fillRect(-3, -99, 6, 105);
  g.fillStyle = '#b88b50';
  g.fillRect(-2.5, -99, 1.75, 104);
  g.fillStyle = '#392f2b';
  g.fillRect(-4, -96, 8, 7);
  g.fillRect(-4, -46, 8, 6);
  facet(g, 0, -99, 6, 14, '#815434', '#fad392');
  facet(g, 0, -99, 3, 10, '#494863', '#c3e7f2');
  g.scale(0.26 + 0.74 * smooth(growth), 1);
  const flap = t * 4.5;
  const cut = (i) => max(0, 1 - Math.abs((i - 12) / 4));
  const seam = (i) => {
    const u = i / 16;
    return 3 + i * 3.55 + u * 1.8 * sin(flap * 0.67);
  };
  const edge = (i) => -93 + i * 0.18 + sin(i * 0.58 - flap) * i * 0.36;
  const crest = (i) => 9 + Math.abs(i - 6) * 2.54;
  const bottom = (i) => 45 - i * 0.31 + cut(i) * 2;
  g.lineWidth = 0.55;
  for (let i = 0; i < 16; i++) {
    const x = seam(i),
      x2 = seam(i + 1),
      y = edge(i),
      y2 = edge(i + 1);
    const tone = 0.5 + 0.5 * cos((i + 0.55) * 0.58 - flap);
    function strip(col, a, b, c, d) {
      g.beginPath();
      g.moveTo(x, y + a);
      g.lineTo(x2, y2 + b);
      g.lineTo(x2, y2 + d);
      g.lineTo(x, y + c);
      g.closePath();
      fill(g, col);
      stroke(g, col, 0.75);
    }
    const cloth = tone < 0.21 ? '#4c1522' : tone < 0.48 ? '#79232c' : tone < 0.76 ? '#9c302f' : '#b94039';
    const gold = tone < 0.2 ? '#956738' : tone < 0.48 ? '#bf8744' : '#f6d388';
    const a = bottom(i),
      b = bottom(i + 1);
    const slit = i > 11 ? (i - 11) * 2.4 : 0;
    const slit2 = i > 10 ? (i - 10) * 2.4 : 0;
    strip(cloth, 0, 0, a / 2 - slit, b / 2 - slit2);
    strip(cloth, a / 2 + slit, b / 2 + slit2, a, b);
    strip(gold, 1, 1, 2.2, 2.2);
    strip(gold, a - 3, b - 3, a - 2, b - 2);
    if (i > 1 && i < 10) {
      strip(gold, crest(i), crest(i + 1), crest(i) + 4, crest(i + 1) + 4);
      strip(gold, crest(i) + 8, crest(i + 1) + 8, crest(i) + 10, crest(i + 1) + 10);
    }
  }
  g.restore();
}

// Render each grip phase once. Eleven hands on screen then cost eleven sprite
// draws rather than hundreds of thin bone paths. Their wrist rolls stay continuous.
let fingers;
const cellW = 108,
  cellH = 96;
export function gravehand(g, time, seed) {
  const phase = 4.65 * time + seed * 2.78;
  const i = Math.round((0.5 + 0.5 * sin(phase)) ** 3 * 28);
  if (!fingers) {
    fingers = document.createElement('canvas');
    fingers.width = cellW * 29;
    fingers.height = cellH;
    const c = fingers.getContext('2d');
    // Finish the entire strip before the first draw so there is only one texture upload.
    for (let phase = 0; phase <= 28; phase++) {
      c.setTransform(3, 0, 0, 3, phase * cellW + cellW / 2, 78);
      fingersAndCuff(c, phase / 28);
    }
  }
  g.lineCap = 'round';
  bone(g, -3, 1, 1, -17, 3.8);
  bone(g, 3, 1, 4, -17, 3.7);
  g.translate(2, -18);
  g.rotate(-0.14 + 0.22 * sin(phase * 0.68));
  g.drawImage(fingers, i * cellW, 0, cellW, cellH, -cellW / 6, -26, cellW / 3, cellH / 3);
}
function bone(g, x, y, x1, y1, r) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x1, y1);
  stroke(g, '#262b28', r + 1.9);
  stroke(g, '#a29070', r);
  g.beginPath();
  g.moveTo(x - 0.55, y);
  g.lineTo(x1 - 0.55, y1);
  stroke(g, '#efe2bb', 0.53 * r);
}
function fingersAndCuff(g, grip) {
  g.lineCap = 'round';
  oval(g, 0, -1, 5, 3.5, '#122423');
  oval(g, 0, -1, 4.6, 1.9, '#957244');
  oval(g, -1, -1.5, 2.5, 1, '#e1c788');
  for (let j = 3; j >= 0; j--) {
    const spread = j - 1.5;
    const bend = grip * (6 + j * 0.47);
    const x = spread * 3.8,
      y = -10 + Math.abs(spread) * 1.28;
    const high = y - 8 + Math.abs(spread) * 1.8 + bend * 0.68;
    const knuckle = x * 1.3 + 2 - bend * 0.68;
    bone(g, spread * 1.6, -3, x, y, 2.1);
    bone(g, x, y, knuckle, high, 2.7);
    bone(g, knuckle, high, knuckle + 3, high - 3 + bend * 0.44, 2.1);
    bone(g, knuckle + 3, high - 3 + bend * 0.44, knuckle + 4 - bend * 0.24, high - 1 + bend * 0.68, 1.8);
  }
  bone(g, -2.5, -3, -9, -5, 2.8);
  bone(g, -9, -5, -11, -11, 2.4);
  bone(g, -11, -11, -9 + grip * 2.5, -14 + grip * 4, 1.7);
}

// Forking tongues break off into embers, leaving open space between the flames.
export function wildfire(g, x, y, t, i, heat) {
  const phase = i * 2.4 + t * 6.9;
  const bend = 6 * sin(phase) + 4 * sin(t * 3 + i);
  const h = heat * (20 + 9 * sin(phase) + 6 * sin(phase * 1.41));
  oval(g, x, y + 2, 13, 4.3, '#1d1017aa');
  oval(g, x, y, 9, 2.6, '#d44a1e95');
  for (let j = 0; j < 4; j++) {
    const base = x + (j === 0 ? -6 : j === 1 ? 5 : 0);
    const w = j < 2 ? 5.3 : j === 2 ? 8.3 : 4.7;
    const height = h * (j === 2 ? 1.65 : j === 3 ? 0.7 : 1 + sin(phase * 1.6 + j) * 0.38);
    const dx = base + bend + 4 * sin(t * 9.8 + j + i);
    g.beginPath();
    g.moveTo(base - w, y);
    g.bezierCurveTo(base - w * 1.6, y - height * 0.33, dx + 7, y - height * 0.6, dx, y - height);
    g.bezierCurveTo(dx + 13, y - height * 0.51, base + w * 0.2, y - height * 0.33, base + w, y);
    g.quadraticCurveTo(base, y + 5, base - w, y);
    fill(g, j < 2 ? '#c7331c9d' : j === 2 ? '#f57821c8' : '#ffd17aed');
  }
  const q = (t * 1.7 + i * 0.618) % 1;
  facet(g, x + bend * q + 4 * sin(phase), y - h - q * 27, 1.75 * (1 - q), 3 * (1 - q), '#ef6d28', '#ffb65d');
}
