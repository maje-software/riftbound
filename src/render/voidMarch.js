// Fractures point back into the well. Three orbiting crystals change colour for each hero.
import { ctx as g, inView } from './canvas.js';
import { state } from '../core/state.js';
import { terrainZ } from '../world/elevation.js';
import { helix } from '../world/helix.js';
import { anchors, claimed, exposed } from '../world/voidMarch.js';
import { vortex } from '../world/vortex.js';
import { light } from './gradients.js';

const { sin, cos, PI } = Math;
const tau = 2 * PI;
function crystal(size, c, t) {
  const lean = sin(t) * size * 0.28;
  g.beginPath();
  g.moveTo(0, -size);
  g.lineTo(-size * 0.5, 0);
  g.lineTo(0, size);
  g.lineTo(size * 0.5, 0);
  g.closePath();
  g.fillStyle = '#1a1039';
  g.fill();
  g.strokeStyle = c;
  g.lineWidth = 2;
  g.stroke();
  g.beginPath();
  g.moveTo(0, -size * 0.89);
  g.lineTo(lean, 0);
  g.lineTo(0, size * 0.7);
  g.lineTo(-size * 0.38, 0);
  g.fillStyle = c;
  g.fill();
}

function monolith(p, i, t) {
  const done = claimed(i),
    ready = exposed(p),
    c = done ? '#86ffde' : ready ? '#fff5af' : '#dd8aff';
  g.save();
  g.translate(p.x, p.y - terrainZ(p.x, p.y));
  light(g, 0, 0, 375, '#4f1973da', 0.67);
  light(g, 0, 4, 178, '#110822ee', 0.64);
  g.save();
  g.scale(1, 0.57);
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12;
    g.save();
    g.rotate(a);
    g.beginPath();
    g.moveTo(22, 0);
    for (let u = 0; u < 8; u++) g.lineTo(50 + u * 27, sin(j * 77 + u * 4) * 17);
    g.strokeStyle = '#180c34';
    g.lineWidth = 9;
    g.stroke();
    g.strokeStyle = c + '80';
    g.lineWidth = 2;
    g.stroke();
    g.restore();
    for (let k = 0; k < 2; k++) {
      const start = a + t * (k ? 0.2 : -0.12);
      g.beginPath();
      g.arc(0, 0, k ? 85 : 113, start, start + 0.4);
      g.strokeStyle = k ? c : '#a382da';
      g.lineWidth = k ? 4 : 1.5;
      g.stroke();
    }
  }
  g.restore();
  for (let j = 0; j < 20; j++) {
    const f = (j / 20 + t * 0.115) % 1;
    g.save();
    g.translate(cos(j * 7 + f * 4) * (118 - 68 * f), 12 - f * 172);
    g.rotate(t + j);
    g.globalAlpha *= sin(PI * f);
    g.fillStyle = c;
    g.fillRect(-2, -2, 4, 4);
    g.restore();
  }
  const y = -62 + sin(t * 2) * 6;
  light(g, 0, y, 98, c + '88');
  g.translate(0, y);
  for (let j = 0; j < 3; j++) {
    const a = (j * tau) / 3 + t * 0.74;
    g.save();
    g.translate(cos(a) * 55, sin(a) * 15);
    g.rotate(0.34 * sin(a));
    crystal(13, c, t + j);
    g.restore();
  }
  crystal(done ? 15 : 33, c, t);
  g.font = 'bold 14px Georgia,serif';
  g.lineWidth = 4;
  g.textAlign = 'center';
  g.strokeStyle = '#09041c';
  g.fillStyle = c;
  const title = anchors[i].toUpperCase() + (done ? ' · BOUND' : ready ? ' · ' + Math.ceil(p.until - state.time) + 's' : '');
  g.strokeText(title, 0, -70);
  g.fillText(title, 0, -70);
  g.restore();
}
export function drawMarch() {
  for (const [i, p] of helix.voidSites.entries()) {
    const t = state.time + i * 2;
    for (let j = 1; j < 13; j++) {
      const u = j / 13;
      const x = vortex.x + (p.x - vortex.x) * u + sin(u * 11) * 65;
      const y = vortex.y + (p.y - vortex.y) * u + cos(u * 9) * 56;
      if (!inView(x, y, 130)) continue;
      g.save();
      g.translate(x, y - terrainZ(x, y));
      light(g, 0, 0, 123, '#380c6d94', 0.55);
      g.translate(0, -16 - 9 * sin(j + t * 1.6));
      g.rotate(Math.atan2(p.y - y, p.x - x) + PI / 2);
      crystal(6 + 3 * sin(j - t * 3), claimed(i) ? '#86ffde' : '#be80f4', t + j);
      g.restore();
    }
    if (inView(p.x, p.y, 390)) monolith(p, i, t);
  }
}
