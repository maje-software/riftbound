// Burning shield wake and contact burst. The trail ends at the simulated feet, including changes of level.
const { cos, sin, PI, max, min, hypot, atan2 } = Math;
const warm = '#fff3a0',
  fire = '#ff8a25',
  red = '#ce3513';
const sat = (x) => min(1, max(0, x));
function flare(g, x, y, r, color, power) {
  const flame = g.createRadialGradient(x, y, 0, x, y, r);
  flame.addColorStop(0, color + 'd0');
  flame.addColorStop(0.48, color + '64');
  flame.addColorStop(1, color + '00');
  g.save();
  g.globalAlpha *= power;
  g.fillStyle = flame;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
  g.restore();
}
function sliver(g, x, y, len, w, a, c) {
  const dx = cos(a),
    dy = sin(a);
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x - dx * len, y - dy * len);
  g.lineTo(x - dy * w, y + dx * w);
  g.lineTo(x + dx * len * 0.23, y + dy * len * 0.23);
  g.lineTo(x + dy * w, y - dx * w);
  g.fill();
}
function brush(g, run, a, side, start, offset, thickness, colour) {
  g.beginPath();
  const steps = 12;
  const sample = (i, k) => {
    const s = i / steps,
      drift = run * (1 - s);
    const x = run * s;
    const ripple = sin(a * 39 - drift * 0.063 + offset) * 3.7 + sin(a * 27 - drift * 0.128) * 2;
    const y = side * (start + offset + 8 * sin(PI * s) + ripple * (1 - s));
    const w = thickness * s * min(1, 7 * (1 - s)) * (0.8 + 0.2 * sin(x * 0.092 + a * 38));
    g.lineTo(x, y + k * w);
  };
  for (let i = 0; i <= steps; i++) sample(i, 1);
  for (let i = steps; i >= 0; i--) sample(i, -1);
  g.closePath();
  g.fillStyle = colour;
  g.fill();
}
export function chargeWake(g, f) {
  const { age: t, dx, dy } = f;
  const rise = (f.z || 0) - (f.endZ || 0);
  const len = hypot(dx, dy + rise);
  const age = f.finished === undefined ? 0 : sat((t - f.finished) / 0.28);
  const fade = 1 - age * age;
  const front = 1 - sat(age * 2.2);
  g.save();
  g.globalAlpha *= fade;
  g.translate(0, -21);
  g.rotate(len > 0.1 ? atan2(dy + rise, dx) : f.face);
  // Leave a window between the ribbons and the shield so the brace reads even when
  // the renderer layers a raised deck beneath the entire combat pass.
  const end = len - 18;
  if (end > 4) {
    const trail = 1 - sat((t - 0.29) * 3);
    const run = end * (1 - age * 0.62);
    g.save();
    g.translate(end - run, 0);
    const heat = g.createLinearGradient(0, 0, run, 0);
    heat.addColorStop(0, '#e9450600');
    heat.addColorStop(0.48, '#d6321655');
    heat.addColorStop(0.86, '#ff7b28bb');
    heat.addColorStop(1, '#ff7b2800');
    g.fillStyle = heat;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(run * 0.4, -14, run, -25);
    g.lineTo(run, 25);
    g.quadraticCurveTo(run * 0.4, 14, 0, 0);
    g.fill();
    for (const d of [-1, 1]) {
      brush(g, run, t, d, 6, 2, 12, red + 'c7');
      brush(g, run, t, d, 9, 1, 7, fire);
      brush(g, run, t, d, 8, 2, 2.6, warm);
      brush(g, run, t, d, 14, 6, 2.5, fire);
      brush(g, run, t, d, 16, 5, 1.1, '#fff5bc');
    }
    // Metal thrown back from the leading wave follows a ballistic arc.
    for (let i = 0; i < 23; i++) {
      const u = (i * 0.61803 + t * 2.82) % 1,
        x = run * (1 - u),
        d = i % 2 ? -1 : 1;
      const y = d * (12 + u * (18 + 12 * sin(i * 1.95))) - 13 * sin(u * PI) * cos(f.face);
      sliver(g, x, y, (6 + 7 * trail + 7 * absWave(i)) * (1 - u) + 1, 2.3 - u * 1.5, (u - 0.5) * d * 0.43, i % 3 ? fire : warm);
    }
    g.restore();
  }
  g.translate(len + 3, 0);
  g.globalAlpha *= front;
  flare(g, 21, 0, 52, '#ff7513', 0.49);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = 24 - i * 5;
      const tip = side * (32 - i * 5 + sin(t * 25) * 4);
      g.beginPath();
      g.moveTo(x + 7, 0);
      g.quadraticCurveTo(x + 2, tip * 0.8, -21 + i * 5, tip);
      g.quadraticCurveTo(x - 2, tip * 0.58, x - 5, 0);
      g.fillStyle = [red, fire, warm][i];
      g.fill();
    }
  }
  g.restore();
}
const absWave = (i) => Math.abs(sin(2.44 * i));

export function ramStrike(g, f, t) {
  const s = 1 - (1 - t) ** 3;
  g.save();
  g.translate(0, -21);
  g.rotate(f.face);
  flare(g, 0, 0, 83 * (0.4 + s), fire, 1 - t);
  // The arcs curl forward in sequence, leaving the centre readable after contact.
  for (let i = 0; i < 3; i++) {
    const a = sat((t - i * 0.071) * 1.45);
    if (!a || a >= 1) continue;
    const radius = 19 + 65 * (1 - (1 - a) ** 3) - i * 7;
    const end = 1.58 + 0.63 * s;
    g.beginPath();
    g.arc(0, 0, radius, -end, end);
    const h = max(1, radius - (1 - a) * 10);
    g.arc(0, 0, h, end, -end, true);
    g.fillStyle = [red, fire, warm][i];
    g.fill();
  }
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4,
      v = 13 + (39 + 41 * absWave(i)) * s;
    const d = (1 - t) * absWave(i) + 0.12;
    sliver(g, v * cos(a), v * sin(a), d * 31, 3.8 * d, a, i % 3 ? fire : warm);
  }
  if (t < 0.4) {
    for (let i = 0; i < 8; i++) {
      const a = i * 0.25 * PI;
      sliver(g, 0, 0, (i % 2 ? 25 : 45) * (1 - t * 2.5), 4.2, a, '#fff9d3');
    }
  }
  g.restore();
}
