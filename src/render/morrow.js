// A pair of moon moths, with lanterns caught in the ribs of their wings. Larger hunters carry two false eyes.
import { ctx as g } from './canvas.js';

function arc(x, y, w, h, fill, tilt = 0) {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, w, h, tilt, 0, 2 * Math.PI);
  g.fill();
}
function stroke(color, width = 1.6) {
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
}
function feather(i, t, color, edge) {
  g.save();
  g.rotate(i * 0.56 - 0.26 + 0.13 * Math.sin(t * 6 + i));
  g.beginPath();
  g.moveTo(0, 3);
  g.bezierCurveTo(12, -17, 31, -25, 57, -21);
  g.quadraticCurveTo(39, -15, 46, -3);
  g.quadraticCurveTo(33, -3, 35, 8);
  g.quadraticCurveTo(23, 4, 24, 14);
  g.quadraticCurveTo(12, 15, 0, 3);
  g.fillStyle = color;
  g.fill();
  stroke('#1e1835', 3);
  g.beginPath();
  g.moveTo(2, 0);
  g.quadraticCurveTo(18, -18, 53, -20);
  stroke(edge, 1.9);
  for (let k = 0; k < 3; k++) {
    g.beginPath();
    g.moveTo(42 - k * 10, -5 + k * 6);
    g.quadraticCurveTo(14, -11, 4, 1);
    stroke(edge + '99', 1);
    arc(41 - k * 10, -5 + k * 6, 2.3, 1.5, edge, -0.55);
  }
  g.restore();
}
export function drawMorrow(style, t, hit, act) {
  const big = style === 'moon';
  const edge = act ? '#ffb645' : big ? '#eed599' : '#c1ffff';
  const glow = act ? '#fff1a8' : big ? '#8bfafa' : '#8cf68a';
  const bob = Math.sin(t * 5);
  g.save();
  g.translate(0, -37 + 4 * bob - (act ? 5 : 0));
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s * (0.83 + 0.19 * Math.cos(t * 9)), 1);
    for (let i = 2; i >= 0; i--)
      feather(i, t, hit ? '#ffffef' : big ? ['#523c88', '#283768', '#302540'][i] : ['#24716e', '#163742', '#3a7786'][i], edge);
    if (big) {
      arc(30, -12, 11, 9, '#211b3e');
      stroke(edge);
      arc(30, -12, 6, 5, glow);
      arc(30, -12, 1.8, 4 + bob, '#0d203a');
      g.beginPath();
      g.moveTo(18, 14);
      g.quadraticCurveTo(24, 28, 20 + 4 * bob, 32);
      stroke(edge);
      arc(20 + 4 * bob, 30, 4, 6, glow);
    }
    g.restore();
  }
  arc(0, 4, 9, 18, '#2c2440');
  stroke('#161022', 3);
  for (let i = 0; i < 4; i++) arc(0, 7 + i * 5, 7 - i, 2.2, i === 3 ? glow : edge);
  for (const k of [-1, 1]) {
    g.beginPath();
    g.moveTo(0, -12);
    g.quadraticCurveTo(k * 10, -38, k * 21, -32 + bob);
    stroke('#282333', 4);
    stroke(edge, 1.4);
    arc(k * 21, -32 + bob, 2.6, 2.6, glow);
  }
  arc(0, -9, 11, 11, '#291f3a');
  stroke(edge);
  for (const k of [-1, 1]) arc(k * 5, -9, 2.6, 4.2, glow, k * 0.6);
  for (let i = 0; i < 10; i++) {
    const x = Math.sin(i * 11 + t) * 41,
      y = (i * 19 + t * 23) % 51;
    g.globalAlpha = (1 - y / 51) ** 2;
    arc(x, y, 1.2, 1.8, glow);
  }
  g.restore();
}
