// The Orison Wyrm. Its ghost and its bones follow the same travelling curve.
(() => {
  const { PI, sin, cos, atan2, min, max } = Math;
  const saturate = (x) => min(1, max(0, x)),
    smooth = (x) => ((x = saturate(x)), x * x * (3 - 2 * x)),
    rand = (i) => {
      let a = sin(i * 17.823 + 1.76) * 34421.763;
      return a - Math.floor(a);
    };
  const ink = '#05112b',
    blue = '#10204b',
    deep = '#103958',
    sea = '#11657b',
    jade = '#31bcb9',
    ice = '#8dfdf6',
    white = '#e0ffff';
  let c, T, t, detail;
  // Reuse engraved contours across every dragon. Only fixed path strings are cached.
  const contours = new Map(),
    vertebrae = new Map();
  function contour(path) {
    if (typeof path !== 'string') return path;
    let p = contours.get(path);
    if (!p) {
      p = new Path2D(path);
      contours.set(path, p);
    }
    return p;
  }
  function push(x = 0, y = 0, r = 0, s = 1, v = s) {
    c.save();
    c.translate(x, y);
    if (r) c.rotate(r);
    if (s !== 1 || v !== 1) c.scale(s, v);
  }
  const pop = () => c.restore(),
    opacity = (k) => (c.globalAlpha *= saturate(k));
  function draw(path, col, edge, w = 1) {
    const p = contour(path);
    if (col) {
      c.fillStyle = col;
      c.fill(p);
    }
    if (edge) {
      c.lineWidth = w;
      c.strokeStyle = edge;
      c.stroke(p);
    }
    return p;
  }
  const line = (d, k, w = 1) => draw(d, null, k, w);
  function grad(x, y, a, b, ...stops) {
    const l = c.createLinearGradient(x, y, a, b);
    stops.forEach((v, i) => l.addColorStop(i / (stops.length - 1), v));
    return l;
  }
  function glow(x, y, r, col, op = 1, sy = 1) {
    if (op <= 0) return;
    push(x, y, 0, 1, sy);
    opacity(op);
    const l = c.createRadialGradient(0, 0, 0, 0, 0, r);
    l.addColorStop(0, col);
    l.addColorStop(0.39, col + '88');
    l.addColorStop(1, col + '00');
    c.fillStyle = l;
    c.fillRect(-r, -r, r * 2, r * 2);
    pop();
  }
  function glint(x, y, size, col = white, r = 0) {
    push(x, y, r, size);
    draw('M0 -1L.083 -.12L.64 0L.088 .118L0 1L-.083 .118L-.64 0L-.08 -.118Z', col);
    pop();
  }
  function os(x, y, a, b) {
    return grad(x, y, a, b, '#0e1e49', '#319797', '#99f1dc', '#f9facd', '#51c9c3');
  }
  // A receding curl and its thin opposite edge describe a burning pennant.
  function strand(x, y, l, rise, swirl, width, phase, col, k = 1) {
    const path = new Path2D(),
      n = detail ? 35 : 17;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i <= n; i++) {
        const f = j ? 1 - i / n : i / n,
          a = phase - f * 7.4,
          m = sin(f * PI),
          w = width * (1 - f) * smooth(f * 6) * (0.7 + 0.2 * cos(a * 2.21) + 0.1 * sin(a * 3.4));
        const dx = x + l * f + m * swirl * 0.115 * sin(a * 1.32);
        const dy = y + rise * f + swirl * (0.6 * m * sin(a) + f * sin(a * 0.77) * 0.51 + 0.16 * m * sin(a * 1.93)) + (j ? w : -w);
        if (!j && !i) path.moveTo(dx, dy);
        else path.lineTo(dx, dy);
      }
    path.closePath();
    push();
    opacity(k);
    draw(path, col);
    pop();
  }
  function wing(far) {
    const h = sin(t * 2.17 + (far ? 0.3 : 0)),
      lift = 0.146 * h;
    push(-19, dy(-19) - 14, far ? -0.31 + lift : lift, far ? 0.64 : 1, far ? 0.98 : 0.97 - 0.14 * h);
    opacity(far ? 0.75 : 0.95);
    const q = contour(
      'M0 18Q54 -38 82 -107L118 -146L188 -184L158 -153L239 -179L316 -174L257 -144L335 -145L275 -114L357 -105Q255 -88 245 -57Q176 -88 126 -33L115 -40L99 -24Q69 -35 38 3Z',
    );
    draw(q, grad(162, -180, 158, -12, '#87fff459', '#1968a2ac', '#092152c7', '#104365f7'));
    push();
    c.clip(q);
    for (let i = 0; i < 17; i++) {
      const f = i / 17;
      strand(69, -51, 271, -124 + 75 * f, 12, 1 + rand(i) * 3, T + i * 0.54, '#79fff3', rand(8 * i) * 0.46);
    }
    draw('M71 -97L235 -185L316 -176L114 -111L251 -148L116 -82L219 -96L205 -100L58 -11Z', '#01153475');
    draw('M111 -123Q127 -69 181 -54Q127 -68 72 -18L89 -91Z', '#68ffe62e');
    pop();
    draw(
      'M3 22L-15 1L38 -65L67 -113L88 -129L119 -126L110 -107L89 -93L65 -69L76 -70L38 -34Z',
      grad(-8, -44, 47, -14, '#74f1eb', sea, ink, deep),
      ink,
      2,
    );
    draw(
      'M-6 -3L56 -76L70 -121L101 -158L89 -122L136 -150L168 -155L122 -133L106 -107L86 -115L53 -58L57 -71L5 4Z',
      grad(35, -94, 63, -67, ice, jade, deep, blue),
      ink,
      2,
    );
    draw('M73 -109L87 -131L90 -115L112 -124L91 -100Z', '#548b9b');
    line('M-3 -4L58 -84L69 -120L99 -155M82 -113L121 -141L166 -154', ice, 1.7);
    // The membrane dissolves from the trailing edge forwards.
    for (let i = 0; i < 5; i++) {
      const y = -191 + i * 29,
        fx = 258 + i * 9 + 19 * sin(T * 0.56 - i * 0.8);
      const d = new Path2D();
      d.moveTo(87, -114);
      d.quadraticCurveTo(118, -157 + i * 14, fx, y);
      d.quadraticCurveTo(130, -148 + i * 17, 89, -97);
      draw(d, grad(92, -107, fx, y, ink, sea, '#45f9edaa'));
      const link = new Path2D();
      link.moveTo(92, -113);
      link.quadraticCurveTo(121, -154 + i * 14, fx, y);
      link.quadraticCurveTo(169, -150 + i * 19, 102, -105);
      draw(link, grad(93, -115, fx, y, '#104568', '#87fff4', '#66fff54b'));
      const spoke = new Path2D();
      spoke.moveTo(89, -110);
      spoke.quadraticCurveTo(121, -155 + i * 15, fx, y);
      line(spoke, grad(90, -113, fx, y, ink, deep, '#11375400'), 4);
      line(spoke, grad(90, -113, fx, y, '#66dee2', ice, '#69ffff5c'), 1.4);
      strand(fx - 39, y + 4, 98 + 9 * i, -17, 13, 2.9, T + i * 0.37, ice, 0.72 - i * 0.093);
    }
    for (let i = 0; i < 7; i++)
      strand(
        96 + i * 12,
        -122 + i * 2,
        229,
        -53 + i * 10,
        12 + 4 * i,
        5 + rand(i) * 9,
        T * 0.9 + i * 0.73,
        grad(109, 0, 330, 0, '#5afff55c', '#1fd7ee39', '#8cfff500'),
      );
    draw('M67 -103L112 -118Q169 -72 241 -58Q128 -71 86 -99L52 -45Z', grad(70, -97, 209, -73, '#08375c', '#0b3569', '#22c7d27d'));
    draw('M28 -14L54 -71L74 -75L64 -59L101 -66L85 -47L52 -39Z', grad(35, -36, 83, -53, ink, blue, sea), ink, 1);
    line(
      'M21 -16L54 -58L81 -69L64 -52L104 -67M56 -45L82 -50M22 -38L55 -76L44 -55L87 -107M74 -98Q161 -67 202 -65',
      '#47d6d8',
      1.3,
    );
    for (let j = 0; j < 6; j++) glint(68 + 21 * j, -105 + 23 * sin(0.37 * j) + 3 * sin(T * 0.75 + j), j % 2 ? 3 : 5, ice, 0.45);
    draw('M82 -117L88 -134L93 -116L107 -117L95 -106L91 -94L81 -104L70 -98Z', os(75, -103, 97, -125), ink, 1.4);
    glint(89, -115, 9);
    pop();
  }
  // Undulation is expressed in the vertebra's moving frame. A second,
  // shorter wave travels along the very end of the tail.
  function dy(x) {
    const n = smooth(-x / 180),
      h = smooth(x / 371);
    return (
      -54 * n +
      8 * (1 - n) * sin(t * 2.6 - x * 0.021) +
      10 * n * sin(t * 2.5 + 0.5) +
      h * (47 * sin(t * 2.83 - x * 0.018) + 15 * sin(t * 3.75 - x * 0.031)) -
      22 * sin(-x * 0.019) * sin(n * PI)
    );
  }
  function rad(x) {
    const n = smooth((-x - 25) / 111);
    return (
      (44 - 25 * n + 4 * smooth((-x - 159) / 51)) *
      (1 - 0.54 * smooth((x - 5) / 198) - 0.28 * smooth((x - 152) / 220) - 0.18 * smooth((x - 368) / 108))
    );
  }
  function frame(x) {
    let p = vertebrae.get(x);
    if (!p) {
      p = [x, dy(x), atan2(dy(x + 2) - dy(x - 2), 4), rad(x)];
      vertebrae.set(x, p);
    }
    return p;
  }
  function section(x, h) {
    const [a, b, q, r] = frame(x);
    return [a - sin(q) * h * r, b + cos(q) * h * r];
  }
  function spine(lo, hi, top, base) {
    const p = new Path2D(),
      n = Math.ceil((hi - lo) / (detail ? 5 : 9));
    for (let j = 0; j < 2; j++)
      for (let i = 0; i <= n; i++) {
        const [x, y] = section(lo + (hi - lo) * (j ? 1 - i / n : i / n), j ? base : top);
        if (!(i + j)) p.moveTo(x, y);
        else p.lineTo(x, y);
      }
    p.closePath();
    return p;
  }
  function trail() {
    for (let i = 0; i < 10; i++) {
      const f = i * 0.1,
        x = 234 + i * 23,
        y = dy(x),
        s = rand(i + 82) - 0.5;
      strand(
        x,
        y,
        274 + s * 145,
        (i - 5) * 10,
        31 + f * 32,
        33 - i * 2.85,
        T * 0.74 + s * 2,
        grad(x, y, x + 280, y, '#50eddde3', '#20b2e1a1', '#53eed000'),
        0.5,
      );
      strand(x, y, 242 + s * 135, (i - 5) * 10, 31 + f * 32, 4, T * 0.74 + s * 2, grad(x, y, x + 280, y, ice, '#8bfdfb00'), 0.74);
    }
    const [x, y, r] = frame(412);
    push(x, y, r * 0.73);
    draw(
      'M-17 -11Q21 -4 58 -34L45 -12Q76 -14 101 -38L60 -3Q69 -1 103 -11Q87 6 42 12L63 32Q38 23 20 13L-12 13L8 4Z',
      grad(12, 0, 90, 6, '#053551', jade, '#a6fff684'),
      ice,
      1.4,
    );
    draw('M-12 -7L27 -8L50 -21L34 -5L65 -13L37 0L58 4L22 7L40 16L8 6Z', blue);
    line('M0 -5L36 0L74 -7M3 5L26 1', ice, 1.5);
    pop();
  }
  function fins() {
    for (let i = 0; i < 28; i++) {
      let a = -157 + i * 20.4,
        [x, y, r, w] = frame(a),
        power = 1 + sin(i * 0.75 - T) * 0.19;
      const s = powRadius(w);
      push(x, y, r * 0.64, s);
      const dy = (-0.67 * w) / s,
        up = -(24 + 30 * rand(i)) * power;
      strand(0, dy, 111 + rand(i) * 65, up, 20, 17, T * 0.8 - i * 0.43, grad(0, dy, 135, up, sea, '#24feca89', '#68fafd00'));
      strand(0, dy, 84 + rand(i) * 44, up, 17, 3, T * 0.8 - i * 0.43, ice, 0.58);
      draw('M-11 0L-4 -23L9 -43L52 -69L34 -43L38 -46L22 -13L17 0Z', grad(40, -62, 17, -7, ice, sea, ink), ink, 1.4);
      draw('M-5 -17L11 -42L51 -67L21 -42L24 -42Z', '#bcfff1b5');
      line('M0 -28L10 -43L53 -70', ice, 1.6);
      pop();
    }
  }
  function powRadius(w) {
    return 0.12 + 0.88 * Math.pow(max(0, w / 44), 0.77);
  }
  function torso() {
    draw(spine(-225, 477, -1, 1), grad(0, -50, -10, 61, '#12476b', '#08193d', '#26366f', '#185277'), ink, 3);
    draw(spine(-222, 458, 0.44, 0.995), grad(-200, 0, 457, 0, deep, '#26bbc5', '#217d99'), ice, 1.2);
    draw(spine(-227, 444, 0.5, 0.88), '#111939b5');
    draw(spine(-221, 468, -0.79, -0.45), '#246a8f9e');
    draw(spine(-213, 473, -0.26, 0.57), grad(-210, 0, 457, 0, '#1c91c7', '#45f4ee', '#0f4e71', '#26ccdf'));
    draw(spine(-208, 462, -0.06, 0.33), '#bcffed85');
    draw(spine(-213, 459, -0.08, 0.02), '#edfff9e1');
    glow(18, 3, 155, '#00ffff', 0.54, 0.52);
    for (let i = 0; i < 9; i++) strand(-190 + i * 52, dy(-190 + i * 52) + 7, 76, -12, 14, 6, T + i * 0.46, white, 0.4);
    // Scutes and floating ribs; bone on the outside, aether beneath.
    for (let i = 0; i < 42; i++) {
      const a = 427 - i * 15,
        [x, y, r, w] = frame(a),
        k = powRadius(w),
        rib = a > -96 && a < 164;
      push(x, y, r, 1, k);
      if (rib) {
        draw(
          'M-8 -32Q-28 -14 -9 13Q4 30 -2 40Q14 29 4 15Q-14 -12 8 -31Z',
          grad(-13, -5, 9, -12, '#4d93a1', '#7fbcbb', '#c4ecce', white),
          '#0d304d',
          1.5,
        );
        draw('M-10 -16Q-16 1 -4 15Q-7 4 -10 4L-8 1L-11 -2L-9 -9Z', blue);
        line('M-13 -6Q-16 5 -3 21M4 15Q12 27 0 38', '#bbfffd', 1.8);
        draw('M-6 -9L-1 -17L-2 -9L2 -2L-4 -3Z', blue);
      } else {
        draw(
          'M-13 -23L-1 -2L21 -8L9 4L9 16L5 28L11 30L14 38L-2 27L-4 9L-13 -9Z',
          grad(4, -22, 1, 37, blue, deep, jade, sea),
          ink,
          1.7,
        );
        line('M-3 2L13 -4L3 6L9 18M4 26L12 34', jade, 1.3);
      }
      draw(
        'M-16 -34L-13 -46L5 -45L17 -40L44 -44L29 -31L21 -16L5 -21L7 -14L-13 -21Z',
        grad(-3, -43, -4, -18, jade, deep, blue),
        ink,
        1.6,
      );
      draw('M-14 -42L-1 -44L17 -39L38 -44L14 -32Z', i % 3 ? '#4199a8' : '#71c4c2');
      line('M-13 -45L4 -46L21 -41L34 -44', '#90dee6', 1.3);
      if (detail) {
        draw('M-1 -39L12 -35L26 -35L16 -31L13 -26L4 -27Z', '#06445d7e');
        line('M-3 -27L7 -30L12 -27M13 -17L20 -19', '#449aa7', 1.4);
        line('M-4 -30L-4 -27M-9 -32L-8 -29', ice, 1);
      }
      pop();
    }
  }
  function legs(hind, far) {
    const x = (hind ? 144 : -30) + (far ? (hind ? -21 : 9) : 0),
      a = t * 2.9 + hind * 1.85 + far * 0.94,
      k = (hind ? 0.7 : 1) * (far ? 0.84 : 1);
    push(x, dy(x) + 9, (hind ? -0.63 : -0.03) + sin(a) * 0.133 - (far ? (hind ? 0.41 : 0.58) : 0), k);
    if (far) opacity(0.72);
    const metal = grad(-15, 2, 62, 54, ice, deep, ink, sea, ink);
    draw('M-18 -6L11 -7L30 17L47 54L70 61L51 65L64 92L42 82L18 69L-14 33L-20 18Z', metal, ink, 3);
    draw('M-10 23L8 31L17 29L30 53L21 62L17 54Z', sea);
    line('M-15 21L-13 30L22 66M35 39L45 54L69 61', ice, 2);
    draw(
      'M-24 -21Q-19 -39 14 -30L38 -34L20 -17L48 -6Q39 4 28 8L42 28L8 19L-11 21Q-27 12 -24 -21Z',
      grad(-16, -26, 14, 21, jade, deep, ink, blue),
      ink,
      2,
    );
    draw('M-21 -20L0 -31L18 -24L11 -16L-4 -20L-17 -11L-12 -3L-21 7Z', jade);
    draw('M-13 -14Q5 -21 25 7Q13 6 11 14Q-13 16 -16 -4Z', ink, sea, 1.5);
    draw('M-17 -12L7 -4L16 12L19 8L29 14L24 1L5 -5Z', sea);
    line('M-15 -8Q-20 10 14 14L5 8M-15 -19L-7 -23L8 -21M1 -15L22 -6M26 -3L31 -3', jade, 1.2);
    draw('M-9 -8Q-2 -6 6 3L-3 4Z', ice);
    line('M-7 1L-5 6M-11 -2L-8 5', jade, 1.3);
    draw('M-13 17L-8 29L-2 21L7 54L11 42L21 61L3 30L2 36L-5 27Z', deep);
    line('M-11 17L-9 25L-4 20L4 36M8 39L16 52', jade, 1.5);
    for (let j = 0; j < 3; j++)
      strand(22 + j * 6, 9 + j * 17, 108, -13, 22, 6 - j, T + 2 * j, grad(22, 9, 134, 0, '#32c4ca8f', '#47ebff00'));
    push(31, 60, 0.34 * sin(a + 0.84) + 0.12);
    draw('M-11 -7L10 -9L28 -6L15 5L11 20L-35 46L-51 31L-24 18Z', grad(-8, 7, 6, 31, sea, ink, blue, sea), ink, 2.5);
    draw('M14 -9L35 -6L14 -2L7 11L13 17L1 17L-7 24L-24 31L-40 31Z', sea);
    line('M15 -6L35 -7M-30 27L0 15L8 3M-18 30L14 19M-47 30L-21 15L-8 -7', ice, 1.5);
    push(-44, 37, 0.24 * sin(a * 1.6));
    draw('M-20 -6L5 -14L19 -3L5 15L-11 16L-24 7Z', grad(0, -11, 3, 16, jade, deep, ink), ink, 2);
    for (let j = 0; j < 4; j++) {
      push(-18 + j * 8, j == 3 ? -8 : j * 5, -0.19 * j + 0.23 * sin(a + j));
      draw('M5 -4L-10 -7L-24 0Q-38 20 -8 31Q-23 24 -19 12L-11 5L4 7Z', grad(-13, -5, -18, 19, sea, blue, ice), ink, 2);
      line('M-9 -6L-23 0Q-31 14 -24 22', ice, 1.4);
      pop();
    }
    pop();
    pop();
    pop();
  }
  function antler(far) {
    push(far ? -35 : -8, far ? -26 : -32, far ? -0.34 : -0.026, far ? 0.81 : 1);
    if (far) opacity(0.87);
    const h =
      'M-22 13L-9 -10L16 -26L33 -35Q24 -42 14 -86L34 -57L39 -51L48 -73L50 -97L59 -74L56 -47L79 -55L103 -75L99 -97L106 -121L111 -95L116 -85L129 -105L132 -127L141 -102L134 -86L159 -96L185 -123Q173 -81 122 -64L98 -45Q157 -51 193 -72L176 -54L151 -43L163 -41L201 -46L165 -31L130 -32L73 -28L46 -17L30 2L11 10L-2 27Z';
    draw(h, grad(91, -110, 106, -8, white, jade, sea, deep, ink), ink, 2);
    draw(
      'M-14 10L-5 -8L14 -22L42 -35L25 -62L48 -43L56 -62L54 -40L87 -54L110 -72L107 -92L115 -78L136 -105L134 -94L125 -76L157 -87L173 -99L148 -76L118 -65L84 -44L124 -45L92 -36L65 -35L26 -26Z',
      grad(26, -51, 137, -96, sea, jade, ice),
    );
    draw('M41 -15L72 -33L114 -36L85 -30L51 -26L16 -7L-6 -2Z', '#0a425b');
    line(
      'M-12 -6L30 -34L15 -83M56 -47L79 -55L103 -75L99 -96L106 -121M132 -126L141 -101M133 -86L157 -96L183 -120M49 -92L51 -67L42 -49M104 -46L158 -56L192 -73M163 -41L198 -45',
      ice,
      1.9,
    );
    line('M64 -38L99 -56L115 -70M101 -64L112 -76L122 -79M29 -24L47 -34L51 -28', '#89eaf4', 1.5);
    line('M50 -19L22 1L-2 15M130 -32L170 -31L200 -45M116 -49L153 -57L186 -70M81 -32L117 -36', '#5fc8cd', 1.2);
    draw('M11 -24L28 -34L32 -25L24 -19L40 -18L38 -13L32 -8L17 -16L8 -13Z', sea);
    line('M11 -23L19 -19L21 -12L32 -8M24 -31L27 -22L39 -15M3 -21L15 -13L16 -4M1 -14L11 -10', ice, 1.3);
    if (!far) glint(143, -93, 9 + 3 * sin(T), ice, 0.4);
    pop();
  }
  function skull(b) {
    // Far crown, hair and ears
    for (let j = 0; j < 8; j++) {
      strand(
        6,
        10 - j * 6,
        143 + 90 * rand(j),
        18 - j * 14,
        24 + 16 * rand(j),
        19 + 9 * rand(j + 2),
        T * 0.83 - j * 0.4,
        grad(3, 0, 205, 0, '#26cadbbc', '#16adc775', '#42f3df00'),
      );
      strand(15, 13 - j * 6, 114 + 65 * rand(j), 18 - j * 14, 24 + 16 * rand(j), 2, T * 0.83 - j * 0.4, ice, 0.7);
    }
    antler(true);
    draw('M-14 -1Q106 -53 135 -17Q58 -42 -14 23Z', grad(0, 0, 127, -23, '#024564', '#03455dbe', '#21c8e500'));
    for (let j = 0; j < 3; j++) {
      strand(
        11,
        1 - j * 9,
        114 + 34 * rand(j),
        2 - j * 17,
        17,
        13 + 3 * j,
        T * 0.83 - j * 0.45,
        grad(11, 0, 115, 0, '#052150dd', '#13497dab', '#24abed00'),
      );
      strand(14, 2 - j * 9, 111 + 34 * rand(j), -j * 15, 17, 1.5, T * 0.83 - j * 0.45, white, 0.54);
    }
    // Throat. Lower teeth follow the mandible rather than deforming with it.
    draw('M-100 9L-64 -7L-15 -15L1 26L-17 30L-43 20L-51 13L-78 9Z', ink);
    push(-10, 10, -b * 0.59, 1);
    draw(
      'M-91 -1L-76 1L-68 -3L-43 1L-19 -11L-4 -7L12 -1L6 19L-30 24L-57 15L-79 16L-91 9Z',
      grad(-2, -7, -5, 22, ink, deep, sea, ice),
      ink,
      2.6,
    );
    draw('M-73 5L-48 5L-20 -10L-1 1L-18 10Z', blue);
    draw(
      'M-87 9L-78 16L-56 13L-29 21L-10 20L-23 31L-23 24L-42 41L-38 24L-69 33L-63 17L-84 21Z',
      grad(-60, 19, -57, 37, sea, blue),
      ink,
      1.7,
    );
    line('M-88 8L-79 14L-53 13L-29 23M-85 1L-52 2L-18 -6', ice, 1.4);
    for (let j = 0; j < 7; j++) {
      const a = -80 + j * 9;
      push(a, j < 4 ? 2 : 2 - (j - 3) * 2, 0.04);
      draw('M-4 1Q-6 -7 -5 -13Q-2 -6 4 0Z', os(0, 1, 0, -10), ink, 0.8);
      pop();
    }
    pop();
    for (let j = 0; j < 8; j++) {
      push(-86 + j * 8.5, j < 4 ? 8 : 8 - (j - 3) * 3, -0.31, j === 1 || j === 6 ? 1.39 : 0.76);
      draw('M-5 1L-1 -4L5 -1Q5 12 -7 20Q-2 10 -5 1Z', grad(0, 0, 3, 16, jade, white, ice), ink, 1.3);
      pop();
    }
    if (b > 0) {
      glow(-70, 15 + 28 * b, 53, '#1cfaee', b);
      glow(-85, 14 + 21 * b, 26, '#e1ffff', b);
    }
    // Crest and swept cheek blades
    const face =
      'M-111 3L-110 -14L-105 -18L-103 -31L-95 -21L-76 -21L-64 -31L-56 -49L-37 -54L-18 -46L9 -57L0 -41L30 -42L17 -28L41 -18L18 2L13 28L-2 48L-11 23L-17 44L-33 20L-25 9L-49 11L-66 6L-85 9L-99 4L-106 12Z';
    draw(face, grad(-58, -49, -33, 33, ice, sea, blue, ink, deep), ink, 3);
    draw(
      'M-109 -12L-97 -9L-75 -14L-63 -19L-55 -37L-31 -45L-44 -51L-58 -47L-65 -29L-76 -21L-94 -21L-102 -29L-101 -14Z',
      os(-78, -9, -93, -31),
    );
    draw('M-97 -15L-88 -17L-93 -10L-104 -6Z', ink);
    draw('M-110 -3L-102 -4L-98 3L-106 8Z', sea);
    line('M-108 4L-109 -13L-102 -17L-104 -29M-96 -21L-78 -20L-66 -30L-56 -47L-41 -53', ice, 2.4);
    line('M-99 2Q-86 5 -80 1L-65 4L-50 7L-27 0', jade, 2.3);
    draw('M-71 -14L-55 -33L-36 -38L-48 -23L-42 -10L-52 0L-47 -10L-52 -14L-69 1L-57 -14Z', '#227289');
    draw('M-44 -37L-16 -39L18 -17L4 -2L-13 -1L-35 -9L-48 -16L-56 -26Z', ink);
    draw('M-58 -28L-53 -39L-37 -47L-26 -44L-4 -49L-19 -34L-33 -31L-48 -23Z', grad(-42, -46, -38, -26, jade, deep, ink), ink, 1.7);
    line('M-55 -35L-40 -44L-24 -41L-10 -45M-56 -30L-51 -23L-39 -28', ice, 1.6);
    draw(
      'M-31 -10L-7 -19L41 -32L21 -8L54 -10L17 14L27 18L0 30L7 44L-17 25L-21 10L-13 35L-31 18L-22 0Z',
      grad(-6, -13, 12, 31, sea, blue, ink, deep),
      ink,
      2,
    );
    draw('M-29 -11L-7 -17L40 -31L-8 -5L-11 4L3 -1L42 -6L28 0L8 3L-10 18L-16 7L-14 -5Z', sea);
    line('M-29 -11L-10 -17L41 -32L21 -8L51 -10M-19 -9L-10 -7L6 -16M9 7L26 3M-22 10L-17 24L5 42', ice, 1.5);
    draw('M-50 -5L-29 -1L-21 -4L-33 8L-42 5L-26 4L-39 -2Z', jade);
    if (detail) line('M-84 -7L-80 -9M-78 -8L-74 -11M-89 -5L-88 -4M-72 -16L-67 -20L-69 -15M-28 10L-25 16M-12 12L-1 5', ice, 1.1);
    // A flaring eye under a bone visor
    draw('M-48 -20L-16 -31L-24 -18L-39 -13Z', jade);
    draw('M-47 -20L-20 -28Q-31 -9 -47 -20Z', white);
    glow(-34, -20, 25, '#22ffdf', 0.77, 0.83);
    glint(-33, -20, 12 + 3 * sin(T), white, 0.21);
    line('M-33 -23L-33 -17', ink, 1.4);
    antler(false);
    draw('M-30 -35L-8 -54L20 -53L1 -32L-7 -20L-19 -13L-16 -34Z', grad(1, -55, -19, -19, ice, deep, blue), ink, 1.8);
    draw('M-23 -37L-5 -49L-9 -40L-15 -33Z', jade);
    line('M-31 -36L-8 -54L9 -53L-9 -24L-17 -16', ice, 1.6);
    // Twin whiskers, streamed behind rather than hanging down.
    for (let j = 0; j < 2; j++) {
      const u = 9 * sin(t * 4 + j * 0.8),
        v = 14 * cos(t * 3.4 + j);
      const p = new Path2D();
      p.moveTo(-20 + j * 5, 10 + j * 7);
      p.bezierCurveTo(11, 89 + u, 72, 29 + v, 102, 71 + u);
      p.bezierCurveTo(134, 104 + u, 146, 94 + v, 179 + 18 * j, 71 + v);
      line(p, ink, 4);
      line(p, j ? jade : ice, 1.9);
      glint(179 + 18 * j, 71 + v, 6, j ? jade : ice, 0.5);
    }
  }
  window.wyrm = (ctx, seconds, x, y, scale = 1, options = {}) => {
    c = ctx;
    vertebrae.clear();
    const { phase = 0, bank = 0, mirror = false, breathe = 0 } = options,
      dir = mirror ? -1 : 1,
      b = saturate(breathe);
    t = seconds + phase / 2.83;
    T = 5.5 * t;
    detail = scale > 0.52;
    push(x, y, bank, scale * dir, scale); // turned first, then mirrored, as in drake.js: bank means the same for both
    c.lineJoin = 'round';
    c.lineCap = 'round';
    glow(56, -21, 372, '#0cffed', 0.25, 0.47);
    trail();
    wing(true);
    wing(false);
    legs(true, true);
    legs(false, true);
    fins();
    torso();
    legs(true, false);
    legs(false, false);
    glow(15, 0, 126, '#29f6f9', 0.32 + 0.09 * sin(T), 0.39);
    glow(-175, -60, 120, '#17dceb', 0.12);
    for (let i = 0; i < 9; i++) glint(8 + i * 14, dy(i * 14) + 12 * sin(i - T * 0.71), 0.7 + 1.2 * rand(i), white);
    const hx = -205,
      hy = dy(hx) + 7 * b,
      ar = 0.06 * sin(t * 2.52) - 0.08 * b;
    push(hx, hy, ar);
    skull(b);
    pop();
    // Detached motes have independent velocities.
    for (let j = 0; j < (detail ? 68 : 27); j++) {
      const s = (rand(j + 9) + seconds * (0.21 + rand(j) * 0.29)) % 1,
        q = s * 715 - 137;
      const z = dy(min(q, 461)) + (rand(j * 92) - 0.5) * 162 + 20 * sin(T * 0.54 + s * 12 + j);
      push(q, z);
      opacity(sin(s * PI) * (0.47 + 0.41 * sin(T + j)));
      glint(0, 0, j % 9 ? 1 + 3 * rand(j) : 9, j % 3 ? ice : white, 0.3);
      pop();
    }
    pop();
    const mx = -103 + 9 * b,
      my = 7 + 24 * b;
    const u = hx + mx * cos(ar) - my * sin(ar),
      v = hy + mx * sin(ar) + my * cos(ar);
    return { x: x + scale * (dir * u * cos(bank) - v * sin(bank)), y: y + scale * (dir * u * sin(bank) + v * cos(bank)) };
  };
})();
