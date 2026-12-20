// The Cinder Choir | shared wing joints, drag, finger curl and a hinged mask. Draws only the creature.
(() => {
  let g;
  const { cos, sin, PI, abs, max, min, pow } = Math,
    tau = 2 * PI,
    clamp = (a) => min(1, max(0, a)),
    E = (a, b, x) => {
      let k = clamp((x - a) / (b - a));
      return k * k * (3 - 2 * k);
    },
    R = (i) => {
      let n = sin(293.41 * i + 82) * 73420.15;
      return n - Math.floor(n);
    };
  const at = (x, y, r = 0, s = 1, j = s) => {
      g.save();
      g.translate(x, y);
      if (r) g.rotate(r);
      if (s !== 1 || j !== 1) g.scale(s, j);
    },
    pop = () => g.restore(),
    A = (a) => {
      g.globalAlpha *= clamp(a);
    },
    box = (c, x = 0, y = 0, w = 1280, h = 720) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
  function P(c, d, k, w = 1) {
    const p = typeof d === 'string' ? new Path2D(d) : new Path2D();
    if (Array.isArray(d)) {
      for (let i = 0; i < d.length; i += 2) p.lineTo(d[i], d[i + 1]);
      if (c) p.closePath();
    }
    if (c) {
      g.fillStyle = c;
      g.fill(p);
    }
    if (k) {
      g.strokeStyle = k;
      g.lineWidth = w;
      g.stroke(p);
    }
  }
  const L = (c, d, w = 1) => P(null, d, c, w);
  function O(c, x, y, a, b = a, r = 0) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, a, b, r, 0, tau);
    g.fill();
  }
  const grad = (x, y, u, v, ...C) => {
    let m = g.createLinearGradient(x, y, u, v);
    C.forEach((c, i) => m.addColorStop(i / (C.length - 1), c));
    return m;
  };
  function glow(x, y, r, c, a = 1, sy = 1) {
    if (a <= 0) return;
    at(x, y, 0, 1, sy);
    A(a);
    let m = g.createRadialGradient(0, 0, 0, 0, 0, r);
    m.addColorStop(0, c);
    m.addColorStop(0.48, c + '70');
    m.addColorStop(1, c + '00');
    box(m, -r, -r, 2 * r, 2 * r);
    pop();
  }
  const ink = '#070718',
    outer = '#140f2c',
    shadow = '#211539',
    dusky = '#38274a',
    metal = '#57436a',
    lilac = '#b186cf',
    violet = '#9853d3',
    rose = '#ff729c',
    white = '#fff1e5',
    blue = '#7ea6e9',
    aqua = '#7bede8',
    hot = '#ff3b89',
    bone = '#e1bad1',
    coal = '#0e0b21';
  let detail = 0,
    u = 0,
    turn = 0,
    dive = 0,
    clock = 0,
    fidelity = 0;
  const frac = (x) => x - Math.floor(x);
  const iron = (a, b, c, d) => grad(a, b, c, d, ink, '#1a1430', '#403357', '#2d2344', '#80628b', '#bb92ac');
  const boneG = (a, b, c, d) => grad(a, b, c, d, '#261831', '#795067', '#a47c8b', '#e6babe', '#ffe6cb');
  function gem(x, y, s, c, rot = 0) {
    at(x, y, rot, s);
    P(c, [0, -1, 0.48, 0.05, 0, 1, -0.48, 0.05]);
    P('#fffbe79a', [0, -0.98, 0.3, 0.05, 0, 0.58]);
    pop();
  }
  function star(x, y, r, c) {
    at(x, y, 0, r);
    P(c, [0, -1, 0.12, -0.1, 0.6, 0, 0.12, 0.1, 0, 1, -0.12, 0.1, -0.6, 0, -0.12, -0.1]);
    pop();
  }
  function ripple(t, x, j = 0) {
    return sin(t - 5 * x + 1.26 * j) + 0.44 * sin(2.14 * t - 13 * x - j) + 0.22 * sin(3.3 * t - 23 * x + 3 * j);
  }
  // A wing panel lives between two long bones. Its veins, tears and illuminated rim follow both joints.
  function web(a, b, c, j) {
    at(...a);
    g.transform((b[0] - a[0]) / 100, (b[1] - a[1]) / 100, (c[0] - a[0]) / 100, (c[1] - a[1]) / 100, 0, 0);
    const seed = 37 * j;
    const points = [0, 0, 100, 0];
    for (let i = 1; i < 22; i++) {
      const s = i / 22,
        h = sin(PI * s),
        v = 1 - h * (0.25 + 0.065 * R(i + seed + 1) + 0.034 * sin(3 * u + i * 0.85));
      const x = 100 * (1 - s) * v,
        y = 100 * s * v;
      points.push(x, y);
      if ((i + seed * 3) % 6 === 3) points.push(x * 0.73, y * 0.61, x * 0.54 + 2, y * 0.22, x * 0.9 - 3, y * 0.82);
    }
    points.push(0, 100);
    const shape = new Path2D();
    for (let i = 0; i < points.length; i += 2) shape.lineTo(points[i], points[i + 1]);
    shape.closePath();
    if (detail > 1) {
      for (let i = 0; i < 8; i++) {
        const h = R(i + seed),
          x = 21 + 32 * R(i + seed + 19),
          y = 48 - x + h * 18,
          k = 0.9 + R(i + seed * 0.14) * 2.55;
        if (y > 2) {
          shape.moveTo(x, y);
          shape.lineTo(x - k * 0.3, y + k);
          shape.lineTo(x * 0.83 - k, y * 0.74);
          shape.lineTo(x - 0.4 * k, y - k);
          shape.closePath();
        }
      }
    }
    g.fillStyle = detail ? grad(2, 0, 49, 56, '#100b24', '#2c133b', '#752361', '#301944') : '#281235';
    g.fill(shape, 'evenodd');
    if (detail) {
      g.clip(shape, 'evenodd');
      for (let i = 0; i < 6; i++) {
        const s = i / 6,
          r = R(i + seed);
        const p = 100 * (1 - s),
          q = 100 * s;
        P(i % 2 ? '#08052163' : '#a54a921c', [0, 0, p, q, p - 7, q + 7, p * 0.36 - 1, q * 0.39 + 3]);
        if (detail > 1) {
          const e = p * 0.45,
            f = q * 0.4;
          L(i % 4 ? '#180f3476' : '#9a4b8c54', [0, 0, e, f, p * 0.54 + 1, q * 0.52 + 2, p * 0.7 - 1, q * 0.68, p, q], 0.8);
          L('#0d0a1c78', [e, f, e * 0.98 - 4, f + 8, p * 0.75 - 8, q * 0.7 + 17], 0.55);
          for (let k = 0; k < 4; k++) {
            const x = R(k + i * 0.2 + seed) * 72,
              y = R(k * 0.64 + seed + i) * 40;
            P('#170a324d', [x, y, x * 1.38, y * 1.38, x - 1, y + 1]);
          }
        }
      }
      L('#ff87d058', points.slice(2), 1.6);
    }
    pop();
  }
  function wing(side) {
    const a = u + 0.11 * side - 0.13 * side * turn,
      flap = sin(a),
      down = sin(a - 0.58),
      wake = sin(a - 1.18);
    const x = 136 + 10 * cos(a) - 19 * dive,
      y = -78 + 38 * flap + 17 * dive,
      bx = 68 + 6 * cos(a + 0.23),
      by = -39 + 24 * sin(a + 0.4) + 7 * dive;
    const q = [x, y],
      tips = [
        [259 + 25 * cos(a - 0.58) - 64 * dive, 2 + 110 * down + 22 * dive],
        [211 + 13 * cos(a - 0.91) - 51 * dive, 69 + 59 * wake + 16 * dive],
        [151 + 14 * cos(a - 0.38) - 39 * dive, 76 + 39 * sin(a - 0.83) + 9 * dive],
        [87 + 6 * cos(a - 0.84) - 16 * dive, 60 + 15 * wake],
        [20, 39 + 8 * flap],
      ];
    const near = 1 - 0.23 * side * turn;
    at(0, 0, 0.06 * side * turn, side * near, 1);
    if (detail === 0) {
      let p = [19, -18, bx - 6, by - 7, x, y - 8, x + 13, y - 26, x + 10, y - 3, ...tips[0]];
      for (let j = 1; j < tips.length; j++) {
        let b = tips[j - 1],
          c = tips[j];
        p.push(0.345 * (b[0] + c[0]) + 0.31 * x, 0.345 * (b[1] + c[1]) + 0.31 * y, ...c);
      }
      P('#1c0d2b', p);
      L('#75638b', [bx, by - 4, x, y - 7, ...tips[0]], 3.4);
      for (let j = 0; j < 4; j++) {
        const b = tips[j],
          c = tips[j + 1];
        P('#64224e', [x, y, b[0], b[1], 0.32 * (b[0] + c[0]) + 0.36 * x, 0.32 * (b[1] + c[1]) + 0.36 * y]);
        L(coal, [x, y, ...b], 6 - j);
      }
      pop();
      return;
    }
    P(outer, [17, 2, bx, by, x, y, ...tips[4]]);
    for (let j = 0; j < tips.length - 1; j++) web(q, tips[j], tips[j + 1], j);
    for (let j = 0; j < tips.length; j++) {
      const tip = tips[j],
        h = Math.hypot(tip[0] - x, tip[1] - y);
      at(x, y, Math.atan2(tip[1] - y, tip[0] - x), h / 100, 1);
      const w = j === 0 ? 7 : 4;
      P(
        grad(0, -5, 0, 6, '#9866ad', '#342240', '#090720'),
        [0, -w, 33, -w - 4, 66, -w, 94, -w + 2, 106, -1, 99, 1, 83, 1, 37, -w * 0.33, 0, w],
        ink,
        1.3,
      );
      if (j === 0) {
        P(iron(60, -15, 58, 1), [22, -11, 49, -21, 43, -11, 64, -15, 57, -7, 66, -7, 30, -5], ink, 1.5);
        P(boneG(89, 2, 86, -9), [80, -10, 91, -8, 112, -1, 96, 1, 84, 7, 89, -1], ink, 1.1);
      }
      if (detail > 1 || !j) {
        L(j === 0 ? '#d5b4e4' : '#65517e', [3, -w + 1, 35, -w - 3, 65, -w + 1, 95, -w + 3], j ? 0.72 : 1.6);
        L('#a5668c53', [12, 0, 34, -w * 0.67, 83, -0.5], 0.65);
        for (let k = 0; k < 4; k++) L('#0a0820a8', [10 + k * 3, -w - 1, 13 + k * 3, 1], 1);
      }
      pop();
    }
    const elbow = [bx, by];
    const upper = [21, -15];
    for (let [b, c] of [
      [upper, elbow],
      [elbow, q],
    ]) {
      const len = Math.hypot(c[0] - b[0], c[1] - b[1]);
      at(...b, Math.atan2(c[1] - b[1], c[0] - b[0]), len / 100, 1);
      P(iron(52, 16, 49, -12), [-5, -8, 11, -13, 46, -8, 92, -12, 110, -8, 108, 7, 59, 4, 11, 12, -6, 8], ink, 2);
      L('#d1a3cc', [1, -7, 11, -11, 46, -6, 91, -10], 1.7);
      if (detail > 1) {
        P('#130e27', [0, -3, 22, -7, 41, -2, 94, -5, 21, 5]);
        P(iron(56, -9, 48, -24), [38, -7, 81, -30, 68, -12, 93, -24, 82, -7, 46, -1], ink, 1.4);
        L(lilac, [42, -9, 80, -29], 1.4);
        for (let i = 0; i < 4; i++) L('#ad7498', [16 + i * 5, -7, 13 + i * 5, 1], 0.8);
      }
      pop();
    }
    at(x, y, 0.29 * flap - 0.35);
    P(iron(-9, 9, 7, -15), 'M-19 7 Q-17 -14 -3 -20 L14 -32 Q8 -24 5 -14 L15 -19 L7 -8 L20 -3 L0 12Z', ink, 2);
    P(boneG(-7, -8, 5, -19), [-15, -3, -6, -18, 13, -31, 2, -16, 0, -12, 9, -15, 0, -7, -5, -11]);
    P(ink, [-7, -7, -3, -13, 1, -19, -2, -7, 3, -2, -7, 6]);
    L(lilac, [-17, 3, -11, -10, -7, -15, 12, -31], 1.27);
    L('#96658f', [-7, 5, 1, 7, 9, 1], 1.1);
    if (detail > 1) {
      glow(-2, -4, 14, '#ec2c81', 0.62);
      P(ink, [-5, -4, 0, -10, 5, -2, -1, 3]);
      gem(0, -3, 4, rose);
      gem(0, -3, 2, white);
    }
    pop();
    pop();
  }
  // A tapering violet wake hangs below the broken cuirass in place of legs.
  function tendril(x, y, s, seed, f) {
    const c = [ink, '#26143e', '#712a77', '#aa36bc', '#f389f2'][f % 5];
    const n = detail > 1 ? 33 : 12;
    at(x, y, 0.16 * sin(seed) + turn * 0.41, s, s);
    const a = [],
      b = [],
      vein = [];
    for (let i = 0; i <= n; i++) {
      const h = i / n,
        q = h * h;
      const x = 8 * sin(seed + 2 * h) + h * (12 + 5 * q) * ripple(clock * 6, h, seed) - 14 * h * sin(seed);
      const y = h * 104 + q * sin(clock * 7 - seed) * 16;
      const w = (1 - h) * (18 + 5 * sin(-3 * u + seed + 8 * h));
      a.push(x - w, y);
      b.unshift(x + w, y);
      vein.push(x, y);
    }
    P(grad(0, 0, 0, 114, ink, c, c + '9a', c + '00'), a.concat(b));
    if (detail && f > 1) {
      L(f === 4 ? '#fca8ff7d' : '#ad4cc581', vein, 1.19);
    }
    pop();
  }
  // Rippling cores of pale violet inside indigo tongues. Their motion lags the armature.
  function fireCord(x, y, h, w, seed, bright) {
    at(x, y, turn * 0.28);
    const a = [],
      b = [],
      c = [],
      d = [],
      e = [],
      f = [];
    for (let i = 0; i < 28; i++) {
      const v = i / 27,
        theta = v * 7 - clock * 7.6 + seed;
      const radius = w * (1 - v) * (0.72 + 0.21 * sin(theta * 2.5) + 0.06 * cos(theta * 6));
      const xx = v * (22 * sin(theta) + 7 * cos(theta * 2.1) + 18 * sin(seed)) - 0.32 * x * v,
        hv = v * h;
      a.push(xx - radius, hv);
      b.unshift(xx + radius, hv);
      c.push(xx - radius * 0.51, hv);
      d.unshift(xx + radius * 0.39, hv);
      e.push(xx - radius * 0.24, hv);
      f.unshift(xx + radius * 0.14, hv);
    }
    P(grad(0, 0, 0, h, '#140b26', '#362075', '#521ca7b3', '#691fd400'), a.concat(b));
    P(grad(0, 0, 0, h, '#381765', '#7c30d7', '#b33aebc7', '#bd45ea00'), c.concat(d));
    P(grad(0, 0, 0, h, '#512289', '#c97eff', bright ? '#f1aaff' : '#d82faf', '#ffc0f700'), e.concat(f));
    pop();
  }
  function trail() {
    if (!detail) {
      P(ink, [-21, 28, 22, 27, 16, 101, 4, 83, 2, 150, -16, 76, -26, 98]);
      P('#762875', [-24, 57, -5, 63, 0, 145, -6, 117, 3, 55, 23, 46, 6, 115, 3, 88, -8, 81]);
      L('#bd57ef', [12, 62, 2, 118], 5);
      return;
    }
    glow(0, 91, 59, '#b72cee', 0.56, 1.57);
    for (let j = 0; j < 9; j++) tendril((j - 4) * 7, 23, 0.64 + R(j) * 0.6, j, j % 5);
    if (fidelity > 0.3) {
      at(0, 0);
      A(E(0.3, 0.62, fidelity));
      for (let i = 0; i < 7; i++)
        fireCord((i - 3) * 8, 39, 84 + R(i) * 30 + 14 * sin(clock * 5 + i), 13 + R(i + 1) * 5, 1.54 * i, i % 2);
      glow(2, 93, 38, '#b763ff', 0.37, 1.13);
      pop();
    }
    for (let j = 0; j < (detail > 1 ? 42 : 8); j++) {
      const f = frac(R(j + 16) + clock * (0.53 + R(j + 3) * 0.32)),
        x = (R(j + 6) - 0.5) * (68 + 68 * f) + sin(u - 9 * f + j) * 8,
        y = 42 + f * 124;
      at(x - turn * f * 48, y, 0.48 * sin(u + j));
      A(sin(f * PI));
      P(j % 3 ? '#f08cf3' : '#632aa2', [-1, -7, 2, 2, -1, 3]);
      if (detail > 1 && j % 7 === 1) glow(0, 0, 12, '#d640fc', 0.89);
      pop();
    }
  }
  function cuirass() {
    P(iron(-29, 0, 39, -4), 'M-39 -10 L-23 -23 L0 -12 L26 -24 L43 -4 L26 29 L18 66 L0 50 L-21 67 L-27 28Z', ink, 3);
    P('#090821', [-29, 5, -17, -4, 0, 1, 17, -6, 30, 4, 13, 49, -13, 49]);
    for (let j = 0; j < 5; j++) {
      at(0, 40 + j * 7, 0.045 * sin(u + j * 0.5), 1 - j * 0.065);
      P(iron(-18, 0, 21, -8), [-20, -3, -4, -6, 0, 1, 4, -6, 20, -3, 11, 8, 4, 8, 0, 14, -5, 8, -12, 8], ink, 1.4);
      L('#a17186', [-16, -2, -6, -5, 0, 2, 5, -5, 14, -3], 1.1);
      pop();
    }
    for (let s of [-1, 1]) {
      at(0, 0, 0, s, 1);
      P(iron(11, 34, 39, 46), 'M15 31 L28 23 L44 26 L30 33 L26 44 L37 44 L14 66 L10 83 L7 58Z', ink, 2);
      L(blue, [28, 24, 41, 26, 28, 33, 21, 46], 1.3);
      P(boneG(15, 52, 23, 57), [12, 54, 32, 45, 17, 60, 11, 75, 9, 65]);
      for (let i = 0; i < 4; i++) {
        at(0, 5 + i * 9, 0, 1 - i * 0.097, 1 - i * 0.03);
        P(boneG(12, 10, 13, -1), 'M4 4 Q18 5 29 -9 L39 -17 L32 1 L19 9 L6 12Z', ink, 1.3);
        L('#e7caca', 'M7 5 Q18 5 29 -8', 1.1);
        P('#594059', [19, 4, 29, -6, 23, 3, 12, 8]);
        pop();
      }
      P(iron(10, -2, 18, -22), 'M-1 -12 L31 -24 L43 -18 L39 -8 L26 -6 L8 9 L0 16Z', ink, 2);
      L('#b692be', [5, -10, 32, -23, 43, -18], 1.3);
      P(boneG(8, -2, 25, -5), [3, 5, 29, -11, 24, -4, 31, -8, 13, 6, 5, 13]);
      pop();
    }
    const beat = 0.94 + 0.08 * sin(clock * 7);
    at(0, 14, 0, beat);
    P(iron(-12, 7, 11, -8), [-12, -13, -5, -21, 0, -17, 5, -21, 12, -13, 10, 13, 0, 32, -10, 12], ink, 2);
    gem(0, 1, 17, ink);
    glow(0, 0, 28, '#f20f88', 0.92);
    gem(0, 1, 13, '#e02069');
    gem(0, -1, 7, white);
    L(rose, [0, 12, 0, 24], 1.3);
    pop();
  }
  function mantle(x, y, side, r) {
    at(x, y, r, side, 1);
    // Three nested spurs, enamel wall and a skull fixed over the hingepin.
    P(iron(-3, 18, 3, -29), 'M-24 -3 Q-11 -28 12 -18 L32 -2 L27 16 L8 10 L-10 20Z', ink, 2);
    P('#17132b', 'M-17 5 L4 -3 L13 2 L25 1 L18 9 L7 6 L-7 12Z');
    for (let i = 0; i < 3; i++) {
      at(3 + 8 * i, -11 + 5 * i, 0.26 * i);
      P(iron(10, -4, 2, -22), [-15, 2, -2, -11, 17, -38 + 4 * i, 13, -13, 25, -18, 16, -3, 1, 6], ink, 1.4);
      P(boneG(4, -25, 13, -22), [3, -19, 17, -38 + 4 * i, 12, -20, 8, -15, 8, -22]);
      L('#d69abe', [-7, -1, 17, -38 + 4 * i], 1.12);
      pop();
    }
    P(iron(8, 3, -2, -19), [-19, -6, -9, -13, 7, -11, 18, -15, 33, -4, 26, 0, 40, 13, 14, 6, -7, 18, -1, 3], ink, 1.8);
    L(blue, [-16, -6, -8, -11, 7, -9, 18, -12, 31, -4], 1);
    if (detail > 1) {
      at(7, -5, 0.12, 0.78);
      P(boneG(-9, -2, 4, -14), 'M-12 -2 Q-12 -15 2 -14 Q15 -14 13 1 L9 6 L9 13 L6 8 L2 14 L0 9 L-5 13 L-7 5Z', ink, 2);
      P(coal, [-10, -6, -1, -2, -5, 2, -10, 1]);
      P(coal, [10, -6, 3, -1, 7, 2, 10, 1]);
      L(hot, [-8, -4, -3, -2], 1.3);
      L(hot, [9, -4, 5, -1], 1.3);
      P(ink, [1, 1, 3, 6, -1, 6]);
      pop();
    }
    pop();
  }
  function horn(s) {
    at(0, 0, 0, s * (1 - 0.2 * turn * s), 1);
    P(
      iron(67, 3, 60, -55),
      'M13 -4 C25 -60 58 -63 71 -33 C84 -3 56 8 44 -5 Q34 -14 45 -28 Q44 -12 54 -16 Q64 -23 54 -34 Q43 -46 34 -13 L24 7Z',
      ink,
      2.5,
    );
    P('#1d1228', 'M21 -8 Q39 -56 61 -38 Q47 -48 35 -11 L26 0Z');
    P(boneG(69, -22, 37, -5), 'M65 -32 C75 -16 62 3 47 -5 Q35 -13 45 -29 Q43 -12 54 -16 Q64 -22 55 -34 L63 -24Z', ink, 1.2);
    if (detail > 1) {
      P('#381b33', [44, -16, 47, -23, 44, -17, 53, -12, 59, -13, 53, -10]);
      L(rose, [63, -23, 61, -17, 64, -15, 59, -10], 0.76);
      L('#e6c2bd', [62, -29, 67, -22, 63, -15], 0.62);
    }
    P('#3a233d', 'M48 -7 Q61 -3 64 -20 Q55 -9 49 -17 L53 -14 L48 -11Z');
    L('#ffd0c7', 'M45 -27 C36 -10 49 2 62 -6', 1.2);
    L('#d39ccb', 'M17 -18 C28 -58 67 -60 73 -26', 1.7);
    if (detail > 1) {
      for (let j = 0; j < 13; j++) {
        const a = -0.09 + j * 0.19;
        at(48 - 19 * cos(a), -17 - 26 * sin(a), a * 0.88 - 0.24, 1 - j * 0.038);
        P(j % 2 ? ink : '#291936', 'M-11 -3 Q-3 0 8 4 Q-1 7 -11 1Z');
        L(j % 3 ? '#705272' : '#976988', 'M-10 -3 Q-4 -1 7 4', 1.02);
        pop();
      }
    }
    P(iron(24, 7, 36, -12), [13, -3, 13, -24, 24, -16, 42, -27, 30, 2, 19, 11], ink, 1.6);
    L(bone, [16, -20, 24, -14, 37, -22], 1.42);
    pop();
  }
  function mask() {
    horn(-1);
    horn(1);
    const jaw = E(-0.6, 0.93, sin(clock * 4.6 + 0.3 * u)) * 0.6 + 0.4 * dive;
    P(iron(-18, 11, 21, -18), 'M-26 -17 Q-20 -28 0 -26 Q19 -27 26 -16 L21 14 L11 26 L-13 27 L-22 13Z', ink, 2.5);
    // Crown blades are the broad center keel of the mask and two smaller spines.
    for (let s of [-1, 1]) {
      at(0, 0, 0, s, 1);
      P(iron(12, -21, 26, -33), [2, -15, 9, -22, 8, -51, 16, -37, 23, -42, 19, -25, 25, -20, 31, -31, 22, -7, 14, 4], ink, 1.7);
      L(lilac, [10, -24, 9, -50, 16, -36], 1.24);
      P(iron(4, 0, 1, -22), [11, -17, 22, -11, 39, -15, 26, -1, 15, 8, 0, 2], ink, 1.45);
      P(ink, [0, 1, 23, -7, 16, 8, 5, 10]);
      P(boneG(21, 16, 23, -5), [5, 7, 19, 0, 26, -8, 21, 15, 15, 18, 13, 27, -1, 16], ink, 1.15);
      P('#71435e', [11, 9, 21, 5, 13, 14, 9, 19, 11, 13]);
      P(iron(15, 11, 38, 8), [20, 3, 38, -7, 30, 5, 22, 23, 27, 7, 18, 14], ink, 1.7);
      L(blue, [21, 3, 36, -5, 27, 9], 1.02);
      pop();
    }
    // Lower jaw slides forward in a slow snarl and opens on the dive.
    P('#1a0717', [-16, 11, 0, 8, 16, 11, 7, 26 + jaw * 8, -7, 26 + jaw * 8]);
    at(0, 19 + jaw * 8, 0.041 * sin(clock * 9));
    P(iron(-13, 12, 14, -4), [-17, -5, -9, -3, 0, 1, 9, -3, 17, -5, 12, 3, 9, 12, 6, 8, 0, 17, -5, 8, -10, 12, -12, 4], ink, 1.7);
    P(boneG(-7, 6, 4, 1), [-9, 3, 0, 7, 8, 3, 2, 10, 0, 14, -3, 8]);
    L('#e390a6', [0, 5, 0, 13], 0.85);
    for (let i = 0; i < 6; i++) {
      let x = -9 + 3.55 * i;
      P(boneG(x, 2, x, -6), [x - 2, 1, x, -5 - (i % 2 ? 2 : 0), x + 1.87, 0], ink, 0.6);
    }
    L('#754959', [-10, 2, 0, 5, 10, 2], 1.2);
    pop();
    for (let j = 0; j < 8; j++) {
      const x = -13.4 + j * 3.8,
        h = j === 1 || j === 6 ? 13 : 5 + R(j) * 3;
      P(boneG(x, 10, x, 21), [x - 2.5, 11, x + 2.2, 11, x * 0.84, 11 + h], ink, 0.7);
    }
    P(boneG(0, 16, 0, 0), [-14, 8, -7, 6, 0, 3, 7, 6, 14, 8, 11, 13, 1, 11, -10, 13], ink, 1);
    P(ink, [0, 3, 3.8, 10, 0.9, 9, -1, 10, -4, 10]);
    at(3 * turn, 0);
    for (let s of [-1, 1]) {
      at(0, 0, 0, s * (1 - 0.12 * s * turn), 1);
      P(ink, [1, 0, 11, -4, 24, -7, 16, 5, 7, 7, 4, 4]);
      P(boneG(9, -4, 15, -14), [0, -8, 8, -8, 16, -14, 26, -14, 15, -9, 26, -10, 6, 0], ink, 1);
      glow(11, 0.4, 18, '#ff126c', 0.93, 0.77);
      P('#ff3c89', 'M3 2 Q13 -2 20 -4 L15 2 L8 5Z');
      P('#fff8df', 'M4 2 Q10 1 18 -2 L13 2 L8 4Z');
      O('#fff6e0', 11, 1, 1.4, 3.1, 0.2);
      L('#ff588d', [14, -1, 21, -3, 30, -4], 1);
      if (detail > 1) {
        const pts = [];
        for (let j = 0; j < 13; j++) {
          const f = j / 12;
          pts.push(17 + 40 * f, -2 - 8 * f + f * 3 * ripple(clock * 10, f, 3 * s));
        }
        L('#ff3487b3', pts, 1.28);
        glow(17, -1, 22, '#ec155e', 0.69, 0.19);
      }
      pop();
    }
    P(
      iron(-10, -29, 11, -26),
      'M-3 1 L-9 -11 L-18 -18 L-9 -19 L-12 -41 L-5 -32 L0 -72 L7 -35 L13 -44 L10 -20 L19 -19 L7 -8 L3 2 L0 7Z',
      ink,
      1.45,
    );
    P(boneG(-7, -23, 5, -39), [0, -71, 2, -31, 6, -25, 0, -17, -4, -24]);
    L('#e8b2cc', [-7, -33, 0, -69, 6, -36], 1.1);
    P('#1a1129', [-7, -17, 0, -27, 7, -17, 0, -4]);
    gem(0, -17, 7, hot);
    glow(0, -16, 14, '#ff267b', 0.6);
    gem(0, -17, 4.2, white);
    pop();
  }
  function limb(a, b, w, fore) {
    const h = Math.hypot(b[0] - a[0], b[1] - a[1]);
    at(...a, Math.atan2(b[1] - a[1], b[0] - a[0]) - PI / 2, w, h / 60);
    P(iron(-16, 25, 13, 19), 'M-14 -5 L11 -2 Q19 19 9 38 L8 59 L-6 63 L-14 51 Q-18 26 -14 -5Z', ink, 1.8);
    if (fore) {
      P(iron(3, 32, 23, 29), [-15, 1, -10, 17, 10, 4, 27, -15, 19, 9, 34, 1, 17, 27, 27, 20, 8, 48, 6, 59, -8, 56], ink, 2);
      P(boneG(12, 23, 24, 12), [3, 14, 26, -13, 9, 12, 13, 11, 4, 27]);
      L(blue, [21, 8, 32, 3, 17, 26], 1.1);
      for (let i = 0; i < 3; i++) {
        at(0, 33 + i * 9, 0, 1 - i * 0.1, 1);
        P(iron(-14, 3, 12, 1), [-15, -7, -2, 1, 17, -9, 13, 3, -2, 11, -13, 6], ink, 1.16);
        L(i === 2 ? lilac : metal, [-13, -5, -1, 2, 16, -8], 1);
        pop();
      }
    } else {
      for (let i = 0; i < 3; i++) {
        at(0, 11 + i * 13);
        P(iron(-14, 3, 17, 4), [-16, -7, 1, 0, 16, -10, 15, 8, 0, 14, -16, 7], ink, 1.55);
        L(i === 0 ? blue : metal, [-9, -3, 2, 1, 13, -7], 1.4);
        pop();
      }
    }
    pop();
  }
  function finger(x, y, r, h, curl) {
    at(x, y, r, h, h);
    P(iron(-5, 0, 4, 0), 'M-4 -2 L1 -4 L4 -2 L3 10 L5 14 L-5 13Z', ink, 1);
    P(metal, [-3, -2, -1, -6, 3, 0, -1, 5]);
    L(bone, [-1, -4, 2, 0, 1, 5], 0.8);
    at(0, 11, -0.41 + 0.35 * curl);
    P(iron(-4, 4, 4, 4), [-4, 1, -2, -3, 4, -3, 3, 7, 1, 12, -4, 10], ink, 1.2);
    L('#916378', [-3, 1, 0, 2, 4, -1], 1);
    at(0, 9, 0.18 + 0.34 * curl);
    P(boneG(-5, 9, 2, 12), 'M-4 -2 L1 -3 Q8 5 -3 17 L-13 21 Q-3 13 -6 2Z', ink, 1);
    P('#693453', [-5, 4, -1, 6, -7, 16, -12, 20, -6, 10]);
    L('#ffe7c9', 'M1 -2 Q7 7 -11 20', 0.82);
    pop();
    pop();
    pop();
  }
  function fist(s) {
    const spread = 0.5 + 0.5 * sin(u + s * 0.74);
    const open = spread * 0.39 + dive * 0.92;
    P(iron(-19, 6, 19, 4), 'M-9 -8 L11 -11 L18 0 L15 19 L3 26 L-14 18 L-17 7Z', ink, 1.8);
    P('#321630', [-13, 4, -5, 11, 4, 8, 13, 2, 8, 19, 0, 17, -9, 19]);
    L(blue, [11, -10, 17, 1, 14, 15], 1.08);
    P(iron(-8, -2, 5, -10), [-10, -6, -2, -3, 12, -7, 9, 0, 2, 5, -10, -1], ink, 1.28);
    if (detail > 1) {
      for (let i = 0; i < 4; i++) {
        const v = (i - 1.5) * 6;
        L(ink, [v * 0.6, 2, v, 8, v * 1.21, 17], 1.38);
        L(metal, [v * 0.6 + 0.4, 2, v + 1, 8, v * 1.21 + 1, 17], 0.8);
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = -10.7 + i * 7.6;
      const a = (1.42 - i) * (0.19 + 0.25 * open) + 0.13 * sin(clock * 5.8 + s * 0.9 + i * 0.9);
      finger(x, 15 + sin((PI * i) / 3) * 3, a, 0.8 + 0.17 * sin((PI * i) / 3), 1 - open + 0.17 * cos(u + i));
    }
    at(-11, 5, 1.13 + 0.23 * open, -0.83, 0.83);
    finger(0, 0, 0, 1, 1 - open * 0.7);
    pop();
    if (detail > 1) {
      P('#140f21', [-8, 6, 0, -1, 8, 6, 0, 16], ink, 0.6);
      glow(-1, 7, 13, '#ed287f', 0.41 + 0.35 * dive);
      L('#ff297e', [-7, 6, 0, -1, 7, 6, 0, 14, -7, 6], 0.72);
      gem(0, 7, 6, rose);
      gem(0, 7, 3, white);
      for (let j = 0; j < 5; j++) {
        const f = frac(R(j) + clock * 1.24);
        at(-2 + 8 * sin(u * 2 + j) * f, 2 + 17 * f);
        A(sin(f * PI));
        gem(0, 0, 2.7, hot);
        pop();
      }
    }
  }
  function arm(s, phase) {
    const shoulder = [43, -5 + 4 * sin(phase + 0.68)],
      reach = 0.79 * dive + 0.21 * sin(phase + 0.8);
    const elbow = [67 + 11 * cos(phase) - 5 * dive, 26 + 12 * sin(phase + 0.9) - 11 * dive];
    const hand = [68 + 17 * sin(phase - 0.3) + 41 * dive + 9 * s * turn, 55 + 10 * sin(phase - 0.08) - 59 * dive + 8 * s * turn];
    at(0, 0, 0, s * (1 - s * turn * 0.16), 1);
    limb(shoulder, elbow, 1.12, false);
    P(
      iron(elbow[0], elbow[1] + 8, elbow[0] + 4, elbow[1] - 13),
      [elbow[0] - 13, elbow[1] - 8, elbow[0] + 29, elbow[1] - 21, elbow[0] + 8, elbow[1] + 13, elbow[0] - 9, elbow[1] + 6],
      ink,
      1.8,
    );
    limb(elbow, hand, 1.13 + reach * 0.2, true);
    mantle(...shoulder, 1, -0.14 - 0.19 * dive + 0.09 * cos(phase));
    at(...hand, -0.12 - 0.31 * dive + 0.21 * cos(phase), 1.03 + reach * 0.57);
    fist(s);
    pop();
    pop();
  }
  // Distant flock sprites retain the eye fires, silhouettes and wing rhythm.
  function far() {
    P(ink, [-52, -18, -7, -30, 48, -23, 61, 10, 32, 11, 17, 44, -18, 43, -27, 19, -54, 8]);
    for (let s of [-1, 1]) {
      const phase = u + s * 0.66;
      const hand = [
        68 + 17 * sin(phase - 0.3) + 41 * dive + 9 * s * turn,
        55 + 10 * sin(phase - 0.08) - 59 * dive + 8 * s * turn,
      ];
      at(0, 0, 0, s * (1 - s * turn * 0.16), 1);
      L(ink, [32, -10, 66 + 11 * cos(phase), 26 + 12 * sin(phase + 0.9) - 11 * dive, ...hand], 24);
      P(ink, [45, 9, 29, -35, 53, -24, 67, -35, 65, 2]);
      at(...hand, -0.12 - 0.31 * dive + 0.21 * cos(phase), 1 + 0.47 * dive);
      P(coal, [-16, -6, 14, -11, 24, 28, 18, 43, 15, 28, 7, 55, 4, 31, -7, 52, -7, 27, -23, 41, -16, 9, -31, 20]);
      O(hot, 0, 7, 4);
      pop();
      P(bone, [8, 8, 32, -4, 8, 17, 24, 12, 7, 26]);
      pop();
    }
    at(
      9 * turn,
      -40 + 3 * sin(u - 0.31) + 13 * dive,
      0.055 * sin(0.54 * u) - 0.08 * turn,
      1 + 0.16 * dive - 0.07 * abs(turn),
      1 + 0.16 * dive,
    );
    for (let s of [-1, 1]) {
      at(0, 0, 0, s, 1);
      P(ink, [0, 29, 0, -64, 12, -14, 29, -29, 20, -7, 39, -15, 25, 12, 11, 25, 7, 17]);
      L(coal, 'M13 -8 Q43 -68 63 -31 Q77 -4 47 -14', 16);
      L(metal, 'M17 -8 Q43 -67 63 -31 Q77 -4 47 -14', 6);
      P(lilac, [7, 1, 28, -13, 20, -2, 0, 9]);
      L(hot, [5, 1, 21, -5], 7);
      pop();
    }
    pop();
    O(hot, 0, 15, 7, 13);
    O(white, 0, 17, 2, 6);
  }
  window.fiend = (ctx, t, x, y, scale, opts = {}) => {
    if (!Number.isFinite(scale) || scale <= 0) return;
    g = ctx;
    clock = t + (opts.phase || 0) / 7.8;
    u = 7.8 * clock;
    dive = clamp(opts.lunge || 0);
    turn = max(-1, min(1, opts.turn || 0));
    fidelity = scale;
    detail = scale < 0.2 ? 0 : scale < 0.62 ? 1 : 2;
    at(x, y, opts.bank || 0, scale);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    wing(-1);
    wing(1);
    at(0, 3.5 * sin(u + 0.91), 0.05 * sin(0.39 * u) - 0.06 * turn);
    trail();
    if (!detail) far();
    else {
      cuirass();
      for (let s of [-1, 1]) arm(s, u + s * 0.66);
      at(
        9 * turn,
        -40 + 3 * sin(u - 0.31) + 13 * dive,
        0.055 * sin(0.54 * u) - 0.08 * turn,
        1 + 0.16 * dive - 0.07 * abs(turn),
        1 + 0.16 * dive,
      );
      mask();
      pop();
    }
    pop();
    pop();
  };
})();
