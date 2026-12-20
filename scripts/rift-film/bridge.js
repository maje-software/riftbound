// The aqueduct buckles on both sides of the breach.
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
  function fir(x, y, h, s, c, light) {
    at(x, y, 0, h / 100);
    P(c, [-3, 0, -1, -54, 3, -106, 2, -49, 2, 0]);
    for (let i = 0; i < 20; i++) {
      const y = -101 + 4 * i,
        x = 2 - i * 0.14,
        w = (3 + 11 * R(s + i * 0.4) + i * 0.45) * (i % 2 ? -1 : 1);
      P(c, [
        x,
        y,
        x + w * 0.6,
        y + 11,
        x + w,
        y + 16,
        x + w * 0.62,
        y + 15,
        x + w * 0.79,
        y + 19,
        x + w * 0.38,
        y + 17,
        x,
        y + 18,
      ]);
      if (light && i % 2 === 0) L(light, [x, y, x + w * 0.6, y + 11, x + w, y + 16], 0.8);
    }
    pop();
  }
  function clouds(t, lag) {
    for (let j = 0; j < 13; j++) {
      const side = j % 2 ? 1 : -1,
        y = -30 + R(j) * 350;
      at(
        640 + side * (450 + 160 * R(47 + j) - t * 9 + lag * (105 + j * 4)),
        y,
        side * (0.21 - 0.23 * R(4 + j)),
        -side * (0.67 + 0.73 * R(10 + j)),
        0.38 + R(j + 29),
      );
      A(0.63);
      let edge = [-800, 63, -800, -28];
      for (let k = 0; k < 45; k++) {
        const f = k / 44;
        edge.push(-204 + f * 386, -34 * (1 - f) + 12 * R(j * 77 + k) - 27 * sin(f * PI) * R(j + k * 3.3));
      }
      edge.push(270, 5, 122, 16, 191, 18, 34, 23, 78, 32, -85, 49);
      P(grad(0, -38, 0, 46, '#372c5b', '#634873', '#95658900'), edge);
      for (let k = 0; k < 9; k++) {
        let y = 9 + k * 7 + 16 * R(j + k),
          x = R(j * 99 + k) * 240 - 129;
        P('#e8a0a440', [x - 127, y + 1, x - 39, y, x - 75, y - 6, x + 28, y - 1, x + 115, y + 3]);
      }
      pop();
    }
  }
  function mountains(seed, base, h, top, bot) {
    const a = [-200, 940],
      y = (i) => base - h * (0.5 + sin(i * 0.56) * 0.13 + sin(i * 0.22 + seed) * 0.22 + R(i + seed) * 0.34);
    for (let i = 0; i <= 89; i++) {
      let x = i * 20 - 200;
      a.push(x, y(i));
    }
    a.push(1580, 940);
    P(grad(0, base - h, 0, base + 8, top, bot), a);
    for (let j = 2; j < 86; j++)
      if (y(j) < y(j + 1) && y(j) < y(j - 1)) {
        const x = j * 20 - 200,
          H = y(j),
          q = x < 700 ? 1 : -1;
        P('#ffdcbb36', [x, H, x + q * 20, y(j + q), x + q * 69, H + 130, x + q * 19, H + 57, x + q * 24, H + 78]);
      }
  }
  function sky(t, f) {
    box(grad(0, -25, 0, 500, '#10132f', '#3a3065', '#b07697', '#ffca9c', '#785079'), -400, -400, 2200, 1600);
    glow(890, 220, 323, '#ffb87e', 0.59);
    for (let i = 0; i < 142; i++) O('#fff3dd90', R(i + 0.4) * 1500 - 100, R(i + 33) * 213, R(i) * 1);
    at(915, 134);
    O('#ffe1b4', 0, 0, 49);
    O('#f9c6a8', 0, 0, 46);
    O('#ffe9be', 6, 4, 42);
    pop();
    clouds(t, f);
    mountains(2, 406, 99, '#845c81', '#e09f95');
    mountains(19, 509, 198, '#533f72', '#efa28b');
    mountains(9, 615, 192, '#343158', '#855784');
  }
  function shard(x, y, s, r, c = '#1b1634', edge = '#d18f98') {
    at(x, y, r, s);
    P(c, [-1.2, -0.6, -0.15, -0.94, 1.1, -0.51, 0.57, 0.76, -0.53, 0.93]);
    P(edge, [-1.2, -0.6, -0.15, -0.94, 1.1, -0.51, -0.32, -0.51]);
    P('#77608c88', [-1.2, -0.6, -0.32, -0.51, -0.53, 0.93]);
    pop();
  }
  function tower(x, y, h, w, s, dark) {
    const c = dark ? '#231e43' : '#583965',
      roof = dark ? '#181733' : '#49305b';
    at(x, y);
    box(c, -w / 2, -h, w, h + 14);
    box('#d97f8670', x < 700 ? w * 0.29 : -w / 2, -h, 0.19 * w, h + 6);
    const rise = (s % 3 ? 0.86 : 1.74) * w;
    if (s % 4 !== 1) {
      P(roof, [-w * 0.7, -h, w * 0.68, -h, 0, -h - rise]);
      P('#f09b8466', [0, -h - rise, 0.65 * w, -h, 0.25 * w, -h]);
      L(c, [0, -h - rise, 0, -h - rise - 16], 1.5);
    } else for (let j = -2; j <= 2; j++) box(c, (w * j) / 5 - 1.7, -h - 5, w * 0.12, 6);
    box(c, -w * 0.6, -h, w * 1.2, 4);
    for (let i = 0; i < h / 11 - 1; i++) {
      for (let j = -1; j <= 1; j++)
        if (R(s + i * 7 + j + 32) > 0.48) box(i % 2 ? '#ffce8f' : '#e9837f', j * w * 0.23 - 1, -h + 5 + 11 * i, 1.7, 4);
    }
    pop();
  }
  function city(t, fade = 1) {
    const u = E(1.41, 4, t);
    at(0, 0);
    A(fade);
    for (let i = 0; i < 61; i++) {
      const q = R(i + 85),
        x = 697 + sin(27 * i) * 304 * q,
        y = 380 - 80 * (1 - abs(x - 699) / 313);
      const h = i < 3 ? [79, 126, 98][i] : 14 + R(i + 20) * 42,
        d = E(1.78 + q * 0.92, 3.99, t),
        z = R(i + 0.31);
      at(x + Math.sign(692 - x) * d * 32, y - d * d * z * 201, d * (z - 0.52) * 1.7);
      tower(x - x, 0, h, i < 3 ? 33 : 9 + R(i + 50) * 19, i, i % 3 === 2);
      pop();
    }
    const slope = [
      322, 625, 338, 397, 387, 378, 454, 383, 501, 351, 530, 354, 547, 330, 640, 314, 676, 302, 709, 300, 795, 316, 837, 336, 871,
      338, 943, 358, 955, 382, 1068, 397, 1136, 630,
    ];
    P(grad(0, 307, 0, 488, '#312449', '#895889'), slope);
    for (let i = 0; i < 116; i++) {
      let x = 395 + R(i + 11) * 604,
        y = 319 + abs(699 - x) * 0.288 + R(i + 0.14) * 31;
      P(i % 2 ? '#231c3b61' : '#e99d8e55', [x, y, x + 4, y - 3, x + 21, y + 68, x + 5, y + 39]);
    }
    pop();
  }
  function crack(x1, y1, x2, y2, s, depth, pts) {
    if (depth === 0) {
      pts.push(x2, y2);
      return;
    }
    const x = (x1 + x2) / 2 + (R(s * 77) - 0.5) * abs(y1 - y2) * 0.48,
      y = (y1 + y2) / 2 + (R(s * 13) - 0.5) * abs(x1 - x2) * 0.45;
    crack(x1, y1, x, y, s + 0.17, depth - 1, pts);
    crack(x, y, x2, y2, s + 0.023, depth - 1, pts);
  }
  function bolt(x, y, u, v, s, d, w) {
    let pts = [x, y];
    crack(x, y, u, v, s, 5, pts);
    pts = pts.slice(0, 2 + Math.floor(clamp(d) * 32) * 2);
    L('#ae60f456', pts, w * 7);
    L('#e8bcff74', pts, w * 3);
    L('#fff6dc', pts, w);
  }
  function tear(t, after = false) {
    const a = E(0.62, 1.34, t),
      z = E(1.25, 3.75, t),
      x = 690;
    at(x, 347);
    g.globalCompositeOperation = 'screen';
    A(a);
    glow(0, 0, 290 + 230 * z, '#b546fc', 0.91);
    glow(0, 0, 370, '#ff9260', 0.6, 0.24);
    glow(0, 0, 66 + 202 * z, '#ffcfda', 1, 2.1);
    for (let i = 0; i < 56; i++) {
      at(0, 0, R(i + 16) * tau + t * 0.03, 1);
      A(0.14 + R(i) * 0.26);
      let r = (210 + R(i + 0.65) * 730) * (a * 0.54 + z * 0.46);
      P(grad(0, 0, r, 0, i % 2 ? '#eab2ff' : '#ffe798', '#b061ff00'), [0, 0, r, -9, r, 3 + (i % 5) * 9]);
      pop();
    }
    pop();
    if (t < 1.4) {
      at(x, 297);
      A(E(1.4, 0.78, t));
      glow(0, 0, 140, '#bb63fb', 0.68);
      glow(0, 0, 231, '#edacff', 0.9, 0.038);
      P('#fff7ff', [0, -163, -9, 153, 2, 0, 8, -53]);
      pop();
    }
    if (t < 0.68) return;
    at(x, 347);
    const turn = t * 0.7;
    for (let j = 0; j < 14; j++) {
      const s = R(j + 11),
        f = j % 2 ? 1 : -1,
        h = 605 * R(j + 0.12) - 419;
      bolt(0, 0, f * (74 + s * 529), h, j + 5, E(1.15 + 0.22 * s, 2.33 + s, t), 0.36 + R(j + 47) * 1.5);
    }
    bolt(0, 0, 32, -443, 2, E(0.71, 1.45, t), 2 + z * 4);
    bolt(0, 0, -47, 530, 64, E(0.75, 1.67, t), 3 + z * 5);
    if (z > 0) {
      const left = [],
        right = [];
      for (let i = 0; i <= 63; i++) {
        const y = 490 - i * 16,
          w = z * (96 + sin(y / 56 + turn) * 21 + R(i) * 11 + 41 * R(i + 48)) * max(0.03, 1 - abs(y) * 0.0022),
          k = cos(y * 0.024 + t) * 13 + R(i + 29) * 31 - y * 0.118;
        left.push(k - w, y);
        right.unshift(k + w, y);
      }
      const rim = left.concat(right);
      P(grad(-171, 0, 170, 20, '#fff6de', '#ecadff', '#6845b2', '#241548', '#4a2792', '#fd99ef', '#fff3bd'), rim, '#ffe3f5', 4);
      at(0, 0);
      g.clip(new Path2D('M' + rim.join(' ') + 'Z'));
      for (let i = 0; i < 51; i++) {
        let r = R(i + 0.93);
        O('#fffdf9', R(i + 7) * 261 - 130, 470 - ((r * 980 + t * 16) % 985), 0.35 + R(i) * 2);
      }
      pop();
      glow(-71, 0, 66, '#a266e6', 0.85, 4);
      glow(102, 0, 86, '#f8c5ff', 0.8, 3);
    }
    pop();
  }
  function ravine(t) {
    const u = E(1.83, 3.98, t),
      red = '#967080';
    for (let side of [-1, 1]) {
      at(637 + side * u * 73, 463 + 33 * u, side * 0.077 * u, side, 1);
      const count = 3;
      for (let i = 0; i < count; i++) {
        const a = i * 188,
          j = i === 0 ? u : i === 1 ? u * 0.14 : 0;
        at(a + 35 * j, -j * 67, j * -0.22);
        P('#171731', 'M0 0 L187 0 L187 260 L166 260 C162 177 178 123 140 84 Q92 43 47 84 C11 113 29 163 23 260 H0Z');
        box('#3e3151', 0, -4, 188, 24);
        box(red, 0, -4, 188, 3);
        box('#2a2445', 0, 18, 188, 5);
        for (let k = 0; k < 18; k++) {
          const a = -PI + 0.175 * k;
          at(94 + 82 * cos(a), 145 + 90 * sin(a), a + PI / 2);
          P(k % 3 ? '#2b2541' : '#38294c', [-7, -11, 7, -11, 6, 3, -6, 3], '#121222', 1);
          box(red, -6, 1, 12, 1);
          pop();
        }
        for (let k = 0; k < 9; k++) box(k % 2 ? '#1f1b37' : '#382745', k * 21, -12, 19, 9);
        for (let k = 0; k < 11; k++) {
          box('#433052', -13, 25 + k * 17, 24, 15);
          box('#261e37', -13, 25 + k * 17, 19, 15);
        }
        L('#bf8491', [0, -12, 187, -12], 2);
        if (side < 0 && i === 0) {
          at(74, -12, 0, -0.203, 0.203);
          glow(15, -241, 513, '#ffe1c4', 0.49);
          guard(g, t);
          pop();
        }
        if (i === 1) {
          tower(0, -12, 96, 58, 3, true);
          tower(-23, -11, 57, 20, 0, true);
          tower(26, -11, 69, 21, 0, true);
          let f = 3 * sin(t * 8);
          P('#b34151', [1, -180, 42, -175 + f, 87, -186 + f, 66, -173, 85, -169 + f, 42, -161 + f, 1, -164]);
          L(honey, [0, -180, 22, -178], 1.3);
        }
        pop();
      }
      P(midnight, [337, 380, 312, 203, 361, 122, 315, 106, 377, 43, 351, 8, 492, -25, 494, -110, 693, -223, 860, -280, 850, 420]);
      for (let i = 0; i < 39; i++) {
        let x = 386 + R(71 + i) * 367;
        fir(x, 42 - 0.49 * (x - 388), 42 + R(i) * 142, i * 4, '#1a1933', '#795275');
      }
      for (let i = 0; i < 18; i++) {
        let x = 457 + R(71 + i) * 297;
        fir(x, 150 - 0.49 * (x - 388), 132 + R(i) * 299, i, midnight);
      }
      pop();
    }
  }
  function splinters(t, k, n, near = false) {
    for (let i = 0; i < n; i++) {
      const s = R(i * 0.61),
        p = R(i + 11),
        v = (s + t * (0.105 + 0.152 * p)) % 1,
        d = R(i + 18) - 0.5;
      let x = 640 + d * 1410 * (near ? 1 : 0.18 + 1.55 * v),
        y = near ? 830 - v * 1040 : 565 - v * 777;
      at(x, y);
      A(k * E(1, 0.86, v) * E(0, 0.1, v));
      if (i % 6 === 0) shard(0, 0, (1 + R(i + 4) * 11) * (near ? 1.7 : 1), s * t * 3);
      else {
        at(0, 0, near ? 0.12 + d * 0.66 : d * 1.5);
        P(i % 3 ? honey : '#ff88ae', [0, 0, 2.2 * p + 1, 4, 1, 4 + p * p * 51, -1, 5]);
        pop();
      }
      pop();
    }
  }
  function fracture(t) {
    const a = E(0.56, 1.58, t),
      b = E(1.87, 3.71, t),
      shake = E(0.71, 1.28, t) * E(3.99, 2.1, t);
    const rise = E(0, 1.7, t),
      swift = E(3.19, 4.3, t);
    at(
      640 + sin(83 * t) * 4 * shake,
      355 + sin(98 * t) * 7 * shake,
      0.015 * shake * sin(t * 11),
      1.11 + 0.28 * rise + 0.074 * b + 0.4 * swift,
    );
    g.translate(-604 - 36 * b, -347 - 13 * rise - 57 * swift);
    sky(t, b);
    city(t);
    tear(t);
    glow(705, 615, 420, '#ea90dc', 0.4 + 0.57 * a, 1.52);
    ravine(t);
    if (t > 1.85) {
      for (let i = 0; i < 47; i++) {
        const s = R(4 + i),
          f = R(37 + i),
          q = E(1.83 + f * 0.46, 4.75 - f, t);
        shard(625 + (s - 0.5) * (93 + 985 * q), 461 + 21 * f - 514 * q * f + 129 * q * (1 - f), 3 + 18 * f, q * s * 19);
      }
    }
    splinters(t, a, 144);
    pop();
    box('rgba(255,228,208,' + (0.8 * E(1.19, 1.4, t) * E(1.84, 1.4, t) + 0.33 * E(3.64, 4, t)) + ')');
  }
  window.fracture = (ctx, t) => {
    g = ctx;
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    fracture(t);
    grain();
    g.restore();
  };
})();
