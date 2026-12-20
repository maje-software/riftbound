// Boss-local particle choreography. Drawn at the rig, independent of ground warnings and damage.
const { sin, cos, PI, min, max } = Math;
const both = [-1, 1];
const tau = PI * 2;

function stroke(g, color, width) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}

// Feathers shed at the downbeat. Seraphel's Devour reverses the air current and pulls
// them into the gullet, instead of lighting up the entire arena during the inhale.
export function seraphGale(g, t, phase, inhale) {
  const speed = inhale ? 1.24 : 0.41;
  const times = t * speed;
  const tint = phase >= 3 ? '#ff7639' : '#ffc955';
  for (const s of both) {
    g.save();
    g.scale(s, 1);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + s;
      const p = (times + i * 0.385 + s * 0.2 + 1) % 1;
      const x = inhale ? (1 - p) * (348 + 52 * cos(a)) : 151 + cos(a) * 99 + 57 * p + 12 * sin(a + 7 * p);
      const y = inhale ? (1 - p) * (197 * sin(a) + 48 * sin(a + 7 * p)) : 314 * p - 153 + 39 * sin(a);
      const len = (8 + 7 * (i % 3) * 0.6) * (inhale ? 1.32 : 1);
      g.save();
      g.translate(x, y);
      g.rotate(inhale ? PI + sin(a) * 0.7 : 1.68 + 0.85 * sin(p * 6.8 + a));
      g.scale(1, (inhale ? 0.56 : 1) * (0.68 + 0.29 * sin(14 * p + a)));
      g.globalAlpha *= min(1, p * 6, (1 - p) * 3) * 0.91;
      g.beginPath();
      g.moveTo(-len, -1);
      g.quadraticCurveTo(-len * 0.43, -10, len * 0.14, -6);
      g.lineTo(len * 0.08, -3);
      g.lineTo(len * 0.3, -5);
      g.quadraticCurveTo(len * 0.96, -3, len, 0);
      g.quadraticCurveTo(-len * 0.33, 6, -len, -1);
      g.fillStyle = tint;
      g.fill();
      stroke(g, '#63384c', 1.25);
      g.beginPath();
      g.moveTo(-len * (inhale ? 3 : 1.24), 1);
      g.quadraticCurveTo(-4, -4, len * 0.88, 0);
      stroke(g, '#ffffc6', 1.8);
      g.restore();
    }
    g.restore();
  }
}

// Claw arcs follow the right paw. The Matriarch exhales wisps in slumber and
// pressure waves angled along her muzzle when she roars.
export function frostRoar(g, t, paw, open, asleep) {
  if (paw > 0 && paw < 1) {
    g.save();
    g.translate(34, 36);
    g.globalAlpha *= sin(paw * PI);
    g.rotate(1 - paw * 2.3);
    for (let i = 0; i < 3; i++) {
      const r = 43 + sin(paw * PI) * 34 + i * 10;
      g.beginPath();
      g.arc(0, 0, r, -0.15, 0.65 + sin(paw * PI) * 0.63);
      g.arc(0, 0, r + 3, 0.37, -0.19, true);
      g.fillStyle = '#e5feff';
      g.fill();
      stroke(g, '#6ecde6', 1.29);
    }
    g.restore();
  }
  if (!open && !asleep) return;
  g.save();
  g.translate(102 + 7 * open, 0);
  for (let i = 0; i < 8; i++) {
    const a = 2.4 * i;
    const p = (t * (asleep ? 0.53 : 1.87) + 0.376 * i) % 1;
    const y = (6 + 21 * p) * sin(a) - p * 8;
    const x = 4 + p * (asleep ? 31 : 85);
    g.beginPath();
    g.ellipse(x, y, 6 + 12 * p, 4 + p * 12, 0.27 * cos(a), 0, tau);
    g.fillStyle = '#d7f8ff';
    g.save();
    g.globalAlpha *= sin(PI * p) * (asleep ? 0.12 : open * 0.21);
    g.fill();
    g.restore();
    if (!asleep && i < 3) {
      g.save();
      g.globalAlpha *= sin(PI * p) * open;
      g.beginPath();
      g.ellipse(x - 17, 0, 16 + 9 * p, 17 + 43 * p, 0, -1.23, 1.23);
      stroke(g, '#c3f6ff', 3.7 - 2.5 * p);
      g.restore();
    }
  }
  g.restore();
}

// Two combers pull up beneath the Sunken Crown bosses during the cast,
// then separate into foam beads as their weapons strike.
export function saltBurst(g, t, i, m, c) {
  const h = m.wind,
    burst = m.strike;
  if (h + burst < 0.012) return;
  for (const side of both) {
    g.save();
    g.scale(side, 1);
    g.translate(12, 40);
    g.globalAlpha *= min(1, (h + burst) * 2);
    const height = 81 * h + 25 * burst;
    const edge = 53 + 31 * burst + sin(t * 8 + side) * 3;
    g.beginPath();
    g.moveTo(-8, 0);
    g.quadraticCurveTo(edge - 6, -7, edge, -height);
    g.quadraticCurveTo(edge + 11, -height - 13, edge + 14, -height - 4);
    g.bezierCurveTo(edge, -height - 7, edge + 39, 1, 0, 4);
    g.fillStyle = '#197986ce';
    g.fill();
    stroke(g, '#72eee4', 1.8);
    g.beginPath();
    g.moveTo(17, 0);
    g.quadraticCurveTo(edge + 2, -8, edge + 3, -height + 2);
    stroke(g, c, 3.1);
    for (let k = 0; k < 9; k++) {
      const p = (t * 1.64 + 0.618 * k + 0.13 * i) % 1;
      const drift = burst * (14 + 23 * cos(2 * k));
      const x = edge + 6 + sin(13 * k + side) * 8 + p * (15 + drift);
      const y = -height - p * (17 + drift) + p * p * 12;
      g.beginPath();
      g.ellipse(x, y, (1 - p) * 2.5, (1 - p) * 4.1, 0.67, 0, tau);
      g.fillStyle = k % 4 ? '#cfffe9' : c;
      g.fill();
    }
    g.restore();
  }
}
