// Cinderthane • side-on volcanic drake. All joints are functions of time, including on seek.
(() => {
  let g, t, p, b, lod;
  const { PI, sin, cos, min, max, hypot, atan2, abs, pow } = Math,
    TAU = 2 * PI;
  const sat = (x) => min(1, max(0, x)),
    mix = (x, y, q) => x + (y - x) * q,
    at = (x, y, r = 0, s = 1, h = s) => {
      g.save();
      g.translate(x, y);
      if (r) g.rotate(r);
      if (s !== 1 || h !== 1) g.scale(s, h);
    },
    end = () => g.restore();
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k],
    lerp = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
  function fill(path, col, ed, w = 1) {
    if (typeof path === 'string') path = new Path2D(path);
    else if (Array.isArray(path)) {
      let q = new Path2D();
      for (let pt of path) q.lineTo(...pt);
      if (col) q.closePath();
      path = q;
    }
    if (col) {
      g.fillStyle = col;
      g.fill(path);
    }
    if (ed) {
      g.strokeStyle = ed;
      g.lineWidth = w;
      g.stroke(path);
    }
    return path;
  }
  const line = (path, col, w) => fill(path, null, col, w);
  function dot(x, y, r, col, h = r, a = 0) {
    g.beginPath();
    g.ellipse(x, y, r, h, a, 0, TAU);
    g.fillStyle = col;
    g.fill();
  }
  function grad(x, y, u, v, ...colors) {
    let a = g.createLinearGradient(x, y, u, v);
    colors.forEach((c, i) => a.addColorStop(i / (colors.length - 1), c));
    return a;
  }
  function glow(x, y, r, col) {
    let a = g.createRadialGradient(x, y, 0, x, y, r);
    a.addColorStop(0, col);
    a.addColorStop(1, col.slice(0, 7) + '00');
    g.fillStyle = a;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const ink = '#130c1b',
    obs = '#211627',
    plum = '#402031',
    coal = '#481627',
    red = '#91212b',
    rust = '#c04029',
    rim = '#f8894c',
    hot = '#ff6c17',
    gold = '#ffbe46',
    white = '#ffffbe';
  const shell = (x, y, u, v) => grad(x, y, u, v, '#b2574d', '#662338', '#301326', '#100e1f');
  function fissure(d, w = 1, f = 0) {
    if (lod) line(d, '#f72f0f5c', 4 * w);
    line(d, f ? hot : '#ff4515', w * 1.6);
    line(d, f ? white : gold, w * 0.61);
  }
  // Branched plates sloping away from the motion.
  function scute(x, y, a, s, h = s, light = false) {
    at(x, y, a, s, h);
    fill('M-9 -1L-6 -9L3 -9L17 -6L10 0L4 7L-5 6Z', light ? red : plum, ink, 1);
    fill('M-6 -7L14 -6L3 -3L-5 3L-8 -2Z', light ? rust : '#773042');
    fill('M-6 6L3 -2L15 -6L5 6Z', ink);
    if (lod) line('M-7 -4L-5 -7L2 -8', light ? rim : '#bc5752', 0.7);
    end();
  }
  function spine(x, y, r, s, h = s) {
    at(x, y, r, s, h);
    fill('M-8 2Q-9 -12 6 -27L19 -38Q11 -19 11 -7L14 3L1 7Z', grad(1, -34, -1, 4, '#ff9651', '#87242a', '#221325'), ink, 1.6);
    fill('M16 -34L0 -8L1 5L12 2L9 -10Z', ink);
    line('M-7 0L-1 -14L14 -32', '#dd6053', 1);
    end();
  }
  function tail() {
    const q = (u) => [104 + u * 329, -2 + 23 * u + u * 57 * sin(6.8 * u - p * 0.61 - 1.6) + 10 * u * sin(11 * u - p * 0.95)];
    const r = (u) => 22 * pow(1 - u, 1.5) + 2.6;
    let top = [],
      bot = [],
      inside = [],
      seam = [];
    for (let i = 0; i <= 56; i++) {
      let u = i / 56,
        [x, y] = q(u),
        w = r(u);
      top.push([x, y - w]);
      bot.unshift([x, y + w]);
      inside.push([x, y - 0.52 * w]);
      seam.push([x, y + (0.33 + 0.17 * sin(i * 2)) * w]);
    }
    fill([...top, ...bot], grad(115, 1, 423, 0, ink, obs, '#601725', '#9e2b21'), ink, 2);
    fill([...top, ...inside.reverse()], '#813035');
    line(top, '#cd5a47', 1.2);
    fissure(seam.slice(5), 0.9);
    for (let i = 20; i > 2; i--) {
      let u = i / 21,
        [x, y] = q(u),
        w = r(u),
        a = atan2(q(u + 0.01)[1] - q(u - 0.01)[1], 6.58);
      if (i < 15) spine(x, y - w * 0.75, a + 0.41, 0.17 + (1 - u) * 0.35);
      scute(x, y - 0.19 * w, a, 0.83 - 0.21 * u, w * 0.049, true);
    }
    let [x, y] = q(0.96);
    at(x, y, atan2(q(1)[1] - q(0.94)[1], 19));
    fill('M-12 0Q10 -7 19 -23L18 -10L44 -4L18 7L19 17Q6 5 -12 3Z', grad(10, -20, 10, 13, rust, coal, obs), ink, 1.5);
    fill('M-9 1L15 -5L41 -4L15 -1Z', hot);
    line('M2 0L18 -3L30 -4', gold, 1);
    end();
  }
  function torso() {
    fill(
      'M-44 -13Q-20 -62 46 -46Q77 -38 114 -33Q156 -25 160 -7L155 12Q120 7 76 29Q32 60 -16 42Q-49 28 -44 -13Z',
      shell(26, -53, 12, 29),
      ink,
      2.3,
    );
    fill('M-40 15Q-14 47 28 31L81 8L135 8L85 25Q7 80 -40 15Z', grad(0, 13, 5, 50, '#250e20', '#67212a', '#d04b25'));
    for (let j = 0; j < 10; j++) spine(8 + j * 13, -42 + j * 1.4, 0.19 + j * 0.047, 0.91 - j * 0.047);
    for (let i = 8; i >= 0; i--) {
      const x = 34 + 10 * i,
        y = -38 + 1.44 * i;
      at(x, y, -0.12, 1, 1 - 0.038 * i);
      fill('M-8 5L17 -1L22 29L7 47L-9 58L4 29Z', grad(7, 0, 11, 49, red, plum, ink), ink);
      if (i % 3 !== 1) fissure('M13 2L16 22L9 31L10 38L-5 52', 0.84);
      if (lod) line('M-4 6L9 11L12 19', '#bd5141', 1);
      end();
    }
    for (let i = 0; i < 8; i++) scute(115 - i * 12, -18 - i * 2.3, 0.2, 0.96, 0.93, i % 3 === 1);
    fill('M-37 -9Q-15 -51 34 -37L57 -7L43 20L9 35L-22 27Z', shell(-26, -34, 13, 21), ink, 1.8);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++) scute(25 - i * 13 + j * 5, -16 + j * 11 - i, 0.26, 0.95, 0.92, j === 0);
  }
  function foot(x, y, a, s, f, back) {
    at(x, y, a, s);
    fill('M6 -9Q21 5 13 15L2 23L-15 19L-21 9L-10 3L-9 -7Z', f ? plum : shell(-20, 0, 2, 24), ink, 1.5);
    at(8, 6, 0.4 + 0.22 * sin(p));
    fill('M1 0Q20 9 9 20Q11 12 -4 10Z', f ? ink : '#b96444', ink, 1.2);
    end();
    for (let j = 2; j >= 0; j--) {
      at(-18 + 10 * j, 6 + 3 * j, -0.3 + 0.18 * j + 0.2 * sin(p * 1.4 + j * 0.34 + back), 1, 1.1 - j * 0.13);
      fill('M4 -3Q-9 -7 -13 5L-9 14Q3 16 7 8L8 -1Z', f ? obs : grad(0, -6, 0, 9, red, obs, ink), ink, 1.5);
      fill('M-10 7Q-20 15 -6 27Q-10 17 -2 10Z', f ? plum : grad(-16, 20, -4, 12, '#ffca8d', '#a35238', '#291325'), ink, 1.5);
      if (!f) line('M-13 5L-10 0L-5 -1', '#ee7049', 1);
      end();
    }
    end();
  }
  function leg(back, f) {
    const k = back ? 1 : 0;
    at(
      (back ? 102 : -7) - (f ? 22 : 0),
      back ? -5 : 5,
      (back ? -0.44 : -0.36) + (f ? 0.28 : 0) + 0.12 * sin(p - 0.47 - k) - (back ? 0.12 : 0.21) * b,
      back ? 1.01 : 0.93,
    );
    if (back) {
      fill('M22 -15Q-13 -44 -32 9Q-46 35 -16 53L14 41Q38 8 22 -15Z', f ? obs : shell(-23, -16, 12, 34), ink, 2.3);
      fill('M14 26L-26 45Q-21 60 33 69L43 61Z', f ? ink : grad(10, 36, 4, 67, red, obs, ink), ink, 1.6);
      if (!f) {
        fill('M-27 30Q-13 41 1 23L-2 32L-13 43Z', ink);
        line('M-29 27L-24 36L-17 37', rust, 1.2);
        fill('M5 -11L15 1L28 2L17 12Z', ink);
        for (let i = 0; i < 4; i++) scute(-17 + i * 8, 8 - i * 4, 0.6, 1.03, 0.98, true);
        fissure('M-28 23L-20 18L-9 23L0 21L7 11L20 7', 1.2);
        spine(28, 51, 1.19, 0.49);
      }
      at(35, 57, -0.64 + 0.2 * sin(p - 0.9 + f));
    } else {
      fill('M-12 -14Q-36 6 -20 26Q-8 45 14 47L28 39Q22 5 12 -4Z', f ? ink : shell(-21, 0, 21, 32), ink, 2);
      if (!f) {
        for (let j = 0; j < 3; j++) scute(-11 + j * 8, 5 + j * 9, 0.65, 1, 0.98, j % 2 === 0);
        spine(20, 37, 1.32, 0.58);
        fissure('M-19 13L-15 20L-9 19L0 30L17 33', 0.87);
      }
      at(16, 38, 0.66 + 0.45 * sin(p - 0.65 + f * 0.9) + 0.2 * b);
    }
    fill('M4 -10Q19 3 7 25L-3 51L-21 46Q-23 10 -11 0Z', f ? obs : shell(-16, 3, 7, 20), ink, 1.7);
    if (f) {
      line('M-9 6L-14 28L-12 34', '#743046', 1.3);
      line('M-12 22L-6 24L6 17', ink, 2);
    }
    if (!f) {
      spine(7, 16, 1.74, 0.38);
      for (let i = 0; i < 3; i++) scute(-9 - i, 10 + i * 11, 0.48, 0.86, 0.88, i === 0);
    }
    foot(-11, 43, (back ? 0.93 : -0.28) + 0.21 * sin(p - 1.4), back ? 0.96 : 1, f, k);
    end();
    end();
  }
  function neck(hx, hy) {
    const center = (u) => [-9 + u * (hx + 9), u * hy - 19 * sin(PI * u) + 7 * sin(2 * PI * u)];
    let V = (u) => {
      let [x, y] = center(u),
        r = 18 + 20 * (1 - u) * (1 - u);
      return [x, y, r];
    };
    let a = [],
      bottom = [],
      base = [],
      core = [];
    for (let j = 0; j <= 24; j++) {
      let [x, y, w] = V(j / 24);
      a.push([x, y - w]);
      bottom.unshift([x, y + w]);
      base.push([x, y + w * 0.27]);
      core.push([x, y + w * 0.51]);
    }
    fill([...a, ...bottom], grad(-33, -41, -49, 24, red, obs, ink), ink, 2);
    fill([...base, ...bottom], grad(hx, hy, 0, 17, '#602530', '#a8402e', '#381322'));
    fissure(core, 1 + b, b > 0.65);
    for (let j = 1; j <= 10; j++) {
      let u = j / 11,
        [x, y, w] = V(u),
        [a, d] = V(u - 0.02),
        ang = atan2(d - y, a - x);
      spine(x, y - w * 0.68, ang + 0.14, 0.61 + 0.31 * u);
      at(x, y, ang, 1, w / 21);
      fill('M-10 -19L13 -16L18 -7L12 2L0 13L-6 5Z', shell(-12, -17, 4, 7), ink, 1.4);
      fill('M-4 3L11 -11L14 -6L4 7L-2 8Z', ink);
      line('M-5 10L-3 15L7 20', ink, 1.2);
      if (j % 2 === 0) fissure('M8 -14L13 -8L7 -2L6 3', 0.9);
      end();
    }
    if (b > 0.02)
      glow(
        hx + 40,
        hy + 7,
        71,
        '#ff581a' +
          Math.floor(97 * b)
            .toString(16)
            .padStart(2, '0'),
      );
  }
  function horn() {
    fill(
      'M-9 -4C5 -20 28 -9 54 -28Q68 -36 74 -49Q71 -22 46 -11Q29 1 12 1L-5 12Z',
      grad(14, -24, 21, 1, '#ffad6d', '#8f413a', '#4c2a34', obs, ink),
      ink,
      2.1,
    );
    fill('M-6 1Q17 -14 39 -17L27 -10L43 -13L0 8Z', '#5a3242');
    line('M-5 -5C12 -18 29 -11 50 -25Q66 -33 72 -43', '#f4ab86', 1.4);
    for (let j = 0; j < 7; j++) {
      at(4 + 7 * j, -12 - 0.37 * j * j, -0.14 * j, 1 - 0.065 * j);
      fill('M-4 2L0 0L7 6L7 15L4 7Z', ink);
      line('M-2 0L1 0L6 4', '#cc6643', 1);
      end();
    }
  }
  function skull(open) {
    let h = 0.035 + 0.62 * open + 0.028 * sin(2 * p);
    at(-24, -26, -0.24, 0.9);
    horn();
    end();
    // Hot mouth, lower jaw pivots at the back of the cheek.
    const q = -84 * cos(h) + 6 * sin(h),
      z = 84 * sin(h) + 6 * cos(h);
    fill(
      [
        [-91, 3],
        [-54, -4],
        [-8, -2],
        [7, 14],
        [q + 6, z],
        [q, z - 6],
      ],
      grad(-40, -1, -40, z + 3, coal, '#ff6318', open > 0.5 ? white : '#912339'),
    );
    at(-3, 2, -h);
    fill('M-89 4Q-74 10 -56 2L-26 2L6 -3L10 18L-19 25L-72 20L-81 24L-90 16Z', grad(0, 1, 0, 21, rust, coal, ink), ink, 2);
    fill('M-83 6L-64 3L-29 0L0 6L-26 8L-77 10Z', open > 0.55 ? gold : '#cc3735');
    for (let i = 0; i < 8; i++) {
      at(-76 + i * 8, 7 - i * 0.5, 0, 0.71 + (i % 2) * 0.24);
      fill('M-3 0L-4 -9L4 0Z', '#fbc08c', coal, 0.8);
      end();
    }
    fill('M-34 13L-18 22L18 18L7 28L-14 27Z', red, ink);
    line('M-86 9L-81 16L-66 18L-58 15', '#e66346', 1.3);
    end();
    for (let i = 0; i < 9; i++) {
      at(-90 + i * 8, 1 - i * 0.39, 0.12, 0.61 + ((i + 1) % 3) * 0.22);
      fill('M-4 -2Q-2 8 3 11L4 -4Z', grad(0, -3, 0, 11, '#ad5e42', '#ffe7a4'), ink, 0.8);
      end();
    }
    fill(
      'M-99 3L-95 -10L-83 -16L-68 -15L-53 -28L-34 -41Q-13 -46 4 -39L11 -31L41 -29L14 -11L39 -1L9 9L29 19L3 22L-16 15L-23 3L-43 -4L-59 1L-77 1L-91 6Z',
      shell(-27, -42, -20, 8),
      ink,
      2.1,
    );
    at(-7, -29, 0.047, 1.12);
    horn();
    end();
    fill('M-99 2L-96 -13L-88 -9L-76 -13L-60 -10L-51 -6L-67 -2L-84 -3L-94 5Z', red);
    fill('M-96 -10L-104 -32L-85 -16L-81 -11Z', grad(-99, -29, -89, -10, rim, plum, ink), ink, 1.7);
    for (let j = 0; j < 3; j++) {
      at(-69 + j * 11, -13 - j * 8, 0.33, 0.36 + j * 0.07);
      spine(0, 0, 0, 1);
      end();
    }
    fill('M-94 -10L-85 -17L-66 -16L-57 -24L-43 -21L-48 -9L-75 -13L-89 -6Z', '#b93623');
    line('M-93 -10L-86 -15L-70 -14L-61 -20', rim, 1.3);
    fill('M-92 -4Q-87 -12 -78 -7L-86 -3Z', ink);
    line('M-91 -4L-85 -4L-82 -7', hot, 1.4);
    fill('M-58 -18L-47 -29L-16 -32L-3 -22L-40 -9L-48 -7Z', ink);
    fill('M-46 -5L-23 -17L9 -15L39 -22L22 -7L-19 3Z', shell(-21, -18, -20, 4), ink, 1.3);
    line('M-43 -5L-22 -15L1 -14L29 -19', rust, 1.6);
    fill('M-31 1L-10 -5L11 -4L41 -10L19 3L-5 6L-17 11Z', plum, ink, 1.4);
    fill('M-21 9L-4 6L37 4L14 16L-5 17L-12 12Z', coal, ink, 1.2);
    fissure('M-24 2L-9 -2L-5 0L19 -4', 1.2);
    fissure('M-14 10L-1 8L8 10L22 8', 1.1);
    fill('M-58 -24L-53 -34L-40 -39L-18 -52L-26 -39L4 -47L-7 -31L-40 -19Z', grad(-28, -49, -23, -20, rust, coal, ink), ink, 1.9);
    fill('M-56 -30L-37 -39L-23 -47L-34 -35L-13 -39L-29 -28L-43 -23Z', red);
    line('M-55 -29L-40 -36L-23 -48', '#dd6747', 1.2);
    fill('M-54 -22L-42 -19L-27 -23L-42 -13L-50 -14Z', hot);
    glow(-42, -18, 24, '#ff5900b3');
    fill('M-51 -20L-43 -18L-32 -21L-42 -14L-48 -15Z', white);
    glow(-42, -17, 8, '#fff385b6');
    fill('M-46 -19L-45 -13L-43 -19Z', ink);
    fissure('M-56 -9L-63 -8L-73 -11', 0.68);

    for (let i = 0; i < 4; i++) scute(-23 + i * 6, -26 - i * 2, -0.44, 0.36, 0.38, i === 2);
    fill('M-53 -9L-40 -11L-48 -7Z', '#ef6f2e');

    if (open > 0.02) {
      at();
      g.globalAlpha *= open;
      glow(-80, 17, 61, '#ff4813d1');
      glow(-81, 20, 27, '#ffb716ce');
      glow(-84, 22, 13, '#fff7a2dc');
      end();
    }
  }
  function wing(far) {
    // The wing is a chain of shoulder, elbow, wrist and five hands. The membrane trails
    // the joints. On the recovery stroke the wrist folds and the outer fingers close.
    const a = p + 0.24 * far + 0.124 * sin(p * 2),
      lift = cos(a),
      push = sin(a),
      slow = max(0, -push),
      root = [7, far ? -24 : -17],
      elbow = [72 + 15 * slow - 18 * far, -34 - 74 * cos(a + 0.24) + 9 * push],
      wrist = [-45 + slow * 52 + 24 * push - 63 * far, -43 - 152 * lift + 40 * slow * lift];
    const lead = cos(a - 0.48),
      stretch = 1 - 0.28 * slow,
      tip = [68 + 74 * push + 68 * slow - 243 * far, -29 - 176 * lead - 167 * lift + 68 * slow * lift];
    let rays = [
      tip,
      [174 + 33 * push + 33 * slow - 197 * far, -19 - 174 * lead - 105 * lift + 35 * slow * lift],
      [252 + 13 * push - 39 * slow - 163 * far, -5 - 156 * lead - 54 * lift + 19 * slow * lift],
      [276 - 11 * push - 67 * slow - 118 * far, -10 - 117 * lead - 14 * lift],
      [230 - 3 * push - 42 * slow - 75 * far, -17 - 68 * lead + 15 * lift],
      [133, -16],
      [87, -17],
      elbow,
    ];
    let sign = lift * 0.65 + lead * 0.35;
    let joint = rays.map((v, i) => {
      let k = lerp(wrist, v, i === 0 ? 0.54 : 0.62);
      k[0] -= (i === 0 ? 52 : i < 4 ? 11 : 0) * stretch;
      k[1] -= (i === 0 ? 17 : i < 4 ? 18 : 11) * cos(a - 0.16);
      return k;
    });
    // Overlapping cusps, tiny notches and serrated trailing edge.
    for (let i = 6; i >= 0; i--) {
      let u = rays[i],
        v = rays[i + 1],
        k = joint[i],
        l = joint[i + 1];
      let sag = lerp(lerp(u, v, 0.48), wrist, [0.33, 0.23, 0.265, 0.25, 0.17, 0.08, 0.03][i]);
      const skin = new Path2D();
      skin.moveTo(...wrist);
      if (i === 0) skin.quadraticCurveTo(...add(k, [-38, -12 * sign]), ...u);
      else {
        skin.lineTo(...k);
        skin.lineTo(...u);
      }
      if (i < 4) {
        let z = lerp(lerp(sag, u, 0.42), wrist, 0.12),
          r = lerp(lerp(sag, v, 0.49), wrist, 0.08);
        skin.quadraticCurveTo(...z, ...sag);
        if (i === 1 || i === 3) {
          skin.lineTo(...lerp(sag, v, 0.18));
          skin.lineTo(...lerp(lerp(sag, v, 0.24), wrist, 0.093));
          skin.lineTo(...lerp(sag, v, 0.26));
        }
        skin.quadraticCurveTo(...lerp(r, wrist, 0.08), ...v);
      } else skin.lineTo(...v);
      skin.lineTo(...l);
      skin.closePath();
      fill(
        skin,
        far
          ? grad(...wrist, ...sag, '#291126', '#61172d', '#421226', obs)
          : grad(...wrist, ...sag, '#1b1121', '#641c2c', '#ac2824', '#d94b25', '#59132a'),
        ink,
        1.6,
      );
      if (i < 5) {
        at();
        g.clip(skin);
        // Thin glowing laminae between the spars.
        let r = lerp(sag, v, 0.49);
        fill(
          [wrist, lerp(k, l, 0.13), lerp(k, r, 0.48), sag, lerp(l, r, 0.45), lerp(k, l, 0.87)],
          grad(...wrist, ...sag, '#2f102600', far ? '#82243f55' : '#ff882d33', far ? '#ff622534' : '#ff991855'),
        );
        fill([u, k, lerp(k, l, 0.23), lerp(k, u, 0.57), lerp(sag, u, 0.49)], '#2c091e65');
        fill([v, l, lerp(k, l, 0.88), lerp(l, v, 0.34), lerp(sag, v, 0.44)], '#280d2284');
        if (lod) {
          if (!far) {
            glow(...lerp(lerp(k, l, 0.5), sag, 0.19), 87, '#ff922525');
          }
          for (let n = 0; n < 9; n++) {
            const h = (n + 0.84) / 10,
              r0 = lerp(k, l, h),
              r1 = lerp(lerp(u, v, h), sag, abs(0.5 - h) * -0.96 + 0.99);
            line([wrist, r0, r1], n % 2 ? '#57102a47' : '#ff993128', 0.65 + (n % 3) * 0.4);
          }
          for (let n = 0; n < 3; n++) {
            const aa = lerp(k, l, (n + 0.64) / 3),
              bb = lerp(sag, lerp(u, v, n / 3), 0.39),
              cc = lerp(aa, bb, 0.6);
            line([lerp(wrist, aa, 0.5), aa, lerp(aa, cc, 0.41), add(cc, [4 * sign, -4]), bb], '#ffe89830', 1.1);
          }
        }
        end();
      }
      if (i > 0 && i < 5) line([wrist, k, u], far ? ink : '#381427', i === 0 ? 12 : 7 - i * 0.69);
      if (i > 0 && i < 5) fill([add(wrist, [0, -9]), add(k, [0, -3]), u, k, wrist], far ? plum : '#8f2929');
      if (!far && i > 0 && i < 5) line([wrist, k, lerp(k, u, 0.73)], '#e05b37', 1.13);
    }
    function spar(A, B, r, s) {
      let dx = B[0] - A[0],
        dy = B[1] - A[1];
      at(...A, atan2(dy, dx), hypot(dx, dy) / 100, 1);

      let bar = new Path2D();
      bar.moveTo(-8, 4);
      bar.quadraticCurveTo(-6, -r - 5, 25, -r);
      bar.quadraticCurveTo(51, -s + 2, 96, -s - 2);
      bar.quadraticCurveTo(110, -s, 101, s);
      bar.quadraticCurveTo(52, s - 4, 17, r + 4);
      bar.quadraticCurveTo(0, r + 9, -8, 4);
      fill(bar, far ? obs : grad(0, -r, 0, r, '#a34142', coal, obs, ink), ink, 1.8);
      if (!far) {
        line(
          [
            [1, -r + 1],
            [15, -r],
            [44, -s],
            [77, -s],
            [97, -s - 1],
          ],
          '#d45e43',
          1.5,
        );
        fissure(
          [
            [5, 1],
            [26, 1],
            [32, 4],
            [51, -1],
            [69, 0],
            [97, 2],
          ],
          1,
        );
        for (let i = 0; i < 4; i++) scute(12 + i * 11, -r * 0.42, 0.15, 0.7, 0.58, i === 1);
      }
      end();
    }

    fill(
      [root, elbow, [86, -21], [114, -14], [46, -6]],
      grad(...elbow, ...root, far ? plum : coal, far ? ink : red, ink),
      ink,
      1.7,
    );
    spar(root, elbow, 18, 11);
    spar(elbow, wrist, 12, 8);
    let [wx, wy] = wrist;
    dot(wx, wy, 11, ink);
    at(wx, wy, -0.35 + 0.48 * push, 0.83, 1);
    fill('M-3 9Q-27 -10 -13 -44Q-12 -18 9 -7L18 -9L10 2Z', grad(-16, -37, 6, -3, rim, red, ink), ink, 1.7);
    line('M-12 -38Q-16 -15 4 -4', '#e09059', 1.6);
    end();
    let axis = add(joint[0], [-38, -12 * sign]);

    let edge = new Path2D();
    edge.moveTo(...add(wrist, [-9, 0]));
    edge.quadraticCurveTo(...add(axis, [-4, 0]), ...tip);
    edge.quadraticCurveTo(...add(axis, [15, 0]), ...add(wrist, [10, 0]));
    fill(edge, far ? obs : coal, ink, 1.4);
    let l = new Path2D();
    l.moveTo(...add(wrist, [-8, 0]));
    l.quadraticCurveTo(...add(axis, [-5, 0]), ...tip);
    line(l, far ? '#8f4f63' : '#f89868', 1.4);
    if (!far) {
      const point = (u) => lerp(lerp(wrist, axis, u), lerp(axis, tip, u), u);
      for (let j = 0; j < 5; j++) {
        let n = 0.12 + 0.068 * j,
          aa = point(n),
          bb = point(n + 0.04),
          r = atan2(bb[1] - aa[1], bb[0] - aa[0]);
        scute(...aa, r, 0.72 - j * 0.053, 0.68 - j * 0.04, j % 2 === 1);
      }
      scute(...elbow, 0.2, 1.12, 1, true);
      spine(...elbow, 1.27, 0.58);
      scute(...wrist, -0.44, 0.97, 0.93, true);
      spine(...wrist, 0.23, 0.44);
      scute(root[0], root[1] + 5, 0.08, 1.09, 1.31, true);
    }
  }
  window.drake = (ctx, time, x, y, scale, options = {}) => {
    g = ctx;
    t = time;
    p = (t * TAU) / 1.35 + (options.phase || 0);
    b = sat(options.breathe || 0);
    lod = scale > 0.47;
    const mirrored = options.mirror ? -1 : 1,
      bank = options.bank || 0;
    at(x, y, bank, mirrored * scale, scale);
    g.lineCap = 'round';
    g.lineJoin = 'round';

    // aim is the attack bearing relative to the local horizontal; compensate for jaw opening.
    const bearing = Number.isFinite(options.aim) ? min(0.96, max(-0.26, options.aim)) : 0.84;
    const hx = -147 + (13 * b * bearing) / 0.84 + 4 * sin(p - 0.23),
      hy = -41 + (17 + 31 * bearing) * b - 7 * cos(p - 0.56) + 2 * sin(p * 1.8),
      theta = mix(-0.056, 0.27 - bearing, b) + 0.066 * sin(p - 0.63) * (1 - 0.75 * b);
    wing(1);
    leg(true, 1);
    leg(false, 1);
    tail();
    torso();
    neck(hx, hy);
    leg(true, 0);
    leg(false, 0);
    wing(0);
    at(hx, hy, theta);
    skull(b);
    end();
    end();
    const mx = -89,
      my = 6 + 19 * b,
      tx = mirrored * (hx + mx * cos(theta) - my * sin(theta)),
      ty = hy + mx * sin(theta) + my * cos(theta);
    return { x: x + (tx * cos(bank) - ty * sin(bank)) * scale, y: y + (ty * cos(bank) + tx * sin(bank)) * scale };
  };
})();
