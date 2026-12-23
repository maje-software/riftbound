// The drawing tools that bridge.js, defy.js and demon.js share (capture.mjs loads this first). They all draw on one canvas:
// every entry point says which with use(), also when one scene calls another. The dragons and rift.js have tools of their own
// under other names, with other colour stops in their glows.
window.filmKit = (() => {
  let g;
  const { cos, sin, PI, abs, max, min } = Math,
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
    // d: a path as text, a list of corners, or a finished Path2D
    const p = typeof d === 'string' ? new Path2D(d) : Array.isArray(d) ? new Path2D() : d;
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
  const use = (ctx) => (g = ctx);
  return {
    use,
    cos,
    sin,
    PI,
    abs,
    max,
    min,
    tau,
    clamp,
    E,
    R,
    at,
    pop,
    A,
    box,
    P,
    L,
    O,
    grad,
    glow,
    grain,
    midnight,
    ink,
    honey,
    white,
  };
})();
