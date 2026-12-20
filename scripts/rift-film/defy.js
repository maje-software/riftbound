// Defiance. Plate, cloth and particle motion sampled from a shared six-and-a-half second fight clock.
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
  const midnight = '#0b0d20',
    ink = '#121429',
    plum = '#392c4b',
    violet = '#846198',
    pink = '#ffbd9e',
    honey = '#ffd58c',
    white = '#fff5cc';
  let tooth;
  function grain() {
    if (!tooth) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const a = c.getContext('2d');
      for (let i = 0; i < 29500; i++) {
        a.fillStyle = R(i) > 0.5 ? '#110e2260' : '#ffe6da48';
        a.fillRect(R(i + 0.2) * 512, R(i + 0.4) * 512, 0.4 + R(i + 0.8) * 2.2, 0.7 + R(i + 0.1) * 2.2);
      }
      for (let i = 0; i < 440; i++) {
        a.fillStyle = i % 2 ? '#13163230' : '#ffe1a321';
        a.save();
        a.translate(R(i + 0.3) * 512, R(i + 0.39) * 512);
        a.rotate(0.38 * R(i - 0.46) - 0.16);
        a.fillRect(0, 0, 6 + 34 * R(i + 0.7), 1 + R(i - 0.2) * 3);
        a.restore();
      }
      tooth = c;
    }
    at(0, 0);
    A(0.22);
    box(g.createPattern(tooth, 'repeat'));
    pop();
  }
  const dark = '#09091a',
    steel = '#3e405d',
    cool = '#91a3c0',
    red = '#b51838',
    pale = '#eee2ff',
    ember = '#ff9955';
  const mix = (a, b, t) => a + (b - a) * t;
  function key(t, ...keys) {
    for (let i = 2; i < keys.length; i += 2) if (t < keys[i]) return mix(keys[i - 1], keys[i + 1], E(keys[i - 2], keys[i], t));
    return keys[keys.length - 1];
  }
  let fire = 0,
    sun = 0,
    line,
    env;
  function metal(x, y, a, b) {
    return grad(x, y, a, b, '#10122a', '#313756', '#182139', '#4f5374', env, '#fff3ef');
  }
  function gilt(x, y, a, b) {
    return grad(x, y, a, b, '#61333d', '#e59d61', '#ffe39a', '#906250', '#ffcc82');
  }
  function star(x, y, s, c, r = 0) {
    at(x, y, r, s);
    P(c, [0, -1, 0.11, -0.12, 0.55, 0, 0.11, 0.12, 0, 1, -0.11, 0.12, -0.55, 0, -0.11, -0.12]);
    pop();
  }
  function rivet(x, y, r = 2.7) {
    O(dark, x, y, r + 1);
    O('#cc8553', x, y, r);
    O(white, x + 0.3 * r, y - 0.4 * r, r * 0.61, r * 0.35, -0.35);
  }
  function wheel(x, y, r) {
    at(x, y, 0, r / 50);
    O(gilt(-50, 12, 50, -10), 0, 0, 50);
    O(dark, 0, 0, 46);
    O(steel, 0, 0, 43);
    O('#18182d', 0, 0, 42);
    for (let i = 0; i < 12; i++) {
      at(0, 0, (i * PI) / 6, 1, i % 2 ? 0.78 : 1);
      P(gilt(-7, -33, 7, -25), [0, -44, 8, -14, -8, -14]);
      P('#a15946', [0, -44, 8, -14, 0, -12]);
      pop();
    }
    O(honey, 0, 0, 16);
    O(ink, 0, 0, 13);
    O('#dc413f', 0, 0, 10);
    star(0, 0, 10, white);
    pop();
  }
  // Overlapping steel and enamel banding on each independently posed limb.
  function bone(a, b, w, lower = false) {
    const r = Math.atan2(b[1] - a[1], b[0] - a[0]) - PI / 2,
      h = Math.hypot(a[0] - b[0], a[1] - b[1]);
    at(...a, r, w / 30, h / 100);
    P(metal(-39, -8, 30, -12), 'M-27 -7 L25 -7 Q36 49 19 79 L20 106 L-20 105 L-25 63 Q-35 25 -27 -7', dark, 3);
    P('#12132b86', [-29, 9, -11, 32, -9, 69, -3, 40, 1, 87, -22, 77]);
    P('#fff8dc55', [11, 17, 17, 49, 11, 74, 10, 53, 6, 59]);
    P('#14162c', 'M-27 26 Q1 39 28 26 L31 13 Q5 17 -30 10Z', dark, 1.5);
    L(env, 'M-27 26 Q1 39 28 26', 1.8);
    L(gilt(-20, 0, 27, 0), 'M-29 11 Q-3 23 31 13', 3);
    for (let j = 0; j < 2; j++) {
      at(0, 78 + j * 10, 0, 1 - j * 0.07, 1);
      P(metal(-29, -4, 28, -10), 'M-25 -10 L-5 -1 L22 -10 L24 3 L-7 12 L-25 5Z', dark, 1.6);
      L(j ? honey : cool, [-25, -10, -5, -1, 22, -10], 1.7);
      pop();
    }
    if (lower) {
      P(gilt(-20, 20, 18, 40), [-11, 34, 5, 21, 21, 29, 8, 35, 4, 68, -1, 39], dark, 1);
      P(white, [4, 26, 8, 34, 4, 46, 2, 34]);
    }
    rivet(-19, 16);
    rivet(17, 16);
    pop();
  }
  function joint(x, y, r) {
    at(x, y, -0.11, r / 30);
    P(metal(-18, 19, 26, -20), 'M-32 -12 L-2 -24 L26 -14 L37 7 L23 5 L6 29 L-17 18 L-26 23Z', dark, 2.7);
    P('#0a132cbf', [-22, 1, 3, -4, 29, 1, 6, 13, -11, 8, -21, 10]);
    L(gilt(-27, 0, 17, 0), [-27, -3, -3, -10, 30, -4], 3.7);
    rivet(-15, 0, 3);
    pop();
  }
  function leg(a, b, c, planted) {
    bone(a, b, 41);
    bone(b, c, 31, true);
    joint(...b, 36);
    at(...c, 0, 1, 1);
    P(metal(-24, 12, -5, -20), 'M-23 -4 L-13 -14 L9 -14 L26 -3 L57 3 L68 16 L-27 17Z', dark, 3.5);
    P('#121126', [-29, 8, 19, 7, 48, 11, 65, 6, 72, 16, -29, 19]);
    for (let i = 0; i < 3; i++) L(i === 0 ? honey : ink, [13 + i * 13, -6 + i * 3, 21 + i * 12, 11], 3.6);
    if (!planted) P(gilt(-53, 5, -21, -12), [-26, -9, -49, -13, -32, 3, -23, 3]);
    pop();
  }
  function body() {
    P(metal(-68, -89, 55, -98), 'M-50 -147 L40 -146 L51 -81 L41 9 L-54 7Z', dark, 4);
    for (let i = 0; i < 4; i++) {
      at(0, -75 + i * 17);
      P(metal(-65, 6, 56, -6), 'M-57 -13 L28 -2 L48 -13 L49 7 L26 18 L-56 7Z', dark, 2.2);
      L(cool, [-49, 7, 26, 17, 47, 6], 1);
      rivet(-31, 3);
      pop();
    }
    P(
      grad(-64, -95, 70, -130, '#14172c', '#222945', '#3f4c69', '#50506c', env, pale),
      'M-64 -139 L-27 -171 L27 -163 Q68 -155 69 -120 L74 -101 L59 -77 L26 -56 L-35 -72Z',
      dark,
      3.2,
    );
    P('#17152fab', [-15, -115, 29, -86, 53, -90, 72, -103, 61, -79, 26, -58, -13, -70]);
    L(gilt(-31, -94, 70, -117), 'M-41 -101 L10 -88 L28 -75 L62 -90 L69 -113', 4);
    P(gilt(9, -140, 33, -115), [17, -134, 36, -119, 43, -147, 43, -126, 60, -137, 43, -113, 37, -87, 31, -107]);
    L(pale, [47, -151, 62, -136, 66, -121], 3);
    for (let j = 0; j < 2; j++) {
      at(-2 + j * 3, -161 - j * 11);
      P(metal(-61, 0, 49, 0), 'M-57 -11 Q4 12 44 -12 L46 3 L20 17 L-51 10Z', dark, 2);
      L(honey, 'M-52 -9 Q3 10 43 -10', 2);
      pop();
    }
    P('#452038', 'M-55 -19 Q-4 -3 52 -22 L54 3 Q4 19 -59 6Z', dark, 3);
    for (let i = -2; i < 3; i++) rivet(i * 20, -5);
    wheel(28, -5, 15);
    for (let j = 3; j >= 0; j--) {
      at(-37 - 6 * j, 17 * j - 0.6 * j * j, 0.09 * j);
      P(metal(-57, 19, 34, -11), 'M-33 0 Q-12 14 40 3 L37 24 L14 31 L-38 18Z', dark, 2.6);
      L(j === 3 ? honey : cool, [-34, 17, 15, 29, 36, 23], 2);
      rivet(-23, 12);
      pop();
    }
  }
  function pauldron(x, y, angle) {
    at(x, y, angle);
    P(metal(-42, 26, -6, -57), 'M-68 3 L-64 -28 Q-29 -69 20 -42 L47 -13 L55 14 L23 13 L-14 29 L-70 23 L-94 35Z', dark, 3.6);
    P('#111129bd', [-79, 25, -33, -17, 8, -19, 38, 4, 3, 3, -29, 18, -65, 17]);
    P(gilt(-57, 0, 48, 0), 'M-90 33 L-57 -8 L-12 -24 L32 -19 L53 9 L25 -7 L-14 -16 L-55 1Z', ink, 1.5);
    P(grad(-86, -73, -34, -5, '#fff1bf', '#b56955', dark), [-29, -31, -90, -66, -69, -37, -82, -48, -69, -23, -53, -14]);
    L('#ffe0af', [-90, -66, -40, -37], 2.1);
    L(pale, 'M-55 -33 Q-18 -59 19 -42 L43 -13', 2);
    wheel(-14, -7, 23);
    rivet(31, 6);
    rivet(-58, 8);
    pop();
  }
  function helm() {
    P(
      metal(-65, 4, 47, -18),
      'M-48 17 Q-53 -36 -15 -47 Q24 -57 43 -20 L58 -18 L45 1 L47 33 L27 54 L-5 34 L-34 30 L-53 32Z',
      dark,
      4,
    );
    P('#131326ab', 'M-45 -11 Q-30 -38 -9 -40 Q-29 -16 -30 2 L-19 25 L-47 29Z');
    P(gilt(-18, -35, 34, -27), 'M-23 -44 Q8 -60 33 -37 L47 -16 L34 -12 Q20 -47 -23 -44', ink, 1.4);
    P(metal(-3, 15, 52, 22), 'M-6 -10 L47 -9 L55 14 L29 54 L11 45Z', dark, 2);
    P('#040413', [-17, -14, 12, -8, 29, -6, 51, -13, 51, -5, 31, 6, 13, 2]);
    L(sun > 0.3 ? white : '#95dcfb', [4, -6, 29, -2, 46, -8], 2.7);
    glow(26, -2, 25, sun > 0.3 ? '#ffbc58' : '#51c4ff', 0.77, 0.3);
    P(gilt(-4, -19, 47, -18), 'M-20 -17 L13 -18 L8 -45 L32 -21 L57 -30 L48 -17 L67 -23 L32 -6 L6 -11Z', ink, 1.5);
    P(gilt(7, 40, 41, 27), [-7, -9, 6, 2, 29, 46, 54, 15, 31, 55, 10, 45], dark, 1.6);
    for (let j = 0; j < 4; j++) L('#131528', [10 + j * 5, 7 + 1.4 * j, 17 + j * 5, 18 + 4 * j], 2.5);
    for (let j = 0; j < 3; j++)
      P(gilt(-59, -31, -28, 18), [-19, 6 + j * 5, -82 + j * 6, -53 + j * 21, -66 + j * 6, -19 + j * 14, -25, 20], ink, 2);
    wheel(-23, 4, 15);
    L(line, 'M-7 -48 Q17 -54 34 -34 M55 -15 L66 -23 M54 14 L32 53', 2.4);
    star(28, -2, 6 + 10 * sun, white);
  }
  // Tailored crimson cloth and the helm crest each trail the current gust.
  function cloth(t, plume) {
    const n = plume ? 7 : 13,
      W = plume ? 247 : 578,
      h = plume ? 44 : 211;
    function point(x, v) {
      const wave = sin(10 * x - t * 7 + v * 0.58),
        rise = 0.92 - 0.88 * fire - 0.62 * sun,
        flutter = sin(18 * x - t * 13 + 3 * v);
      const drape = plume ? -1.22 * sin(x * PI) * Math.exp(-2 * x) : 0.08;
      return [
        -x * W * (0.84 + fire * 0.15 + 0.11 * sun) - 17 * wave * x,
        h * (drape + x * rise + (v - 0.29) * (0.26 + x * 1.2) + (0.12 + 0.14 * fire) * wave * x + 0.047 * flutter * x),
      ];
    }
    for (let j = 0; j < n; j++) {
      const d = j / (n - 1),
        l = 0.65 + 0.35 * R(0.2 + j),
        p = [],
        q = [],
        u = [],
        v = [];
      for (let a = 0; a <= 24; a++) {
        const x = (a * l) / 24,
          tip = E(0.76, 1, a / 24);
        const A = point(x, d),
          B = point(x, d + ((1 - tip) / (n - 1)) * 1.28),
          C = point(x, d + ((1 - tip) / (n - 1)) * 0.2);
        p.push(...A);
        q.unshift(...B);
        u.unshift(...C);
      }
      P(
        grad(
          ...p.slice(0, 2),
          ...p.slice(-2),
          j % 3 === 1 ? '#8e1831' : '#cf1835',
          j % 3 === 1 ? '#42112e' : '#811436',
          '#260e24',
        ),
        p.concat(q),
      );
      P(j === 0 ? line : j % 3 === 1 ? '#fa6134' : '#9e1b3b', p.concat(u));
      if (!j) L(line, p, plume ? 1.3 : 2.4);
    }
  }
  function shield(x, y, tilt, stretch, t) {
    at(x, y, tilt, stretch, 1);
    const path = 'M-97 -127 C-65 -119 -19 -140 0 -161 Q40 -114 105 -127 L96 -94 C97 16 89 83 0 160 C-78 88 -111 26 -97 -127';
    P(metal(-92, 42, 98, 12), path, dark, 6);
    at(0, 0, 0, 0.94, 0.956);
    P(gilt(-98, 0, 98, -19), path, ink, 3);
    pop();
    at(0, 1, 0, 0.86, 0.901);
    P(grad(-88, -61, 93, -43, '#0a101f', '#282c45', '#171b37', '#51374e', '#86607c'), path, ink, 4);
    pop();
    P('#15142795', [0, -142, 0, 137, -46, 83, -81, -100, -28, -118]);
    for (let side of [-1, 1]) {
      at(0, 0, 0, side, 1);
      P(
        gilt(0, 0, 86, -16),
        'M10 -32 Q45 -87 67 -96 L62 -56 L29 -25 L59 -44 L55 -23 L30 -12 L63 -14 L51 0 L24 -3 L36 22 L13 10Z',
        ink,
        1.7,
      );
      P(gilt(3, 20, 53, 50), 'M4 79 Q39 71 60 25 Q54 71 13 94 L3 115 L9 66 L42 29 L30 59Z');
      P('#f1ab70', [4, -95, 32, -108, 7, -112, 8, -126, 3, -121]);
      L(line, 'M6 -142 Q39 -105 87 -112 Q91 49 31 98', 2.5);
      for (let j = 0; j < 5; j++) rivet(91 - 50 * pow(j / 4, 4), -95 + 49 * j, 3.2);
      pop();
    }
    P(gilt(-17, 0, 16, 0), [0, -153, 13, -82, 5, -28, 11, 26, 0, 142, -12, 21, -6, -17, -14, -84], ink, 1.3);
    wheel(0, -16, 39);
    O('#711c35', 0, -16, 12);
    star(0, -16, 10, white);
    glow(0, -16, 38, '#ff642d', 0.52 + 0.38 * sun);
    L(line, 'M0 -158 Q40 -114 105 -127 L96 -94 Q95 18 69 66', 3.2);
    if (fire > 0.15) {
      at(0, 0);
      A(fire);
      glow(78, -24, 102, '#d770ff', 0.52, 1.79);
      for (let i = 0; i < 8; i++) {
        const x = 69 + sin(i * 3) * 12,
          y = -20 + 108 * sin(6 * i - t * 9);
        O('#ffd6ff', x, y, 1.5, 7 * R(i), 0.2);
      }
      pop();
    }
    pop();
  }
  function blade(x, y, r, t) {
    at(x, y, r);
    // Guardian's longsword. Its centre fuller comes alive from hilt to point.
    P(
      grad(0, -26, 0, 23, '#fffdfa', '#abb5ce', '#4e6482', '#1c243d', '#69809c', '#e2c6e7', '#ffffff'),
      [36, -20, 81, -23, 108, -17, 281, -10, 342, 0, 279, 10, 106, 17, 72, 22, 36, 19],
      dark,
      2.4,
    );
    P('#1b1934', [51, 0, 80, -11, 263, -4, 298, 0, 263, 4, 80, 11]);
    P('#434462', [52, 0, 264, 1, 276, 3, 85, 10]);
    L(line, [57, -18, 86, -18, 107, -14, 280, -8, 340, 0], 1.5);
    L(pale, [108, 15, 280, 8, 340, 0], 1.5);
    P(gilt(36, -23, 96, 28), [38, -19, 70, -20, 107, 0, 71, 20, 39, 18, 47, 0], ink, 1.5);
    P('#612842', [65, -9, 88, 0, 65, 8, 53, 0]);
    star(68, 0, 12, honey, 0.5 * PI);
    for (let i = 0; i < 7; i++) star(117 + i * 20, 0, 6 - i * 0.36, i % 2 ? '#cda06b' : '#b5bac9', (i * PI) / 4);
    if (sun > 0) {
      at(0, 0);
      A(sun);
      g.globalCompositeOperation = 'lighter';
      glow(183, 0, 187, '#ff8831', 0.65, 0.48);
      glow(248, 0, 177, '#ff8425', 0.39, 0.24);
      P('#ff8736', [47, -16, 87, -22, 109, -15, 281, -9, 342, 0, 275, 12, 108, 17, 72, 21, 49, 15]);
      P('#ffea92', [70, 0, 93, -12, 290, -6, 350, 0, 283, 8, 94, 11]);
      star(327, 0, 33 + 9 * sin(t * 15), '#f7c16c', t * 0.3);
      pop();
    }
    P(grad(0, -8, 0, 6, '#6a4539', '#25172b', '#7b362b'), [-70, -8, 33, -9, 33, 9, -67, 8], ink, 3);
    for (let j = -6; j <= 2; j++) L('#d7a167', [j * 10, -8, j * 10 - 7, 8], 1.6);
    P(gilt(-73, -16, -73, 15), [-89, 0, -70, -14, -60, -7, -60, 7, -70, 14], ink, 2);
    for (let s of [-1, 1]) {
      at(0, 0, 0, 1, s);
      P(
        gilt(21, -53, 62, -17),
        [19, 0, 20, -32, 31, -35, 44, -61, 39, -80, 60, -67, 54, -41, 70, -49, 61, -28, 48, -27, 52, -15, 76, -20, 54, -4, 42, 1],
        ink,
        2,
      );
      L(line, [44, -75, 57, -65, 54, -46, 41, -29, 44, -23], 2);
      pop();
    }
    wheel(34, 0, 23);
    at(0, 0, 0.06);
    P(metal(-27, 11, 15, -2), 'M-31 -9 Q-13 -22 12 -15 L21 -1 L7 20 L-26 13Z', dark, 2.3);
    for (let i = 0; i < 4; i++) {
      at(-19 + i * 9, -8, -0.28 + i * 0.13);
      P(metal(-6, 9, 5, -9), 'M-5 -4 L0 -9 L5 -5 L5 10 L2 16 L-4 12Z', ink, 1.8);
      L(env, [-4, -2, 2, -5, 5, -3], 1.4);
      pop();
    }
    L(dark, [10, 11, 17, 1, 9, -7], 12);
    L(cool, [10, 11, 17, 1, 9, -7], 8);
    pop();
    pop();
  }
  // Pose is also used to trace the swept sword tip at sub-frame time.
  function pose(t) {
    const brace = E(0.07, 0.8, t),
      hit = E(0.98, 1.13, t),
      slide = E(1, 1.78, t) + 0.17 * E(1.93, 3.38, t),
      wind = E(3.24, 4.09, t),
      follow = E(4.24, 4.68, t),
      recover = E(4.87, 6.44, t),
      drive = E(4.12, 4.52, t);
    const x = 546 + 41 * brace - 153 * slide - 27 * wind + 173 * drive - 38 * recover;
    const grind = E(1, 1.22, t) * (1 - E(3.55, 4.2, t));
    const y =
      412 +
      29 * brace +
      31 * hit -
      15 * E(1.22, 1.55, t) +
      10 * E(1.69, 3.23, t) -
      24 * wind +
      24 * follow -
      40 * recover +
      grind * (sin(t * 26) * 2.4 + sin(t * 67) * 1.1);
    const tilt =
      0.083 +
      0.205 * brace -
      0.239 * hit +
      0.267 * E(1.13, 3.24, t) -
      0.25 * wind +
      0.37 * drive -
      0.27 * recover +
      0.025 * grind * sin(33 * t);
    const sx = x + 135 + 46 * brace - 39 * hit + 49 * E(1.1, 3.49, t) - 30 * wind + 65 * drive - 107 * follow - 16 * recover;
    const sy = y - 91 - 37 * brace + 23 * hit - 24 * E(2, 3.54, t) - 3 * wind + 88 * follow - 20 * recover;
    const angle = key(
      t,
      0,
      3.42,
      0.72,
      2.95,
      1.15,
      2.48,
      1.66,
      2.87,
      3.2,
      2.72,
      3.89,
      3.37,
      4.16,
      3.62,
      4.29,
      4.09,
      4.51,
      6.55,
      4.79,
      6.81,
      5.32,
      6.56,
      6.48,
      6.98,
    );
    const ux =
      x +
      key(
        t,
        0,
        -100,
        0.74,
        -47,
        1.14,
        -113,
        1.87,
        -94,
        3.25,
        -91,
        3.92,
        -121,
        4.16,
        -112,
        4.28,
        -62,
        4.5,
        257,
        4.83,
        235,
        5.37,
        214,
        6.5,
        168,
      );
    const uy =
      y +
      key(
        t,
        0,
        -61,
        0.74,
        -55,
        1.14,
        -34,
        1.87,
        -49,
        3.25,
        -26,
        3.92,
        -195,
        4.15,
        -209,
        4.34,
        -257,
        4.51,
        -113,
        4.81,
        -76,
        5.37,
        -98,
        6.5,
        -63,
      );
    return { x, y, brace, hit, slide, wind, follow, recover, drive, tilt, sx, sy, ux, uy, angle, grind };
  }
  function hero(t, p) {
    const { x, y, brace, hit, slide, wind, follow, recover, drive, tilt, sx, sy, ux, uy, angle, grind } = p;
    const front = [666 + 41 * brace - 126 * slide + 110 * drive, 606 - 35 * sin(PI * drive)],
      back = [433 - 172 * slide - 13 * brace + 175 * drive + 8 * recover, 615 - 26 * sin(PI * drive)];
    if (p.step) {
      // Loose footing. Transfer weight to the left boot, then set the forward heel.
      const { catchFoot, rear, frontStep } = p.step;
      back[0] -= rear * 93;
      back[1] -= sin(PI * rear) * 69;
      front[0] -= frontStep * 48;
      front[1] -= sin(PI * frontStep) * 47;
      if (catchFoot > 0 && catchFoot < 1)
        for (let j = 0; j < 18; j++) {
          const a = catchFoot,
            b = R(j + 18);
          O(
            j % 3 ? '#ffd683' : '#c3a2d1',
            back[0] - a * b * 199,
            back[1] - a * (1 - a) * (98 + R(j + 5) * 242),
            R(j + 11) * 6,
            1 + R(j) * 3,
          );
        }
    }
    glow(front[0] - 61, 630, 285, '#060718', 0.96, 0.099);
    glow(back[0] + 30, 633, 233, '#07081c', 0.91, 0.078);
    leg([x + 21, y - 4], [front[0] + 6 + 47 * brace - 13 * wind - 31 * recover, 517 + hit * 12 - 10 * drive], front, true);
    P(grad(x - 34, y, x - 142, y + 163, '#bf2435', '#410f2b'), [
      x + 38,
      y - 29,
      x - 34,
      y + 110,
      x - 26,
      y + 89,
      x - 108,
      y + 134,
      x - 88,
      y + 109,
      x - 158,
      y + 148,
      x - 85,
      y + 27,
    ]);
    leg([x - 19, y - 2], [(x + back[0]) * 0.5 + 24, 527 + 9 * grind - 28 * sin(PI * drive)], back, false);
    const tx = x + 141 * sin(tilt),
      ty = y - 141 * cos(tilt),
      scarf = 1 + 0.05 * sin(t * 9);
    at(tx - 28, ty, 0.11 * sin(4.1 * t) - 0.21 + 0.23 * fire, 0.85, scarf);
    cloth(t, false);
    pop();
    const elbow = [tx + 53 - 30 * follow, ty + 85 + 33 * follow];
    bone([tx + 19, ty + 9], elbow, 28);
    bone(elbow, [sx - 21, sy + 11], 25, true);
    joint(...elbow, 25);
    shield(
      sx,
      sy,
      -0.19 - 0.21 * brace + 0.4 * hit - 0.24 * E(1, 3.23, t) - 0.33 * drive + 0.55 * follow + 0.021 * sin(t * 41) * grind,
      0.77 + 0.06 * sin(t * 4) - 0.32 * follow + 0.14 * recover,
      t,
    );
    at(x, y, tilt);
    body();
    at(5, -200, -tilt * 0.65 + 0.2 * brace - 0.15 * hit + 0.29 * grind - 0.1 * wind + 0.16 * follow - 0.28 * recover);
    at(-2, -50, -0.14 + 0.13 * sin(t * 5));
    cloth(t, true);
    pop();
    helm();
    pop();
    P(
      grad(-63, -165, 47, -138, '#b32c43', '#da2a34', '#841737'),
      'M-62 -170 Q-20 -154 38 -153 L27 -132 L-39 -132 L-71 -151Z',
      dark,
      2.4,
    );
    L('#fa814c', 'M-55 -163 Q-17 -152 23 -152', 2.3);
    pop();
    // Sword shoulder rotates into the shield line.
    const shoulder = [tx - 26 + 38 * drive, ty + 11 - 18 * wind + 31 * follow],
      vx = ux - shoulder[0],
      vy = uy - shoulder[1],
      distance = max(1, Math.hypot(vx, vy)),
      bend = Math.sqrt(max(0, 91 * 91 - distance * distance * 0.25));
    const ex = (shoulder[0] + ux) * 0.5 - bend * (1 - 0.94 * drive);
    const ey = (shoulder[1] + uy) * 0.5 + bend * (0.21 + drive * 0.59);
    bone(shoulder, [ex, ey], 32);
    bone([ex, ey], [ux, uy], 26, true);
    joint(ex, ey, 28);
    pauldron(...shoulder, -0.16 + 0.19 * brace + 0.32 * wind - 0.49 * drive);
    blade(ux, uy, angle, t);
  }
  function stone(x, y, h, s, r) {
    at(x, y, r, h);
    P('#161529', [-0.98, -0.36, -0.66, -0.66, 0.49, -0.58, 0.92, 0.21, 0.33, 0.76, -0.71, 0.46]);
    P(s % 2 ? env : '#a57691', [-0.98, -0.36, -0.66, -0.66, 0.49, -0.58, -0.24, -0.27]);
    P('#48405e', [-0.24, -0.27, 0.49, -0.58, 0.92, 0.21, 0.43, 0.5]);
    pop();
  }
  function bridge(t) {
    P(
      grad(0, 546, 0, 717, '#615078', '#201b3a', '#0a0a21', '#191834'),
      [
        -300, 597, 104, 576, 294, 585, 311, 575, 594, 586, 760, 582, 872, 576, 1100, 596, 1300, 575, 1650, 592, 1600, 970, -300,
        980,
      ],
    );
    for (let j = 0; j < 27; j++) {
      let x = j * 69 - 310,
        y = 589 + R(j) * 8;
      const pt = x + (x - 653) * 0.29;
      P(
        grad(x, y, pt, 654, j % 2 ? '#80678b' : '#4a3f5f', '#312d4b', ink),
        [x + 2, y, x + 65, y + R(j + 14) * 4, pt + 84, 651, pt + 13, 650, pt, 641],
        ink,
        1,
      );
      P('#171127', [pt, 650, pt + 86, 651, pt + 75, 721, pt + 21, 745, pt - 10, 729]);
      L(j % 2 ? steel : '#917895', [pt, 645, pt + 82, 646], 1.7);
      P('#28203f', [pt + 5, 653, pt + 76, 654, pt + 79, 661, pt + 36, 659, pt + 23, 672]);
      for (let i = 0; i < 4; i++) {
        let y = 597 + R(j + 4 * i) * 38,
          a = x + ((pt - x) * (y - 597)) / 50 + R(j + 14 + i) * 67;
        P('#15132a9a', [a, y, a + 6, y - 4, a + 32, y, a + 7, y + 2]);
      }
    }
    for (let j = 0; j < 20; j++) {
      const x = 1540 * R(j * 18) - 170;
      if (x > 263 && x < 781) continue;
      const y = 599 + R(j + 0.6) * 26,
        h = 4 + 41 * R(j + 0.4);
      stone(x, y, h, j, R(j + 22) * 0.7 - 0.32);
    }
    for (let i = 0; i < 83; i++) {
      const x = 1450 * R(i + 0.52) - 41;
      stone(x, 595 + R(i) * 70, 2 + R(i + 50) * 9, i, R(i + 0.2));
    }
  }
  function sky(t, amount) {
    const img = document.querySelector('#night');
    if (img && img.complete && img.naturalWidth) g.drawImage(img, -130, -74, 1540, 867);
    else box(grad(0, 0, 0, 720, '#362454', '#916591', '#392446'), -300, -300, 1800, 1200);
    window.siegeSky(t);
    box(grad(0, 0, 0, 650, '#11062062', '#2613381f', '#2114378d'), -250, -170, 1800, 1100);
    glow(590, 367, 393, '#f093c8', 0.3, 0.9);
    for (let i = 0; i < 208; i++) {
      let a = R(i),
        x = ((R(i * 0.62) * 1990 - t * (47 + 122 * a) - amount * (31 + a * 130) + 5800) % 1950) - 350,
        y = 662 - ((R(i + 0.22) * 940 + t * (5 + 18 * a)) % 940) + sin(t * 2 + i) * 27;
      O(i % 4 ? '#f8cfaa99' : '#ff90569f', x, y, 0.6 + 1.3 * R(i * 0.18), 0.6 + 2 * R(i * 0.1), -0.58);
    }
  }
  function camera(t, p) {
    const zoom = key(
      t,
      0,
      1.17,
      0.92,
      1.05,
      1.07,
      1.24,
      1.59,
      1.09,
      3.79,
      1.31,
      4.26,
      1.1,
      4.64,
      1.03,
      5.3,
      1.17,
      5.66,
      1.03,
      6.5,
      1.13,
    );
    const look = key(t, 0, 561, 0.68, 694, 1.13, 729, 2.1, 532, 3.72, 513, 4.22, 487, 4.71, 762, 5.44, 802, 6.5, 750);
    const y = key(t, 0, 357, 1.07, 378, 1.38, 376, 3.3, 391, 3.94, 345, 4.29, 306, 4.78, 392, 5.56, 357, 6.5, 399);
    const roll = key(
      t,
      0,
      0.06,
      0.99,
      0,
      1.17,
      -0.078,
      2.2,
      -0.03,
      4,
      -0.059,
      4.49,
      0.062,
      5.34,
      0.04,
      5.67,
      -0.045,
      6.5,
      -0.024,
    );
    const kick = (a, b) => E(a - 0.014, a, t) * (1 - E(a, a + b, t));
    const shake = 23 * kick(1, 0.33) + 2.3 * p.grind + 9 * kick(4.4, 0.22) + 16 * kick(5.3, 0.46);
    const dx = shake * (sin(t * 128) + 0.29 * sin(t * 171)),
      dy = shake * 0.69 * cos(t * 101);
    at(640 + dx * 0.38, 360 + dy * 0.38, roll * 0.59, 1 + (zoom - 1) * 0.35);
    g.translate(-640 + (640 - look) * 0.26, -360 + (360 - y) * 0.25);
    sky(t, 2 * p.slide + p.drive);
    pop();
    at(640 + dx, 360 + dy, roll, zoom);
    g.translate(-look, -y);
  }
  const fract = (n) => n - Math.floor(n);
  function off(t, p) {
    const hit = p.sx + 64 + 13 * sin(t * 42) * p.grind,
      a = p.sy - 17 + sin(t * 28) * 10;
    const x = mix(1390, hit, clamp((t - 0.62) / 0.38)) + 211 * E(4.413, 4.576, t),
      v = E(4.422, 5.3, t);
    const y = a - (x - hit) * 0.22;
    return [mix(x, 1154, v), mix(y, 171, v)];
  }
  function shock(x, y, r, power, t, tint) {
    if (power <= 0) return;
    at(x, y, 0.39 + 0.07 * sin(t * 7), 0.31, 1);
    A(power);
    g.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 3; j++) {
      let a = [];
      for (let i = 0; i <= 54; i++) {
        const v = (i / 54) * tau,
          q = r * (1 + 0.014 * sin(v * 14 + 14 * t) + 0.012 * R(i + j) + j * 0.035);
        a.push(q * cos(v), q * sin(v));
      }
      L(j ? tint : pale, a, j ? 3 : 7);
    }
    pop();
  }
  // Dragon breath. Three independently advected flame fronts, winding arcing filaments and a white-hot core.
  function flames(t, x, y) {
    const intensity = E(0.55, 0.76, t) * (1 - E(5.26, 5.51, t));
    if (intensity <= 0.001) return;
    at(x, y, -0.2);
    A(intensity);
    const swell = 1 + 0.12 * sin(21 * t) + 0.05 * cos(t * 33);
    glow(472, 0, 814, '#8b22eb', 0.76, 0.38);
    glow(440, 0, 784, '#ec52ff', 0.78, 0.16);
    const w = (u, k) => (16 + 66 * E(0, 139, u) + u * 0.062) * swell * k,
      noise = (u, p) =>
        0.31 * sin(0.024 * u + 27 * t + p * PI) + 0.17 * sin(0.062 * u + 41 * t + p) + 0.14 * sin(0.194 * u + 67 * t + p);
    function stream(k, col, q) {
      const a = [],
        b = [];
      for (let i = 0; i <= 82; i++) {
        let u = i * 14,
          m = sin(0.01 * u + 19 * t) * 11 * cos(i * 0.15),
          v = w(u, k),
          z = i % 2 ? 1 : -1;
        a.push(u, m - v * (1 + noise(u, q) + z * 0.04));
        b.unshift(u, m + v * (1 + noise(u, 2.6 + q) + z * 0.07));
      }
      P(col, a.concat(b));
    }
    stream(1.08, '#511090a0', 3.3);
    stream(0.93, '#922cf1cb', 2);
    stream(0.68, '#d579ff', 1.5);
    stream(0.51, '#f5bffa', 1);
    stream(0.34, '#fff6fc', 0);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 143; i++) {
      const u = fract(R(i + 0.7) - t * (0.66 + 0.47 * R(i * 0.48))) * 1045;
      const direction = i % 2 ? -1 : 1,
        v = direction * w(u, 0.44 + R(i + 0.9)),
        len = 16 + R(i + 45) * 121;
      at(u, v, sin(0.02 * u + 21 * t) * 0.23);
      P(i % 3 ? '#945cff70' : '#ffb3ffa3', [0, 0, len, -0.043 * len, len + 38, 1]);
      pop();
    }
    for (let j = 0; j < 9; j++) {
      const pts = [];
      for (let i = 0; i < 54; i++) {
        const u = i * 21,
          v = sin(t * (14 + j * 0.35) + i * 0.22 + j * 1.77) * w(u, 0.88 + 0.05 * j);
        pts.push(u, v + 6 * cos(j * 17 + i * 1.14 + t * 32) + R(j * 77 + i) * 9);
      }
      L(j % 2 ? '#fdb2ffbd' : '#9d96ffad', pts, j % 3 ? 1 : 3.5);
    }
    for (let j = 0; j < 6; j++) {
      const u = fract(0.17 * j - 1.09 * t),
        h = w(932 * u, 0.81);
      at(u * 932, 0, 0.08, 0.62, 1);
      A(0.58 * sin(u * PI));
      const hoop = new Path2D();
      hoop.arc(0, 0, h, 1.72, 4.47);
      L('#d07dff', hoop, 5);
      pop();
    }
    glow(11, 0, 212, '#b45cff', 0.65);
    glow(2, 0, 76, '#ffd8ff', 0.57, 1.46);
    pop();
  }
  function impact(t, x, y) {
    const v = E(0.94, 1.03, t) * (1 - E(4.4, 4.54, t));
    if (!v) return;
    const u = E(1, 1.59, t);
    shock(x, y, 29 + 297 * u, v * (1 - u), t, '#b35cf5');
    at(x, y);
    A(v);
    g.globalCompositeOperation = 'lighter';
    glow(0, 0, 203, '#b058ff', 0.52, 0.92);
    glow(0, 0, 164, '#ba84fd', 0.36, 1.55);
    glow(0, 0, 63, '#ffe7ee', 0.86, 1.35);
    star(0, 0, 102 + 43 * sin(41 * t), '#fff0ff', 0.21);
    for (let j = 0; j < 42; j++) {
      const side = j % 2 ? -1 : 1,
        f = R(j + 3.1),
        p = R(j + 0.98),
        a = side * (0.68 + 0.61 * f),
        len = (42 + 152 * f) * (1 + 0.4 * sin(34 * t + j));
      at(0, 0, a);
      P(j % 3 ? '#903effbc' : '#fcb0e9b5', [5, -13 * p, len, 0, 14, 15 * p]);
      pop();
    }
    pop();
    // Sparks leave along the shield surface, then separate into a loose fan.
    for (let i = 0; i < 126; i++) {
      const side = i % 2 ? 1 : -1,
        f = fract(t * (1.2 + R(i + 0.27) * 1.1) + R(i + 35)),
        a = R(i + 67);
      const travel = f * (124 + 314 * a),
        X = x + (R(i + 6) - 0.49) * travel * 0.93 + side * 0.1 * travel,
        Y = y + side * travel;
      at(X, Y, 0.32 * (0.5 - a) + side * 0.11);
      A((1 - f) * v);
      const s = 1 + 3 * R(i);
      P(i % 3 ? '#ffa8fe' : '#fff5d3', [0, -s * 7, s * 0.77, 0, 0, s * 0.86, -s * 0.78, 0]);
      if (i % 7 === 0) glow(0, 0, 16, '#dc8aff', 0.94);
      pop();
    }
  }
  function scratch(t, p) {
    const q = E(0.97, 1.17, t) * (1 - E(1.86, 2.38, t)),
      r = E(4.16, 4.41, t) * (1 - E(4.63, 5.23, t));
    if (q + r <= 0) return;
    const x = r ? 410 + 200 * p.drive : 420 - 172 * p.slide;
    at(x, 626);
    A((q + r) * 0.94);
    for (let i = 0; i < 14; i++) {
      let u = fract(t * 1.83 + R(i + 0.47)),
        v = R(1.77 * i);
      glow(-u * 247, -u * 87 * v, 34 + u * 65, '#b0858f', (1 - u) * 0.46, 0.7);
    }
    glow(-66, 0, 168, '#fc6443', 0.64, 0.1);
    for (let j = 0; j < 48; j++) {
      let u = fract(t * (1.3 + R(j)) + R(15 + j)),
        X = -u * (118 + 133 * R(13 + j)),
        Y = -u * (1 - u) * (127 + R(71 + j) * 241);
      if (j % 4) P(j % 3 ? white : ember, [X, Y, X - 23, Y + (-0.5 + u) * 13, X - 4, Y - 2]);
      else stone(X, Y, 2 + R(j) * 8, j, u * 7);
    }
    pop();
  }
  function bladeTrail(t, p) {
    if (t < 3.1 || t > 5.17) return;
    const v = E(3.11, 3.87, t) * (1 - E(4.54, 4.99, t));
    at(p.ux, p.uy, p.angle);
    A(v);
    for (let i = 0; i < 38; i++) {
      const f = fract(t * (1.4 + 0.3 * R(i)) + R(i + 302)),
        s = i % 2 ? 1 : -1,
        x = mix(385, 61, f),
        y = s * (1 - f) * (42 + 92 * R(i + 57));
      at(x, y);
      A(sin(f * PI));
      O(honey, 0, 0, 1 + R(i) * 2);
      glow(0, 0, 8, '#ff922d', 0.71);
      if (i % 4 === 1) star(0, 0, 9, white, 0.6);
      pop();
    }
    pop();
    if (t < 4.15) return;
    const hot = E(4.15, 4.419, t) * (1 - E(4.5, 4.74, t));
    at(0, 0);
    A(hot);
    for (let j = 0; j < 6; j++) {
      const a = [],
        b = [];
      for (let i = 0; i <= 36; i++) {
        const f = i / 36,
          z = pose(max(4.06, t - f * (0.185 + 0.009 * j))),
          r = z.angle;
        let len = 344 + sin(17 * f + j) * 3 - (j ? 9 * j : 0) - 38 * f;
        const width = (1 - f) * (0.72 + 0.28 * abs(sin(4 * f))) * (j === 0 ? 187 : 14);
        a.push(z.ux + cos(r) * len, z.uy + sin(r) * len);
        b.unshift(z.ux + cos(r) * (len - width), z.uy + sin(r) * (len - width));
      }
      const m = grad(
        a[0],
        a[1],
        a[a.length - 2],
        a[a.length - 1],
        j === 0 ? '#ff7737eb' : j === 1 ? '#fffdde' : '#ffe27ecf',
        j === 0 ? '#ff531c8f' : j === 1 ? '#fffc9fc4' : '#ffb94172',
        '#ffa54400',
      );
      P(m, a.concat(b));
      L(m, a, j % 2 ? 2.8 : 4.5);
    }
    pop();
  }
  // A gold crescent cuts through the oncoming fire and runs back up it.
  function wake(t, x, y) {
    const a = E(4.42, 4.62, t) * (1 - E(5.3, 5.87, t));
    if (!a) return;
    at(x, y);
    A(a);
    for (let i = 0; i < 113; i++) {
      const f = fract(t * 1.35 + R(i)),
        q = R(i + 0.46) - 0.51,
        j = -f * 365 - 120 * q * q,
        X = -36 + j,
        Y = f * 118 + q * 381;
      at(X, Y, 1.1 * q - 0.3);
      A(sin(f * PI) * 0.84);
      if (i % 3 === 0) {
        star(0, 0, 6 + R(i + 17) * 6, '#fffbc4', 0.5);
        glow(1, 1, 34, '#ff832b', 0.77);
      } else P(i % 2 ? white : '#ffa645', [-33, 0, 8, 2, 27, 0, -5, -2]);
      pop();
    }
    pop();
  }
  function reverseBlast(t, x, y) {
    const v = E(4.39, 4.57, t) * (1 - E(5.31, 5.64, t)),
      q = E(4.4, 5.3, t);
    if (!v) return;
    at(x, y, -0.21 + 0.18 * E(4.45, 5, t));
    A(v);
    g.globalCompositeOperation = 'lighter';
    glow(-43, 0, 244, '#fc6514', 0.69, 1.26);
    glow(-77, 0, 359, '#ff5626', 0.77, 0.32);
    for (let j = 0; j < 7; j++) {
      at(-11 * j, 0, 0.015 * j + 0.03 * sin(34 * t), 1 - 0.069 * j, 0.92 + 0.21 * q);
      const h = 194 + 22 * sin(j * 13 + t * 24);
      P(
        j === 0 ? '#fff9ae' : j === 1 ? '#ff982c' : '#f8692326',
        'M-189 -' + h + ' Q122 -18 -174 ' + (h + 91) + ' Q24 0 -189 -' + h + 'Z',
      );
      pop();
    }
    for (let i = 0; i < 96; i++) {
      let f = fract(R(i) - t * 1.6),
        vel = R(i + 39),
        len = (i % 2 ? -1 : 1) * (71 + 304 * vel);
      at(-80 + f * (48 + 172 * R(i + 6)), f * len, (i % 2 ? -1 : 1) * 1.13);
      A(1 - f);
      P(i % 2 ? '#ffb246' : '#fffbcf', [0, -1, 49, 0, 0, 2]);
      pop();
    }
    star(0, 0, 129 + 37 * cos(t * 81), '#ffdc84', 0.21);
    pop();
  }
  function burst(t) {
    if (t < 5.24) return;
    const u = E(5.27, 5.72, t),
      fall = 1 - E(5.38, 6.27, t),
      q = E(5.24, 5.38, t);
    at(1140, 177);
    const aura = q * fall;
    glow(0, 0, 960, '#f87c29', 0.92 * aura, 0.88);
    glow(0, 0, 525, '#fffbc1', 0.86 * aura);
    if (fall > 0) {
      at(0, 0);
      A(aura);
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 86; i++) {
        const r = R(i),
          a = tau * R(i + 23),
          l = (262 + 681 * r) * (0.14 + u),
          w = 6 + 54 * R(i + 6);
        at(0, 0, a);
        P(i % 3 ? '#e3633b66' : '#ffedac93', [33, -w, l, 0, 33, w]);
        pop();
      }
      glow(-25, 0, 500, '#ffecca', aura, 1);
      star(0, 0, 669, '#fffac2', 0.57);
      star(0, 0, 750, '#ffebaa', -1.31);
      pop();
    }
    shock(0, 0, 98 + 757 * u, q * (1 - u), t, '#ffcc64');
    for (let j = 0; j < 180; j++) {
      const f = clamp((t - 5.31) / (0.71 + 0.89 * R(j))),
        a = tau * R(5 + j),
        w = R(j + 0.7),
        d = f * (218 + 1448 * w);
      at(d * cos(a), d * sin(a) + 331 * f * f, a);
      A((1 - f) * E(0.06, 0.3, f));
      if (!(j % 7)) stone(0, 0, w * 13, j, t * 11);
      else {
        P(j % 3 ? white : ember, [0, -3 * w, 1, 4 * w, -(1 - f) * 83 * w, 1]);
        if (j % 4 === 1) glow(0, 0, 22, '#ffa83b', 0.76);
      }
      pop();
    }
    pop();
  }

  function ash(t) {
    if (t < 5.33) return;
    const v = E(5.44, 5.98, t),
      u = t - 5.33;
    glow(1104, 181, 778, '#ff9b4c', 0.32 * v, 0.91);
    for (let j = 0; j < 155; j++) {
      const h = R(4.08 * j),
        a = R(j + 0.2),
        x = 1129 + 246 * (a - 0.5) - u * (277 + 679 * h),
        y = 161 + (h - 0.5) * 215 + (R(j + 5) - 0.53) * u * 541 + u * u * 156;
      at(x, y, -0.44 - sin(j + 3 * t) * 0.41);
      A(v * (0.3 + 0.61 * a) * (0.7 + 0.3 * sin(15 * t + j)));
      if (!(j % 9)) glow(0, 0, 18, '#ff8a33', 0.81);
      P(j % 3 ? white : ember, [-2, 0, 0, -1 - h, 3 + 9 * a, 0, 0, 2]);
      pop();
    }
  }
  function film(t) {
    const p = pose(t);
    fire = E(0.59, 0.99, t) * (1 - E(4.43, 4.86, t));
    sun = E(3.04, 4.28, t) * (1 - 0.73 * E(5.38, 6.5, t));
    env = sun > 0.73 ? '#ffa762' : fire > 0.22 ? '#b079e1' : '#9298bb';
    line = sun > 0.66 ? '#ffcb94' : '#ffd6fe';
    camera(t, p);
    const [x, y] = off(t, p);
    glow(x, y, 485, '#c666ff', fire * 0.55);
    bridge(t);
    glow(x, 608, 426, '#bd65f9', fire * 0.36, 0.19);
    glow(911, 615, 567, '#ffac44', sun * 0.41, 0.11);
    scratch(t, p);
    flames(t, x, y);
    hero(t, p);
    impact(t, x, y);
    bladeTrail(t, p);
    wake(t, x, y);
    reverseBlast(t, x, y);
    burst(t);
    ash(t);
    if (t > 5.78) {
      const f = E(5.81, 6.42, t),
        x = p.ux + cos(p.angle) * (74 + f * 269),
        y = p.uy + sin(p.angle) * (74 + f * 269);
      at(x, y, 0.51 + f * 0.94);
      A(sin(f * PI) * 0.88);
      glow(0, 0, 52, '#ffb94c', 0.81);
      star(0, 0, 27, white);
      pop();
    }
    pop();
    const hit = (a, d) => E(a - 0.03, a, t) * (1 - E(a, a + d, t));
    at(0, 0);
    A(0.48 * hit(1.01, 0.19) + 0.37 * hit(4.43, 0.14) + 0.62 * hit(5.34, 0.27));
    box(t < 3 ? '#f7bfff' : '#ffeaaa');
    pop();
  }
  // The same defender stands on the left span before it tears away.
  window.guard = (ctx, t) => {
    g = ctx;
    g.save();
    fire = E(0.96, 1.5, t) * 0.43;
    sun = 0.34;
    env = '#edabfe';
    line = '#ffe6ce';
    const eff = E(0.39, 1.64, t) * 0.84 + 0.28 * E(1.94, 2.18, t);
    let p = pose(eff);
    const slip = E(1.87, 2.29, t),
      rear = E(2.06, 2.48, t),
      frontStep = E(2.44, 2.78, t);
    const flinch = slip - E(2.32, 2.71, t),
      crouch = E(2.29, 2.53, t) - E(2.57, 3.16, t),
      recover = E(2.52, 3.19, t),
      lean = E(3.16, 3.82, t);
    const dx = -slip * 91 + recover * 34 + lean * 11,
      dy = -24 * flinch + 74 * crouch + 9 * lean;
    at(-p.x, -614);
    p.step = { catchFoot: E(2.42, 2.94, t), rear, frontStep };
    p.x += dx;
    p.y += dy;
    p.tilt += -0.41 * flinch + 0.23 * crouch + 0.18 * lean;
    p.sx += dx - flinch * 54;
    p.sy += dy - 56 * flinch - 21 * lean;
    p.angle += 1.16 * flinch - 0.33 * crouch + 0.38 * lean;
    p.ux += dx - 58 * flinch + 24 * crouch;
    p.uy += dy - 98 * flinch - 44 * crouch;
    hero(t, p);
    pop();
    g.restore();
  };
  window.defy = (ctx, t) => {
    g = ctx;
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    film(t);
    let vig = g.createRadialGradient(640, 342, 259, 640, 342, 768);
    vig.addColorStop(0, '#0b041600');
    vig.addColorStop(1, '#0b061c9a');
    box(vig);
    grain();
    g.restore();
  };
})();
