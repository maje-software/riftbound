// The Rift | 1280 x 720, 24fps. Frame-accurate standalone staging.
(() => {
  const { sin, cos, PI, exp, abs, sqrt, max, min, pow, floor } = Math,
    T = PI * 2;
  const W = 1280,
    H = 720,
    can = document.querySelector('canvas'),
    lake = document.querySelector('#lake'),
    night = document.querySelector('#night');
  let c = can.getContext('2d', { alpha: false, willReadFrequently: true }),
    now = 0;
  const hash = (i) => {
      let v = sin(i * 9327.716 + 5.431) * 3451.67;
      return v - floor(v);
    },
    cl = (x) => min(1, max(0, x)),
    s = (x) => cl(x) ** 2 * (3 - 2 * cl(x)),
    ease = (a, b, x) => s((x - a) / (b - a)),
    bell = (t, a, b) => exp(-(((t - a) / b) ** 2));
  const at = (x = 0, y = 0, r = 0, a = 1, b = a) => {
      c.save();
      c.translate(x, y);
      if (r) c.rotate(r);
      c.scale(a, b);
    },
    end = () => c.restore();
  const box = (x, y, w, h, f) => {
      c.fillStyle = f;
      c.fillRect(x, y, w, h);
    },
    full = (f, a = 1) => {
      at();
      c.globalAlpha *= cl(a);
      box(-1, -1, W + 2, H + 2, f);
      end();
    };
  const path = (d, f, k, w = 1) => {
    let p = typeof d === 'string' ? new Path2D(d) : d;
    if (f) {
      c.fillStyle = f;
      c.fill(p);
    }
    if (k) {
      c.strokeStyle = k;
      c.lineWidth = w;
      c.stroke(p);
    }
    return p;
  };
  const ln = (d, k, w = 1) => path(d, null, k, w),
    oval = (x, y, w, h, f, k, b = 1, r = 0) => {
      const p = new Path2D();
      p.ellipse(x, y, w, h, r, 0, T);
      return path(p, f, k, b);
    };
  const stops = (g, col) => {
      col.forEach((v, i) => g.addColorStop(i / (col.length - 1), v));
      return g;
    },
    lin = (x, y, a, b, ...p) => stops(c.createLinearGradient(x, y, a, b), p),
    rad = (x, y, r, ...p) => stops(c.createRadialGradient(x, y, 0, x, y, r), p);
  const haze = (x, y, r, col, yf = 1) => {
    at(x, y, 0, 1, yf);
    box(-r, -r, 2 * r, 2 * r, rad(0, 0, r, col, col.slice(0, 7) + '00'));
    end();
  };
  function write(str, x, y, f, color, align = 'center', tracking = 0) {
    c.font = f;
    c.fillStyle = color;
    c.textAlign = align;
    c.letterSpacing = tracking + 'px';
    c.fillText(str, x, y);
    c.letterSpacing = '0px';
  }
  const store = {};
  function cached(key, w, h, fn) {
    if (!store[key]) {
      const old = c,
        m = document.createElement('canvas');
      m.width = w;
      m.height = h;
      c = m.getContext('2d');
      c.lineCap = c.lineJoin = 'round';
      fn();
      store[key] = m;
      c = old;
    }
    return store[key];
  }
  function plate(img, zoom = 1, px = 0.5, py = 0.5) {
    const w = 1280 * zoom,
      h = 720 * zoom;
    c.drawImage(img, (1280 - w) * px, (720 - h) * py, w, h);
  }
  function motes(t, count = 95, hot = false, sp = 1) {
    at();
    c.globalCompositeOperation = 'screen';
    for (let i = 1; i <= count; i++) {
      let z = hash(i + 32) ** 2,
        u = t * sp * (0.25 + z),
        x = ((hash(i) * 1630 + u * 51 + 27 * sin(i + u)) % 1650) - 180,
        y = ((12000 + hash(i * 0.73) * 1100 - u * (hot ? 86 : 31) + 16 * cos(i + u * 2)) % 1070) - 150,
        r = 0.6 + z * 2.65;
      c.globalAlpha = (0.28 + 0.72 * sin(i + u * 1.5) ** 2) * (0.27 + 0.63 * z);
      oval(x, y, r, hot ? 0.4 * r : 0.73 * r, hot ? '#ffb367' : '#fce4bb', null, 1, u * 2 + i);
      if (z > 0.78) haze(x, y, r * 3.2, hot ? '#ff873561' : '#ffeabe44');
    }
    end();
  }
  function border(a = 0.75) {
    full(rad(640, 325, 772, '#08051a00', '#0b041001', '#09031919', '#040317ad'), a);
  }
  const plus = () => {
    c.globalCompositeOperation = 'lighter';
  };
  function moon(x, y, z = 1) {
    at(x, y, 0, z);
    haze(0, 0, 242, '#ffca9740');
    haze(0, 0, 101, '#ffdaad77');
    oval(0, 0, 36, 36, lin(0, -35, 0, 36, '#fffde5', '#ffe3b9'));
    for (let j = 0; j < 60; j++) {
      let a = j * 21.2,
        r = hash(j) * 29;
      oval(r * cos(a), r * sin(a), hash(j + 71) * 5, hash(j + 19) * 5, '#ed988124');
    }
    end();
  }
  function lightning(x, y, X, Y, seed, w = 2) {
    function branch(x, y, u, v, d, h) {
      if (d == 0) return 'L' + u + ' ' + v;
      let dx = u - x,
        dy = v - y,
        l = (hash(h * 15 + seed * 851) - 0.5) * 0.5,
        bx = (x + u) / 2 + dy * l,
        by = (y + v) / 2 - dx * l;
      return branch(x, y, bx, by, d - 1, h * 2) + branch(bx, by, u, v, d - 1, h * 2 + 1);
    }
    const p = new Path2D('M' + x + ' ' + y + branch(x, y, X, Y, 6, 1));
    ln(p, '#ad68ff1f', w * 10);
    ln(p, '#c384fe4f', w * 4);
    ln(p, '#ffefff', w);
  }
  function drop(x, y, r, t) {
    at(x, y, 0, r, r * (1.06 + 0.12 * sin(t * 6 + x * 0.035)));
    oval(0, 0, 1, 1, rad(-0.18, -0.2, 1.35, '#44395995', '#786bcca1', '#ffc9f39a', '#dfdeffcd'), '#fbdcffb4', 0.031);
    path('M-.88 .01 Q-.48 .65 0 .11T.9 -.04Q.3 .61 -.63 .46Z', '#3c256f9c');
    ln('M-.82 -.25 Q-.74 -.7 -.25 -.82', '#fff2f899', 0.085);
    oval(-0.4, -0.7, 0.178, 0.085, '#fffeff', null, 1, -0.52);
    oval(0.6, 0.61, 0.18, 0.06, '#fff1fc', null, 1, -0.9);
    if (r > 7) haze(-0.45, -0.7, 0.32, '#f1d7ffaa');
    end();
  }
  function lakeview(t) {
    let pull = ease(2, 5.1, t),
      flight = ease(2.48, 4.1, t);
    at(640, 375, 0, 0.998 + 0.022 * t + 0.075 * pull);
    c.translate(-640, -375 + 10 * t - 53 * pull);
    plate(lake, 1.155, 0.61, 0.978);
    moon(876, 187, 0.96);
    for (let i = 0; i < 113; i++) {
      let x = hash(133 * i) * 1340,
        y = hash(i * 13) * 208;
      oval(x, y, 0.42 + hash(i + 0.2), 0.5 + hash(i + 0.2), 'rgba(244,240,255,' + (0.25 + 0.19 * sin(t * 2 + i)) + ')');
    }
    // A valley mist drifts behind the birds. Reflections break into short wavelets towards the lens.
    for (let i = 0; i < 13; i++) {
      let x = hash(i) * 1510 - 140 - t * 22,
        y = 382 + hash(i - 21) * 195;
      haze(x, y, 170 + 100 * hash(i * 0.14), '#c9b8fc27', 0.064 + hash(i) * 0.06);
    }
    let horizon = 586;
    box(-40, horizon, 1410, 230, lin(0, horizon, 0, 748, '#15162b05', '#070d29b0'));
    for (let i = 0; i < 1400; i++) {
      let u = hash(i * 3 + 12),
        f = hash(i * 0.718),
        y = horizon + u * u * 204,
        x = f * 1460 - 90 + 12 * u * sin(i + t),
        p = 0.4 + 0.6 * abs(sin(4 * t + i));
      let l = (hash(i + 9) * 41 + 6) * (0.2 + u),
        gl = bell(f, 0.664, 0.027 + 0.114 * u) * p;
      if (gl > 0.17) box(x - l / 2, y, l * 1.3, 0.8 + 1.7 * u, 'rgba(255,220,194,' + 0.54 * gl + ')');
      else box(x, y, l, 0.8 + u * 1.7, i % 2 ? 'rgba(127,142,254,' + p * 0.22 + ')' : '#080d232e');
    }
    for (let i = 0; i < 27; i++) {
      let m = hash(i + 1),
        q = hash(i + 7),
        h = t * 11.3 + i * 1.37;
      let x = 302 + q * 269 + 92 * t - 124 * flight * m + 21 * cos(i * 3) * t + 195 * pull,
        y = 343 + 46 * m - 31 * t - 23 * q - 132 * flight * q + 13 * sin(t + i) - 108 * pull * m;
      at(x, y, -0.22 + 0.25 * sin(i + t * 1.75), 0.28 + m * 0.56);
      let a = sin(h) * 11;
      path(
        'M-13 ' +
          a +
          'Q-4 ' +
          (a * 0.28 - 3) +
          ' 0 -1 Q7 ' +
          (a * 0.4 - 6) +
          ' 13 ' +
          a +
          ' Q6 ' +
          (a * 0.65 - 2) +
          ' 2 1L0 4L-2 1Q-8 ' +
          a * 0.27 +
          ' -13 ' +
          a,
        '#211d38',
      );
      end();
    }
    let pin = ease(3.25, 4.95, t);
    haze(666, 213, 427, '#f9c1fb17');
    if (pin > 0) {
      at(666, 252);
      plus();
      c.globalAlpha = pin;
      haze(0, 0, 78 + 110 * pin, '#723ae49e');
      haze(0, 0, 175, '#dcc7fbbf', 0.025);
      let l = 161 * pin;
      path('M-2 0L4 ' + -l + 'L1 8L-11 ' + l + 'Z', '#fffaff');
      if (t > 4.66) lightning(0, 0, -43, -176, 45 + floor(t * 5), 0.67);
      end();
    }
    end();
    let rise = ease(2.04, 4.98, t);
    for (let i = 0; i < 234; i++) {
      let a = hash(i + 12.7),
        b = hash(i * 2.1),
        dt = max(0, t - 2.15 - hash(i + 17) * 1.68),
        h = dt * dt * (93 + 213 * hash(11 * i));
      let x = 1390 * a - 60 + (642 - 1390 * a) * 0.18 * rise + sin(dt * 1.5 + i) * dt * 10,
        r = (0.8 + 16 * hash(i + 115) ** 6) * (0.45 + b);
      let y = 610 + 137 * b - h * (0.83 + b * 0.26);
      if (!dt || y < -28) continue;
      if (dt < 0.93) oval(x, 610 + 137 * b, 4 + dt * 55, 1 + dt * 7, null, 'rgba(255,221,232,' + (0.54 - 0.54 * dt) + ')', 1.1);
      drop(x, y, r * ease(0, 0.21, dt), t);
    }
    if (t > 2.84) {
      let q = t - 2.84;
      drop(302 + 56 * q, 787 - q * q * 208, 42 + q * 6, t);
      drop(982 - 39 * q * q, 783 - 114 * q * q, 20 + q * 2, t);
    }
    border(0.94);
    full('#030312', 1 - ease(0, 0.68, t));
  }
  // Drift and tumble with the blocks as the broken aqueduct falls through the breach.
  function chunk(x, y, z, rx, ry, rz, w, h, d, style = 0) {
    const pts = [],
      faces = [],
      proj = 880;
    const X = cos(rx),
      x1 = sin(rx),
      Y = cos(ry),
      y1 = sin(ry),
      Z = cos(rz),
      z1 = sin(rz);
    for (let i = 0; i < 8; i++) {
      let a = i & 1 ? w : -w,
        b = i & 2 ? h : -h,
        v = i & 4 ? d : -d;
      if (style) {
        a *= 1 + 0.27 * sin(i * 21.31 + style);
        b *= 1 + 0.4 * sin(i * 39 + style);
      }
      let yy = b * X - v * x1,
        zz = b * x1 + v * X,
        xx = a * Y - zz * y1;
      zz = a * y1 + zz * Y;
      let k = proj / max(3, z + zz);
      pts.push([(x + xx * Z - yy * z1) * k, (y + xx * z1 + yy * Z) * k, zz]);
    }
    const fo = [
      [0, 1, 3, 2],
      [4, 6, 7, 5],
      [1, 5, 7, 3],
      [2, 3, 7, 6],
      [0, 2, 6, 4],
      [4, 5, 1, 0],
    ];
    for (let j = 0; j < 6; j++) {
      let p = fo[j].map((i) => pts[i]),
        [a, b, u] = p;
      if ((b[0] - a[0]) * (u[1] - a[1]) < (u[0] - a[0]) * (b[1] - a[1])) continue;
      let bright = (u[2] - a[2]) / (w + h + d),
        g = bright < -0.25 ? '#74578b' : bright > 0.26 ? '#15112c' : '#392958';
      let q = path(
        'M' + p.map((v) => v[0] + ' ' + v[1]).join('L') + 'Z',
        lin(a[0], a[1], u[0], u[1], g, j % 2 ? '#201838' : '#080b21'),
        '#21142f',
        0.9,
      );
      let v = p[3];
      ln('M' + b[0] + ' ' + b[1] + 'L' + a[0] + ' ' + a[1] + 'L' + v[0] + ' ' + v[1], '#e9b3f693', max(0.7, 1050 / z));
      if (z < 980)
        path(
          'M' + a[0] + ' ' + a[1] + 'L' + ((a[0] + b[0]) * 0.5 + 3) + ' ' + (a[1] + b[1]) * 0.5 + 'L' + v[0] + ' ' + v[1] + 'Z',
          '#edbeff12',
        );
    }
  }
  function tunnel(t) {
    let k = ease(0, 3.5, t),
      rush = ease(2.5, 5, t),
      push = ease(4.38, 5, t),
      ang = -0.56 * sin(0.98 * t) + 0.22 * t,
      px = 640 + 133 * sin(1.35 * t) * sin((PI * t) / 5),
      py = 360 + 114 * sin(1.82 * t + 0.4) * sin((PI * t) / 5);
    full(rad(px, py, 825, '#ffd8eb', '#bd81df', '#552973', '#111330', '#07091a'));
    at(px, py, ang);
    for (let i = 0; i < 21; i++) {
      let a = i * 2.4 + t * 0.38,
        r = 245 + sin(i + t * 0.75) * 130;
      at(r * cos(a), r * sin(a), a + 0.8, 1, 1.6);
      haze(0, 0, 190, '#46287150');
      end();
    }
    // Irregular, rotating folds inside the tear.
    for (let j = 0; j < 23; j++) {
      let z = (j / 23 + 0.12 * t + 0.43 * rush) % 1,
        r = 65 + 940 * z ** 3;
      at(0, 0, 1.79 * j - 0.37 * t, 1, 0.63 + 0.16 * sin(t * 1.8 + j));
      let d = '';
      for (let i = 0; i <= 64; i++) {
        let a = (T * i) / 64,
          u = r * (1 + 0.18 * sin(3 * a + j + t) + 0.06 * sin(7 * a + j) + 0.02 * sin(19 * a + j * 21));
        d += (i ? 'L' : 'M') + u * cos(a) + ' ' + u * sin(a);
      }
      c.globalAlpha = sin(PI * z) * 0.72;
      ln(d, '#fcbbff1e', 2 + 51 * z ** 3);
      ln(d, '#ffefff59', 1 + 4 * z ** 3);
      end();
    }
    at(0, 0, -ang, 0.99, 1 + push * 7);
    haze(0, 0, 286, '#ffc1fc9a');
    let a = 14 + 40 * ease(1, 4, t) + 862 * push;
    path(
      'M-4 -440 L' +
        a * 0.5 +
        ' -183L' +
        a * 0.17 +
        ' -124 L' +
        a +
        ' -68 Q' +
        a * 1.6 +
        ' -11 ' +
        a +
        ' 55L' +
        a * 0.37 +
        ' 96L' +
        a * 0.6 +
        ' 138L-8 520 L' +
        -a * 0.37 +
        ' 148L' +
        -a * 0.26 +
        ' 90L' +
        -a +
        ' 35L' +
        -a * 0.82 +
        ' -52L' +
        -a * 0.15 +
        ' -114Z',
      lin(-a, 0, a, 0, '#55276c', '#060519', '#281742'),
      '#fff3ff',
      4,
    );
    end();
    for (let i = 0; i < 6; i++) {
      let z = (t * 2.68 + hash(i) * 21) % 4;
      if (z >= 0.64) continue;
      let d = i * 1.6 + t * 0.21;
      at(0, 0, d);
      c.globalAlpha = sin((z * PI) / 0.65);
      lightning(a, -9, 990, 202 * sin(i), i + floor(t * 14), 1.9);
      end();
    }
    // Paired masonry rows peel off into separate ballistic paths.
    let objs = [],
      dist = 285 * t + 120 * t * t + 72 * t * t * t;
    for (let i = 0; i < 240; i++) {
      let z = 460 + 38 * i - dist;
      if (z < 43 || z > 4460) continue;
      for (let j of [-1, 1]) {
        let m = i * 8 + 4 * j,
          e = hash(m),
          spread = 36 + k * 285 + 17 * t * t,
          f = -0.63 + i * 0.014;
        let x = j * (147 + e * spread + 144 * rush),
          y = 97 + 37 * j + 67 * sin(i * 0.11) + j * spread * sin(m * 2.3) * 0.73 + 12 * t * t;
        objs.push([x, y, z, 0.46 + t * 0.65 * hash(m + 8), k * e * 1.2, j * (t * 0.32 + e * k), 74, 32, 19, (i % 8) + 0.1]);
      }
    }
    for (let i = 0; i < 470; i++) {
      let z = (i * 39.12 + 13156 - dist) % 4350;
      if (z < 75) continue;
      let v = hash(i * 17.6),
        a = i * 5.73 + t * v * 0.35,
        r = 81 + 651 * hash(i * 902 + 0.13),
        w = 3 + 30 * v ** 5;
      objs.push([cos(a) * r, sin(a) * r, z, a + t * v, t - i, t * i * 0.031, w, w * 1.23, w * 0.58, i + 0.01]);
    }
    objs.sort((a, b) => b[2] - a[2]);
    for (let p of objs) {
      let [x, y, z] = p;
      if ((abs(x) * 880) / z > 985 || (abs(y) * 880) / z > 895) continue;
      c.globalAlpha = cl(1.32 - z / 3480) * (0.97 - 0.8 * push);
      chunk(...p);
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 340; i++) {
      let v = (hash(i) * 4 + 0.32 * t + 0.5 * rush) % 1,
        r = 54 + 914 * v * v,
        d = (i * 12.722) % T;
      let w = 0.2 + v * 1.68;
      let l = r + 5 + v * v * (20 + rush * 118);
      ln('M' + cos(d) * r + ' ' + sin(d) * r + 'L' + cos(d) * l + ' ' + sin(d) * l, i % 2 ? '#faffffa0' : '#fe858db2', w);
    }
    end();
    border(0.64);
    full('#fbdaff', 0.49 * (1 - ease(0, 0.38, t)));
    full('#09061b', ease(4.6, 4.98, t));
  }
  // Nadir. Paired fingers support the wing membrane, with the wrists leading every stroke.
  const dark = '#09071a',
    edge = '#ab8ac9',
    ivory = '#ffeece',
    ember = '#ffb554',
    ash = '#45375e';
  function fang(x, y, w, h, tilt = 0, flip = false) {
    at(x, y, tilt, 1, flip ? -1 : 1);
    path(
      'M' + -w / 2 + ' 0 Q' + -w / 2 + ' ' + 0.72 * h + ' ' + w * 0.18 + ' ' + h + 'L' + w / 2 + ' 0Z',
      lin(-w * 0.6, h / 2, w * 0.49, 0, '#f2c88d', '#fff4dc', '#866993', '#30203a'),
      dark,
      0.54,
    );
    end();
  }
  function crest(phase) {
    at(0, 0, phase * 0.06);
    path(
      'M45 -31C71 -82 124 -85 117 -172C143 -142 145 -105 127 -63L153 -81Q138 -39 90 -24L83 -1Z',
      lin(82, -125, 122, -32, '#eed6af', '#725e72', '#231937', '#100c23'),
      dark,
      3,
    );
    path(
      'M117 -172Q148 -106 89 -49L57 -38C98 -99 116 -85 117 -172Z',
      lin(97, -150, 79, -57, '#ffe4b7', '#ab7782', '#4c3046', '#171024'),
      dark,
      1.3,
    );
    ln('M117 -172Q116 -98 94 -90L74 -59M127 -63L150 -79', '#ffd9a5', 2.7);
    for (let j = 0; j < 9; j++) {
      let y = -66 - j * 9.45,
        x = 126 - (j - 5) ** 2 * 1.18;
      at(x, y, 0.38 + j * 0.068, 1 - 0.053 * j);
      path('M-14 -4Q-1 5 15 -5L14 0Q1 10 -12 1', j === 1 || j === 3 ? '#9e683c' : '#191024');
      ln('M-17 -5Q0 4 16 -5', j === 1 || j === 3 ? '#ffdc94' : '#d19b9477', 1.3);
      end();
    }
    for (let i = 0; i < 4; i++) {
      at(56, 6 + i * 12, 0.21 * i, 1 - i * 0.095);
      path(
        'M-17 18Q29 -26 103 -53Q74 -24 66 -5L85 -7Q36 33 1 37',
        lin(62, -46, 33, 21, '#9078aa', '#30233e', '#171126', '#0a0717'),
        dark,
        2.5,
      );
      path('M-3 12Q38 -28 103 -53L49 -9L33 -6L39 -14Z', '#7f638c80');
      ln('M0 4L34 -23L103 -53', edge, 1.56);
      end();
    }
    end();
  }
  function mask(x, y, k, roar, heat, turn, t) {
    at(x, y, 0.09 * turn + 0.032 * sin(t * 2.2), k);
    for (let sign of [-1, 1]) {
      at(turn * 8, -11, 0, sign, 1);
      crest(sin(t));
      end();
    }
    let gape = 15 + 89 * roar,
      u = turn * 14;
    // A separate articulated jaw, inner gums and throat.
    at(u, 2);
    path(
      'M-72 -12Q0 -48 72 -12L63 46L47 ' + (gape + 29) + ' L0 ' + (gape + 47) + ' L-47 ' + (gape + 29) + ' L-63 46Z',
      '#100917',
      dark,
      4,
    );
    if (roar > 0.08) {
      at(0, gape * 0.52, 0, 1, roar);
      oval(0, 12, 60, 55, rad(1, 9, 62, '#270f24', '#490e33', '#860e41', '#0b051a'));
      for (let j = 1; j <= 5; j++) ln('M-51 ' + 6 * j + 'Q0 ' + 17 * j + ' 51 ' + 6 * j, '#f49cb451', 2);
      end();
    }
    at(0, gape, 0, 1 - 0.083 * roar, 1);
    path(
      'M-64 -13L-49 46L-34 43L0 72L37 44L51 46L64 -13L38 12L0 26L-27 17Z',
      lin(0, -16, 0, 62, '#c5899f', '#584065', '#110b1c'),
      dark,
      3,
    );
    for (let j = 0; j < 4; j++) {
      at(0, j * 9, 0, 1 - j * 0.18);
      path('M-50 18L0 27L50 18L0 42Z', lin(0, 14, 3, 47, '#3b2642', '#170a21', '#120824'), dark, 1.7);
      ln('M-49 18L0 27L46 18', '#957591', 1.24);
      end();
    }
    for (let j = -5; j <= 5; j++) fang(j * 10, 24 - j * j, 8, abs(j) == 4 ? 25 : 11 + hash(j) * 6, j * -0.04, true);
    end();
    for (let s of [-1, 1])
      for (let j = 0; j < 5; j++) {
        let w = (j + 1) / 6;
        fang(s * (65 - 10 * w), 26 + gape * w * 0.65, 7, 11, j * 0.04 * s, true);
      }
    end();
    let lift = roar * 16;
    at(u, -lift);
    path(
      'M-71 -49L-35 -85L0 -100L42 -83L68 -46L74 11L43 51L-43 51L-74 15Z',
      lin(-65, -86, 37, 41, '#847895', '#251833', '#17102a', '#090719'),
      dark,
      2,
    );
    for (let sign of [-1, 1]) {
      at(0, 0, 0, sign, 1);
      path('M54 -69L104 -93L85 -30L64 16L29 32L9 -19Z', lin(90, -70, 53, 10, '#513950', '#100e25', '#371c37'), dark, 2);
      path('M20 4L24 -27L81 -50L64 8L104 -16L53 37L35 50Z', lin(41, -39, 60, 31, '#171327', '#523d5b', '#141124'), dark, 3);
      for (let j = 0; j < 4; j++) {
        at(54 + j * 2, -4 + j * 7, -0.46, 1 - 0.09 * j);
        path('M-12 -4L22 -5L7 7L-18 12Z', '#2e2040', dark, 1.6);
        ln('M-12 -4L22 -5', edge, 1.2);
        end();
      }
      path('M7 -25L78 -52L61 -15L11 7Z', dark);
      at(0, 0);
      plus();
      haze(46, -25, 44, '#ffa42194', 0.47);
      path('M20 -21L70 -41Q53 -14 34 -12Z', '#ff9f2c');
      path('M29 -21L62 -34Q51 -18 38 -16Z', '#fff4ab');
      ln('M40 -19L71 -36L90 -39', '#fed871', 1.35);
      end();
      path('M45 -29L47 -15L50 -30Z', '#51172b');
      path(
        'M8 -61L30 -52L90 -87L81 -70L113 -78L77 -41L35 -25L23 -14Z',
        lin(42, -76, 57, -18, '#705a68', '#443354', '#211a35', '#0d0919'),
        dark,
        2.1,
      );
      path('M8 -61L32 -48L90 -87L59 -52L33 -36Z', '#ad899659');
      ln('M25 -16L29 -24L80 -44L110 -76M9 -61L29 -51L88 -86', '#d2a579', 1.66);
      for (let j = 0; j < 5; j++) {
        at(29 + 10 * j, -51 - 5 * j, -0.2, 0.82);
        ln('M0 1L6 6L1 12', j == 0 ? '#ffc574' : '#130e23', 1.65);
        end();
      }
      end();
    }
    // Brutal diamond-shaped frontal scales.
    at(turn * 7, 0);
    for (let j = 0; j < 4; j++) {
      at(0, 6 - 21 * j, 0, 0.67 + 0.1 * j);
      path(
        'M0 17L-27 -12L-23 -47L0 -70L26 -43L30 -14Z',
        lin(-26, -33, 24, -14, '#776180', '#331f3f', '#1d1329', '#463155'),
        dark,
        2.5,
      );
      path('M0 13L-22 -17L0 -53L2 -17Z', '#a283913d');
      ln('M-26 -14L0 15L29 -14', '#bb8382', 1.4);
      end();
    }
    path('M0 -118L11 -79L0 -51L-12 -79Z', '#8f4a59', '#ffca75', 2);
    path('M0 -109L5 -81L0 -63L-5 -81Z', '#ffe793');
    for (let j = -5; j <= 5; j++) {
      let v = abs(j);
      fang(j * 10.7, 45 - v * v * 0.48, 10.5, v == 4 ? 38 : 13 + hash(j) * 11, j * 0.052);
    }
    path(
      'M-35 -3L-59 21L-55 39L-32 49L0 58L33 48L56 38L59 19L27 -3L17 -26L0 -13L-16 -25Z',
      lin(-17, -3, 0, 63, '#543e5a', '#2e213c', '#130b20', '#733656'),
      dark,
      2.25,
    );
    path(
      'M0 -13L20 -18L27 1L51 12L26 15L0 37L-26 15L-46 14L-27 1L-20 -18Z',
      lin(-20, -18, 20, 33, '#302440', '#60425c', '#150e20'),
    );
    for (let sign of [-1, 1]) {
      at(0, 0, 0, sign, 1);
      path('M19 24L39 11L50 17L43 28L29 31L40 24L39 19Z', dark, '#b47379', 1.1);
      ln('M3 38L12 31L22 28M1 52L20 46L33 47L54 35', '#805679', 1.4);
      end();
    }
    ln('M-17 -22L0 -8L17 -22M-12 -10L0 2L12 -10', '#987782', 1.8);
    end();
    end();
    if (heat > 0) {
      at(u, gape * 0.63);
      plus();
      c.globalAlpha = heat;
      haze(0, 0, 130, '#fb6ffc');
      haze(0, 0, 70, '#b837ff');
      haze(0, 0, 61, '#fff0fe');
      for (let j = 0; j < 28; j++) {
        let a = j * 2.4 + t * 4,
          v = (j * 0.373 + t * 1.32) % 1,
          r = 135 * (1 - v);
        oval(r * cos(a), r * sin(a), v * 4 + 1, v * 2 + 1, '#ffc2f8');
      }
      end();
    }
    end();
  }
  function pinion(dir, t, unfurl, beat, strain) {
    at(0, 0, 0, dir, 1);
    let power = unfurl,
      up = beat;
    const a = [56, 11],
      el = [143 + power * 43, 4 - 77 * power + 52 * up],
      w = [167 + 145 * power, -293 + power * 83 + 148 * up],
      tips = [];
    for (let j = 0; j < 6; j++) {
      let u = j / 5,
        v = sin(PI * u);
      let x = 210 - 72 * u + power * (628 - 685 * u + 70 * v),
        y = -400 + u * 581 + power * (198 + 203 * v + 71 * u);
      tips.push([
        x - up * 60 * power * (1 - u),
        y + up * (222 - 125 * u) + 32 * sin(t * 3.2 - j * 0.64) * (0.33 + power * 0.67) - 71 * strain * v,
      ]);
    }
    // Sweep from the trailing lobe to the leading knuckle. Web scallops bow in the slipstream.
    for (let j = 4; j >= 0; j--) {
      let [x, y] = tips[j],
        [m, n] = tips[j + 1],
        ax = (x + m) * 0.5 - 22 * power,
        ay = (y + n) * 0.5 - 42 - 43 * power + sin(t * 3.5 + j) * 13;
      let q = path(
        'M' + w + ' L' + x + ' ' + y + ' Q' + ax + ' ' + ay + ' ' + m + ' ' + n + 'Z',
        lin(w[0], w[1], ax, ay + 40, '#170b23', '#281432', '#522351', '#914081', '#e9a3ca'),
        dark,
        3,
      );
      at();
      c.clip(q);
      for (let k = 0; k < 11; k++) {
        let f = k / 11,
          xx = x + (m - x) * f,
          yy = y + (n - y) * f;
        ln(
          'M' + w + 'Q' + (ax * 0.46 + w[0] * 0.54 + 11 * cos(k)) + ' ' + (ay * 0.36 + w[1] * 0.64) + ' ' + xx + ' ' + yy,
          k % 3 ? '#df99c52b' : '#170a2059',
          0.72 + k * 0.2,
        );
      }
      end();
      path(
        'M' +
          (w[0] - 6) +
          ' ' +
          (w[1] + 2) +
          ' Q' +
          (m * 0.35 + w[0] * 0.65) +
          ' ' +
          (n * 0.2 + w[1] * 0.8 - 13) +
          ' ' +
          m +
          ' ' +
          n +
          'Q' +
          (m * 0.45 + w[0] * 0.55 - 23) +
          ' ' +
          (n * 0.31 + w[1] * 0.69) +
          ' ' +
          w,
        dark,
      );
      ln('M' + w + 'L' + m + ' ' + n, '#10091e', 5);
      ln('M' + x + ' ' + y + ' Q' + ax + ' ' + ay + ' ' + m + ' ' + n, '#ffbcfa9c', 2.15);
    }
    path(
      'M' + a + 'L' + el + 'L' + w + 'L' + tips[5] + 'L42 113Z',
      lin(65, -51, 192, 180, '#100b20', '#37193d', '#73214e'),
      dark,
      3,
    );
    let seg = (a, b, d) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        l = Math.hypot(dx, dy);
      at(...a, Math.atan2(dy, dx));
      path(
        'M0 ' + -d + 'Q' + 0.5 * l + ' ' + -d * 0.4 + ' ' + l + ' ' + -0.58 * d + 'L' + l + ' ' + d * 0.69 + ' L0 ' + d + 'Z',
        lin(0, -d, 0, d, '#a187ad', '#282139', '#140d20', '#0c081a'),
        dark,
        3,
      );
      ln('M0 ' + -d + 'Q' + 0.5 * l + ' ' + -d * 0.4 + ' ' + l + ' ' + -0.58 * d, '#c5a0d9', 2.5);
      for (let j = 0; j < 5; j++) {
        at((j * l) / 5, 0.2 * d, 0, d / 20);
        path('M0 -18L42 -10L24 6L6 9L17 -5Z', '#20182f', dark, 1.6);
        ln('M0 -18L41 -10', '#735373', 1.4);
        end();
      }
      end();
    };
    seg(a, el, 34);
    seg(el, w, 29);
    seg(w, tips[0], 17);
    at(...tips[0], Math.atan2(tips[0][1] - w[1], tips[0][0] - w[0]));
    path('M-48 -7L-30 -18L12 -9L56 -16L2 8L-31 12Z', lin(0, -16, 0, 11, '#c09aac', '#5e4468', '#100d21'), dark, 1.6);
    ln('M-39 -14L7 -9L55 -16', '#ffd1a8', 1.6);
    end();
    for (let j = 1; j < 5; j++) {
      at(...tips[j], Math.atan2(tips[j][1] - w[1], tips[j][0] - w[0]));
      path('M-37 -3L-24 -9L-21 -5L19 -3L-11 6L-19 3L-30 7Z', '#251632');
      end();
    }
    at(...w, 0.24 * up);
    path('M-29 6L-8 -34L37 -60L17 -24L48 -36L12 15Z', lin(2, -58, 16, 13, '#fff3bd', '#916984', '#171025'), dark, 3);
    end();
    end();
  }
  function body(t, q) {
    let bend = sin(t * 2) * 17;
    let tail = (s) => [sin(s * 5 + t * 2.17) * s * 177 + 9, 89 + 264 * s + 56 * s * cos(s * 6 + t * 2)];
    for (let j = 21; j >= 0; j--) {
      let d = 'M' + tail(j / 21) + 'L' + tail((j + 1) / 21);
      ln(d, '#0d091f', (1 - j / 23) * 39);
      ln(d, '#241332', (1 - j / 24) * 21);
    }
    for (let j = 21; j >= 0; j--) {
      const [x, y] = tail(j / 21),
        [X, Y] = tail((j + 1) / 21);
      at(x, y, Math.atan2(y - Y, x - X) + PI / 2, (24 - j) / 24);
      path('M-34 -27L-26 22L0 72L29 19L40 -18L0 8Z', lin(-39, 0, 34, 0, '#8f6c97', '#160f27', '#10091e', '#4e365a'), dark, 2);
      end();
    }
    for (let dir of [-1, 1]) {
      at(dir * 39, 21, -dir * (0.02 + q * 0.32), dir * 0.81, 0.95);
      path('M-19 19Q5 -40 49 6L68 68L45 106L21 93L24 61Z', lin(56, 23, 3, 65, '#69445e', '#25112f', '#100920'), dark, 5);
      at(44, 81, q * 0.4 + 0.16);
      for (let j = 0; j < 4; j++) {
        at(14 - j * 13, 16 - 2 * j, j * 0.28 - 0.36, 1, 0.62 + 0.27 * sin(2 * t + j));
        path('M-14 52Q-23 4 -9 -16L3 -19L13 3L8 43L-5 44Z', '#21142d', dark, 2);
        path('M-13 38Q-16 53 7 81L7 38Z', lin(-10, 34, 10, 82, '#503857', '#e4c5bc'), dark, 2);
        end();
      }
      end();
      end();
    }
    for (let j = 0; j < 12; j++) {
      let u = j / 11;
      at(bend * u, 100 - 15 * j, 0, 1 - u * 0.54 + 0.18 * sin(u * PI));
      path(
        'M-90 -3L-73 -37L-49 -49L-13 -24L0 -32L52 -47L76 -29L95 -2L82 -9L69 10L51 4L0 37L-37 17L-58 21L-73 2Z',
        lin(-82, -13, 96, 29, '#855c8c', '#1f132e', '#100923', '#231831', '#997187'),
        dark,
        3.5,
      );
      path('M-47 -9L1 8L46 -8L37 8L0 34L-42 7Z', lin(-29, 6, 2, 25, '#59385e', '#6e3459', '#301933'), dark, 2);
      ln('M-43 7L0 33L36 8', '#aa6d71', 1.8);
      end();
    }
  }
  function shock(x, y, r, angle = 0.23, col = '#fff8de', power = 1) {
    at(x, y, angle, 1, 0.43);
    c.globalAlpha *= power;
    oval(0, 0, r, r, null, col, 2 + r * 0.008);
    c.globalAlpha *= 0.21;
    oval(0, 0, r * 0.956, r * 0.956, null, col, 4 + r * 0.064);
    oval(0, 0, r * 0.83, r * 0.83, null, col, 4 + r * 0.013);
    end();
  }
  function eruption(x, y, r, seed, t) {
    at(x, y);
    plus();
    for (let j = 0; j < 8; j++) {
      at(0, 0, seed + j * 2.5 + t * (j % 2 ? 1 : -1));
      let l = r * hash(3.6 * j + 23);
      path(
        'M0 -3Q' + l * 0.2 + ' ' + -l * 0.16 + ' ' + l + ' 0Q' + l * 0.3 + ' ' + -l * 0.096 + ' 15 10Z',
        lin(0, 0, l, 0, '#ffc9ff', '#972bfd8f', '#a185ff00'),
      );
      end();
    }
    haze(0, 0, r * 0.6, '#ac4bff');
    haze(0, 0, r * 0.37, '#e370fd');
    haze(0, 0, r * 0.165, '#fff5ff');
    haze(0, 0, r * 1.4, '#9d45ff', 0.046);
    end();
  }
  function beast(t) {
    let rise = ease(0.18, 2.51, t),
      open = ease(1.36, 2.45, t),
      cry = ease(3.54, 4.19, t) * (1 - ease(5.28, 6.0, t)),
      dive = ease(5.39, 7.45, t),
      charge = ease(7.27, 8.82, t),
      jet = ease(8.86, 9.37, t);
    let whip = bell(t, 6.39, 0.56),
      beat =
        -0.58 * bell(t, 2.25, 0.29) +
        0.7 * bell(t, 2.72, 0.26) -
        0.45 * bell(t, 3.55, 0.37) +
        0.65 * bell(t, 4.58, 0.45) -
        0.93 * bell(t, 5.77, 0.41) +
        1.25 * bell(t, 6.48, 0.29) -
        0.75 * bell(t, 7.25, 0.26) +
        0.33 * sin(t * 4.6) * ease(7, 8, t);
    let sh = bell(t, 2.58, 0.24) + cry * 0.55 + jet,
      pan = sin(t * 0.84);
    at(
      640 + sh * 6 * sin(42 * t),
      360 + sh * 7 * sin(60 * t),
      0.013 * pan - 0.061 * whip,
      1.05 + 0.109 * rise + 0.25 * whip + 0.35 * dive,
    );
    c.translate(-640, -360);
    plate(night, 1.05, 0.5 - 0.47 * pan, 0.5 + 0.41 * cos(0.9 * t));
    for (let j = 0; j < 6; j++) {
      let v = t - [0.36, 1.41, 2.47, 4.03, 6.53, 8.43][j];
      if (v < 0 || v > 0.34) continue;
      at();
      plus();
      c.globalAlpha = 0.76 * (1 - ease(0.1, 0.34, v));
      lightning(631, 323, j % 2 ? -5 : 1285, hash(j) * 500, 3 * j + floor(v * 12), 3.7);
      haze(640, 245, 700, '#c79cff');
      end();
    }
    // The opening is a clean vertical scar even as the camera rolls.
    let crackWidth = 35 + 117 * ease(0.12, 1.36, t);
    at(665 - 16 * pan, 307, -0.054 + 0.015 * pan, crackWidth * 0.01, 1);
    let l = [],
      r = [];
    for (let j = 0; j <= 68; j++) {
      let y = j * 16 - 550,
        sp = Math.max(1, 1.2 - Math.abs(y) / 330) * (62 + 23 * sin(y * 0.036 - t * 0.73) + hash(j) * 23),
        m = sin(y * 0.026 + t * 0.36) * 19 + hash(j * 2) * 32 - 0.07 * y;
      l.push([m - sp, y]);
      r.unshift([m + sp, y]);
    }
    let p = 'M' + l.concat(r).join('L') + 'Z';
    haze(0, 0, 307, '#e4a1fea9', 2.85);
    path(p, lin(-85, 0, 77, 0, '#b877f9', '#4c3779', '#090d2b', '#4a308b', '#e7a5fd'), '#ffeffc', 4);
    at();
    c.clip(new Path2D(p));
    for (let j = 0; j < 168; j++) {
      let m = hash(j) * 1.7;
      oval(hash(j + 61.13) * 200 - 100, ((hash(j * 1.22) * 1010 + t * 73 * m) % 1000) - 420, m, m, '#fbefff');
    }
    end();
    end();
    haze(647, 362, 385, '#ffd1fea8');
    support(t);
    end();
    let scale = 0.22 + 0.55 * rise + 0.046 * sin(t * 2.78) + 0.18 * cry + 2.01 * dive + 0.91 * charge;
    let coil = bell(t, 3.16, 0.76) - 0.89 * bell(t, 5.38, 0.71);
    let tilt = 0.061 * sin(t * 1.3) - 0.36 * coil - 0.55 * whip - 0.113 * charge;
    let x = 648 - 40 * pan * (1 - dive) - 136 * coil + 255 * whip + 65 * dive + 105 * charge,
      y = 449 - 104 * rise + 41 * sin(t * 2.68) + 56 * coil - 43 * cry + 236 * dive + 18 * beat;
    if (t > 0.19) {
      if (t > 1.24) {
        at(x, y - 61, tilt, scale);
        let q = ease(1.55, 2.6, t);
        c.globalAlpha = q;
        haze(0, 0, 417, '#ffedfd79');
        for (let g = 0; g < 12; g++) {
          at(0, 0, g * 0.628 + t * 0.066);
          path('M0 0L52 -800L-15 -800Z', lin(0, 0, 0, -780, '#ffeaff9b', '#ad7cce00'));
          end();
        }
        end();
      }
      at(x, y, tilt, scale);
      c.globalAlpha = ease(0.19, 0.69, t);
      for (let sign of [-1, 1]) {
        at(0, 0, 0, 1 + sign * 0.285 * coil, 1);
        pinion(sign, t - 0.12 * sign * coil, open, beat + sign * 0.112 * pan + sign * 0.44 * coil, dive);
        end();
      }
      body(t, beat);
      let headTurn = (0.63 * sin(t * 1.93) + 1.65 * coil) * (1 - dive) - dive * 1.19,
        hx = headTurn * 26,
        hy = -88 + sin(t * 5.6) * 5 - 42 * cry - 7 * beat - 29 * charge;
      let roar = cry * (0.9 + 0.08 * sin(t * 18)) + 0.36 * dive + 0.64 * charge;
      let z = 0.73 + 0.06 * cry + 0.17 * dive + 0.025 * sin(t * 5.4);
      mask(hx, hy, z, roar, charge, headTurn, t);
      end();
      at(x, y, tilt, scale);
      plus();
      let h = ease(1, 2, t) * (0.38 + 0.32 * cry + 0.2 * sin(t * 3.6));
      c.globalAlpha = h;
      haze(0, 95, 223, '#6d2470');
      for (let d of [-1, 1]) {
        haze(hx + 40 * d, hy - 21, 39, '#ff650d', 0.61);
        haze(hx + 40 * d, hy - 21, 76, '#bd4f24', 0.074);
      }
      end();
      let mx = x + scale * ((hx + headTurn * z * 14) * cos(tilt) - (hy + (15 + 89 * roar) * 0.63 * z) * sin(tilt)),
        my = y + scale * ((hx + headTurn * z * 14) * sin(tilt) + (hy + (15 + 89 * roar) * 0.63 * z) * cos(tilt));
      if (cry > 0.1) {
        let q = (t - 3.65) * 1.7;
        for (let j = 0; j < 3; j++) {
          let u = q - j * 0.57;
          if (u > 0 && u < 1) shock(mx, my, 48 + 742 * u, tilt, '#fcb3fc', 0.31 - 0.3 * u);
        }
      }
      if (charge > 0) {
        at();
        c.globalAlpha = charge;
        for (let j = 0; j < 6; j++) {
          let u = t * 2 + j * 1.8;
          if (j % 2 || charge > 0.9)
            lightning(mx, my, mx + (0.2 + charge) * 218 * cos(u), my + 241 * sin(u), j + floor(15 * t), 0.8 + j * 0.25);
        }
        eruption(mx, my, charge * 416 + 75, 24, t);
        end();
      }
      if (jet > 0) {
        at(mx, my, 2.97 - jet * 0.17);
        plus();
        let l = jet * 1410,
          sw = jet * 284;
        for (let j = 0; j < 67; j++) {
          let h = (hash(j + 13) - 0.5) * sw * 2;
          let k = hash(j * 8) * l;
          path(
            'M-35 0 Q' + k * 0.5 + ' ' + h * 0.59 + ' ' + k + ' ' + h + ' L17 27Z',
            lin(0, 0, k, 0, '#efcfffe8', '#a52cf048', '#4523a206'),
          );
        }
        path('M-30 0L' + l + ' ' + -sw * 0.47 + 'L' + l + ' ' + sw * 0.47 + 'Z', '#ffe8fc');
        end();
        full('#d6acff', jet * 0.52);
      }
    }
    // Wind carries stone and embers out of the portal.
    for (let j = 0; j < 98; j++) {
      let u = (hash(j * 33) + t * 0.185 + 0.15 * dive) % 1,
        a = j * 2.41 + t * 0.63,
        q = u * u * 1054;
      let cx = 640 + q * cos(a),
        cy = 476 + q * sin(a) * 0.71 - 150 * u;
      if (cx < 0 || cx > W || cy > H || cy < 0) continue;
      at(cx, cy, a + t * 2.5, 0.16 + hash(j) * u ** 3 * 1.37);
      c.globalAlpha = u * 0.96;
      path('M-15 6L-18 -8L-4 -21L18 2L4 14Z', '#150c25', '#9958ad', 1.5);
      path('M-15 6L-4 -21L-2 3L18 2L4 14Z', '#342344');
      end();
    }
    if (t < 3.2) haze(630, 577, 301 * (1.1 - rise * 0.92), '#d49dfabf');
    motes(t, 184, true, 1.61);
    full('#08051a', 1 - ease(0, 0.55, t));
    border(0.88);
  }
  function recoil(t) {
    const f = ease(0.06, 1.93, t),
      sh = 1 - f,
      shrink = ease(0.77, 2.16, t),
      dim = ease(1.3, 3.15, t);
    at(640 + 11 * sh * sin(t * 64), 360 + 16 * sh * cos(42 * t), sh * 0.052 * cos(t * 14), 1.035 + 0.5 * sh ** 2);
    c.translate(-640, -360);
    plate(night);
    support(t + 10);
    full('#100d2f', 0.65 * dim);
    at(643, 308, 0.019 * (1 - f), 1 - 0.54 * shrink, 1);
    let d = [];
    for (let i = 0; i < 40; i++) {
      let y = i * 26 - 520,
        m = 1.34 - Math.abs(y) / 310,
        w = 144 * max(0.02, m + 0.17 * sin(y * 0.038 + t * 2));
      d.push([25 * sin(i * 0.7) + w, y]);
    }
    d = d.concat(d.map(([x, y]) => [-x + hash(y) * 9, y]).reverse());
    haze(0, 0, 470, '#b857f3cc', 2.4);
    path('M' + d.join('L') + 'Z', lin(-192, 35, 192, 0, '#ac68ce', '#33194d', '#140f2c', '#603683', '#fda9f4'), '#ffe3ff', 6);
    end();
    if (shrink < 1) {
      at(645 + 34 * sin(t * 5) * sh, 318 - 67 * f, -0.08 - 0.31 * sin(t * 5), (0.83 - 0.69 * f) * (1 - shrink) + 0.001);
      for (let j of [-1, 1]) pinion(j, t + 9, 1 - shrink, 0.76 * cos(t * 6), shrink);
      body(t + 9, 0.2);
      mask(-4, -88, 0.78, sh, 0.46 * sh, 0.16, t);
      end();
    }
    let y = 317 - 59 * f;
    for (let j = 0; j < 3; j++) {
      let q = cl((t - j * 0.22 + 0.01) / 1.1);
      if (q > 0 && q < 1) shock(640, y, 60 + 1260 * (1 - (1 - q) ** 2), -j * 0.073, '#fff2ce', 1 - q);
    }
    if (t < 1.4) {
      at(640, y, 0.34 - 0.09 * t);
      plus();
      c.globalAlpha = 1 - ease(0.18, 1.05, t);
      for (let j = 0; j < 94; j++) {
        at(0, 0, hash(j) * T + t * 0.09);
        let d = hash(j + 0.2),
          l = (150 + d * 610) * (0.57 + t * 0.76);
        path('M0 0L' + l + ' -14L' + l + ' 11Z', lin(0, 0, l, 0, '#fff4bdb6', '#fb823400'));
        end();
      }
      haze(0, 0, 461, '#ff9034');
      haze(0, 0, 223, '#fff0bc');
      haze(0, 0, 816, '#ffc24c', 0.12);
      end();
    }
    end();
    for (let j = 0; j < 201; j++) {
      let a = j * 9.62,
        dt = max(0, t - hash(j) * 0.2),
        r = (83 + hash(j * 0.34) * 645) * (1 - exp(-dt * 2.5)) + 211 * dt;
      let x = 640 + cos(a) * r,
        y = 301 + sin(a) * r + 34 * dt * dt;
      at(x, y, a + t * 2, (1 + hash(j + 26) ** 3 * 12) * (0.86 + 0.18 * t));
      path('M-1 0L0 -1L2 0L1 1Z', j % 5 ? '#ffc767' : '#130e25');
      end();
    }
    full('#fff0ce', 0.96 * (1 - ease(0.0, 0.59, t)));
    let ping = bell(t, 1.68, 0.22);
    if (t > 1.23) {
      at();
      c.globalAlpha = 0.74 * ease(1.23, 1.85, t) * (1 - ease(1.9, 2.69, t));
      haze(645, 331, 283, '#ec9bf5', 2.5);
      end();
    }
    full('#080818', ease(2.37, 3.06, t));
    let slim = ease(1.77, 2.41, t) * 0.4;
    if (slim > 0) {
      at(642, 347, 0, 1, 1);
      plus();
      c.globalAlpha = slim;
      haze(0, 0, 323, '#46238c', 0.21);
      haze(0, 0, 49, '#c77bff', 7);
      path('M-3 22L0 -420L3 -16L0 479Z', '#ecbeff');
      end();
    }
    full('#f8d9ff', 0.34 * ping);
    border(0.74);
  }
  function lettering() {
    const face = 'bold 151px "Cormorant Garamond"';
    const ink = cached('sigil', 2304, 520, () => {
      at(1152, 265, 0, 2);
      c.font = face;
      c.letterSpacing = '8px';
      c.textAlign = 'center';
      c.lineJoin = 'miter';
      const word = 'RIFTBOUND';
      for (let i = 7; i >= 0; i--) {
        c.strokeStyle = i ? '#100c1d' : '#f9cc88';
        c.lineWidth = i ? 4.5 : 2.5;
        c.letterSpacing = '8px';
        c.strokeText(word, 4, 42 + i);
        write(word, 4, 42 + i, face, i === 1 ? '#65391b' : '#351926', 'center', 8);
      }
      write(word, 4, 42, face, lin(0, -64, 0, 42, '#fff6cc', '#f2c379', '#fff8df', '#d09449', '#915029', '#dfac6c'), 'center', 8);
      c.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 26000; i++) {
        let v = hash(i + 89) * 1.47;
        box(hash(i) * 1060 - 525, hash(i + 0.35) * 130 - 68, v, 0.9, i % 2 ? '#4b122424' : '#fff2e033');
      }
      c.globalCompositeOperation = 'source-over';
      end();
    });
    c.drawImage(ink, -576, -130, 1152, 260);
    return ink;
  }
  function title(t) {
    let slam = ease(0.04, 0.54, t),
      endCut = ease(4.14, 4.99, t),
      z = 0.971 + 0.019 * t + 0.61 * (1 - slam);
    full('#070919');
    at(640, 336);
    let w = 1 - ease(0.8, 2.9, t);
    haze(0, 0, 643, '#311850', 0.66);
    haze(0, 0, 163, '#73258b', 2.2);
    haze(0, 0, 172, '#765dbb', 0.045);
    const flash = bell(t, 0.54, 0.16);
    at(0, 0);
    plus();
    path('M-2 16L1 -432L3 0L0 527Z', '#dbb4ff');
    haze(0, 0, 39 + 45 * w, '#8845e7', 10);
    for (let dir of [-1, 1]) {
      at(0, 0, 0, dir, 1);
      for (let j = 0; j < 136; j++) {
        let a = hash(j + 0.5) * 2.96 - 1.48,
          r = (68 + hash(j * 0.4362) * 696) * (0.54 + t * 0.18);
        let h = hash(j + 0.35);
        c.globalAlpha = (0.25 + h * 0.55) * (0.61 + 0.34 * sin(t * 2 + j));
        at(r * cos(a), r * sin(a), a);
        oval(0, 0, h * 2 + 0.33 + flash * 9, h * 1.6 + 0.24, j % 3 ? '#703689' : '#ffbd72');
        end();
      }
      end();
    }
    end();
    if (t > 0.04) {
      at(0, 0, 0, z);
      c.globalAlpha = slam;
      at(0, 0, -PI / 4);
      c.globalAlpha *= 0.73;
      for (let j = 0; j < 2; j++) {
        let r = 97 + j * 12 - 4 * sin(1.5 * t);
        c.strokeStyle = j ? '#986176' : '#ecb669';
        c.lineWidth = 1.5;
        c.strokeRect(-r, -r, 2 * r, 2 * r);
      }
      end();
      haze(0, 0, 530, '#040519', 0.192);
      at();
      let ready = ease(0.22, 1.45, t);
      c.globalAlpha *= ready;
      for (let dir of [-1, 1]) {
        at(0, 0, 0, dir, 1);
        let l = 505 * ready;
        path('M0 -87L' + l + ' -85L100 -84Z', '#e6b76a');
        path('M0 87L' + l + ' 85L100 84Z', '#e6b76a');
        for (let j of [-1, 1]) {
          at(0, 85 * j);
          path('M0 -8L18 0L0 8L-18 0Z', '#f9d387');
          end();
        }
        end();
      }
      end();
      lettering();
      let x = -910 + ease(0.54, 3.1, t) * 1850;
      if (x > -560 && x < 560) {
        at();
        plus();
        haze(x, -36, 126, '#f2ab5d80');
        haze(x, -35, 71, '#ffe8b9ad', 0.12);
        end();
      }
      end();
    }
    at();
    plus();
    haze(0, 0, 130 + 480 * flash, '#7f3484', flash * 0.3 + 0.008);
    c.globalAlpha = flash * 0.72;
    haze(0, 0, 293, '#fff2c3');
    haze(0, 0, 879, '#ff9d77', 0.035);
    end();
    end();
    // A real-time lake reflection under the title. Ripples propagate from the surviving seam.
    let surface = 542;
    const tmp = cached('glints', W, 412, () => {});
    tmp.getContext('2d').drawImage(can, 0, 93, W, 412, 0, 0, W, 412);
    at();
    c.globalAlpha = 0.28;
    for (let j = 0; j < 180; j += 2) {
      let k = j / 178,
        dx = sin(0.23 * j - 4.73 * t) * 17 * k + sin(0.54 * j + 6 * t) * 12 * k + hash(j) * 8;
      c.drawImage(tmp, 0, 408 - k * 398, 1280, 3, dx, surface + j, 1280, 2.15);
    }
    end();
    box(0, 535, 1280, 185, lin(0, 535, 0, 720, '#09061716', '#0907144d', '#030312'));
    for (let j = 0; j < 440; j++) {
      let q = hash(j + 8),
        x = 640 + sin(j * 5) * (74 + q * 180) * hash(j),
        y = 541 + q * 155 + 2 * sin(j + t);
      box(x, y, 2 + hash(j * 9) * 16, 0.86, j % 3 ? '#dc9ffa40' : '#05051f99');
    }
    border(0.96);
    full('#03030b', endCut);
  }

  // The breach. Depth is the distance to the lens. A wave rolls out of a narrow seam, resolves into
  // individual bodies, then spills past the two edges of the frame.
  const tau = T,
    alpha = (a) => {
      c.globalAlpha *= cl(a);
    };
  function smoke(x, y, t, h, seed, rich = false) {
    const ash = cached('soot', 216, 218, () => {
      for (let j = 0; j < 40; j++) {
        let a = j * 2.4,
          d = hash(j) ** 0.5 * 57,
          r = 18 + 26 * hash(j * 3);
        let x = 106 + d * cos(a),
          y = 107 + d * sin(a);
        let color = j % 4 ? '#21182e' : '#453449';
        haze(x, y, r, color + 'e0');
      }
      c.globalCompositeOperation = 'source-atop';
      box(0, 0, 216, 218, lin(0, 30, 100, 202, '#21102c00', '#4f282f21', '#e2754486', '#ff863c'));
    });
    if (h < 1 || t < 0) return;
    at(x, y);
    let N = rich ? 19 : 10;
    for (let i = N - 1; i >= 0; i--) {
      const n = hash(seed + 53 * i);
      let a = (t * (0.27 + n * 0.09) + i / N) % 1,
        k = 1.14 * a;
      if (t < 2.98 * a) continue;
      let d = h * (0.42 + a + hash(i) * 0.54),
        u = h * (n - 0.42) * 0.65 + h * (0.37 * k + 1.75 * a * a) + 0.2 * h * sin(5 * a + seed + 0.84 * t);
      let v = -h * (0.36 + 2.83 * k + 0.4 * n);
      at(u, v, 0.4 * sin(seed + t + i) - 0.44 * a);
      alpha(0.64 * (1 - a * a) * ease(0, 1.35, t - 2.9 * a));
      c.drawImage(ash, -d * 0.84, -d * 0.91, d * 1.71, d * 1.65);
      end();
    }
    end();
  }
  function flames(x, y, t, h, w, seed, ice = false, level = 1) {
    if (h < 0.1 || t <= 0) return;
    const z = ease(0, 0.17, t);
    const orange = ice ? '#159fe9' : '#ed4b08',
      fire = ice ? '#16fcfa' : '#ff9129',
      core = ice ? '#cdffff' : '#ffed94';
    at(x, y, 0, (w * z) / 100, (h * z) / 100);
    t += seed * 14.17;
    at();
    plus();
    haze(0, -13, 128, orange + '91', 0.83);
    haze(-7, -9, 77, fire + '70');
    end();
    for (let j = 0; j < level * 8; j++) {
      let a = hash(j + seed * 14),
        b = hash(154 + j * 3 + seed),
        k = sin(t * 6 + 28 * b),
        f = cos(t * 8 + 12 * a);
      let u = (a - 0.5) * 112,
        y = 10 + sin(t * 4 + 21 * a) * 6;
      at(
        u,
        y,
        0.13 * k,
        (0.59 + 0.98 * b) * (0.9 + 0.24 * f),
        (0.56 + 0.57 * hash(32 + j * 88 + seed)) * (1 + 0.28 * sin(t * 7 + 8 * b)) * (1 - 0.39 * abs(u / 55)),
      );
      let tx = 26 + 16 * k,
        ty = -72 - 37 * b - 7 * sin(t * 8 + 7 * a);
      path(
        'M-18 0Q-32 -23 ' +
          (-8 + 6 * k) +
          ' -44L-12 -70Q-2 -59 2 -54Q' +
          (-5 + 12 * f) +
          ' -67 ' +
          tx +
          ' ' +
          ty +
          'Q' +
          (6 + 8 * k) +
          ' -61 16 -50Q22 -37 16 -23L29 -41Q35 -9 16 -4L22 3L5 8Z',
        lin(0, ty, 0, 9, orange + '88', orange, fire, fire + '43'),
      );
      path(
        'M-13 4Q-18 -11 -12 -36L-6 -25Q-5 -42 ' + (14 + 14 * f) + ' -61Q4 -35 13 -21L15 -28Q20 -4 5 9Z',
        lin(0, -61, 0, 2, fire + 'd3', fire, core, core + '50'),
      );
      path('M-8 0Q-3 -22 ' + (3 + 7 * f) + ' -35L10 0Z', core + 'ca');
      end();
    }
    at();
    plus();
    haze(0, -15, 80, fire + '70', 0.66);
    for (let j = 0; j < 15 * level; j++) {
      let u = (t * (0.36 + 0.41 * hash(j * 5)) + hash(j + 0.3)) % 1,
        xx = 46 * u + 36 * sin(t * 0.8 + 8 * j) + 28 * sin(6 * u + j);
      alpha(1 - u * 0.9);
      oval(xx, -9 - 142 * u, 1 + hash(j), 2.4 + 2 * hash(6 * j), core, null, 1, 0.42 + 0.22 * sin(t * 3 + j));
      c.globalAlpha = 1;
    }
    end();
    end();
  }
  function stream(src, x, y, t, power, ice = false, width = 63, delay = 0.3) {
    if (power < 0.001 || t <= 0) return;
    const f = ease(0, delay, t),
      d = Math.hypot(y - src.y, x - src.x) * f,
      rr = (0.71 + 0.26 * sin(t * 14) ** 2) * power;
    const base = ice ? '#1382fa' : '#ff3a08',
      hot = ice ? '#27f2ff' : '#ff9924',
      core = ice ? '#d4fffe' : '#fffbb8';
    at(src.x, src.y, Math.atan2(y - src.y, x - src.x));
    plus();
    alpha(0.82 * power);
    haze(0, 0, 74, hot + 'e2');
    const n = 19;
    for (let j = 0; j < 16; j++) {
      let a = (hash(j) - 0.5) * 1.91,
        u = hash(j * 82 + 0.2),
        c2 = (0.2 + 0.88 * u) * (j === 0 ? 1 : 0.72 + 0.33 * sin(t * 6 + 28 * j));
      let p = [],
        q = [];
      for (let i = 0; i <= n; i++) {
        let v = i / n,
          k = 3 + width * v ** 0.7 * rr,
          h =
            a * k +
            0.32 * k * sin(v * 12 - 17 * t + j * 9) * v +
            0.12 * k * sin(v * 21 - 35 * t + 4 * j) +
            0.05 * d * sin(PI * v),
          delta = (0.72 - 0.45 * u + 0.23 * sin(11 * v - 12 * t + 7 * j)) * (j > 11 ? 0.42 : 0.81);
        let dx = d * v * (j < 4 ? 1 : c2);
        p.push([dx, h + delta * k]);
        q.unshift([dx, h - delta * k]);
      }
      path(
        'M' + p.concat(q).join('L') + 'Z',
        lin(0, 0, d, 0, j % 2 ? core + '96' : hot + 'bc', j % 3 ? hot + '67' : core + '88', base + '5c', base + '00'),
      );
    }
    for (let j = 0; j < 53; j++) {
      let u = (hash(84 * j) + t * 1.9) % 1,
        h = (hash(j * 92) - 0.5) * 2 * width * u * 1.5,
        r = 0.9 + u * 2.31;
      oval(u * d, h, r * (1 + hash(j + 21) * 3), r, j % 5 ? hot : core, null, 1, 0.17 * sin(j));
    }
    end();
  }
  function burstAt(x, y, t, r, ice = false) {
    if (t < 0 || t > 1.59) return;
    let blast = ease(0, 0.134, t) * (1 - ease(0.16, 0.85, t)),
      q = ease(0, 0.83, t);
    const color = ice ? '#32eaff' : '#ff7921',
      white = ice ? '#cefbff' : '#ffe595';
    at(x, y, 0, r / 150);
    at();
    plus();
    alpha(blast);
    haze(0, 0, 228, color);
    haze(0, 0, 108, white);
    haze(0, -9, 405, white + 'ac', 0.062);
    end();
    shock(0, 0, 4 + 193 * q, 0.16, white, (1 - q) * 0.71);
    for (let j = 0; j < 41; j++) {
      let a = j * 2.4,
        n = hash(j),
        d = (0.25 + hash(86.2 * j)) * (238 + 47 * n) * t;
      at(cos(a) * d, -19 + sin(a) * d - 109 * t + 207 * t * t, a + t * 6, 0.5 + 1.38 * n);
      alpha(1 - ease(0.42, 1.48, t));
      if (j % 3 === 0) {
        path('M-5 2L-8 -5L6 -2L9 3L2 7Z', '#160f26', color, 1.14);
      } else oval(0, 0, 6, 1.95, white);
      end();
    }
    end();
  }
  // Small gliders at the far edge of the flock. A two-part arm leads each web. The tail cords trail the wing stroke.
  function glider(t, x, y, r, a, i, indigo = false) {
    at(x, y, a, r);
    let b = sin(10.2 * t + i),
      d = sin(10.2 * t + i - 0.9),
      col = indigo ? '#352043' : '#161027';
    for (let f of [-1, 1]) {
      at(0, 0, 0, f, 1);
      let j = 10 + (i % 7),
        u = -8 + b * 9,
        tip = d * 28 - 11;
      path(
        'M0 1Q6 ' +
          (u + 1) +
          ' ' +
          j +
          ' ' +
          u +
          ' Q23 ' +
          (tip - 2) +
          ' 35 ' +
          tip +
          ' Q26 ' +
          (tip + 4) +
          ' 24 ' +
          (tip * 0.59 + 7) +
          ' Q16 ' +
          u +
          ' 13 ' +
          (u + 11) +
          ' Q8 ' +
          u +
          ' 2 9L3 16L0 11Z',
        col,
      );
      path('M1 -3L5 -10L3 -3L4 6L0 11Z', col);
      end();
    }
    ln('M0 7Q' + b * 6 + ' 15 ' + d * 4 + ' 19', col, 1.92);
    end();
  }
  function swarm(t, x, y, r, fan = 1, opacity = 1) {
    // Every launch starts at the seam, with independent flight duration, curvature, depth and flap phase.
    at();
    alpha(opacity);
    for (let i = 0; i < 148; i++) {
      let speed = 2.55 + hash(i + 9.4) * 2.5,
        delay = hash(i * 315 + 0.9) * speed;
      if (t < delay) continue;
      let v = ((t - delay) % speed) / speed,
        w = hash(9.1 * i + 2.2),
        seed = i * 8.6,
        side = i % 2 ? -1 : 1;
      let h = hash(i + 6) * 2 - 1;
      let u = 0.12 + v * 0.17 + v * v * 0.73;
      let xx = x + side * (r * (0.04 + (w * 0.29 + 0.65) * v ** 1.19) + 17 * sin(seed + t * 4) * v);
      let yy = y + h * (49 + 243 * v * fan) + sin(i + t * 2.7) * 31 * v - 54 * sin(v * PI);
      if (xx < -100 || xx > W + 100 || yy < -110 || yy > 830) continue;
      at();
      alpha(ease(0, 0.16, v) * (1 - ease(0.8, 1, v)) * (0.59 + 0.38 * w));
      glider(t, xx, yy, (u * (0.4 + 1.18 * w) * r) / 890, 0.51 * h * side + 0.26 * cos(4 * t + i), seed, i % 4 === 0);
      end();
    }
    end();
  }
  function gateway(t, x, y, size, open, spike = 1) {
    at(x, y, -0.061, size * max(0.012, open), size);
    let l = [],
      r = [];
    for (let i = 0; i < 65; i++) {
      let u = i / 64,
        y = 1002 * u - 501,
        v = cos(u * PI * 2 - PI);
      let half = pow(max(0, 1 - abs(2 * u - 1)), 1.26) * (203 + 14 * sin(i * 0.42 + t * 1.96) + hash(i) * 52) * spike;
      let m = sin(i * 0.64 + t * 0.5) * 22 + hash(3 * i) * 24 + 44 * sin(i * 0.19 + 0.63 * t);
      l.push([m - half, y]);
      r.unshift([m + half, y]);
    }
    for (let i of [8, 18, 34, 42, 55]) {
      let a = i == 18 || i == 42 ? 1 : -1,
        [xx, yy] = a > 0 ? r[64 - i] : l[i];
      at();
      alpha(0.39 + 0.19 * cos(i + 7 * t));
      lightning(xx, yy, xx + a * (110 + hash(i) * 140), yy + sin(i) * 160, 816 + i, 2.58);
      end();
    }
    let sigil = new Path2D('M' + l.concat(r).join('L') + 'Z');
    at();
    plus();
    haze(0, 0, 415, '#9031f499', 1.77);
    ln(sigil, '#941fe640', 48);
    ln(sigil, '#ea8eff66', 13);
    end();
    path(sigil, lin(-236, -2, 248, 8, '#f6c6ff', '#5824af', '#211444', '#070d29', '#150f2c', '#3b2675', '#f397fc'), '#fff8ff', 4);
    at();
    c.clip(sigil);
    for (let i = 0; i < 32; i++) {
      let v = (t * 0.26 + hash(i + 0.9)) % 1;
      at(0, 0, i * 3.3 + 0.31 * t, 0.16 + v * v * 1.68, v * 3.1 + 0.43);
      alpha(sin(v * PI) * 0.45);
      oval(-28 * sin(t + 0.91 * i), 7, 105, 127, null, i % 3 ? '#a258f968' : '#644fd5a9', 1 + v * 3);
      end();
    }
    for (let i = 0; i < 480; i++) {
      let a = hash(i + 12.9) * T + (i % 2 ? 1 : -1) * t * 0.47,
        u = (hash(3 * i) + t * 0.24) % 1,
        Y = sin(a) * u * 485,
        X = cos(a) * u * 275;
      oval(X, Y, 0.36 + u * 1.65, u * 2.5, i % 4 ? '#eec8ff' : '#6d9eff', null, 1, a + PI / 2);
    }
    haze(-2, 6, 96, '#9e72ffb7', 2);
    end();
    at();
    plus();
    ln(sigil, '#fffaffca', 2.85);
    haze(-32, -188, 190, '#b744fe66');
    haze(15, 169, 192, '#b966ff91');
    end();
    end();
  }
  function wave(t) {
    const width = ease(0.22, 1.59, t),
      impact = bell(t, 1.31, 0.14) + bell(t, 4.05, 0.23) * 0.6;
    at(
      640 + sin(52 * t) * 4 * impact,
      360 + 18 * sin(1.3 * t) + 7 * impact * sin(71 * t),
      -0.016 * cos(t * 1.86),
      1.23 - 0.035 * t,
    );
    c.translate(-640, -360);
    plate(night);
    let cx = 656 - 43 * cos(t),
      cy = 334 + 16 * cos(t * 1.2);
    gateway(t, cx, cy, 0.92, width, 1.32);
    for (let i = 0; i < 6; i++) {
      let d = t - [0.61, 1.13, 1.32, 2.82, 3.65, 4.37][i];
      if (d > 0 && d < 0.34) {
        at();
        plus();
        alpha(0.83 * (1 - ease(0.04, 0.34, d)));
        let side = i % 2 ? 1 : -1;
        lightning(
          cx + side * 213 * width,
          cy - 42 * i + 111,
          cx + side * 854,
          116 + hash(i * 4) * 443,
          i * 47 + floor(16 * d),
          2.87,
        );
        haze(cx, cy, 558, '#de8bff91');
        end();
      }
    }
    for (let j = 0; j < 3; j++) {
      let d = t - (0.94 + 0.34 * j);
      if (d > 0 && d < 1.3) shock(cx, cy, 63 + 700 * d, 0.05 + j * 0.24, '#ffbeff', 0.61 * (1 - d / 1.34));
    }
    swarm(max(0, t - 0.66), cx, cy, 903, 1.33);
    // Two families of dragons break in opposite directions through the mass.
    for (let i = 0; i < 5; i++) {
      let u = t - 1.95 - i * 0.47;
      if (u < 0) continue;
      let k = cl(u / 3),
        dir = i % 2 ? 1 : -1;
      at();
      alpha(ease(0, 0.34, u) * 0.91);
      const beast = i === 1 || i === 4 ? window.wyrm : window.drake;
      beast(
        c,
        now,
        cx + dir * (78 * u + 79 * u * u),
        cy + 88 * sin(i * 5.32) - 88 * sin(k * 3) + 92 * k * sin(i * 2.3),
        0.035 + k * k * 0.46,
        { phase: i * 9, bank: dir * (0.14 * sin(t * 3 + i)), mirror: dir === 1 },
      );
      end();
    }
    let pack = [];
    for (let i = 0; i < 31; i++) {
      let dt = t - (0.97 + hash(i + 818) * 3.1),
        u = cl(dt / (2.26 + hash(i * 3.2) * 1.96));
      if (dt <= 0 || u >= 1) continue;
      let a = i * 2.4 + 0.23,
        dist = 831 * u ** 1.54,
        r = 0.064 + 0.84 * u ** 2.17;
      pack.push([
        u,
        cx + 73 * cos(i * 14) + dist * cos(a),
        cy + sin(7 * i) * 109 + dist * sin(a) * 0.7 - 53 * sin(dt * 2),
        r,
        cos(a) * 0.87,
        sin(a) * 0.46 + 0.2 * sin(t * 3 + i),
        i * 1.77,
      ]);
    }
    for (let [u, x, y, r, turn, bank, phase] of pack.sort((a, b) => a[0] - b[0])) {
      at();
      alpha(ease(0.0, 0.13, u) * (1 - ease(0.86, 1, u)));
      fiend(c, t * (0.71 + 0.56 * hash(phase + 0.36)), x, y, r, {
        bank: bank + 0.81 * sin(phase + 2.18 * t),
        turn: turn + sin(3 * u + phase) * 0.45,
        phase,
        lunge: hash(phase + 1.2) * ease(0.09, 0.76, u),
      });
      end();
    }
    end();
    motes(t, 85, false, 1.4);
    // An outrider peels free, flares its wings and plunges over the viewer's shoulder.
    if (t > 2.3) {
      let u = ease(2.3, 4.35, t),
        d = cl((t - 4.35) / 1.38),
        k = d * d;
      let x = 623 - 130 * sin(u * PI) + 228 * k + 22 * sin(t * 5),
        y = 283 + 67 * u - 64 * sin(4 * u) + 141 * k;
      let r = 0.08 + 1.01 * u + 0.18 * d + 3.54 * k * k;
      at();
      alpha(ease(2.3, 2.89, t));
      fiend(c, t, x, y, r, {
        bank: -0.42 + 0.58 * u + 0.26 * k,
        turn: -0.81 + 0.72 * u + 0.68 * d,
        lunge: ease(3.91, 5.6, t),
        phase: 0.48,
      });
      end();
    }
    full('#0a071b', max(1 - ease(0, 0.37, t), ease(5.52, 5.8, t)));
    border(0.78);
  }
  function missile(ax, ay, bx, by, q, ice = false) {
    if (q <= 0 || q > 1) return;
    const arc = sin(q * PI),
      x = ax + (bx - ax) * q,
      y = ay + (by - ay) * q - 72 * arc;
    at(x, y, Math.atan2(by - ay - 72 * PI * cos(q), bx - ax));
    plus();
    let col = ice ? '#50fffc' : '#ff6425';
    path('M0 7Q-44 2 -135 25Q-71 0 0 -9Z', lin(-135, 0, 4, 0, col + '00', col + 'dd', '#ffffcb'));
    haze(0, 0, 33, col);
    oval(0, 0, 9, 4, '#ffffd3');
    end();
  }
  const fires = [
    [268, 316, 2.61, 86, 74, 1],
    [225, 286, 2.86, 62, 42, 1],
    [314, 355, 3.16, 64, 48, 1],
    [349, 379, 3.28, 61, 49, 1],
    [492, 493, 3.72, 62, 62, 0],
    [408, 450, 4.19, 97, 78, 0],
    [376, 413, 4.38, 72, 54, 0],
    [171, 245, 4.56, 129, 99, 0],
    [87, 224, 4.75, 81, 69, 0],
    [124, 204, 5.07, 77, 57, 0],
    [151, 126, 5.49, 103, 64, 0],
    [33, 216, 6.1, 79, 52, 0],
    [179, 202, 7.2, 141, 102, 0],
    [196, 291, 7.6, 105, 98, 0],
    [282, 331, 7.74, 86, 92, 0],
    [315, 312, 8.5, 98, 56, 0],
    [114, 343, 9.3, 42, 41, 0],
    [459, 488, 9.8, 88, 49, 0],
    [341, 401, 10.7, 71, 89, 0],
    [63, 297, 11.4, 73, 51, 0],
    [1118, 449, 11.97, 97, 71, 0],
    [1042, 510, 13.51, 65, 72, 0],
    [86, 186, 15.3, 59, 44, 0],
    [183, 153, 17.7, 113, 110, 0],
    [1001, 525, 19.29, 62, 43, 0],
    [534, 522, 19.77, 60, 53, 0],
  ];
  function strikeSite(t, arr = fires, phase = 0) {
    for (let [x, y, start, h, w, blue] of arr) {
      let d = t - start;
      if (d <= 0) continue;
      let k = ease(0, 0.4, d) * (1 - 0.27 * ease(2.5, 7.7, d)) * (1 - ease(12, 18, t) * (0.12 + 0.21 * hash(x)));
      if (phase === 0) {
        at();
        alpha(ease(0, 0.2, d));
        haze(x, y, h * 1.35, '#160f1edb');
        end();
        smoke(x, y, d, h * 0.89 * k, x + 28, true);
      } else {
        flames(x, y, d, h * k, w * k, x, blue && d < 6, 1.38);
        burstAt(x, y, d, h * 1.46, blue);
      }
    }
  }
  function water(t, horizon, long) {
    // The lake reflects the actual fire and the passing wings above it.
    let m = cached('surface', 1280, 665, () => {});
    m.getContext('2d').drawImage(can, 0, 0, 1280, 665, 0, 0, 1280, 665);
    let stop = 720 - horizon;
    at();
    alpha(0.49);
    for (let j = 0; j < stop; j += 2) {
      let f = j / stop,
        dx = (5 + 11 * f) * sin(j * 0.23 + 3 * t) + hash(j * 0.24) * 7,
        dy = 7 * f * cos(j * 2 + t * 4);
      c.drawImage(m, 0, horizon - 9 - 4.76 * j + dy, 1280, 6, dx, horizon + j, 1280, 2.3);
    }
    end();
    box(0, horizon, W, stop, lin(0, horizon, 0, 720, '#29162216', '#0e06163b', '#080415bb'));
    for (let i = 0; i < 520; i++) {
      let a = hash(i * 2 + 37),
        f = hash(i * 0.36),
        x = 1270 * f + sin(i * 3 + t * 4) * 4,
        y = horizon + a * a * stop;
      let g = long ? 1 : ease(2.55, 4.67, t);
      let col = x < 421 && g > 0 ? 'rgba(255,127,43,' + 0.43 * sin(t * 2 + i) ** 2 * g + ')' : i % 2 ? '#764fa976' : '#d391bc5e';
      box(x, y, 4 + hash(i) * 31, 1.08, col);
    }
  }
  function overLake(t, finale = false) {
    // Shared screen-space landmarks allow multiple impact waves and damage to persist between cuts.
    const time = finale ? 20.125 + t : t;
    const shake = finale ? 0.25 * (1 - ease(0, 0.68, t)) : bell(t, 2.64, 0.17) + 0.74 * bell(t, 4.62, 0.21);
    const out = finale ? ease(0.02, 3.05, t) : 0;
    at(640 + 3 * shake * sin(t * 53), 360 + 5 * shake * sin(t * 65), 0, finale ? 1.024 + 0.103 * (1 - out) : 1.01 + 0.017 * t);
    c.translate(-640, -360);
    plate(lake);
    moon(887, 176, 0.94);
    full('#140b28', finale ? 0.5 : 0.18 + 0.14 * ease(2, 5, t));
    // The missing arches and snapped parapet remain visible after the cut out of freefall.
    path(
      'M668 520L703 514L707 522L724 518L753 520L761 515L776 517L797 518L818 521L843 518L860 511L871 531L854 535L842 551L837 570L823 582L824 604H669L670 551L652 532Z',
      lin(671, 521, 838, 555, '#493964', '#5b4470', '#403159'),
    );
    haze(758, 569, 118, '#b394fb7b', 0.44);
    let open = finale ? 0.68 * (1 - ease(-0.44, 1.88, t)) : 1;
    let seam = finale ? 642 : 687;
    gateway(time, seam, finale ? 322 : 286, 0.521 + open * 0.086, open, 0.81);
    if (finale) {
      at();
      plus();
      alpha(0.06 + 0.94 * ease(0.38, 1.78, t));
      haze(seam, 322, 51, '#d75fff', 4.14);
      haze(seam, 322, 185, '#a951cf', 0.031);
      end();
    }
    swarm(5.72 + time, finale ? seam : 681, 304, 864, 0.78, finale ? 0.66 * (1 - ease(0.1, 1.82, t)) : 1);
    if (!finale) {
      for (let j = 0; j < 11; j++) {
        let u = t + 1.37 - j * 0.61;
        if (u <= 0) continue;
        let m = 0.05 + 0.042 * u,
          dir = j % 3 ? 1 : -1;
        at();
        alpha(0.79 * ease(0, 0.4, u));
        let x = 675 + dir * (31 * u + 26 * u * u),
          y = 311 + 48 * cos(j * 3.72) + 24 * u * sin(j * 3.1 + 6) + 45 * cos(0.86 * u + j);
        if (j % 4 === 0) wyrm(c, time, x, y, m, { mirror: dir > 0, phase: j * 0.5, bank: 0.18 * sin(t + j) });
        else drake(c, time, x, y, m, { mirror: dir > 0, phase: j * 0.8, bank: 0.25 * sin(t + j) });
        end();
      }
    }
    strikeSite(time);
    waterCinders(time, finale);
    strikeSite(time, fires, 1);
    if (finale) {
      // Broken slate rooflines cut through the smoke on the return to the lake.
      for (const [x, y, k] of [
        [121, 217, 0.63],
        [178, 295, 1],
        [276, 385, 0.69],
        [373, 425, 0.68],
        [460, 508, 0.51],
        [1133, 479, 0.52],
      ]) {
        at(x, y, -0.02, k);
        alpha(0.84);
        path(
          'M-36 -42L-25 -52L-16 -38L-6 -83L0 -146L5 -68L14 -50L24 -65L33 -47L39 4L-36 -3Z',
          lin(0, -116, 0, 5, '#1e1225', '#37172a', '#31122a00'),
        );
        ln('M-23 -52L-15 -39L-6 -76L0 -145', '#ff894792', 2.24);
        for (let j = -1; j <= 1; j++) lancet(j * 13, -19, 0.29, j >= 0);
        end();
      }
      at();
      alpha(0.74 * ease(0, 0.67, t));
      box(0, 0, 1280, 580, lin(0, 0, 0, 580, '#0c061abd', '#2b091f43', '#16082300'));
      end();
      at();
      plus();
      haze(175, 303, 343, '#c43e1f89');
      haze(380, 427, 195, '#ff762473');
      end();
      for (let j = 0; j < 8; j++) {
        let a = t + j * 0.41;
        glider(
          time + j,
          1230 - 256 * a + 15 * j,
          86 + 229 * hash(81 * j) + sin(2 * a + j) * 65,
          0.9 + 2.2 * hash(j + 70),
          -0.23 * j,
          j,
        );
      }
      drake(c, time, 1200 - 407 * t, 168 + 78 * cos(t * 1.8), 0.56, { phase: 2, bank: 0.2 * sin(t * 1.8) });
      wyrm(c, time, 477 + 231 * t, 372 + 68 * sin(t * 1.87), 0.31, { mirror: true, phase: 2, bank: 0.14 });
    } else {
      let u = ease(-0.16, 2.26, t),
        fly = max(0, t - 3.01);
      let x = 831 - 171 * u - 98 * fly - 255 * fly * fly,
        y = 321 - 150 * u - 11 * sin(t * 3) - 152 * fly;
      // The front sky serpent keeps its jet on the lower ward as it banks over the towers.
      let exhale = ease(1.61, 2.24, t) * (1 - ease(3.11, 3.53, t));
      let snout = wyrm(c, t, x, y, 0.21 + 0.373 * u + 0.2 * fly, {
        phase: 0.7,
        bank: 0.19 - 0.52 * u + 0.35 * ease(3.46, 4.42, t),
        breathe: exhale,
      });
      stream(snout, 268 + min(87, max(0, t - 2.61) * 107), 316 + cl((t - 2.61) * 1.29) * 62, t - 2.13, exhale, true, 46, 0.483);
      let d = ease(1.52, 4.58, t),
        exit = max(0, t - 4.68),
        heat = ease(3.31, 4.1, t) * (1 - ease(5.55, 5.97, t));
      let head = drake(
        c,
        t,
        1011 - 352 * d - 81 * exit ** 1.4,
        415 - 262 * d + 26 * sin(t * 2) - 18 * exit,
        0.122 + 0.47 * d + 0.13 * exit,
        { phase: 2.1, bank: 0.24 - 0.33 * d, breathe: heat, aim: 0.22 - 0.45 * cl((t - 4.48) * 0.96) },
      );
      stream(head, 170 - 39 * cl((t - 4.57) * 2), 248 - 83 * cl((t - 4.57) * 1.2), t - 4, heat, false, 57, 0.55);
      missile(642, 299, 492, 493, (t - 3) / 0.72);
      missile(781, 267, 408, 450, (t - 3.47) / 0.72);
      missile(544, 264, 87, 224, (t - 4.07) / 0.68);
      for (let j = 0; j < 3; j++) {
        let v = (t - 0.42 - 0.38 * j) / 2.04;
        if (v > 0 && v < 1) {
          at();
          alpha(ease(0, 0.23, v));
          fiend(c, time, 707 + 839 * v * v, 370 - 112 * sin(v * 4.91 + j) + 37 * j, (0.06 + 0.58 * v * v) * (0.84 + 0.17 * j), {
            phase: j * 3.23,
            bank: -0.34 + 0.68 * v,
            turn: 0.91,
            lunge: v,
          });
          end();
        }
      }
      for (let j = 0; j < 4; j++) {
        let q = t + 1.2 - j * 0.61;
        if (q > 0)
          fiend(c, t, 663 + 100 * sin(j * 21.3) * q - 35 * q * q, 329 + 133 * sin(q * 0.9 + j), 0.056 + 0.022 * q, {
            bank: -0.36,
            turn: -0.74,
            phase: 7 * j,
          });
      }
    }
    end();
    // The camera tracks forward by the same amount as the reflected waterline.
    water(time, Math.round(360 + 242 * (finale ? 1.024 + 0.103 * (1 - out) : 1.01 + 0.017 * t)), finale);
    motes(t, finale ? 136 : floor(ease(2.51, 4.41, t) * 101), true, 1.78);
    border(0.98);
    if (!finale) full('#0b0618', 1 - ease(-0.09, 0.21, t));
    if (finale) {
      const cut = ease(2.13, 2.92, t);
      full('#060516', cut);
      at(642, 352, 0, 1, 1);
      alpha(cut);
      plus();
      haze(0, 0, 129, '#6933af', 0.19);
      haze(0, 0, 39, '#ad6ff6', 6);
      path('M0 -477L3 -51L0 486L-2 160Z', '#e6ceff');
      end();
    }
  }
  function waterCinders(t, finale) {
    at();
    plus();
    alpha(ease(2.44, 4.47, t));
    haze(241, 341, 390, '#d5381637');
    haze(392, 488, 216, '#dc3c172a');
    end();
    if (finale) {
      for (let i = 0; i < 87; i++) {
        let q = (hash(i * 0.76) + t * 0.41) % 1;
        at(156 + q * 731, 485 - hash(i + 33) * 465 - 187 * q, i * 2 + t, 0.38 + hash(i) * 0.81);
        alpha(1 - q);
        path('M-4 -6L6 -3L0 4L-6 1Z', '#281128', '#e28752', 0.9);
        end();
      }
    }
  }

  // The bell ward is built in three depths. Each spire pivots about the masonry seam, then falls
  // with the broken voussoirs. Warm window light gives way to the light of the fires.
  function lancet(x, y, s, lit = true) {
    at(x, y, 0, s);
    path('M-17 0L-17 -56Q-16 -71 0 -89Q16 -71 17 -56L17 0Z', '#100c24', '#a28291', 1.6);
    path(
      'M-13 -5L-13 -53Q-13 -66 0 -81Q13 -65 13 -54L13 -5Z',
      lit ? lin(0, -87, 0, 0, '#75353c', '#ffae5a', '#ffe19d', '#e37d47') : '#271b34',
      '#0b0a1a',
      2,
    );
    ln('M0 -3L0 -56Q0 -61 -10 -69M0 -56Q0 -62 10 -69M-14 -29L14 -29M-14 -48L14 -48', '#2b1c32', 2.7);
    oval(0, -64, 5, 5, null, '#2a1832', 2.34);
    end();
  }
  function stoneTower(x, y, z, t, loss, variant) {
    let fall = ease(0.12, 1.71, loss),
      shake = sin(max(0, loss) * 45) * bell(loss, 0.16, 0.28);
    at(x + shake * 6, y, 0, z);
    const base = cached('keep' + variant, 280, 550, () => {
      at(140, 0);
      path(
        'M-89 0L58 0L91 11L94 516L-98 525Z',
        lin(-100, 0, 100, 0, '#21172f', '#45374d', '#67505f', '#453448', '#120c23'),
        dark,
        3,
      );
      box(21, 6, 56, 502, '#231831');
      box(23, 6, 19, 502, '#30203d');
      for (let i = 0; i < 26; i++) {
        let y = 12 + i * 19;
        ln('M-85 ' + y + 'L17 ' + (y + 3) + 'L89 ' + (y - 4), '#1f152b7a', 1.92);
        for (let j = 0; j < 4; j++) {
          box(-89 + j * 46 + 17 * (i % 2), y + 2, 2, 17, '#170d1c63');
        }
      }
      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 3; i++) lancet(-56 + i * 43, 130 + 162 * j, 0.96, i === 0 || i === 1 || j === 1);
        lancet(63, 127 + j * 162, 0.65, j % 2);
        let h = 144 + 162 * j;
        box(-101, h, 200, 14, '#121021');
        box(-98, h + 2, 122, 5, '#8e7072');
        box(24, h, 72, 6, '#482d45');
      }
      for (let u of [-87, 19, 83]) {
        at(u, 0);
        box(-7, 0, 16, 447, '#131126');
        box(-7, 0, 8, 432, '#665069');
        box(-7, 0, 2, 419, '#ad7270');
        for (let j = 0; j < 3; j++) {
          at(0, 160 * j);
          path('M-15 117L-9 14L0 -32L11 11L15 117Z', '#241a31', dark, 2.4);
          ln('M0 -31L-8 12L-12 111', '#947791', 2);
          end();
        }
        end();
      }
      box(-102, 1, 204, 11, '#130f23');
      box(-104, 0, 206, 4, '#df9877');
      for (let k = 0; k < 14; k++) box(-99 + k * 15, 9, 10, 13, k % 3 ? '#52334b' : '#251a32');
      end();
    });
    c.drawImage(base, -140, 0);
    if (loss > 0) {
      for (let j = 0; j < 38; j++) {
        let q = loss - 0.51 * hash(j);
        if (q < 0) continue;
        let dx = hash(7.61 * j) - 0.5;
        at(
          dx * (132 + q * 242),
          32 + hash(j * 61) * 20 - q * (53 + hash(j * 5) * 195) + 286 * q * q,
          q * 3 * dx,
          0.55 + hash(j) * 1.49,
        );
        path('M-12 4L-9 -7L2 -12L15 -1L7 6Z', '#302031', '#141225', 2);
        path('M-9 -7L3 -8L11 -3L0 0Z', j % 3 ? '#bb7255' : '#ff9d60');
        end();
      }
    }
    at(-72 - 69 * fall, 6 + max(0, loss - 0.47) ** 2 * 169, -1.1 * fall);
    const cap = cached('belfry' + variant, 306, 460, () => {
      at(153, 447);
      if (variant === 1) {
        // A crenellated watch bastion and the copper brazier that tops it.
        path(
          'M-87 0L-94 -49L-102 -63L-102 -99L-71 -99L-71 -74L-48 -74L-48 -97L-18 -97L-18 -77L13 -77L13 -96L47 -96L47 -74L71 -74L71 -98L101 -98L101 -68L91 -53L85 0Z',
          lin(-91, -31, 85, -62, '#593749', '#34263a', '#201a31'),
          dark,
          4,
        );
        box(-98, -64, 195, 6, '#a47a70');
        box(-97, -55, 192, 8, dark);
        for (let j = -3; j <= 3; j++) {
          at(j * 24, -47);
          path('M-7 0L7 0L4 21L-4 21Z', '#251527', dark, 2);
          ln('M-7 0L7 0', '#feb472', 2);
          end();
        }
        path(
          'M-24 -99L-47 -151L-44 -175L-32 -145L-15 -147L0 -185L13 -148L31 -145L43 -172L45 -150L22 -98Z',
          lin(0, -178, 0, -85, '#f4ad5c', '#412637', '#180e1f'),
          dark,
          3,
        );
        box(-45, -147, 91, 4, '#f5bc7a');
        box(-28, -108, 55, 5, '#cd925f');
        box(-108, -6, 215, 8, '#d49670');
        end();
        return;
      }
      if (variant === 0) {
        // Patinated domes and open archways of the temple quarter.
        box(-67, -74, 134, 74, '#311e33');
        for (let j = -1; j < 2; j++) lancet(j * 40, -3, 0.79, j !== 0);
        path(
          'M-85 -74C-89 -157 -31 -153 0 -227C29 -162 82 -174 85 -74Z',
          lin(-90, -108, 86, -108, '#91576a', '#534057', '#34283d', '#181733'),
          dark,
          4,
        );
        for (let j = -3; j <= 3; j++) ln('M0 -219Q' + j * 22 + ' -145 ' + j * 24 + ' -78', j < 0 ? '#df9f75' : '#94656a', 2);
        ln('M-90 -74L89 -74M-78 -66L78 -66M0 -195L0 -258', '#eda46c', 4);
        oval(0, -239, 8, 8, '#ffb462');
        oval(0, -276, 16, 16, null, '#c68858', 3);
        for (let j of [-1, 1]) {
          at(72 * j, 0);
          path('M-15 0L0 -126L15 0Z', lin(-13, 0, 13, 0, '#9a5557', '#161021'), dark, 2.1);
          end();
        }
        end();
        return;
      }
      for (let j of [-1, 1]) {
        at(j * 79, 0, -j * 0.029, 0.69);
        path('M-21 -4L-19 -139L0 -269L21 -143L21 2Z', lin(-22, 0, 23, 0, '#c57971', '#2a2545', '#100e22'), dark, 3);
        lancet(1, -28, 0.67);
        box(-25, -143, 51, 7, '#98666a');
        end();
      }
      path(
        'M-76 0L-70 -65L-44 -134L0 -380L43 -156L69 -67L76 0Z',
        lin(-74, -90, 70, -145, '#a46870', '#422e52', '#171331', '#0a0b20', '#37213c'),
        dark,
        3,
      );
      for (let m = -2; m <= 2; m++) ln('M0 -374L' + m * 29 + ' -10', m < 0 ? '#8c647388' : '#0d0c23', 2.4);
      for (let j = 0; j < 10; j++) {
        let y = -74 - 24 * j,
          w = 61 - j * 5.42;
        ln('M' + -w + ' ' + y + 'L0 ' + (y + 7) + 'L' + w + ' ' + y, '#0b0b1b95', 3);
      }
      box(-3, -419, 5, 92, '#3d2c40');
      oval(0, -367, 8, 8, '#ffaa56', '#462136', 2);
      path('M0 -432L7 -399L0 -391L-6 -399Z', '#ed975a', '#3f2636', 2);
      if (variant % 2) path('M2 -405L61 -416L42 -402L66 -393L2 -386Z', '#8f172f', dark, 2);
      path('M-54 1L-51 -76L-66 -74L0 -151L68 -72L51 -74L56 1Z', '#402c40', '#120c1d', 4);
      ln('M-66 -74L0 -152L66 -74', '#cc8f7f', 4.8);
      oval(0, -60, 42, 42, '#271327', '#d8976e', 3);
      oval(0, -60, 33, 33, '#ae5837', '#ffb262', 2);
      for (let j = 0; j < 10; j++) {
        at(0, -60, (T * j) / 10);
        path('M0 -32Q12 -16 0 -6Q-11 -16 0 -32', '#ffcc76', '#462035', 1.9);
        end();
      }
      oval(0, -60, 8, 8, '#ffe5a3');
      box(-102, -9, 205, 11, '#191124');
      box(-102, -11, 205, 4, '#e7a374');
      end();
    });
    c.drawImage(cap, 72 - 153, -447);
    if (variant === 1) flames(72, -151, t + 4, 69, 56, 3.23);

    end();
    end();
  }
  function raid(t) {
    const hits = [2.22, 3.53, 4.46];
    const shake = hits.map((u) => bell(t, u, 0.21)).reduce((a, b) => a + b, 0),
      roll = -0.031 + 0.041 * sin(0.98 * t) - 0.071 * ease(3.72, 5.13, t);
    at(640 + 11 * sin(62 * t) * shake, 360 + 11 * cos(56 * t) * shake, roll, 1.13);
    c.translate(-640, -360);
    // The camera tracks with the dragon, running counter to the motion of the parapets.
    plate(lake, 1.79, 0.51 - 0.44 * cl(t / 6.4), 0.39 + 0.24 * sin(t * 0.7));
    full('#250b2870');
    haze(161, 417, 761, '#ed441a69');
    haze(1018, 445, 410, '#ff662043');
    for (let j = 0; j < 8; j++) {
      let x = ((j * 243 + t * 53) % 1842) - 234;
      smoke(x, 619 + 110 * sin(j * 4), 5 + t, 91 + 27 * sin(j * 7), j * 91, true);
      flames(x, 619 + 110 * sin(j * 4), 5 + t, 84 + 61 * sin(j * 7), 135, j, false, 1.34);
    }
    for (let j = 0; j < 21; j++) {
      let xx = ((j * 165 + 89 * t) % 2187) - 390,
        b = hash(j * 5);
      stoneTower(xx, 603 - 176 * b, 0.31 + 0.19 * hash(8 * j), t, -7, j % 3);
    }
    haze(677, 563, 858, '#cf4d2e74', 0.26);
    for (let j = 0; j < 52; j++) {
      let v = hash(j + 27),
        x = ((hash(5 * j) * 3280 + 4616 - (90 + 273 * v) * t) % 1940) - 350;
      glider(1.1 * t, x, 78 + 231 * hash(j + 0.66) + 72 * sin(2 * t + j), 0.19 + v * 0.81, -0.36 + 0.39 * cos(t * 3 + j), j);
    }
    wyrm(c, t, 1208 - t * 531, 121 - 58 * sin(t * 1.49), 0.35, { bank: 0.17 * sin(t * 2.1), phase: 1 });
    for (let j = 0; j < 3; j++) {
      let x = 780 + j * 297 - 304 * t;
      drake(c, t, x, 186 + 31 * j + 34 * sin(t * 3 - j), 0.22 + 0.04 * j, { phase: j * 0.9 });
    }
    // Towers are crossed in sequence from east to west.
    const distance = t * 312;
    let ar = [];
    for (let j = 0; j < 10; j++) {
      let x = -1040 + j * 282 + distance;
      if (x < -242 || x > 1620) continue;
      let idx = 2 - j,
        hit = idx === 0 ? 2.22 : idx === 1 ? 3.53 : idx === 2 ? 4.46 : idx < 0 ? -5 : 7;
      let scale = idx === 2 ? 1.04 : idx >= 0 ? 0.78 : 0.59 + 0.19 * hash(j);
      let y = idx === 0 ? 499 : idx === 1 ? 565 : idx === 2 ? 542 : 525 + 58 * sin(j * 19.7);
      ar.push([x, y, scale, t - hit, j]);
      if (hit < 0 || t > hit) smoke(x, y, t - hit, 122 * scale, j * 2, true);
      stoneTower(x, y, scale, t, idx === 2 ? t - 4.41 : -1, idx === 2 ? 2 : idx === 0 ? 0 : idx === 1 ? 1 : (j + 1) % 3);
    }
    let breathe = ease(1.14, 1.74, t) * (1 - ease(4.84, 5.32, t));
    let go = ease(4.73, 6.68, t),
      enter = ease(-0.2, 1.46, t);
    let cx = 1188 - 315 * enter - 1565 * go ** 2 + 72 * cos(1.6 * t),
      cy = 265 + 67 * cos(t * 1.51) - 36 * enter + 63 * go;
    let jaw = drake(c, t, cx, cy, 1.06 + 0.29 * enter + 0.96 * go, {
      phase: 1.7,
      bank: -0.12 + 0.109 * sin(1.62 * t) + go * 0.4,
      breathe,
      aim: 0.66 + 0.16 * sin(2.2 * t),
    });
    let u = ease(2.37, 3.11, t),
      v = ease(3.62, 4.31, t);
    let targetX = -476 + distance - 282 * (u + v);
    let targetY = 498 + 62 * u - 38 * v;
    stream(jaw, targetX, targetY, t - 1.67, breathe, false, 93, 0.54);
    for (let [x, y, k, age, j] of ar) {
      burstAt(x, y - 21, age, 166 * k);
      if (age > 0) {
        flames(x, y, age + 0.01, k * (j < 3 ? 169 : 106), 128 * k, 3 * j, false, 1.8);
        if (age > 0.29) flames(x + 81 * k, y + 44, age - 0.29, k * 118, k * 106, 24, false, 1.15);
        at();
        plus();
        haze(x, y, 235 * k, '#fd461949');
        end();
      }
    }
    // Passing buttresses and loose timbers establish speed in the foreground.
    for (let j = 0; j < 4; j++) {
      let x = -3017 + j * 1232 + t * 633;
      if (x > -180 && x < 1660) stoneTower(x, 864 + 85 * sin(j * 7), 1.21, t, -2, j === 1 || j === 3 ? 2 : 0);
    }
    end();
    motes(t + 8, 183, true, 3.64);
    border(0.86);
    full('#ff913b', 0.24 * bell(t, 4.5, 0.21));
    full('#10091a', ease(6.06, 6.3, t) * 0.54);
  }
  function support(t) {
    for (let j = 0; j < 28; j++) {
      let a = hash(j),
        x = ((a * 2600 + t * (86 + 76 * hash(7 * j))) % 1670) - 180;
      glider(t, x, 65 + 364 * hash(j * 2.1) + 66 * sin(t * 1.97 + 4 * j), 0.36 + hash(j * 2) * 1.35, 0.32 * sin(t + j), j, true);
    }
    for (let i of [-1, 1]) {
      let x = 640 + i * (314 + 86 * sin(t * 1.87 + i)),
        y = 199 + 83 * cos(t * 2.16 - i);
      fiend(c, t * (1 + 0.16 * i), x, y, 0.45 + 0.122 * cos(2 * t + i), {
        bank: i * 0.32 + 0.52 * sin(t * 2.44),
        turn: i * 0.79,
        phase: i * 2,
        lunge: 0.48 + 0.45 * sin(t * 2.5 + i),
      });
      drake(c, t, 634 + i * (357 + 132 * sin(1.7 * t + i)), 488 + 52 * sin(t * 2.8 + i), 0.34, {
        mirror: i === 1,
        phase: i * 2.6,
        bank: 0.28 * i,
      });
      smoke(646 + i * 531, 663, t + 19, 116, 39 + i);
      flames(646 + i * 538, 664, t + 16, 166, 253, 48 * i);
    }
  }
  // The fight occupies the foreground. The invasion continues behind both shoulders.
  window.siegeSky = (t) => {
    for (let k = 0; k < 7; k++) {
      let x = k < 3 ? 27 + k * 89 : 888 + (k - 3) * 122;
      let h = 457 + 69 * sin(2.23 * k) - Math.abs(3 - k) * 21;
      smoke(x, h, t + 5, 109, k);
      flames(x, h, t + 2, 121, 136, k, false, 1.34);
    }
    for (let j = 0; j < 36; j++) {
      let a = hash(18.27 * j),
        x = ((a * 3030 + 2932 - t * (90 + 119 * hash(j))) % 2000) - 306;
      glider(t, x, 34 + 177 * hash(j * 1.3) + 39 * sin(t * 2 + j), 0.34 + hash(j * 2) * 1.05, 0.38 * sin(t + 7 * j), j);
    }
    at();
    alpha(0.66);
    if (t < 3.46) drake(c, t, 1389 - 510 * t, 154 + 59 * sin(t * 2.5), 0.35, { bank: -0.27 * sin(t * 2.3) });
    if (t > 1.61) wyrm(c, t, -364 + 529 * (t - 1.61), 172 - 92 * sin(t * 2.1), 0.4, { mirror: true, phase: 1.4 });
    end();
  };

  window.render = (t) => {
    now = t;
    c.resetTransform();
    c.save();
    c.lineCap = c.lineJoin = 'round';
    full('#080518');
    if (t < 5) lakeview(t);
    else if (t < 9) {
      fracture(c, t - 5);
      border(0.79);
    } else if (t < 14) tunnel(t - 9);
    else if (t < 19.75) wave(t - 14);
    else if (t < 25.75) overLake(t - 19.75);
    else if (t < 32) raid(t - 25.75);
    else if (t < 36.5) beast(2.17 + ((t - 32) * 7.33) / 4.5);
    else if (t < 42.125) {
      window.defy(c, t - 36.5);
      full('#d6acff', 0.37 * (1 - ease(36.5, 36.74, t)));
    } else if (t < 44) recoil((t - 42.125) * 1.18);
    else if (t < 47) overLake(t - 44, true);
    else title(t - 47);
    c.restore();
  };
})();
